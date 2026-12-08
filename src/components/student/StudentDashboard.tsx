/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Coffee,
  AlertTriangle,
  ArrowRight,
  History,
  CheckCircle2,
  Bell
} from 'lucide-react';
import { DayOfWeek } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { WeeklyTimetable } from '../timetable/WeeklyTimetable';
import { FreePeriodsView } from '../timetable/FreePeriodsView';
import { StatusBadge } from '../common/Badge';

interface StudentDashboardProps {
  selectedGroupId: string;
  onOpenNotifications: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  selectedGroupId,
  onOpenNotifications
}) => {
  const { studentGroups, departments, courses, classrooms, lecturers, lectureSessions, notifications, auditHistory } = useKNUSTStore();

  const [activeTab, setActiveTab] = useState<'WEEKLY' | 'FREE_PERIODS' | 'CANCELLED' | 'RESCHEDULED' | 'HISTORY'>('WEEKLY');

  const currentGroup = studentGroups.find(g => g.id === selectedGroupId) || studentGroups[0];
  const currentDept = currentGroup ? departments.find(d => d.id === currentGroup.departmentId) : undefined;

  const roomMap = useMemo(() => new Map(classrooms.map(r => [r.id, r])), [classrooms]);
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const lecturerMap = useMemo(() => new Map(lecturers.map(l => [l.id, l])), [lecturers]);

  // Sessions returned by server are already scoped strictly to this cohort
  const groupSessions = useMemo(() => {
    if (!currentGroup) return [];
    return lectureSessions.filter(s => s.studentGroupIds.includes(currentGroup.id));
  }, [lectureSessions, currentGroup]);

  const todayDayName: DayOfWeek = useMemo(() => {
    const names: DayOfWeek[] = ['Monday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const idx = new Date().getDay();
    return names[idx] || 'Monday';
  }, []);

  const todaysSessions = useMemo(
    () =>
      groupSessions
        .filter(s => s.day === todayDayName)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [groupSessions, todayDayName]
  );

  const cancelledSessions = useMemo(() => groupSessions.filter(s => s.status === 'CANCELLED'), [groupSessions]);
  const rescheduledSessions = useMemo(() => groupSessions.filter(s => s.status === 'RESCHEDULED'), [groupSessions]);
  const activeCourseCount = useMemo(() => {
    const ids = new Set<string>();
    for (const s of groupSessions) {
      if (s.status !== 'CANCELLED') {
        s.courseIds.forEach(cid => ids.add(cid));
      }
    }
    return ids.size;
  }, [groupSessions]);
  const unreadAlerts = useMemo(() => notifications.filter(n => !n.isRead).length, [notifications]);

  if (!currentGroup) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading your cohort schedule...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calm Architectural Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F3D2E]">
              {currentDept?.name || 'College of Engineering'} • {currentGroup.name}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Student Timetable & Class Hub
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              View your cohort schedule, free study periods, and live cancellation or room change updates.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F3D2E] hover:bg-[#134E3A] text-white transition-colors cursor-pointer self-start md:self-auto"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Class Alerts</span>
            {unreadAlerts > 0 && (
              <span className="bg-white/20 text-white px-1.5 py-0.2 rounded font-mono text-[11px] tabular-nums">
                {unreadAlerts}
              </span>
            )}
          </button>
        </div>

        {/* Clean KPI Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Weekly Lectures</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">
              {groupSessions.filter(s => s.status !== 'CANCELLED').length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Active Courses</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{activeCourseCount}</span>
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

      {/* Today's Agenda */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#0F3D2E]" />
            <h3 className="font-bold text-slate-900 text-sm">
              Today&apos;s Classes ({todayDayName})
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {todaysSessions.length} scheduled
          </span>
        </div>

        {todaysSessions.length === 0 ? (
          <div className="p-4 bg-slate-50 rounded-lg text-center text-slate-500 text-xs">
            No classes scheduled for {todayDayName}. Review the Free Periods tab for open study hours.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {todaysSessions.map(session => {
              const room = roomMap.get(session.classroomId);
              const codes = session.courseIds
                .map(id => courseMap.get(id)?.code)
                .filter(Boolean)
                .join(' / ');
              const titleText =
                session.title ||
                session.courseIds
                  .map(id => courseMap.get(id)?.title)
                  .filter(Boolean)
                  .join(' / ');

              return (
                <div
                  key={session.id}
                  className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                    session.status === 'CANCELLED'
                      ? 'bg-rose-50/40 border-rose-200'
                      : session.status === 'RESCHEDULED'
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm">{codes}</span>
                      {session.status !== 'SCHEDULED' && <StatusBadge status={session.status} size="sm" />}
                    </div>
                    <p className="text-slate-600 truncate mt-0.5">{titleText}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-slate-600">
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {session.startTime}–{session.endTime}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-[#0F3D2E]" />
                      {room?.name || 'TBA'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex items-center gap-1 overflow-x-auto pb-px">
          {(
            [
              { id: 'WEEKLY', label: 'Weekly Timetable', icon: Calendar },
              { id: 'FREE_PERIODS', label: 'Free Periods', icon: Coffee },
              { id: 'CANCELLED', label: `Cancelled (${cancelledSessions.length})`, icon: AlertTriangle },
              { id: 'RESCHEDULED', label: `Rescheduled (${rescheduledSessions.length})`, icon: Clock },
              { id: 'HISTORY', label: 'History', icon: History }
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F3D2E] text-[#0F3D2E]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'WEEKLY' && (
        <WeeklyTimetable
          sessions={groupSessions}
          currentRole="STUDENT"
          title={`${currentGroup.name} Timetable`}
          subtitle={`${currentGroup.population} enrolled students • ${currentDept?.name || 'College of Engineering'}`}
        />
      )}

      {activeTab === 'FREE_PERIODS' && <FreePeriodsView studentGroup={currentGroup} />}

      {activeTab === 'CANCELLED' && (
        <div className="space-y-3">
          {cancelledSessions.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-xl border border-slate-200 text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-[#0F3D2E] mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No cancelled lectures</p>
              <p className="text-xs text-slate-500 mt-0.5">All scheduled classes for your cohort are active.</p>
            </div>
          ) : (
            cancelledSessions.map(session => {
              const room = roomMap.get(session.classroomId);
              const lecturer = lecturerMap.get(session.primaryLecturerId);
              const codes = session.courseIds.map(id => courseMap.get(id)?.code).filter(Boolean).join('/');
              const titles = session.title || session.courseIds.map(id => courseMap.get(id)?.title).filter(Boolean).join('/');

              return (
                <div key={session.id} className="p-4 bg-white rounded-xl border border-rose-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-rose-900 line-through">{codes}</span>
                      <span className="text-xs text-slate-600">{titles}</span>
                    </div>
                    <StatusBadge status="CANCELLED" size="sm" />
                  </div>

                  <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-xs text-rose-900">
                    <span className="font-semibold">Reason: </span>
                    <span>{session.cancellationReason || 'No reason provided.'}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span className="font-mono tabular-nums">
                      {session.day} {session.startTime}–{session.endTime} ({room?.name || 'TBA'})
                    </span>
                    <span>{lecturer ? `${lecturer.title} ${lecturer.fullName}` : 'Staff'}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'RESCHEDULED' && (
        <div className="space-y-3">
          {rescheduledSessions.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-xl border border-slate-200 text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-[#0F3D2E] mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No rescheduled lectures</p>
              <p className="text-xs text-slate-500 mt-0.5">All lectures follow their original weekly slots.</p>
            </div>
          ) : (
            rescheduledSessions.map(session => {
              const newRoom = roomMap.get(session.classroomId);
              const oldRoom = session.originalClassroomId ? roomMap.get(session.originalClassroomId) : undefined;
              const lecturer = lecturerMap.get(session.primaryLecturerId);
              const codes = session.courseIds.map(id => courseMap.get(id)?.code).filter(Boolean).join('/');
              const titles = session.title || session.courseIds.map(id => courseMap.get(id)?.title).filter(Boolean).join('/');

              return (
                <div key={session.id} className="p-4 bg-white rounded-xl border border-amber-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sm text-slate-900">{codes}</span>
                      <span className="text-xs text-slate-600 ml-2">{titles}</span>
                    </div>
                    <StatusBadge status="RESCHEDULED" size="sm" />
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Original Schedule</span>
                      <span className="line-through text-slate-600 font-mono tabular-nums">
                        {session.originalDay} {session.originalStartTime}–{session.originalEndTime}
                      </span>
                      <div className="text-[11px] text-slate-500">{oldRoom?.name || 'Previous Room'}</div>
                    </div>
                    <div>
                      <span className="text-[#0F3D2E] font-semibold flex items-center gap-1">
                        <ArrowRight className="w-3.5 h-3.5" />
                        Confirmed New Venue & Time
                      </span>
                      <span className="text-slate-900 font-bold font-mono tabular-nums">
                        {session.day} {session.startTime}–{session.endTime}
                      </span>
                      <div className="text-[11px] font-semibold text-[#0F3D2E]">
                        {newRoom?.name} ({newRoom?.building})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{session.rescheduledReason ? `Reason: ${session.rescheduledReason}` : ''}</span>
                    <span>{lecturer ? `${lecturer.title} ${lecturer.fullName}` : ''}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'HISTORY' && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900">Schedule Updates for Your Cohort</h4>
          {auditHistory.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
              No recent modifications recorded for your classes.
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {auditHistory.map(entry => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-semibold text-slate-900">{entry.details}</span>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {entry.action} • {entry.performedBy.name}
                    </div>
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
    </div>
  );
};
