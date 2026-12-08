/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Production Express Server
 * Enforces Session ID & Administrator authentication, strict role-based data scoping,
 * conflict-checked mutations, and serves the Vite React application on port 3000.
 */

import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { ServerScheduleStore } from './server/dataStore';
import { ActiveAuthSession } from './server/auth';
import { CAMPUS_DAYS } from './src/services/schedulingEngine';
import { CsvColumnMapping, DayOfWeek, UserRole } from './src/types';

interface AuthedRequest extends Request {
  auth?: ActiveAuthSession;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const store = new ServerScheduleStore();

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function getClientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').toString();
}

function isValidTime24h(val: unknown): val is string {
  return typeof val === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim());
}

function isValidDay(val: unknown): val is DayOfWeek {
  return typeof val === 'string' && (CAMPUS_DAYS as string[]).includes(val);
}

function toSafeAuthUser(session: ActiveAuthSession) {
  return {
    role: session.role,
    entityId: session.entityId,
    displayName: session.displayName,
    departmentId: session.departmentId,
    sessionIdHint: session.sessionIdHint
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  const session = store.auth.verifyToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Authentication required. Sign in with your KNUST Session ID.' });
  }
  req.auth = session;
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'Access denied for your account role.' });
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // Hardened response headers compatible with embedded preview iframes
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // --- AUTHENTICATION ENDPOINTS ---

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      adminConfigured: store.auth.isAdminConfigured()
    });
  });

  app.post('/api/auth/admin/claim', (req, res) => {
    const clientIp = getClientIp(req);
    const rate = store.auth.checkRateLimit(`claim:${clientIp}`);
    if (!rate.allowed) {
      return res.status(429).json({
        error: `Too many setup attempts. Try again in ${rate.retryAfterSeconds} seconds.`
      });
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const claimResult = store.auth.claimAdminPasscode(passcode);
    if (!claimResult.success) {
      store.auth.recordFailedAttempt(`claim:${clientIp}`);
      return res.status(400).json({ error: claimResult.error });
    }

    const loginResult = store.auth.loginWithAdminPasscode(passcode);
    if (!loginResult.success || !loginResult.session) {
      return res.status(500).json({ error: 'Administrator setup succeeded but sign-in failed.' });
    }
    store.auth.clearAttempts(`claim:${clientIp}`);

    res.json({
      token: loginResult.session.token,
      user: toSafeAuthUser(loginResult.session)
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const clientIp = getClientIp(req);
    const rate = store.auth.checkRateLimit(`login:${clientIp}`);
    if (!rate.allowed) {
      return res.status(429).json({
        error: `Too many sign-in attempts. Wait ${rate.retryAfterSeconds} seconds.`
      });
    }

    const mode = req.body?.mode;

    if (mode === 'ADMIN') {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
      const result = store.auth.loginWithAdminPasscode(passcode);
      if (!result.success || !result.session) {
        store.auth.recordFailedAttempt(`login:${clientIp}`);
        return res.status(401).json({ error: result.error || 'Invalid credentials.' });
      }
      store.auth.clearAttempts(`login:${clientIp}`);
      return res.json({
        token: result.session.token,
        user: toSafeAuthUser(result.session)
      });
    }

    if (mode === 'STUDENT' || mode === 'LECTURER' || mode === 'SESSION_ID') {
      const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
      const expectedRole = mode === 'STUDENT' || mode === 'LECTURER' ? mode : undefined;
      const result = store.auth.loginWithSessionId(sessionId, expectedRole);
      if (!result.success || !result.session) {
        store.auth.recordFailedAttempt(`login:${clientIp}`);
        return res.status(401).json({ error: result.error || 'Invalid Session ID.' });
      }
      store.auth.clearAttempts(`login:${clientIp}`);
      return res.json({
        token: result.session.token,
        user: toSafeAuthUser(result.session)
      });
    }

    return res.status(400).json({ error: 'Unsupported authentication mode.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: toSafeAuthUser(req.auth!) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    store.auth.revokeToken(token);
    res.json({ success: true });
  });

  // --- SCOPED SCHEDULE BOOTSTRAP ---

  app.get('/api/bootstrap', requireAuth, (req: AuthedRequest, res) => {
    const scoped = store.getScopedBootstrap(req.auth!);
    res.json({
      user: toSafeAuthUser(req.auth!),
      data: scoped
    });
  });

  // --- CLASSROOM AVAILABILITY (STRICTLY LECTURER & ADMIN ONLY; FORBIDDEN FOR STUDENTS) ---

  app.post(
    '/api/availability/classrooms',
    requireAuth,
    requireRoles('LECTURER', 'ADMIN'),
    (req: AuthedRequest, res) => {
      const { day, startTime, endTime, requiredCapacity, excludeSessionId } = req.body || {};
      if (!isValidDay(day) || !isValidTime24h(startTime) || !isValidTime24h(endTime)) {
        return res.status(400).json({ error: 'Valid day and 24-hour startTime/endTime are required.' });
      }
      const cap = Number(requiredCapacity);
      const safeCap = Number.isFinite(cap) && cap >= 0 ? Math.min(cap, 5000) : 0;

      const availability = store.getClassroomAvailability({
        day,
        startTime,
        endTime,
        requiredCapacity: safeCap,
        excludeSessionId: typeof excludeSessionId === 'string' ? excludeSessionId : undefined,
        includeBookerDetails: req.auth!.role === 'ADMIN'
      });

      res.json(availability);
    }
  );

  // --- LECTURE MUTATIONS (LECTURER OWNER OR ADMIN ONLY) ---

  app.post(
    '/api/sessions/:id/cancel',
    requireAuth,
    requireRoles('LECTURER', 'ADMIN'),
    (req: AuthedRequest, res) => {
      const sessionId = String(req.params.id || '');
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (!reason || reason.length > 500) {
        return res.status(400).json({ error: 'A concise cancellation reason (1-500 characters) is required.' });
      }

      const result = store.cancelLectureSession(sessionId, reason, req.auth!);
      if (!result.success) {
        return res.status(result.status || 400).json({ error: result.error });
      }

      res.json({
        success: true,
        data: store.getScopedBootstrap(req.auth!)
      });
    }
  );

  app.post(
    '/api/sessions/:id/validate-reschedule',
    requireAuth,
    requireRoles('LECTURER', 'ADMIN'),
    (req: AuthedRequest, res) => {
      const sessionId = String(req.params.id || '');
      const { day, startTime, endTime, classroomId } = req.body || {};
      if (!isValidDay(day) || !isValidTime24h(startTime) || !isValidTime24h(endTime) || typeof classroomId !== 'string' || !classroomId) {
        return res.status(400).json({ error: 'Valid day, startTime, endTime, and classroomId are required.' });
      }

      const result = store.validateReschedule(
        sessionId,
        { day, startTime, endTime, classroomId },
        req.auth!
      );
      if (!result.success) {
        return res.status(result.status || 400).json({ error: result.error });
      }

      res.json(result.conflictResult);
    }
  );

  app.post(
    '/api/sessions/:id/reschedule',
    requireAuth,
    requireRoles('LECTURER', 'ADMIN'),
    (req: AuthedRequest, res) => {
      const sessionId = String(req.params.id || '');
      const { newDay, newStartTime, newEndTime, newClassroomId, reason } = req.body || {};
      if (
        !isValidDay(newDay) ||
        !isValidTime24h(newStartTime) ||
        !isValidTime24h(newEndTime) ||
        typeof newClassroomId !== 'string' ||
        !newClassroomId.trim()
      ) {
        return res.status(400).json({ error: 'Valid day, time range, and classroomId are required.' });
      }
      const cleanReason = typeof reason === 'string' ? reason.trim() : '';
      if (!cleanReason || cleanReason.length > 500) {
        return res.status(400).json({ error: 'A concise rescheduling reason is required.' });
      }

      const result = store.rescheduleLectureSession(
        {
          sessionId,
          newDay,
          newStartTime,
          newEndTime,
          newClassroomId: newClassroomId.trim(),
          reason: cleanReason
        },
        req.auth!
      );

      if (!result.success) {
        return res.status(result.status || 400).json({
          error: result.error,
          conflictResult: result.conflictResult
        });
      }

      res.json({
        success: true,
        data: store.getScopedBootstrap(req.auth!)
      });
    }
  );

  // --- NOTIFICATIONS (SCOPED BY USER) ---

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    store.markNotificationAsRead(String(req.params.id || ''), req.auth!);
    res.json({ success: true, data: store.getScopedBootstrap(req.auth!) });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    store.markAllNotificationsAsRead(req.auth!);
    res.json({ success: true, data: store.getScopedBootstrap(req.auth!) });
  });

  // --- ADMIN-ONLY ENDPOINTS ---

  app.post(
    '/api/sessions',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const {
        title,
        day,
        startTime,
        endTime,
        classroomId,
        primaryLecturerId,
        courseIds,
        studentGroupIds,
        isMerged,
        mergedTitle
      } = req.body || {};

      if (
        !isValidDay(day) ||
        !isValidTime24h(startTime) ||
        !isValidTime24h(endTime) ||
        typeof classroomId !== 'string' ||
        typeof primaryLecturerId !== 'string' ||
        !Array.isArray(courseIds) ||
        !Array.isArray(studentGroupIds) ||
        courseIds.length === 0 ||
        studentGroupIds.length === 0
      ) {
        return res.status(400).json({ error: 'Complete lecture session parameters are required.' });
      }

      const result = store.createLectureSession(
        {
          title: typeof title === 'string' ? title.trim() : undefined,
          day,
          startTime,
          endTime,
          classroomId,
          primaryLecturerId,
          courseIds: courseIds.map(String),
          studentGroupIds: studentGroupIds.map(String),
          isMerged: Boolean(isMerged),
          mergedTitle: typeof mergedTitle === 'string' ? mergedTitle.trim() : undefined
        },
        req.auth!
      );

      if (!result.success) {
        return res.status(result.status || 400).json({
          error: result.error,
          conflictResult: result.conflictResult
        });
      }

      res.status(201).json({
        success: true,
        session: result.session,
        data: store.getScopedBootstrap(req.auth!)
      });
    }
  );

  app.post(
    '/api/classrooms',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const { name, building, capacity, floor, hasAirConditioning, hasProjector, hasAudioSystem, notes } = req.body || {};
      const cap = Number(capacity);
      if (typeof name !== 'string' || !name.trim() || typeof building !== 'string' || !building.trim() || !Number.isFinite(cap) || cap < 1) {
        return res.status(400).json({ error: 'Valid classroom name, building, and positive capacity are required.' });
      }

      const room = store.addClassroom({
        name: name.trim(),
        building: building.trim(),
        capacity: Math.round(cap),
        floor: typeof floor === 'string' ? floor.trim() : 'Ground Floor',
        hasAirConditioning: Boolean(hasAirConditioning),
        hasProjector: Boolean(hasProjector),
        hasAudioSystem: Boolean(hasAudioSystem),
        notes: typeof notes === 'string' ? notes.trim() : ''
      });

      res.status(201).json({ success: true, classroom: room, data: store.getScopedBootstrap(req.auth!) });
    }
  );

  app.patch(
    '/api/classrooms/:id',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const id = String(req.params.id || '');
      const { name, building, capacity, floor, hasAirConditioning, hasProjector, hasAudioSystem, notes } = req.body || {};
      const updates: Record<string, unknown> = {};
      if (typeof name === 'string' && name.trim()) updates.name = name.trim();
      if (typeof building === 'string' && building.trim()) updates.building = building.trim();
      if (capacity !== undefined) {
        const cap = Number(capacity);
        if (!Number.isFinite(cap) || cap < 1) {
          return res.status(400).json({ error: 'Capacity must be a positive integer.' });
        }
        updates.capacity = Math.round(cap);
      }
      if (typeof floor === 'string') updates.floor = floor.trim();
      if (typeof hasAirConditioning === 'boolean') updates.hasAirConditioning = hasAirConditioning;
      if (typeof hasProjector === 'boolean') updates.hasProjector = hasProjector;
      if (typeof hasAudioSystem === 'boolean') updates.hasAudioSystem = hasAudioSystem;
      if (typeof notes === 'string') updates.notes = notes.trim();

      const ok = store.updateClassroom(id, updates);
      if (!ok) return res.status(404).json({ error: 'Classroom not found.' });
      res.json({ success: true, data: store.getScopedBootstrap(req.auth!) });
    }
  );

  app.delete(
    '/api/classrooms/:id',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const id = String(req.params.id || '');
      const result = store.deleteClassroom(id);
      if (!result.success) {
        return res.status(409).json({ error: result.error });
      }
      res.json({ success: true, data: store.getScopedBootstrap(req.auth!) });
    }
  );

  app.post(
    '/api/import/csv',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
      const replaceExisting = req.body?.replaceExisting !== false;
      const mapping = req.body?.mapping as CsvColumnMapping | undefined;

      if (!csvText.trim()) {
        return res.status(400).json({ error: 'CSV content is required.' });
      }

      const result = store.commitImportedCsv(csvText, mapping, replaceExisting, req.auth!);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({
        success: true,
        importedCount: result.importedCount,
        data: store.getScopedBootstrap(req.auth!)
      });
    }
  );

  app.post(
    '/api/import/draft4',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const result = store.importOfficialDraft4(req.auth!);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({
        success: true,
        importedCount: result.importedCount,
        data: store.getScopedBootstrap(req.auth!)
      });
    }
  );

  app.post(
    '/api/reset',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      store.resetToSampleData();
      res.json({ success: true, data: store.getScopedBootstrap(req.auth!) });
    }
  );

  // --- ADMIN SESSION ID DIRECTORY & ROTATION ---

  app.get(
    '/api/admin/session-ids',
    requireAuth,
    requireRoles('ADMIN'),
    (_req: AuthedRequest, res) => {
      res.json(store.auth.listAllSessionIds());
    }
  );

  app.post(
    '/api/admin/session-ids/rotate',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthedRequest, res) => {
      const { role, entityId } = req.body || {};
      if ((role !== 'STUDENT' && role !== 'LECTURER') || typeof entityId !== 'string' || !entityId.trim()) {
        return res.status(400).json({ error: 'Valid role (STUDENT | LECTURER) and entityId are required.' });
      }
      const updated = store.auth.rotateSessionId(role, entityId.trim());
      if (!updated) {
        return res.status(404).json({ error: 'Target student cohort or lecturer was not found.' });
      }
      res.json({ success: true, record: updated });
    }
  );

  // --- VITE / STATIC FRONTEND SERVING ---

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API endpoint not found.' });
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      next();
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KNUST Smart Class Scheduling server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
