/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react';
import { useKNUSTStore } from '../../db/store';
import { detectConflicts } from '../../services/schedulingEngine';
import { ConflictIssue, LectureSession } from '../../types';

export const ConflictReportView: React.FC = () => {
  const { lectureSessions, classrooms, courses, lecturers, context } = useKNUSTStore();
  const [scanTick, setScanTick] = useState(0);
  const [lastScanTime, setLastScanTime] = useState<string>(() => new Date().toLocaleTimeString());

  const roomMap = useMemo(() => new Map(classrooms.map(r => [r.id, r])), [classrooms]);
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const lecturerMap = useMemo(() => new Map(lecturers.map(l => [l.id, l])), [lecturers]);

  const { activeCount, allIssues } = useMemo(() => {
    const active = lectureSessions.filter(s => s.status !== 'CANCELLED');
    const issues: Array<{ session: LectureSession; issue: ConflictIssue }> = [];

    for (const session of active) {
      const res = detectConflicts(
        {
          id: session.id,
          day: session.day,
          startTime: session.startTime,
          endTime: session.endTime,
          classroomId: session.classroomId,
          primaryLecturerId: session.primaryLecturerId,
          studentGroupIds: session.studentGroupIds,
          courseIds: session.courseIds,
          isMerged: session.isMerged,
          mergedGroupId: session.mergedGroupId
        },
        context,
        session.id
      );
      for (const issue of res.issues) {
        issues.push({ session, issue });
      }
    }
    return { activeCount: active.length, allIssues: issues };
  }, [lectureSessions, context, scanTick]);

  const handleRescan = () => {
    setScanTick(t => t + 1);
    setLastScanTime(new Date().toLocaleTimeString());
  };

  return (
    <div className="space-y-4">
      <div
        className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          allIssues.length === 0
            ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
            : 'bg-rose-50/50 border-rose-200 text-slate-900'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg ${allIssues.length === 0 ? 'bg-emerald-100 text-[#0F3D2E]' : 'bg-rose-100 text-rose-700'}`}>
            {allIssues.length === 0 ? <ShieldCheck className="w-5 h-5" /> : <AlertOctagon className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-sm">
              {allIssues.length === 0
                ? 'Timetable Integrity Verified: Zero Conflicts'
                : `${allIssues.length} Potential Conflict(s) Found`}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              Scanned {activeCount} active sessions across {classrooms.length} halls at {lastScanTime}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRescan}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#0F3D2E]" />
          <span>Re-scan</span>
        </button>
      </div>

      {allIssues.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-slate-200 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#0F3D2E] mx-auto" />
          <h4 className="font-bold text-slate-800 text-sm">No Overlaps or Capacity Deficits</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Every active session has valid room capacity, non-overlapping lecturer assignments, and clean cohort slots.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
          {allIssues.slice(0, 100).map(({ session, issue }, index) => {
            const room = roomMap.get(session.classroomId);
            const lecturer = lecturerMap.get(session.primaryLecturerId);
            const codes = session.courseIds.map(id => courseMap.get(id)?.code).filter(Boolean).join('/');

            return (
              <div
                key={`${session.id}-${index}`}
                className="p-4 bg-white rounded-xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{codes}</span>
                    <span className="font-mono text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded text-[10px]">
                      {issue.code}
                    </span>
                  </div>
                  <p className="text-rose-800 font-medium">{issue.message}</p>
                  <div className="flex items-center gap-2 text-slate-500 text-[11px] font-mono tabular-nums">
                    <span>{session.day} {session.startTime}–{session.endTime}</span>
                    <span>•</span>
                    <span>{room?.name || 'TBA'}</span>
                    <span>•</span>
                    <span className="font-sans">{lecturer ? `${lecturer.title} ${lecturer.fullName}` : 'Staff'}</span>
                  </div>
                </div>

                {issue.suggestedAction && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-[11px] max-w-xs shrink-0">
                    {issue.suggestedAction}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
