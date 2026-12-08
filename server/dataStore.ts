/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Server-Side Authoritative Data Store
 * Persists timetable data under ./data/schedule-store.json, enforces RBAC data scoping,
 * and validates all scheduling mutations on the server.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  Classroom,
  ConflictCheckResult,
  Course,
  CsvColumnMapping,
  DayOfWeek,
  Department,
  LectureSession,
  Lecturer,
  NotificationItem,
  SchedulingHistoryRecord,
  StudentGroup,
  UserRole
} from '../src/types';
import {
  INITIAL_AUDIT_HISTORY,
  INITIAL_CLASSROOMS,
  INITIAL_COURSES,
  INITIAL_DEPARTMENTS,
  INITIAL_LECTURE_SESSIONS,
  INITIAL_LECTURERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENT_GROUPS
} from '../src/db/initialData';
import {
  detectConflicts,
  findClassroomAvailability,
  SchedulingContext
} from '../src/services/schedulingEngine';
import {
  autoDetectColumnMapping,
  convertCsvToSessions,
  parseCsvText,
  validateCsvRows
} from '../src/services/csvParser';
import { ActiveAuthSession, AuthManager } from './auth';
import { resolveDataDir, resolveDraft4CsvPath } from './storagePaths';

export interface ServerStoreData {
  departments: Department[];
  studentGroups: StudentGroup[];
  courses: Course[];
  lecturers: Lecturer[];
  classrooms: Classroom[];
  lectureSessions: LectureSession[];
  notifications: NotificationItem[];
  auditHistory: SchedulingHistoryRecord[];
}

const DATA_DIR = resolveDataDir();
const STORE_FILE = path.resolve(DATA_DIR, 'schedule-store.json');

if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store file path.');
}

