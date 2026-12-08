/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Authenticated Client Store
 * Keeps bearer session tokens strictly in JS memory (never localStorage/sessionStorage),
 * receives server-scoped schedule data per authenticated Session ID,
 * and sends conflict-validated mutations to the Express API.
 */

import { useEffect, useState } from 'react';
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
} from '../types';
import { SchedulingContext } from '../services/schedulingEngine';

export interface AppStoreData {
  departments: Department[];
  studentGroups: StudentGroup[];
  courses: Course[];
  lecturers: Lecturer[];
  classrooms: Classroom[];
  lectureSessions: LectureSession[];
  notifications: NotificationItem[];
  auditHistory: SchedulingHistoryRecord[];
}

export interface AuthUser {
  role: UserRole;
  entityId: string;
  displayName: string;
  departmentId?: string;
  sessionIdHint?: string;
}

export interface SessionIdRecord {
  entityId: string;
  role: 'STUDENT' | 'LECTURER';
  code: string;
  departmentId: string;
  sessionId: string;
  createdAt: string;
  rotatedAt?: string;
}

export interface ClassroomAvailabilityResponse {
  availableClassrooms: Array<{
    classroom: Classroom;
    fitsCapacity: boolean;
    excessSeats: number;
  }>;
  occupiedClassrooms: Array<{
    classroom: Classroom;
    occupiedBy: {
      id?: string;
      day: DayOfWeek;
      startTime: string;
      endTime: string;
      classroomId: string;
    };
    courseCodes: string[];
    lecturerName: string;
  }>;
}

const EMPTY_DATA: AppStoreData = {
  departments: [],
  studentGroups: [],
  courses: [],
  lecturers: [],
  classrooms: [],
  lectureSessions: [],
  notifications: [],
  auditHistory: []
};

class KNUSTClientStore {
  private token: string | null = null;
  private user: AuthUser | null = null;
  private data: AppStoreData = EMPTY_DATA;
  private adminConfigured: boolean | null = null;
  private isLoading = false;
  private listeners = new Set<() => void>();

  private notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot() {
    return {
      user: this.user,
      isAuthenticated: Boolean(this.token && this.user),
      adminConfigured: this.adminConfigured,
      isLoading: this.isLoading,
      data: this.data
    };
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

  private async apiFetch<T>(url: string, options: RequestInit = {}): Promise<{ ok: boolean; status: number; body: T }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined)
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const res = await fetch(url, { ...options, headers });
    let body: T;
    try {
      body = (await res.json()) as T;
    } catch {
      body = {} as T;
    }

    if (res.status === 401 && this.token) {
      this.token = null;
      this.user = null;
      this.data = EMPTY_DATA;
      this.notify();
    }

