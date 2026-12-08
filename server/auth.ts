/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Server Authentication & Session ID Registry
 * Supports both persistent Node servers (AI Studio / Railway) and stateless serverless
 * functions (Vercel) via HMAC-SHA256 signed bearer tokens and seeded Session IDs.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Lecturer, StudentGroup, UserRole } from '../src/types';
import { IS_VERCEL, resolveDataDir } from './storagePaths';

export interface SessionIdRecord {
  entityId: string;
  role: 'STUDENT' | 'LECTURER';
  code: string;
  departmentId: string;
  sessionId: string;
  createdAt: string;
  rotatedAt?: string;
}

interface PersistedAuthState {
  tokenSecret?: string;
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

const DATA_DIR = resolveDataDir();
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

function resolveDeploymentSeed(persistedSecret?: string): string {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length >= 16) return envSecret;

  if (!IS_VERCEL && persistedSecret && persistedSecret.length >= 32) {
    return persistedSecret;
  }

  if (IS_VERCEL) {
    // Stable across serverless lambdas within the Vercel project without requiring manual env setup
    const vercelIdentity =
      process.env.VERCEL_PROJECT_ID ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.VERCEL_GIT_REPO_ID ||
      process.env.VERCEL_URL ||
      process.env.VERCEL_DEPLOYMENT_ID ||
      process.env.ADMIN_ACCESS_CODE;
    if (vercelIdentity) {
      return crypto
        .createHash('sha256')
        .update(`knust-coe-vercel:${vercelIdentity}`)
        .digest('hex');
    }
  }

  if (persistedSecret && persistedSecret.length >= 32) {
    return persistedSecret;
  }

  return crypto.randomBytes(32).toString('hex');
}

function generateDeterministicSessionId(
  prefix: 'STU' | 'LEC',
  rawLabel: string,
  entityId: string,
  seedKey: string
): string {
  const slug =
    rawLabel
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 8) || 'USER';
  const entropy = crypto
    .createHmac('sha256', seedKey)
    .update(`${prefix}:${entityId}`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase();
  return `${prefix}-${slug}-${entropy}`;
}