function dedupeById<T extends { id: string }>(items: T[] | undefined, fallback: T[]): T[] {
  if (!Array.isArray(items)) return fallback;
  const map = new Map<string, T>();
  for (const item of items) {
    if (item && item.id && !map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function createInitialDataset(): ServerStoreData {
  return {
    departments: [...INITIAL_DEPARTMENTS],
    studentGroups: [...INITIAL_STUDENT_GROUPS],
    courses: [...INITIAL_COURSES],
    lecturers: [...INITIAL_LECTURERS],
    classrooms: [...INITIAL_CLASSROOMS],
    lectureSessions: [...INITIAL_LECTURE_SESSIONS],
    notifications: [...INITIAL_NOTIFICATIONS],
    auditHistory: [...INITIAL_AUDIT_HISTORY]
  };
}

export class ServerScheduleStore {
  private data: ServerStoreData;
  public auth: AuthManager;

  constructor() {
    this.data = this.loadStore();
    this.auth = new AuthManager(this.data.studentGroups, this.data.lecturers);
    this.auth.syncEntities(this.data.studentGroups, this.data.lecturers, true);
  }

  private loadStore(): ServerStoreData {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
      }
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<ServerStoreData>;
        if (parsed.departments && parsed.lectureSessions && parsed.classrooms) {
          return {
            departments: dedupeById(parsed.departments, INITIAL_DEPARTMENTS),
            studentGroups: dedupeById(parsed.studentGroups, INITIAL_STUDENT_GROUPS),
            courses: dedupeById(parsed.courses, INITIAL_COURSES),
            lecturers: dedupeById(parsed.lecturers, INITIAL_LECTURERS),
            classrooms: dedupeById(parsed.classrooms, INITIAL_CLASSROOMS),
            lectureSessions: dedupeById(parsed.lectureSessions, INITIAL_LECTURE_SESSIONS),
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
            auditHistory: Array.isArray(parsed.auditHistory) ? parsed.auditHistory : INITIAL_AUDIT_HISTORY
          };
        }
      }
    } catch {
      // Fall through to fresh initialization
    }

    // Automatically bootstrap from Official Draft 4 CSV when available on fresh startup
    const draft4Path = resolveDraft4CsvPath();
    if (draft4Path) {
      try {
        const csvText = fs.readFileSync(draft4Path, 'utf8');
        const { headers, rows } = parseCsvText(csvText);
        if (headers.length > 0 && rows.length > 0) {
          const mapping = autoDetectColumnMapping(headers);
          const emptyCtx: SchedulingContext = {
            sessions: [],
            classrooms: [],
            lecturers: [],
            studentGroups: [],
            courses: [],
            departments: []
          };
          const validationItems = validateCsvRows(rows, mapping, emptyCtx);
          const conversion = convertCsvToSessions(validationItems, emptyCtx, {
            freshCatalog: true
          });
          if (conversion.sessions.length > 0) {
            const bootData: ServerStoreData = {
              departments: dedupeById(conversion.createdDepartments, INITIAL_DEPARTMENTS),
              studentGroups: dedupeById(conversion.createdStudentGroups, INITIAL_STUDENT_GROUPS),
              courses: dedupeById(conversion.createdCourses, INITIAL_COURSES),
              lecturers: dedupeById(conversion.createdLecturers, INITIAL_LECTURERS),
              classrooms: dedupeById(conversion.createdClassrooms, INITIAL_CLASSROOMS),
              lectureSessions: dedupeById(conversion.sessions, []),
              notifications: [],
              auditHistory: [
                {
                  id: `hist-boot-${Date.now()}`,
                  sessionId: 'draft4-bootstrap',
                  action: 'IMPORT',
                  timestamp: new Date().toISOString(),
                  performedBy: { id: 'system', name: 'College Academic Affairs', role: 'ADMIN' },
                  details: `Auto-loaded Official Draft 4 timetable (${conversion.sessions.length} lecture sessions across ${conversion.createdStudentGroups.length} cohorts).`
                }
              ]
            };
            this.saveStore(bootData);
            return bootData;
          }
        }
      } catch {
        // Fallback to sample dataset if CSV bootstrap fails
      }
    }

    const fresh = createInitialDataset();
    this.saveStore(fresh);
    return fresh;
  }

  private saveStore(target: ServerStoreData = this.data) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
      }
      const tmpFile = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(target), { mode: 0o600 });
      fs.renameSync(tmpFile, STORE_FILE);
    } catch {
      // Ignore read-only filesystem errors in stateless deployments
    }
  }

  public getContext(): SchedulingContext {
    return {
      sessions: this.data.lectureSessions,
      classrooms: this.data.classrooms,
      lecturers: this.data.lecturers,
      studentGroups: this.data.studentGroups,
      courses: this.data.courses,
      departments: this.data.departments
    };
  }

  /**
   * Returns strictly scoped payload based on authenticated session role and entityId.
   * Students receive ONLY their group's sessions, notifications, and directly referenced metadata.
   * Lecturers receive ONLY their assigned sessions (room availability is queried via dedicated API).
   * Admins receive the full College of Engineering dataset.
   */
  public getScopedBootstrap(session: ActiveAuthSession): ServerStoreData {
    if (session.role === 'ADMIN') {
      return this.data;
    }

    if (session.role === 'STUDENT') {
      const groupId = session.entityId;
      const myGroup = this.data.studentGroups.find(g => g.id === groupId);
      const allCourseMap = new Map(this.data.courses.map(c => [c.id, c]));

      const rawStudentSessions = this.data.lectureSessions.filter(s =>
        s.studentGroupIds.includes(groupId)
      );

      // Strip merged metadata, partner cohorts, and cross-department course codes for students
      const scopedSessions: LectureSession[] = rawStudentSessions.map(s => {
        let visibleCourseIds = s.courseIds;
        if (s.isMerged && s.courseIds.length > 1 && myGroup) {
          const deptCourses = s.courseIds.filter(
            cid => allCourseMap.get(cid)?.departmentId === myGroup.departmentId
          );
          visibleCourseIds = deptCourses.length > 0 ? deptCourses : [s.courseIds[0]];
        }

        const primaryCourse = allCourseMap.get(visibleCourseIds[0]);
        const cleanTitle =
          s.isMerged && primaryCourse
            ? primaryCourse.title
            : s.title && !/\bjoint\b|\bmerged\b/i.test(s.title)
            ? s.title
            : primaryCourse?.title;

        return {
          ...s,
          title: cleanTitle,
          courseIds: visibleCourseIds,
          studentGroupIds: [groupId],
          isMerged: false,
          mergedGroupId: undefined,
          mergedTitle: undefined
        };
      });

      const courseIdSet = new Set(scopedSessions.flatMap(s => s.courseIds));
      const roomIdSet = new Set<string>();
      const lecturerIdSet = new Set<string>();
      const sessionIdSet = new Set<string>();

      for (const s of scopedSessions) {
        sessionIdSet.add(s.id);
        roomIdSet.add(s.classroomId);
        if (s.originalClassroomId) roomIdSet.add(s.originalClassroomId);
        lecturerIdSet.add(s.primaryLecturerId);
        s.secondaryLecturerIds?.forEach(id => lecturerIdSet.add(id));
      }

      const scopedCourses = this.data.courses.filter(c => courseIdSet.has(c.id));
      const deptIdSet = new Set(scopedCourses.map(c => c.departmentId));
      if (myGroup) deptIdSet.add(myGroup.departmentId);

      // Sanitize lecturer objects for students (no private phone numbers)
      const scopedLecturers = this.data.lecturers
        .filter(l => lecturerIdSet.has(l.id))
        .map(l => ({
          id: l.id,
          title: l.title,
          fullName: l.fullName,
          email: l.email,
          departmentId: l.departmentId,
          officeLocation: l.officeLocation
        }));

      const scopedClassrooms = this.data.classrooms.filter(r => roomIdSet.has(r.id));
      const scopedGroups = myGroup ? [myGroup] : [];
      const scopedDepartments = this.data.departments.filter(d => deptIdSet.has(d.id));

      const scopedCourseCodeSet = new Set(scopedCourses.map(c => c.code));

      // Exclude MERGED_CLASS notifications and hide partner targetGroupIds/courseCodes from students
      const scopedNotifications = this.data.notifications
        .filter(
          n =>
            n.type !== 'MERGED_CLASS' &&
            (n.targetGroupIds.length === 0 || n.targetGroupIds.includes(groupId))
        )
        .map(n => {
          const matchingCodes = n.courseCodes.filter(code => scopedCourseCodeSet.has(code));
          return {
            ...n,
            courseCodes: matchingCodes.length > 0 ? matchingCodes : n.courseCodes.slice(0, 1),
            targetDepartmentIds: myGroup ? [myGroup.departmentId] : [],
            targetGroupIds: n.targetGroupIds.includes(groupId) ? [groupId] : []
          };
        });

      // Exclude MERGED audit records from student history
      const scopedAudit = this.data.auditHistory.filter(
        a => sessionIdSet.has(a.sessionId) && a.action !== 'MERGED'
      );

      return {
        departments: scopedDepartments,
        studentGroups: scopedGroups,
        courses: scopedCourses,
        lecturers: scopedLecturers,
        classrooms: scopedClassrooms,
        lectureSessions: scopedSessions,
        notifications: scopedNotifications,
        auditHistory: scopedAudit
      };
    }

    // LECTURER scoping
    const lecturerId = session.entityId;
    const scopedSessions = this.data.lectureSessions.filter(
      s => s.primaryLecturerId === lecturerId || s.secondaryLecturerIds?.includes(lecturerId)
    );
    const sessionIdSet = new Set(scopedSessions.map(s => s.id));
    const currentLecturer = this.data.lecturers.find(l => l.id === lecturerId) || {
      id: lecturerId,
      title: '',
      fullName: session.displayName,
      email: '',
      departmentId: session.departmentId || ''
    };

    const scopedNotifications = this.data.notifications.filter(
      n => (n.relatedSessionId && sessionIdSet.has(n.relatedSessionId)) || n.authorName.includes(currentLecturer.fullName || '__none__')
    );

    const scopedAudit = this.data.auditHistory.filter(
      a => a.performedBy.id === lecturerId || sessionIdSet.has(a.sessionId)
    );

    return {
      departments: this.data.departments,
      studentGroups: this.data.studentGroups,
      courses: this.data.courses,
      lecturers: [currentLecturer],
      classrooms: this.data.classrooms,
      lectureSessions: scopedSessions,
      notifications: scopedNotifications,
      auditHistory: scopedAudit
    };
  }

  public getClassroomAvailability(params: {
    day: DayOfWeek;
    startTime: string;
    endTime: string;
    requiredCapacity: number;
    excludeSessionId?: string;
    includeBookerDetails: boolean;
  }) {
    const result = findClassroomAvailability(
      params.day,
      params.startTime,
      params.endTime,
      params.requiredCapacity,
      this.getContext(),
      params.excludeSessionId
    );

    if (params.includeBookerDetails) {
      return result;
    }

    // For lecturers, return occupied state without leaking private cross-department notes
    return {
      availableClassrooms: result.availableClassrooms,
      occupiedClassrooms: result.occupiedClassrooms.map(item => ({
        classroom: item.classroom,
        occupiedBy: {
          id: item.occupiedBy.id,
          day: item.occupiedBy.day,
          startTime: item.occupiedBy.startTime,
          endTime: item.occupiedBy.endTime,
          classroomId: item.occupiedBy.classroomId
        },
        courseCodes: item.courseCodes,
        lecturerName: item.lecturerName
      }))
    };
  }

  public validateReschedule(
    sessionId: string,
    params: { day: DayOfWeek; startTime: string; endTime: string; classroomId: string },
    auth: ActiveAuthSession
  ): { success: boolean; conflictResult?: ConflictCheckResult; error?: string; status?: number } {
    const session = this.data.lectureSessions.find(s => s.id === sessionId);
    if (!session) {
      return { success: false, error: 'Lecture session not found.', status: 404 };
    }
    if (auth.role !== 'ADMIN' && session.primaryLecturerId !== auth.entityId) {
      return { success: false, error: 'Forbidden: You can only reschedule your own assigned classes.', status: 403 };
    }

    const conflictResult = detectConflicts(
      {
        id: session.id,
        day: params.day,
        startTime: params.startTime,
        endTime: params.endTime,
        classroomId: params.classroomId,
        primaryLecturerId: session.primaryLecturerId,
        studentGroupIds: session.studentGroupIds,
        courseIds: session.courseIds,
        isMerged: session.isMerged,
        mergedGroupId: session.mergedGroupId
      },
      this.getContext(),
      session.id
    );

    return { success: true, conflictResult };
  }

  public cancelLectureSession(
    sessionId: string,
    reason: string,
    auth: ActiveAuthSession
  ): { success: boolean; error?: string; status?: number } {
    const idx = this.data.lectureSessions.findIndex(s => s.id === sessionId);
    if (idx === -1) return { success: false, error: 'Lecture session not found.', status: 404 };

    const session = this.data.lectureSessions[idx];
    if (auth.role !== 'ADMIN' && session.primaryLecturerId !== auth.entityId) {
      return {
        success: false,
        error: 'Unauthorized: Lecturers can only cancel their own assigned lecture sessions.',
        status: 403
      };
    }
    if (session.status === 'CANCELLED') {
      return { success: false, error: 'Lecture session is already cancelled.', status: 400 };
    }

    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };
    this.data.lectureSessions[idx] = {
      ...session,
      status: 'CANCELLED',
      cancellationReason: reason,
      cancelledAt: new Date().toISOString(),
      cancelledByUserId: auth.entityId
    };

    const room = this.data.classrooms.find(r => r.id === session.classroomId);
    const courses = this.data.courses.filter(c => session.courseIds.includes(c.id));
    const courseCodes = courses.map(c => c.code);

    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: session.id,
      action: 'CANCELLED',
      timestamp: new Date().toISOString(),
      performedBy: actor,
      details: `Cancelled ${courseCodes.join('/') || 'Lecture'} on ${session.day} ${session.startTime}-${session.endTime} (${room?.name || 'Room'}). Reason: ${reason}`,
      previousState: { status: session.status },
      newState: { status: 'CANCELLED', cancellationReason: reason }
    });

    this.data.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: 'CANCELLATION',
      title: `Lecture Cancelled: ${courseCodes.join(' / ')}`,
      message: `${courseCodes.join(' / ')} scheduled on ${session.day} at ${session.startTime} - ${session.endTime} (${room?.name || 'Classroom'}) has been cancelled.`,
      timestamp: new Date().toISOString(),
      isRead: false,
      relatedSessionId: session.id,
      courseCodes,
      targetDepartmentIds: courses.map(c => c.departmentId),
      targetGroupIds: session.studentGroupIds,
      authorName: actor.name,
      authorRole: actor.role,
      details: {
        originalTime: `${session.day} ${session.startTime} - ${session.endTime}`,
        originalRoom: room?.name || 'Room',
        reason
      }
    });

    this.saveStore();
    return { success: true };
  }

  public rescheduleLectureSession(
    params: {
      sessionId: string;
      newDay: DayOfWeek;
      newStartTime: string;
      newEndTime: string;
      newClassroomId: string;
      reason: string;
    },
    auth: ActiveAuthSession
  ): { success: boolean; conflictResult?: ConflictCheckResult; error?: string; status?: number } {
    const idx = this.data.lectureSessions.findIndex(s => s.id === params.sessionId);
    if (idx === -1) return { success: false, error: 'Lecture session not found.', status: 404 };

    const session = this.data.lectureSessions[idx];
    if (auth.role !== 'ADMIN' && session.primaryLecturerId !== auth.entityId) {
      return {
        success: false,
        error: 'Unauthorized: Lecturers can only reschedule their own assigned lecture sessions.',
        status: 403
      };
    }

    const conflictResult = detectConflicts(
      {
        id: session.id,
        day: params.newDay,
        startTime: params.newStartTime,
        endTime: params.newEndTime,
        classroomId: params.newClassroomId,
        primaryLecturerId: session.primaryLecturerId,
        studentGroupIds: session.studentGroupIds,
        courseIds: session.courseIds,
        isMerged: session.isMerged,
        mergedGroupId: session.mergedGroupId
      },
      this.getContext(),
      session.id
    );

    if (conflictResult.hasConflicts) {
      return {
        success: false,
        conflictResult,
        error: 'Cannot reschedule: Conflicts were detected with the proposed time or classroom.',
        status: 409
      };
    }

    const oldDay = session.originalDay || session.day;
    const oldStartTime = session.originalStartTime || session.startTime;
    const oldEndTime = session.originalEndTime || session.endTime;
    const oldClassroomId = session.originalClassroomId || session.classroomId;

    const oldRoom = this.data.classrooms.find(r => r.id === session.classroomId);
    const newRoom = this.data.classrooms.find(r => r.id === params.newClassroomId);
    const courses = this.data.courses.filter(c => session.courseIds.includes(c.id));
    const courseCodes = courses.map(c => c.code);
    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };

    this.data.lectureSessions[idx] = {
      ...session,
      day: params.newDay,
      startTime: params.newStartTime,
      endTime: params.newEndTime,
      classroomId: params.newClassroomId,
      status: 'RESCHEDULED',
      originalDay: oldDay,
      originalStartTime: oldStartTime,
      originalEndTime: oldEndTime,
      originalClassroomId: oldClassroomId,
      rescheduledReason: params.reason,
      rescheduledAt: new Date().toISOString()
    };

    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: session.id,
      action: 'RESCHEDULED',
      timestamp: new Date().toISOString(),
      performedBy: actor,
      details: `Rescheduled ${courseCodes.join('/')} from ${oldDay} ${oldStartTime}-${oldEndTime} (${oldRoom?.name}) to ${params.newDay} ${params.newStartTime}-${params.newEndTime} (${newRoom?.name}). Reason: ${params.reason}`,
      previousState: {
        day: session.day,
        startTime: session.startTime,
        endTime: session.endTime,
        classroomId: session.classroomId
      },
      newState: {
        day: params.newDay,
        startTime: params.newStartTime,
        endTime: params.newEndTime,
        classroomId: params.newClassroomId
      }
    });

    this.data.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: 'RESCHEDULE',
      title: `Lecture Rescheduled: ${courseCodes.join(' / ')}`,
      message: `${courseCodes.join(' / ')} has been moved to ${params.newDay} at ${params.newStartTime} - ${params.newEndTime} in ${newRoom?.name || 'Classroom'}.`,
      timestamp: new Date().toISOString(),
      isRead: false,
      relatedSessionId: session.id,
      courseCodes,
      targetDepartmentIds: courses.map(c => c.departmentId),
      targetGroupIds: session.studentGroupIds,
      authorName: actor.name,
      authorRole: actor.role,
      details: {
        originalTime: `${oldDay} ${oldStartTime} - ${oldEndTime}`,
        originalRoom: oldRoom?.name || 'Room',
        newTime: `${params.newDay} ${params.newStartTime} - ${params.newEndTime}`,
        newRoom: newRoom?.name || 'Room',
        reason: params.reason
      }
    });

    this.saveStore();
    return { success: true };
  }

  public createLectureSession(
    params: {
      title?: string;
      day: DayOfWeek;
      startTime: string;
      endTime: string;
      classroomId: string;
      primaryLecturerId: string;
      courseIds: string[];
      studentGroupIds: string[];
      isMerged?: boolean;
      mergedTitle?: string;
    },
    auth: ActiveAuthSession
  ): { success: boolean; session?: LectureSession; conflictResult?: ConflictCheckResult; error?: string; status?: number } {
    if (auth.role !== 'ADMIN') {
      return { success: false, error: 'Only administrators can create or merge timetable sessions.', status: 403 };
    }

    const mergedGroupId = params.isMerged
      ? `merged-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
      : undefined;

    const conflictResult = detectConflicts(
      {
        day: params.day,
        startTime: params.startTime,
        endTime: params.endTime,
        classroomId: params.classroomId,
        primaryLecturerId: params.primaryLecturerId,
        studentGroupIds: params.studentGroupIds,
        courseIds: params.courseIds,
        isMerged: params.isMerged,
        mergedGroupId
      },
      this.getContext()
    );

    if (conflictResult.hasConflicts) {
      return {
        success: false,
        conflictResult,
        error: 'Scheduling conflict detected with existing lectures, room capacity, or times.',
        status: 409
      };
    }

    const newSession: LectureSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: params.title || params.mergedTitle,
      day: params.day,
      startTime: params.startTime,
      endTime: params.endTime,
      classroomId: params.classroomId,
      primaryLecturerId: params.primaryLecturerId,
      courseIds: params.courseIds,
      studentGroupIds: params.studentGroupIds,
      status: 'SCHEDULED',
      isMerged: Boolean(params.isMerged),
      mergedGroupId,
      mergedTitle: params.mergedTitle,
      academicYear: '2026/2027',
      semester: 1
    };

    this.data.lectureSessions.push(newSession);

    const courses = this.data.courses.filter(c => params.courseIds.includes(c.id));
    const room = this.data.classrooms.find(r => r.id === params.classroomId);
    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };

    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: newSession.id,
      action: params.isMerged ? 'MERGED' : 'CREATED',
      timestamp: new Date().toISOString(),
      performedBy: actor,
      details: `Scheduled ${courses.map(c => c.code).join('/')} on ${params.day} ${params.startTime}-${params.endTime} in ${room?.name}${params.isMerged ? ' (Merged Class)' : ''}`
    });

    if (params.isMerged) {
      this.data.notifications.unshift({
        id: `notif-${Date.now()}`,
        type: 'MERGED_CLASS',
        title: `Merged Class Scheduled: ${courses.map(c => c.code).join(' / ')}`,
        message: `${params.mergedTitle || 'Combined Lecture'} scheduled on ${params.day} ${params.startTime} - ${params.endTime} in ${room?.name}.`,
        timestamp: new Date().toISOString(),
        isRead: false,
        relatedSessionId: newSession.id,
        courseCodes: courses.map(c => c.code),
        targetDepartmentIds: courses.map(c => c.departmentId),
        targetGroupIds: params.studentGroupIds,
        authorName: actor.name,
        authorRole: actor.role
      });
    }

    this.saveStore();
    return { success: true, session: newSession };
  }

  public addClassroom(classroom: Omit<Classroom, 'id'>): Classroom {
    const id = `room-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newRoom: Classroom = { ...classroom, id };
    this.data.classrooms.push(newRoom);
    this.saveStore();
    return newRoom;
  }

  public updateClassroom(id: string, updates: Partial<Classroom>): boolean {
    const idx = this.data.classrooms.findIndex(r => r.id === id);
    if (idx === -1) return false;
    this.data.classrooms[idx] = { ...this.data.classrooms[idx], ...updates, id };
    this.saveStore();
    return true;
  }

  public deleteClassroom(id: string): { success: boolean; error?: string } {
    const activeUse = this.data.lectureSessions.find(
      s => s.classroomId === id && s.status !== 'CANCELLED'
    );
    if (activeUse) {
      return {
        success: false,
        error: 'Cannot delete classroom: It is currently assigned to an active lecture session.'
      };
    }
    this.data.classrooms = this.data.classrooms.filter(r => r.id !== id);
    this.saveStore();
    return { success: true };
  }

  public markNotificationAsRead(id: string, auth: ActiveAuthSession) {
    const notif = this.data.notifications.find(n => n.id === id);
    if (!notif) return;
    if (auth.role === 'STUDENT' && notif.targetGroupIds.length > 0 && !notif.targetGroupIds.includes(auth.entityId)) {
      return;
    }
    notif.isRead = true;
    this.saveStore();
  }

  public markAllNotificationsAsRead(auth: ActiveAuthSession) {
    for (const notif of this.data.notifications) {
      if (auth.role === 'STUDENT' && notif.targetGroupIds.length > 0 && !notif.targetGroupIds.includes(auth.entityId)) {
        continue;
      }
      notif.isRead = true;
    }
    this.saveStore();
  }

  public commitImportedCsv(
    csvText: string,
    mappingOverride: CsvColumnMapping | undefined,
    replaceExisting: boolean,
    auth: ActiveAuthSession
  ): { success: boolean; importedCount?: number; error?: string } {
    const { headers, rows } = parseCsvText(csvText);
    if (headers.length === 0 || rows.length === 0) {
      return { success: false, error: 'The CSV payload contains no data rows.' };
    }
    const mapping = mappingOverride || autoDetectColumnMapping(headers);
    const context = this.getContext();
    const validationItems = validateCsvRows(rows, mapping, context);
    const conversion = convertCsvToSessions(validationItems, context, {
      freshCatalog: replaceExisting
    });

    if (conversion.sessions.length === 0) {
      return { success: false, error: 'No valid rows could be imported from this CSV.' };
    }

    const upsertById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
      const map = new Map(existing.map(item => [item.id, item]));
      incoming.forEach(item => {
        if (!map.has(item.id)) map.set(item.id, item);
      });
      return Array.from(map.values());
    };

    if (replaceExisting) {
      this.data.departments = conversion.createdDepartments.length > 0 ? upsertById([], conversion.createdDepartments) : this.data.departments;
      this.data.studentGroups = conversion.createdStudentGroups.length > 0 ? upsertById([], conversion.createdStudentGroups) : this.data.studentGroups;
      this.data.lecturers = conversion.createdLecturers.length > 0 ? upsertById([], conversion.createdLecturers) : this.data.lecturers;
      this.data.courses = conversion.createdCourses.length > 0 ? upsertById([], conversion.createdCourses) : this.data.courses;
      this.data.classrooms = conversion.createdClassrooms.length > 0 ? upsertById([], conversion.createdClassrooms) : this.data.classrooms;
      this.data.lectureSessions = upsertById([], conversion.sessions);
      this.data.notifications = [];
    } else {
      this.data.departments = upsertById(this.data.departments, conversion.createdDepartments);
      this.data.studentGroups = upsertById(this.data.studentGroups, conversion.createdStudentGroups);
      this.data.lecturers = upsertById(this.data.lecturers, conversion.createdLecturers);
      this.data.courses = upsertById(this.data.courses, conversion.createdCourses);
      this.data.classrooms = upsertById(this.data.classrooms, conversion.createdClassrooms);
      this.data.lectureSessions = upsertById(this.data.lectureSessions, conversion.sessions);
    }

    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: 'batch-import',
      action: 'IMPORT',
      timestamp: new Date().toISOString(),
      performedBy: { id: auth.entityId, name: auth.displayName, role: auth.role },
      details: `${replaceExisting ? 'Replaced dataset with' : 'Imported'} ${conversion.sessions.length} lecture sessions (${conversion.createdCourses.length} courses, ${conversion.createdClassrooms.length} classrooms, ${conversion.createdStudentGroups.length} student groups) from CSV.`
    });

    this.auth.syncEntities(this.data.studentGroups, this.data.lecturers, replaceExisting);
    this.saveStore();

    return { success: true, importedCount: conversion.sessions.length };
  }

  public importOfficialDraft4(auth: ActiveAuthSession) {
    const draft4Path = resolveDraft4CsvPath();
    if (!draft4Path) {
      return { success: false, error: 'Official Draft 4 CSV file was not found on the server.' };
    }
    const csvText = fs.readFileSync(draft4Path, 'utf8');
    return this.commitImportedCsv(csvText, undefined, true, auth);
  }

  public resetToSampleData() {
    this.data = createInitialDataset();
    this.auth.syncEntities(this.data.studentGroups, this.data.lecturers, true);
    this.saveStore();
  }
}