    return { ok: res.ok, status: res.status, body };
  }

  public async fetchAuthStatus(): Promise<boolean> {
    const res = await this.apiFetch<{ adminConfigured: boolean }>('/api/auth/status');
    if (res.ok) {
      this.adminConfigured = res.body.adminConfigured;
      this.notify();
      return res.body.adminConfigured;
    }
    return true;
  }

  public async claimAdminPasscode(passcode: string): Promise<{ success: boolean; error?: string }> {
    this.isLoading = true;
    this.notify();
    const res = await this.apiFetch<{ token?: string; user?: AuthUser; error?: string }>('/api/auth/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode })
    });
    if (!res.ok || !res.body.token || !res.body.user) {
      this.isLoading = false;
      if (res.body.error && res.body.error.toLowerCase().includes('already configured')) {
        this.adminConfigured = true;
      }
      this.notify();
      return { success: false, error: res.body.error || 'Failed to configure administrator passcode.' };
    }
    this.token = res.body.token;
    this.user = res.body.user;
    this.adminConfigured = true;
    await this.refreshBootstrap();
    this.isLoading = false;
    this.notify();
    return { success: true };
  }

  public async loginWithAdminPasscode(passcode: string): Promise<{ success: boolean; needsSetup?: boolean; error?: string }> {
    this.isLoading = true;
    this.notify();
    const res = await this.apiFetch<{ token?: string; user?: AuthUser; needsSetup?: boolean; error?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mode: 'ADMIN', passcode })
    });
    if (!res.ok || !res.body.token || !res.body.user) {
      this.isLoading = false;
      if (res.body.needsSetup) {
        this.adminConfigured = false;
      }
      this.notify();
      return {
        success: false,
        needsSetup: res.body.needsSetup,
        error: res.body.error || 'Invalid administrator passcode.'
      };
    }
    this.token = res.body.token;
    this.user = res.body.user;
    await this.refreshBootstrap();
    this.isLoading = false;
    this.notify();
    return { success: true };
  }

  public async loginWithSessionId(
    sessionId: string,
    mode: 'STUDENT' | 'LECTURER' | 'SESSION_ID' = 'SESSION_ID'
  ): Promise<{ success: boolean; error?: string }> {
    this.isLoading = true;
    this.notify();
    const res = await this.apiFetch<{ token?: string; user?: AuthUser; error?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mode, sessionId })
    });
    if (!res.ok || !res.body.token || !res.body.user) {
      this.isLoading = false;
      this.notify();
      return { success: false, error: res.body.error || 'Invalid Session ID.' };
    }
    this.token = res.body.token;
    this.user = res.body.user;
    await this.refreshBootstrap();
    this.isLoading = false;
    this.notify();
    return { success: true };
  }

  public async logout(): Promise<void> {
    if (this.token) {
      await this.apiFetch('/api/auth/logout', { method: 'POST' });
    }
    this.token = null;
    this.user = null;
    this.data = EMPTY_DATA;
    this.notify();
  }

  public async refreshBootstrap(): Promise<boolean> {
    if (!this.token) return false;
    const res = await this.apiFetch<{ user?: AuthUser; data?: AppStoreData }>('/api/bootstrap');
    if (res.ok && res.body.data) {
      this.data = res.body.data;
      if (res.body.user) this.user = res.body.user;
      this.notify();
      return true;
    }
    return false;
  }

  // --- LECTURER / ADMIN ROOM AVAILABILITY & CONFLICT PREVIEW ---

  public async checkClassroomAvailability(params: {
    day: DayOfWeek;
    startTime: string;
    endTime: string;
    requiredCapacity: number;
    excludeSessionId?: string;
  }): Promise<{ success: boolean; result?: ClassroomAvailabilityResponse; error?: string }> {
    const res = await this.apiFetch<ClassroomAvailabilityResponse & { error?: string }>('/api/availability/classrooms', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    if (!res.ok) {
      return { success: false, error: res.body.error || 'Failed to check classroom availability.' };
    }
    return { success: true, result: res.body };
  }

  public async validateRescheduleSlot(
    sessionId: string,
    params: { day: DayOfWeek; startTime: string; endTime: string; classroomId: string }
  ): Promise<{ success: boolean; conflictResult?: ConflictCheckResult; error?: string }> {
    const res = await this.apiFetch<ConflictCheckResult & { error?: string }>(
      `/api/sessions/${encodeURIComponent(sessionId)}/validate-reschedule`,
      {
        method: 'POST',
        body: JSON.stringify(params)
      }
    );
    if (!res.ok) {
      return { success: false, error: res.body.error || 'Conflict check failed.' };
    }
    return { success: true, conflictResult: res.body };
  }

  // --- SESSION MUTATIONS ---

  public async cancelLectureSession(
    sessionId: string,
    reason: string
  ): Promise<{ success: boolean; error?: string }> {
    const res = await this.apiFetch<{ success?: boolean; data?: AppStoreData; error?: string }>(
      `/api/sessions/${encodeURIComponent(sessionId)}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason })
      }
    );
    if (!res.ok) {
      return { success: false, error: res.body.error || 'Failed to cancel lecture session.' };
    }
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  public async rescheduleLectureSession(params: {
    sessionId: string;
    newDay: DayOfWeek;
    newStartTime: string;
    newEndTime: string;
    newClassroomId: string;
    reason: string;
  }): Promise<{ success: boolean; conflictResult?: ConflictCheckResult; error?: string }> {
    const res = await this.apiFetch<{
      success?: boolean;
      data?: AppStoreData;
      conflictResult?: ConflictCheckResult;
      error?: string;
    }>(`/api/sessions/${encodeURIComponent(params.sessionId)}/reschedule`, {
      method: 'POST',
      body: JSON.stringify({
        newDay: params.newDay,
        newStartTime: params.newStartTime,
        newEndTime: params.newEndTime,
        newClassroomId: params.newClassroomId,
        reason: params.reason
      })
    });
    if (!res.ok) {
      return {
        success: false,
        conflictResult: res.body.conflictResult,
        error: res.body.error || 'Failed to reschedule lecture.'
      };
    }
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  public async createLectureSession(params: {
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
  }): Promise<{ success: boolean; session?: LectureSession; conflictResult?: ConflictCheckResult; error?: string }> {
    const res = await this.apiFetch<{
      success?: boolean;
      session?: LectureSession;
      data?: AppStoreData;
      conflictResult?: ConflictCheckResult;
      error?: string;
    }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    if (!res.ok) {
      return {
        success: false,
        conflictResult: res.body.conflictResult,
        error: res.body.error || 'Failed to create lecture session.'
      };
    }
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true, session: res.body.session };
  }

  // --- CLASSROOMS (ADMIN) ---

  public async addClassroom(classroom: Omit<Classroom, 'id'>): Promise<{ success: boolean; error?: string }> {
    const res = await this.apiFetch<{ success?: boolean; data?: AppStoreData; error?: string }>('/api/classrooms', {
      method: 'POST',
      body: JSON.stringify(classroom)
    });
    if (!res.ok) return { success: false, error: res.body.error || 'Failed to add classroom.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  public async updateClassroom(id: string, updates: Partial<Classroom>): Promise<{ success: boolean; error?: string }> {
    const res = await this.apiFetch<{ success?: boolean; data?: AppStoreData; error?: string }>(
      `/api/classrooms/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates)
      }
    );
    if (!res.ok) return { success: false, error: res.body.error || 'Failed to update classroom.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  public async deleteClassroom(id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.apiFetch<{ success?: boolean; data?: AppStoreData; error?: string }>(
      `/api/classrooms/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) return { success: false, error: res.body.error || 'Failed to delete classroom.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  // --- NOTIFICATIONS ---

  public async markNotificationAsRead(id: string) {
    const res = await this.apiFetch<{ data?: AppStoreData }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST'
    });
    if (res.ok && res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
  }

  public async markAllNotificationsAsRead() {
    const res = await this.apiFetch<{ data?: AppStoreData }>('/api/notifications/read-all', {
      method: 'POST'
    });
    if (res.ok && res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
  }

  // --- ADMIN CSV IMPORT, RESET & SESSION ID DIRECTORY ---

  public async commitCsvImport(params: {
    csvText: string;
    mapping?: CsvColumnMapping;
    replaceExisting: boolean;
  }): Promise<{ success: boolean; importedCount?: number; error?: string }> {
    const res = await this.apiFetch<{
      success?: boolean;
      importedCount?: number;
      data?: AppStoreData;
      error?: string;
    }>('/api/import/csv', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    if (!res.ok) return { success: false, error: res.body.error || 'CSV import failed.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true, importedCount: res.body.importedCount };
  }

  public async importOfficialDraft4(): Promise<{ success: boolean; importedCount?: number; error?: string }> {
    const res = await this.apiFetch<{
      success?: boolean;
      importedCount?: number;
      data?: AppStoreData;
      error?: string;
    }>('/api/import/draft4', { method: 'POST' });
    if (!res.ok) return { success: false, error: res.body.error || 'Draft 4 import failed.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true, importedCount: res.body.importedCount };
  }

  public async resetToSampleData(): Promise<{ success: boolean; error?: string }> {
    const res = await this.apiFetch<{ success?: boolean; data?: AppStoreData; error?: string }>('/api/reset', {
      method: 'POST'
    });
    if (!res.ok) return { success: false, error: res.body.error || 'Reset failed.' };
    if (res.body.data) {
      this.data = res.body.data;
      this.notify();
    }
    return { success: true };
  }

  public async fetchAdminSessionIds(): Promise<{
    success: boolean;
    students?: SessionIdRecord[];
    lecturers?: SessionIdRecord[];
    error?: string;
  }> {
    const res = await this.apiFetch<{
      students?: SessionIdRecord[];
      lecturers?: SessionIdRecord[];
      error?: string;
    }>('/api/admin/session-ids');
    if (!res.ok) return { success: false, error: res.body.error || 'Failed to fetch Session IDs.' };
    return {
      success: true,
      students: res.body.students || [],
      lecturers: res.body.lecturers || []
    };
  }

  public async rotateSessionId(
    role: 'STUDENT' | 'LECTURER',
    entityId: string
  ): Promise<{ success: boolean; record?: SessionIdRecord; error?: string }> {
    const res = await this.apiFetch<{
      success?: boolean;
      record?: SessionIdRecord;
      error?: string;
    }>('/api/admin/session-ids/rotate', {
      method: 'POST',
      body: JSON.stringify({ role, entityId })
    });
    if (!res.ok) return { success: false, error: res.body.error || 'Failed to rotate Session ID.' };
    return { success: true, record: res.body.record };
  }
}

export const knustStore = new KNUSTClientStore();

export function useKNUSTStore() {
  const [snap, setSnap] = useState(() => knustStore.getSnapshot());

  useEffect(() => {
    const unsubscribe = knustStore.subscribe(() => {
      setSnap(knustStore.getSnapshot());
    });
    return unsubscribe;
  }, []);

  return {
    ...snap.data,
    user: snap.user,
    isAuthenticated: snap.isAuthenticated,
    adminConfigured: snap.adminConfigured,
    isLoading: snap.isLoading,
    context: knustStore.getContext(),
    fetchAuthStatus: knustStore.fetchAuthStatus.bind(knustStore),
    claimAdminPasscode: knustStore.claimAdminPasscode.bind(knustStore),
    loginWithAdminPasscode: knustStore.loginWithAdminPasscode.bind(knustStore),
    loginWithSessionId: knustStore.loginWithSessionId.bind(knustStore),
    logout: knustStore.logout.bind(knustStore),
    refreshBootstrap: knustStore.refreshBootstrap.bind(knustStore),
    checkClassroomAvailability: knustStore.checkClassroomAvailability.bind(knustStore),
    validateRescheduleSlot: knustStore.validateRescheduleSlot.bind(knustStore),
    cancelLectureSession: knustStore.cancelLectureSession.bind(knustStore),
    rescheduleLectureSession: knustStore.rescheduleLectureSession.bind(knustStore),
    createLectureSession: knustStore.createLectureSession.bind(knustStore),
    addClassroom: knustStore.addClassroom.bind(knustStore),
    updateClassroom: knustStore.updateClassroom.bind(knustStore),
    deleteClassroom: knustStore.deleteClassroom.bind(knustStore),
    markNotificationAsRead: knustStore.markNotificationAsRead.bind(knustStore),
    markAllNotificationsAsRead: knustStore.markAllNotificationsAsRead.bind(knustStore),
    commitCsvImport: knustStore.commitCsvImport.bind(knustStore),
    importOfficialDraft4: knustStore.importOfficialDraft4.bind(knustStore),
    resetToSampleData: knustStore.resetToSampleData.bind(knustStore),
    fetchAdminSessionIds: knustStore.fetchAdminSessionIds.bind(knustStore),
    rotateSessionId: knustStore.rotateSessionId.bind(knustStore)
  };
}
