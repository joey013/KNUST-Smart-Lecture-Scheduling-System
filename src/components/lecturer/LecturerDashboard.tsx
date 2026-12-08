/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Edit3,
  XCircle,
  History,
  Building
} from 'lucide-react';
import { LectureSession } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { WeeklyTimetable } from '../timetable/WeeklyTimetable';
import { CancelModal } from './CancelModal';
import { RescheduleModal } from './RescheduleModal';
import { ClassroomSearchModal } from '../student/ClassroomSearchModal';
import { StatusBadge } from '../common/Badge';

interface LecturerDashboardProps {
  selectedLecturerId: string;
}

export const LecturerDashboard: React.FC<LecturerDashboardProps> = ({
  selectedLecturerId
}) => {
  const { user, lecturers, departments, courses, classrooms, studentGroups, lectureSessions, auditHistory } = useKNUSTStore();

  const [activeTab, setActiveTab] = useState<'WEEKLY' | 'UPCOMING' | 'HISTORY'>('WEEKLY');
  const [selectedSessionForCancel, setSelectedSessionForCancel] = useState<LectureSession | null>(null);
  const [selectedSessionForReschedule, setSelectedSessionForReschedule] = useState<LectureSession | null>(null);
  const [isRoomFinderOpen, setIsRoomFinderOpen] = useState(false);

  const currentLecturer =
    lecturers.find(l => l.id === selectedLecturerId) ||
    lecturers[0] ||
    (user
      ? {
          id: user.entityId,
          title: '',
          fullName: user.displayName,
          email: '',
          departmentId: user.departmentId || ''
        }
      : undefined);
  const currentDept = currentLecturer ? departments.find(d => d.id === currentLecturer.departmentId) : undefined;

  const roomMap = useMemo(() => new Map(classrooms.map(r => [r.id, r])), [classrooms]);
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const groupMap = useMemo(() => new Map(studentGroups.map(g => [g.id, g])), [studentGroups]);

  // Sessions returned by server are strictly scoped to this lecturer
  const lecturerSessions = useMemo(() => {
    if (!currentLecturer) return [];
    return lectureSessions.filter(
      s => s.primaryLecturerId === currentLecturer.id || s.secondaryLecturerIds?.includes(currentLecturer.id)
    );
  }, [lectureSessions, currentLecturer]);

  const activeSessions = useMemo(() => lecturerSessions.filter(s => s.status !== 'CANCELLED'), [lecturerSessions]);
  const cancelledSessions = useMemo(() => lecturerSessions.filter(s => s.status === 'CANCELLED'), [lecturerSessions]);
  const rescheduledSessions = useMemo(() => lecturerSessions.filter(s => s.status === 'RESCHEDULED'), [lecturerSessions]);

  if (!currentLecturer) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading your teaching schedule...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calm Lecturer Profile Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F3D2E]">
              {currentDept?.name || 'College of Engineering'}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {currentLecturer.title} {currentLecturer.fullName}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {currentLecturer.email} • {currentLecturer.officeLocation || 'KNUST Faculty Offices'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsRoomFinderOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F3D2E] hover:bg-[#134E3A] text-white transition-colors cursor-pointer self-start md:self-auto"
          >
            <Building className="w-3.5 h-3.5" />
            <span>Check Hall Availability</span>
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Assigned Lectures</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{activeSessions.length}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Merged Cohorts</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">
              {lecturerSessions.filter(s => s.isMerged).length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Cancellations</span>
            <span className="text-xl font-bold text-rose-700 tabular-nums">{cancelledSessions.length}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Rescheduled</span>
            <span className="text-xl font-bold text-amber-700 tabular-nums">{rescheduledSessions.length}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex items-center gap-1 overflow-x-auto pb-px">
          <button
            type="button"
            onClick={() => setActiveTab('WEEKLY')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'WEEKLY'
                ? 'border-[#0F3D2E] text-[#0F3D2E]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>My Teaching Timetable</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('UPCOMING')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'UPCOMING'
                ? 'border-[#0F3D2E] text-[#0F3D2E]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Active Lectures ({activeSessions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'border-[#0F3D2E] text-[#0F3D2E]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Change History</span>
          </button>
        </nav>
      </div>

      {activeTab === 'WEEKLY' && (
        <WeeklyTimetable
          sessions={lecturerSessions}
          currentRole="LECTURER"
          currentUserId={currentLecturer.id}
          onCancel={(s) => setSelectedSessionForCancel(s)}
          onReschedule={(s) => setSelectedSessionForReschedule(s)}
          title={`Teaching Timetable: ${currentLecturer.title} ${currentLecturer.fullName}`}
          subtitle="Manage your assigned classes. Rescheduled slots are conflict-checked against campus halls."
        />
      )}

      {activeTab === 'UPCOMING' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeSessions.map(session => {
            const room = roomMap.get(session.classroomId);
            const codes = session.courseIds.map(id => courseMap.get(id)?.code).filter(Boolean).join(' / ');
            const titleText =
              session.title || session.courseIds.map(id => courseMap.get(id)?.title).filter(Boolean).join(' / ');
            const groups = session.studentGroupIds
              .map(id => groupMap.get(id))
              .filter((g): g is NonNullable<typeof g> => Boolean(g));
            const totalStudents = groups.reduce((acc, g) => acc + g.population, 0);

            return (
              <div
                key={session.id}
                className="p-4 bg-white rounded-xl border border-slate-200 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{codes}</span>
                    <div className="flex items-center gap-1.5">
                      {session.status !== 'SCHEDULED' && <StatusBadge status={session.status} size="sm" />}
                      {session.isMerged && <StatusBadge status="MERGED" size="sm" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{titleText}</p>

                  <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="flex items-center gap-1 font-mono font-medium tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {session.day} {session.startTime}–{session.endTime}
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-slate-900">
                        <MapPin className="w-3.5 h-3.5 text-[#0F3D2E]" />
                        {room?.name || 'TBA'} ({room?.capacity || 0})
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-400" />
                        {groups.map(g => g.code).join(' + ')}
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums">{totalStudents} students</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSelectedSessionForReschedule(session)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-200 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Reschedule</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSessionForCancel(session)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-rose-700 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'HISTORY' && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900">Your Lecture Change Log</h4>
          {auditHistory.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
              No cancellations or reschedules recorded.
            </div>
          ) : (
            <div className="space-y-2">
              {auditHistory.map(entry => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-semibold text-slate-900 block">{entry.details}</span>
                    <span className="text-[11px] text-slate-500 mt-0.5 inline-block">{entry.action}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                    {new Date(entry.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <CancelModal
        isOpen={Boolean(selectedSessionForCancel)}
        onClose={() => setSelectedSessionForCancel(null)}
        session={selectedSessionForCancel}
      />

      <RescheduleModal
        isOpen={Boolean(selectedSessionForReschedule)}
        onClose={() => setSelectedSessionForReschedule(null)}
        session={selectedSessionForReschedule}
      />

      <ClassroomSearchModal
        isOpen={isRoomFinderOpen}
        onClose={() => setIsRoomFinderOpen(false)}
      />
    </div>
  );
};