function generateRandomSessionId(prefix: 'STU' | 'LEC', rawLabel: string): string {
  const slug =
    rawLabel
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 8) || 'USER';
  const entropy = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${slug}-${entropy}`;
}

export class AuthManager {
  private state: PersistedAuthState;
  private signingKey: string;
  private revokedTokens = new Set<string>();
  private loginAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor(initialGroups: StudentGroup[], initialLecturers: Lecturer[]) {
    this.state = this.loadState();
    this.signingKey = resolveDeploymentSeed(this.state.tokenSecret);
    if (!this.state.tokenSecret && !IS_VERCEL) {
      this.state.tokenSecret = this.signingKey;
      this.saveState();
    }
    this.syncEntities(initialGroups, initialLecturers);
  }

  private loadState(): PersistedAuthState {
    try {
      ensureDataDir();
      if (fs.existsSync(AUTH_FILE)) {
        const raw = fs.readFileSync(AUTH_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
        return {
          tokenSecret: parsed.tokenSecret,
          adminSalt: parsed.adminSalt,
          adminHash: parsed.adminHash,
          adminClaimedAt: parsed.adminClaimedAt,
          studentSessions: parsed.studentSessions || {},
          lecturerSessions: parsed.lecturerSessions || {}
        };
      }
    } catch {
      // Recover gracefully with fresh auth state
    }
    return {
      studentSessions: {},
      lecturerSessions: {}
    };
  }

  private saveState() {
    try {
      ensureDataDir();
      const tmpFile = `${AUTH_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), { mode: 0o600 });
      fs.renameSync(tmpFile, AUTH_FILE);
    } catch {
      // Ignore read-only filesystem errors if storage is ephemeral
    }
  }

  private signSessionToken(payload: Omit<ActiveAuthSession, 'token'>): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.signingKey).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  public syncEntities(groups: StudentGroup[], lecturers: Lecturer[], pruneRemoved = false) {
    let changed = false;

    if (pruneRemoved) {
      const activeGroupIds = new Set(groups.map(g => g.id));
      for (const entityId of Object.keys(this.state.studentSessions)) {
        if (!activeGroupIds.has(entityId)) {
          delete this.state.studentSessions[entityId];
          changed = true;
        }
      }

      const activeLecturerIds = new Set(lecturers.map(l => l.id));
      for (const entityId of Object.keys(this.state.lecturerSessions)) {
        if (!activeLecturerIds.has(entityId)) {
          delete this.state.lecturerSessions[entityId];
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
          sessionId: generateDeterministicSessionId('STU', g.code, g.id, this.signingKey),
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
          sessionId: generateDeterministicSessionId(
            'LEC',
            l.fullName.split(' ').pop() || l.id,
            l.id,
            this.signingKey
          ),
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

  public loginWithAdminPasscode(passcode: string): {
    success: boolean;
    session?: ActiveAuthSession;
    needsSetup?: boolean;
    error?: string;
  } {
    if (!this.isAdminConfigured()) {
      return {
        success: false,
        needsSetup: true,
        error: 'Administrator setup required before signing in.'
      };
    }
    if (!this.verifyAdminPasscode(passcode)) {
      return { success: false, error: 'Invalid administrator passcode.' };
    }
    const now = Date.now();
    const payload: Omit<ActiveAuthSession, 'token'> = {
      role: 'ADMIN',
      entityId: 'admin-1',
      displayName: 'College Academic Affairs Administrator',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    const token = this.signSessionToken(payload);
    return { success: true, session: { token, ...payload } };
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

    const now = Date.now();
    const payload: Omit<ActiveAuthSession, 'token'> = {
      role: matchedRecord.role,
      entityId: matchedRecord.entityId,
      displayName: matchedRecord.code,
      departmentId: matchedRecord.departmentId,
      sessionIdHint: matchedRecord.sessionId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    const token = this.signSessionToken(payload);
    return { success: true, session: { token, ...payload } };
  }

  public verifyToken(token: string | undefined): ActiveAuthSession | null {
    if (!token || this.revokedTokens.has(token)) return null;
    const dotIndex = token.indexOf('.');
    if (dotIndex <= 0) return null;

    const encoded = token.slice(0, dotIndex);
    const providedSig = token.slice(dotIndex + 1);
    const expectedSig = crypto
      .createHmac('sha256', this.signingKey)
      .update(encoded)
      .digest('base64url');

    const bufProvided = Buffer.from(providedSig, 'utf8');
    const bufExpected = Buffer.from(expectedSig, 'utf8');
    if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
      return null;
    }

    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Omit<
        ActiveAuthSession,
        'token'
      >;
      if (!payload || typeof payload.expiresAt !== 'number' || Date.now() > payload.expiresAt) {
        return null;
      }

      if (payload.role === 'STUDENT') {
        const rec = this.state.studentSessions[payload.entityId];
        if (!rec || (payload.sessionIdHint && rec.sessionId !== payload.sessionIdHint)) {
          return null;
        }
      } else if (payload.role === 'LECTURER') {
        const rec = this.state.lecturerSessions[payload.entityId];
        if (!rec || (payload.sessionIdHint && rec.sessionId !== payload.sessionIdHint)) {
          return null;
        }
      }

      return { token, ...payload };
    } catch {
      return null;
    }
  }

  public revokeToken(token: string | undefined) {
    if (token) {
      this.revokedTokens.add(token);
      if (this.revokedTokens.size > 5000) {
        this.revokedTokens.clear();
      }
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
    existing.sessionId = generateRandomSessionId(role === 'STUDENT' ? 'STU' : 'LEC', label);
    existing.rotatedAt = new Date().toISOString();
    this.saveState();

    return existing;
  }
}
