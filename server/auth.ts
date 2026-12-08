/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Server Authentication & Session ID Registry
 * Implements scrypt passcode hashing, constant-time Session ID verification,
 * opaque bearer tokens, and strict server-side RBAC.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Lecturer, StudentGroup, UserRole } from '../src/types';

export interface SessionIdRecord {
  entityId: string;
  role: 'STUDENT' | 'LECTURER';
  code: string; // Display/label e.g. "CE-Y2" or "Prof. Kwame Boateng"
  departmentId: string;
  sessionId: string; // e.g. "STU-CEY2-9F3A1C" or "LEC-BOATENG-4B8E2D"
  createdAt: string;
  rotatedAt?: string;
}

interface PersistedAuthState {
  adminSalt?: string;
  adminHash?: string;
  adminClaimedAt?: string;
  studentSessions: Record<string, SessionIdRecord>;
  lecturerSessions: Record<string, SessionIdRecord>;
}

export interface ActiveAuthSession {
  token: string;
  role: UserRole;
  entityId: string;
  displayName: string;
  departmentId?: string;
  sessionIdHint?: string;
  createdAt: number;
  expiresAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth-state.json');

if (!AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid auth storage path configuration.');
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function generateSessionIdCode(prefix: 'STU' | 'LEC', rawLabel: string): string {
  const slug = rawLabel
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 8) || 'USER';
  const entropy = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${slug}-${entropy}`;
}

export class AuthManager {
  private state: PersistedAuthState;
  private activeTokens = new Map<string, ActiveAuthSession>();
  private loginAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor(initialGroups: StudentGroup[], initialLecturers: Lecturer[]) {
    this.state = this.loadState();
    this.syncEntities(initialGroups, initialLecturers);
  }

  private loadState(): PersistedAuthState {
    ensureDataDir();
    if (fs.existsSync(AUTH_FILE)) {
      try {
        const raw = fs.readFileSync(AUTH_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
        return {
          adminSalt: parsed.adminSalt,
          adminHash: parsed.adminHash,
          adminClaimedAt: parsed.adminClaimedAt,
          studentSessions: parsed.studentSessions || {},
          lecturerSessions: parsed.lecturerSessions || {}
        };
      } catch {
        // Recover gracefully with fresh auth state
      }
    }
    return {
      studentSessions: {},
      lecturerSessions: {}
    };
  }

  private saveState() {
    ensureDataDir();
    const tmpFile = `${AUTH_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), { mode: 0o600 });
    fs.renameSync(tmpFile, AUTH_FILE);
  }

  public syncEntities(groups: StudentGroup[], lecturers: Lecturer[], pruneRemoved = false) {
    let changed = false;

    if (pruneRemoved) {
      const activeGroupIds = new Set(groups.map(g => g.id));
      for (const entityId of Object.keys(this.state.studentSessions)) {
        if (!activeGroupIds.has(entityId)) {
          delete this.state.studentSessions[entityId];
          for (const [token, sess] of this.activeTokens.entries()) {
            if (sess.role === 'STUDENT' && sess.entityId === entityId) {
              this.activeTokens.delete(token);
            }
          }
          changed = true;
        }
      }

      const activeLecturerIds = new Set(lecturers.map(l => l.id));
      for (const entityId of Object.keys(this.state.lecturerSessions)) {
        if (!activeLecturerIds.has(entityId)) {
          delete this.state.lecturerSessions[entityId];
          for (const [token, sess] of this.activeTokens.entries()) {
            if (sess.role === 'LECTURER' && sess.entityId === entityId) {
              this.activeTokens.delete(token);
            }
          }
          changed = true;
        }
      }
    }

    for (const g of groups) {
      if (!this.state.studentSessions[g.id]) {
        this.state.studentSessions[g.id] = {
          entityId: g.id,
          role: 'STUDENT',
          code: `${g.code} (${g.name})`,
          departmentId: g.departmentId,
          sessionId: generateSessionIdCode('STU', g.code),
          createdAt: new Date().toISOString()
        };
        changed = true;
      } else if (this.state.studentSessions[g.id].code !== `${g.code} (${g.name})`) {
        this.state.studentSessions[g.id].code = `${g.code} (${g.name})`;
        this.state.studentSessions[g.id].departmentId = g.departmentId;
        changed = true;
      }
    }

    for (const l of lecturers) {
      if (!this.state.lecturerSessions[l.id]) {
        this.state.lecturerSessions[l.id] = {
          entityId: l.id,
          role: 'LECTURER',
          code: `${l.title ? l.title + ' ' : ''}${l.fullName}`.trim(),
          departmentId: l.departmentId,
          sessionId: generateSessionIdCode('LEC', l.fullName.split(' ').pop() || l.id),
          createdAt: new Date().toISOString()
        };
        changed = true;
      } else {
        const display = `${l.title ? l.title + ' ' : ''}${l.fullName}`.trim();
        if (this.state.lecturerSessions[l.id].code !== display) {
          this.state.lecturerSessions[l.id].code = display;
          this.state.lecturerSessions[l.id].departmentId = l.departmentId;
          changed = true;
        }
      }
    }

    if (changed) {
      this.saveState();
    }
  }

  public isAdminConfigured(): boolean {
    const envCode = (process.env.ADMIN_ACCESS_CODE || '').trim();
    if (envCode.length >= 8) return true;
    return Boolean(this.state.adminHash && this.state.adminSalt);
  }

  public claimAdminPasscode(passcode: string): { success: boolean; error?: string } {
    if (this.isAdminConfigured()) {
      return { success: false, error: 'Administrator passcode is already configured.' };
    }
    const clean = passcode.trim();
    if (clean.length < 8) {
      return { success: false, error: 'Administrator passcode must be at least 8 characters.' };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(clean, salt, 64).toString('hex');
    this.state.adminSalt = salt;
    this.state.adminHash = hash;
    this.state.adminClaimedAt = new Date().toISOString();
    this.saveState();
    return { success: true };
  }

  private verifyAdminPasscode(passcode: string): boolean {
    const envCode = (process.env.ADMIN_ACCESS_CODE || '').trim();
    if (envCode.length >= 8 && constantTimeStringEqual(passcode.trim(), envCode)) {
      return true;
    }
    if (this.state.adminSalt && this.state.adminHash) {
      const derived = crypto.scryptSync(passcode.trim(), this.state.adminSalt, 64);
      const expected = Buffer.from(this.state.adminHash, 'hex');
      if (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) {
        return true;
      }
    }
    return false;
  }

  public checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSeconds?: number } {
    const now = Date.now();
    const record = this.loginAttempts.get(clientKey);
    if (!record || now > record.resetAt) {
      return { allowed: true };
    }
    if (record.count >= 15) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((record.resetAt - now) / 1000))
      };
    }
    return { allowed: true };
  }

  public recordFailedAttempt(clientKey: string) {
    const now = Date.now();
    const record = this.loginAttempts.get(clientKey);
    if (!record || now > record.resetAt) {
      this.loginAttempts.set(clientKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
    } else {
      record.count += 1;
    }
  }

  public clearAttempts(clientKey: string) {
    this.loginAttempts.delete(clientKey);
  }

  public loginWithAdminPasscode(passcode: string): { success: boolean; session?: ActiveAuthSession; error?: string } {
    if (!this.isAdminConfigured()) {
      return { success: false, error: 'Administrator setup required before signing in.' };
    }
    if (!this.verifyAdminPasscode(passcode)) {
      return { success: false, error: 'Invalid administrator passcode.' };
    }
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const session: ActiveAuthSession = {
      token,
      role: 'ADMIN',
      entityId: 'admin-1',
      displayName: 'College Academic Affairs Administrator',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    this.activeTokens.set(token, session);
    return { success: true, session };
  }

  public loginWithSessionId(
    rawSessionId: string,
    expectedRole?: 'STUDENT' | 'LECTURER'
  ): { success: boolean; session?: ActiveAuthSession; error?: string } {
    const normalized = rawSessionId.trim().toUpperCase();
    if (!normalized || normalized.length < 6) {
      return { success: false, error: 'Please enter a valid KNUST Session ID.' };
    }

    let matchedRecord: SessionIdRecord | null = null;

    if (!expectedRole || expectedRole === 'STUDENT') {
      for (const rec of Object.values(this.state.studentSessions)) {
        if (constantTimeStringEqual(normalized, rec.sessionId.toUpperCase())) {
          matchedRecord = rec;
        }
      }
    }

    if (!matchedRecord && (!expectedRole || expectedRole === 'LECTURER')) {
      for (const rec of Object.values(this.state.lecturerSessions)) {
        if (constantTimeStringEqual(normalized, rec.sessionId.toUpperCase())) {
          matchedRecord = rec;
        }
      }
    }

    if (!matchedRecord) {
      return {
        success: false,
        error: 'Session ID not recognized. Verify your issued ID with College Academic Affairs.'
      };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const session: ActiveAuthSession = {
      token,
      role: matchedRecord.role,
      entityId: matchedRecord.entityId,
      displayName: matchedRecord.code,
      departmentId: matchedRecord.departmentId,
      sessionIdHint: matchedRecord.sessionId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    this.activeTokens.set(token, session);
    return { success: true, session };
  }

  public verifyToken(token: string | undefined): ActiveAuthSession | null {
    if (!token) return null;
    const session = this.activeTokens.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.activeTokens.delete(token);
      return null;
    }
    return session;
  }

  public revokeToken(token: string | undefined) {
    if (token) {
      this.activeTokens.delete(token);
    }
  }

  public listAllSessionIds(): {
    students: SessionIdRecord[];
    lecturers: SessionIdRecord[];
  } {
    return {
      students: Object.values(this.state.studentSessions).sort((a, b) => a.code.localeCompare(b.code)),
      lecturers: Object.values(this.state.lecturerSessions).sort((a, b) => a.code.localeCompare(b.code))
    };
  }

  public rotateSessionId(role: 'STUDENT' | 'LECTURER', entityId: string): SessionIdRecord | null {
    const bucket = role === 'STUDENT' ? this.state.studentSessions : this.state.lecturerSessions;
    const existing = bucket[entityId];
    if (!existing) return null;

    const label = role === 'STUDENT' ? existing.code.split(' ')[0] : existing.code.split(' ').pop() || entityId;
    existing.sessionId = generateSessionIdCode(role === 'STUDENT' ? 'STU' : 'LEC', label);
    existing.rotatedAt = new Date().toISOString();
    this.saveState();

    // Revoke active tokens belonging to this entity when their Session ID is rotated
    for (const [token, sess] of this.activeTokens.entries()) {
      if (sess.role === role && sess.entityId === entityId) {
        this.activeTokens.delete(token);
      }
    }

    return existing;
  }
}
