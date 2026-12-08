/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MapPin, Users, UserCheck, Edit3, XCircle, ArrowRight, AlertTriangle } from 'lucide-react';
import { Classroom, Course, LectureSession, Lecturer, StudentGroup, UserRole } from '../../types';
import { StatusBadge } from '../common/Badge';

export interface EntityLookupMaps {
  classroomsById: Map<string, Classroom>;
  coursesById: Map<string, Course>;
  lecturersById: Map<string, Lecturer>;
  groupsById: Map<string, StudentGroup>;
}

interface TimetableCardProps {
  session: LectureSession;
  lookups: EntityLookupMaps;
  currentRole: UserRole;
  currentUserId?: string;
  onCancel?: (session: LectureSession) => void;
  onReschedule?: (session: LectureSession) => void;
  compact?: boolean;
}

export const TimetableCard: React.FC<TimetableCardProps> = React.memo(({
  session,
  lookups,
  currentRole,
  currentUserId,
  onCancel,
  onReschedule,
  compact = false
}) => {
  const classroom = lookups.classroomsById.get(session.classroomId);
  const oldClassroom = session.originalClassroomId
    ? lookups.classroomsById.get(session.originalClassroomId)
    : undefined;
  const primaryLecturer = lookups.lecturersById.get(session.primaryLecturerId);

  const sessionCourses: Course[] = [];
  for (const cid of session.courseIds) {
    const c = lookups.coursesById.get(cid);
    if (c) sessionCourses.push(c);
  }

  const groups: StudentGroup[] = [];
  let totalStudents = 0;
  for (const gid of session.studentGroupIds) {
    const g = lookups.groupsById.get(gid);
    if (g) {
      groups.push(g);
      totalStudents += g.population || 0;
    }
  }

  const canManage =
    currentRole === 'ADMIN' ||
    (currentRole === 'LECTURER' && session.primaryLecturerId === currentUserId);

  const isCancelled = session.status === 'CANCELLED';
  const isRescheduled = session.status === 'RESCHEDULED';
  const isMerged = currentRole !== 'STUDENT' && session.isMerged;

  const surfaceClass = isCancelled
    ? 'bg-rose-50/35 border-rose-200/90 text-slate-900'
    : isRescheduled
    ? 'bg-amber-50/35 border-amber-200/90 text-slate-900'
    : isMerged
    ? 'bg-slate-50/70 border-indigo-200/80 text-slate-900'
    : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300';

  return (
    <div
      className={`rounded-xl border transition-colors flex flex-col justify-between ${surfaceClass} ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div>
        {/* Time & Status Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
            {session.startTime}–{session.endTime}
          </span>
          <div className="flex items-center gap-1">
            {isCancelled && <StatusBadge status="CANCELLED" size="sm" />}
            {isRescheduled && <StatusBadge status="RESCHEDULED" size="sm" />}
            {isMerged && <StatusBadge status="MERGED" size="sm" />}
          </div>
        </div>

        {/* Course Codes & Title */}
        <div className="mt-1.5">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span
              className={`font-bold tracking-tight ${compact ? 'text-sm' : 'text-base'} ${
                isCancelled ? 'line-through text-rose-800' : 'text-slate-900'
              }`}
            >
              {sessionCourses.map(c => c.code).join(' / ') || 'LECTURE'}
            </span>
          </div>
          <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
            {session.title || sessionCourses.map(c => c.title).join(' / ') || 'Scheduled Lecture'}
          </p>
        </div>

        {/* Rescheduled Details */}
        {isRescheduled && (
          <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 space-y-0.5">
            <div className="flex items-center gap-1 font-medium">
              <ArrowRight className="w-3 h-3 text-amber-700 shrink-0" />
              <span className="tabular-nums">
                Moved from {session.originalDay} {session.originalStartTime}–{session.originalEndTime}
                {oldClassroom ? ` (${oldClassroom.name})` : ''}
              </span>
            </div>
            {session.rescheduledReason && (
              <p className="text-amber-800 pl-4 line-clamp-2">{session.rescheduledReason}</p>
            )}
          </div>
        )}

        {/* Cancellation Details */}
        {isCancelled && session.cancellationReason && (
          <div className="mt-2 p-2 rounded-lg bg-rose-50 border border-rose-200/80 text-[11px] text-rose-900 space-y-0.5">
            <div className="flex items-center gap-1 font-medium">
              <AlertTriangle className="w-3 h-3 text-rose-700 shrink-0" />
              <span>Cancelled</span>
            </div>
            <p className="text-rose-800 pl-4 line-clamp-2">{session.cancellationReason}</p>
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1 text-xs text-slate-600">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 font-medium text-slate-800">
            <MapPin className="w-3.5 h-3.5 text-[#0F3D2E] shrink-0" />
            <span className="truncate">{classroom ? classroom.name : 'TBA'}</span>
          </div>
          {classroom && (
            <span
              className={`text-[11px] font-mono tabular-nums shrink-0 ${
                classroom.capacity < totalStudents ? 'text-rose-700 font-semibold' : 'text-slate-400'
              }`}
              title={`Capacity ${classroom.capacity} • Enrolled ${totalStudents}`}
            >
              {classroom.capacity} cap
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-slate-600">
          <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate text-[11px]">
            {primaryLecturer ? `${primaryLecturer.title} ${primaryLecturer.fullName}`.trim() : 'Staff'}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1 truncate">
            <Users className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{groups.map(g => g.code).join(' + ')}</span>
          </div>
          <span className="tabular-nums font-medium text-slate-700 shrink-0">{totalStudents}</span>
        </div>
      </div>

      {/* Lecturer / Admin Controls */}
      {canManage && !isCancelled && (
        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onReschedule && onReschedule(session)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-200 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            <span>Reschedule</span>
          </button>

          <button
            type="button"
            onClick={() => onCancel && onCancel(session)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white text-rose-700 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <XCircle className="w-3 h-3" />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </div>
  );
});

TimetableCard.displayName = 'TimetableCard';
