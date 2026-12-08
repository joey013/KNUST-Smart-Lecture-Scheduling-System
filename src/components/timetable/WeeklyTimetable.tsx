/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Calendar, Grid, List, Search, Clock } from 'lucide-react';
import { DayOfWeek, LectureSession, UserRole } from '../../types';
import { CAMPUS_DAYS } from '../../services/schedulingEngine';
import { useKNUSTStore } from '../../db/store';
import { EntityLookupMaps, TimetableCard } from './TimetableCard';

interface WeeklyTimetableProps {
  sessions: LectureSession[];
  currentRole: UserRole;
  currentUserId?: string;
  onCancel?: (session: LectureSession) => void;
  onReschedule?: (session: LectureSession) => void;
  title?: string;
  subtitle?: string;
}

const LIST_PAGE_SIZE = 60;

export const WeeklyTimetable: React.FC<WeeklyTimetableProps> = ({
  sessions,
  currentRole,
  currentUserId,
  onCancel,
  onReschedule,
  title,
  subtitle
}) => {
  const { classrooms, courses, lecturers, studentGroups } = useKNUSTStore();

  const isLargeDataset = sessions.length > 80;
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'ALL'>(isLargeDataset ? 'Monday' : 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'CANCELLED' | 'MERGED'>('ALL');
  const [listLimit, setListLimit] = useState(LIST_PAGE_SIZE);

  // Build O(1) lookup maps once when entities change
  const lookups: EntityLookupMaps = useMemo(
    () => ({
      classroomsById: new Map(classrooms.map(r => [r.id, r])),
      coursesById: new Map(courses.map(c => [c.id, c])),
      lecturersById: new Map(lecturers.map(l => [l.id, l])),
      groupsById: new Map(studentGroups.map(g => [g.id, g]))
    }),
    [classrooms, courses, lecturers, studentGroups]
  );

  // Active count per day computed in single pass
  const dayActiveCounts = useMemo(() => {
    const counts = new Map<DayOfWeek, number>();
    for (const d of CAMPUS_DAYS) counts.set(d, 0);
    for (const s of sessions) {
      if (s.status !== 'CANCELLED') {
        counts.set(s.day, (counts.get(s.day) || 0) + 1);
      }
    }
    return counts;
  }, [sessions]);

  // Filter sessions efficiently across indexed fields
  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return sessions.filter(session => {
      if (selectedDay !== 'ALL' && session.day !== selectedDay) return false;
      if (statusFilter === 'ACTIVE' && session.status === 'CANCELLED') return false;
      if (statusFilter === 'CANCELLED' && session.status !== 'CANCELLED') return false;
      if (statusFilter === 'MERGED' && !session.isMerged) return false;

      if (q) {
        if (session.title?.toLowerCase().includes(q) || session.day.toLowerCase().includes(q)) {
          return true;
        }
        const room = lookups.classroomsById.get(session.classroomId);
        if (room && room.name.toLowerCase().includes(q)) return true;

        const lecturer = lookups.lecturersById.get(session.primaryLecturerId);
        if (lecturer && lecturer.fullName.toLowerCase().includes(q)) return true;

        for (const cid of session.courseIds) {
          const course = lookups.coursesById.get(cid);
          if (course && (course.code.toLowerCase().includes(q) || course.title.toLowerCase().includes(q))) {
            return true;
          }
        }
        for (const gid of session.studentGroupIds) {
          const grp = lookups.groupsById.get(gid);
          if (grp && (grp.code.toLowerCase().includes(q) || grp.name.toLowerCase().includes(q))) {
            return true;
          }
        }
        return false;
      }

      return true;
    });
  }, [sessions, selectedDay, statusFilter, searchQuery, lookups]);

  const visibleDays = useMemo(
    () => (selectedDay === 'ALL' ? CAMPUS_DAYS : [selectedDay]),
    [selectedDay]
  );

  const sessionsByDay = useMemo(() => {
    const grouped = new Map<DayOfWeek, LectureSession[]>();
    for (const d of visibleDays) grouped.set(d, []);
    for (const s of filteredSessions) {
      const bucket = grouped.get(s.day);
      if (bucket) bucket.push(s);
    }
    for (const bucket of grouped.values()) {
      bucket.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return grouped;
  }, [filteredSessions, visibleDays]);

  const sortedListSessions = useMemo(() => {
    if (viewMode !== 'LIST') return [];
    const dayRank = new Map(CAMPUS_DAYS.map((d, i) => [d, i]));
    return [...filteredSessions].sort((a, b) => {
      const diff = (dayRank.get(a.day) ?? 0) - (dayRank.get(b.day) ?? 0);
      return diff !== 0 ? diff : a.startTime.localeCompare(b.startTime);
    });
  }, [filteredSessions, viewMode]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          {title && <h2 className="text-base font-bold text-slate-900">{title}</h2>}
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search course, room, lecturer..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setListLimit(LIST_PAGE_SIZE);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F3D2E]/20 focus:border-[#0F3D2E]"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 text-xs">
            {(currentRole === 'STUDENT'
              ? ([
                  { id: 'ALL', label: 'All' },
                  { id: 'ACTIVE', label: 'Active' },
                  { id: 'CANCELLED', label: 'Cancelled' }
                ] as const)
              : ([
                  { id: 'ALL', label: 'All' },
                  { id: 'ACTIVE', label: 'Active' },
                  { id: 'CANCELLED', label: 'Cancelled' },
                  { id: 'MERGED', label: 'Merged' }
                ] as const)
            ).map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  statusFilter === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="bg-slate-100 p-1 rounded-lg border border-slate-200/80 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'GRID' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'LIST' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Day Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedDay('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            selectedDay === 'ALL'
              ? 'bg-[#0F3D2E] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All Days
        </button>
        {CAMPUS_DAYS.map(day => {
          const count = dayActiveCounts.get(day) || 0;
          const isSelected = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                isSelected
                  ? 'bg-[#0F3D2E] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{day}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isSelected ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grid View */}
      {viewMode === 'GRID' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className={selectedDay === 'ALL' ? 'min-w-[900px]' : 'w-full'}>
            <div
              className={`grid ${
                selectedDay === 'ALL' ? 'grid-cols-6' : 'grid-cols-1'
              } border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700`}
            >
              {visibleDays.map(day => (
                <div
                  key={day}
                  className="py-2.5 px-3 border-r last:border-r-0 border-slate-200 flex items-center justify-between"
                >
                  <span className="text-slate-900 font-bold">{day}</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {dayActiveCounts.get(day) || 0}
                  </span>
                </div>
              ))}
            </div>

            <div
              className={`grid ${
                selectedDay === 'ALL' ? 'grid-cols-6 divide-x divide-slate-200' : 'grid-cols-1'
              } min-h-[380px]`}
            >
              {visibleDays.map(day => {
                const daySessions = sessionsByDay.get(day) || [];

                return (
                  <div
                    key={day}
                    className={`p-2.5 ${
                      selectedDay === 'ALL'
                        ? 'space-y-2.5 bg-slate-50/30'
                        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/30'
                    }`}
                  >
                    {daySessions.length === 0 ? (
                      <div className="col-span-full h-48 flex flex-col items-center justify-center p-4 text-center text-slate-400">
                        <Clock className="w-5 h-5 stroke-1 text-slate-300 mb-1.5" />
                        <span className="text-xs font-medium text-slate-500">No scheduled classes</span>
                      </div>
                    ) : (
                      daySessions.map(session => (
                        <TimetableCard
                          key={session.id}
                          session={session}
                          lookups={lookups}
                          currentRole={currentRole}
                          currentUserId={currentUserId}
                          onCancel={onCancel}
                          onReschedule={onReschedule}
                          compact={selectedDay === 'ALL'}
                        />
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'LIST' && (
        <div className="space-y-3">
          {sortedListSessions.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400">
              <Calendar className="w-7 h-7 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-600">No lectures match your current filter</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sortedListSessions.slice(0, listLimit).map(session => (
                  <TimetableCard
                    key={session.id}
                    session={session}
                    lookups={lookups}
                    currentRole={currentRole}
                    currentUserId={currentUserId}
                    onCancel={onCancel}
                    onReschedule={onReschedule}
                  />
                ))}
              </div>
              {sortedListSessions.length > listLimit && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setListLimit(prev => prev + LIST_PAGE_SIZE)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                  >
                    Show more ({sortedListSessions.length - listLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
