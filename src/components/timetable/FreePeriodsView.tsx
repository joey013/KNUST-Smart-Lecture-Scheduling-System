/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Clock, Calendar, AlertTriangle, Coffee } from 'lucide-react';
import { DayOfWeek, StudentGroup } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { calculateFreePeriodsForGroup, CAMPUS_DAYS } from '../../services/schedulingEngine';
import { StatusBadge } from '../common/Badge';

interface FreePeriodsViewProps {
  studentGroup: StudentGroup;
}

export const FreePeriodsView: React.FC<FreePeriodsViewProps> = ({
  studentGroup
}) => {
  const { context, classrooms, courses, lecturers } = useKNUSTStore();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');

  const freeSlots = useMemo(
    () => calculateFreePeriodsForGroup(studentGroup.id, selectedDay, context),
    [studentGroup.id, selectedDay, context]
  );

  const daySessions = useMemo(
    () =>
      context.sessions
        .filter(s => s.studentGroupIds.includes(studentGroup.id) && s.day === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [context.sessions, studentGroup.id, selectedDay]
  );

  const roomMap = useMemo(() => new Map(classrooms.map(r => [r.id, r])), [classrooms]);
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const lecturerMap = useMemo(() => new Map(lecturers.map(l => [l.id, l])), [lecturers]);

  const totalFreeMinutes = freeSlots.reduce((acc, s) => acc + s.durationMinutes, 0);
  const freeHours = (totalFreeMinutes / 60).toFixed(1);

  return (
    <div className="space-y-4">
      {/* Overview Header */}
      <div className="bg-white rounded-xl p-5 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Coffee className="w-4 h-4 text-[#0F3D2E]" />
              <h3 className="font-bold text-base text-slate-900">Free Periods & Study Gaps</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated open study periods for <span className="font-semibold text-slate-700">{studentGroup.name}</span>.
            </p>
          </div>
          <div className="bg-slate-50 px-4 py-2 rounded-lg border border-slate-200 text-right">
            <div className="text-xl font-bold text-[#0F3D2E] tabular-nums">{freeHours} hrs</div>
            <div className="text-[11px] text-slate-500 font-medium">Free on {selectedDay}</div>
          </div>
        </div>

        {/* Day Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto mt-4 pt-3 border-t border-slate-100">
          {CAMPUS_DAYS.map(day => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedDay === day
                  ? 'bg-[#0F3D2E] text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {/* Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-sm font-bold text-slate-900">
              Free Windows for {selectedDay} <span className="text-xs font-normal text-slate-500">({freeSlots.length})</span>
            </h4>
            <span className="text-xs text-slate-500 font-mono">08:00 – 18:00</span>
          </div>

          {freeSlots.length === 0 ? (
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-400">
              <Calendar className="w-7 h-7 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No free gaps found</p>
              <p className="text-xs text-slate-400">Continuous lectures scheduled on {selectedDay}.</p>
            </div>
          ) : (
            freeSlots.map((slot, index) => {
              const isCancellation = slot.type === 'FREED_BY_CANCELLATION';
              const isWholeDay = slot.type === 'WHOLE_DAY_FREE';

              return (
                <div
                  key={index}
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    isCancellation
                      ? 'bg-rose-50/40 border-rose-200'
                      : isWholeDay
                      ? 'bg-emerald-50/35 border-emerald-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                      isCancellation
                        ? 'bg-rose-100 text-rose-700'
                        : isWholeDay
                        ? 'bg-emerald-100 text-[#0F3D2E]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isCancellation ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-sm font-bold font-mono text-slate-900 tabular-nums">
                        {slot.startTime} – {slot.endTime}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {Math.floor(slot.durationMinutes / 60)}h {slot.durationMinutes % 60}m
                      </span>
                      {isCancellation && <StatusBadge status="CANCELLED" size="sm">Freed by Cancellation</StatusBadge>}
                      {isWholeDay && <StatusBadge status="FREE" size="sm">Full Day Open</StatusBadge>}
                    </div>

                    <p className="text-xs mt-1 text-slate-600">{slot.note || 'Available study period.'}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Col: Day Schedule */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900 px-1">{selectedDay} Schedule</h4>

          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
            {daySessions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Coffee className="w-7 h-7 mx-auto text-slate-300 mb-1.5" />
                <p className="text-xs font-medium text-slate-600">No scheduled classes</p>
              </div>
            ) : (
              daySessions.map(session => {
                const room = roomMap.get(session.classroomId);
                const lecturer = lecturerMap.get(session.primaryLecturerId);
                const codes = session.courseIds
                  .map(id => courseMap.get(id)?.code)
                  .filter(Boolean)
                  .join('/');

                return (
                  <div
                    key={session.id}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      session.status === 'CANCELLED'
                        ? 'bg-rose-50/40 border-rose-200 opacity-80'
                        : session.status === 'RESCHEDULED'
                        ? 'bg-amber-50/40 border-amber-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{codes}</span>
                      {session.status !== 'SCHEDULED' && <StatusBadge status={session.status} size="sm" />}
                    </div>
                    <div className="text-slate-600 font-mono tabular-nums">
                      {session.startTime} – {session.endTime}
                    </div>
                    <div className="text-slate-500 text-[11px] flex items-center justify-between">
                      <span>{room?.name || 'TBA'}</span>
                      <span>{lecturer ? `${lecturer.title} ${lecturer.fullName}` : 'Staff'}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
