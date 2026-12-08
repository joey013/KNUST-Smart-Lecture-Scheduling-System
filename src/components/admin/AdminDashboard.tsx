/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Layers,
  Building,
  AlertTriangle,
  Upload,
  History,
  CheckCircle2,
  KeyRound,
  RotateCcw
} from 'lucide-react';
import { LectureSession } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { WeeklyTimetable } from '../timetable/WeeklyTimetable';
import { ClassroomManagement } from './ClassroomManagement';
import { MergedClassManager } from './MergedClassManager';
import { ConflictReportView } from './ConflictReportView';
import { AuditHistoryView } from './AuditHistoryView';
import { SessionIdDirectory } from './SessionIdDirectory';
import { CsvImportModal } from './CsvImportModal';
import { CancelModal } from '../lecturer/CancelModal';
import { RescheduleModal } from '../lecturer/RescheduleModal';

interface AdminDashboardProps {
  onOpenTestSuite: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onOpenTestSuite
}) => {
  const {
    departments,
    studentGroups,
    courses,
    classrooms,
    lectureSessions,
    auditHistory,
    resetToSampleData
  } = useKNUSTStore();

  const [activeTab, setActiveTab] = useState<'MASTER' | 'MERGED' | 'CLASSROOMS' | 'SESSION_IDS' | 'CONFLICTS' | 'AUDIT'>('MASTER');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('ALL');
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [selectedSessionForCancel, setSelectedSessionForCancel] = useState<LectureSession | null>(null);
  const [selectedSessionForReschedule, setSelectedSessionForReschedule] = useState<LectureSession | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);

  const metrics = useMemo(() => {
    let active = 0;
    let cancelled = 0;
    let rescheduled = 0;
    let merged = 0;
    for (const s of lectureSessions) {
      if (s.status === 'CANCELLED') cancelled += 1;
      else active += 1;
      if (s.status === 'RESCHEDULED') rescheduled += 1;
      if (s.isMerged) merged += 1;
    }
    const seats = classrooms.reduce((acc, r) => acc + r.capacity, 0);
    const students = studentGroups.reduce((acc, g) => acc + g.population, 0);
    return { active, cancelled, rescheduled, merged, seats, students };
  }, [lectureSessions, classrooms, studentGroups]);

  const filteredMasterSessions = useMemo(() => {
    if (selectedDeptId === 'ALL') return lectureSessions;
    return lectureSessions.filter(session =>
      session.courseIds.some(cid => courseMap.get(cid)?.departmentId === selectedDeptId)
    );
  }, [lectureSessions, selectedDeptId, courseMap]);

  const handleResetDataset = async () => {
    await resetToSampleData();
    setConfirmReset(false);
  };

  return (
    <div className="space-y-6">
      {/* Executive Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0F3D2E]">
              CoE Academic Affairs Directorate
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              Central Timetable Administration
            </h2>
            <p className="text-xs text-slate-500 max-w-xl mt-1">
              Manage college-wide schedules, merged lectures, hall inventory, CSV imports, and Cohort/Lecturer Session IDs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F3D2E] hover:bg-[#134E3A] text-white transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Timetable CSV</span>
            </button>

            <button
              type="button"
              onClick={onOpenTestSuite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F3D2E]" />
              <span>Run Tests</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 text-xs">
                <span className="text-rose-800 font-medium">Reset to demo data?</span>
                <button
                  type="button"
                  onClick={handleResetDataset}
                  className="px-2 py-0.5 bg-rose-600 text-white font-semibold rounded cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 text-slate-600 hover:bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                title="Reset timetable dataset"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Active Lectures</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{metrics.active}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Merged Classes</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{metrics.merged}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Halls ({metrics.seats} seats)</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{classrooms.length}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Cohorts ({metrics.students} std)</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums">{studentGroups.length}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Cancellations</span>
            <span className="text-xl font-bold text-rose-700 tabular-nums">{metrics.cancelled}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Rescheduled</span>
            <span className="text-xl font-bold text-amber-700 tabular-nums">{metrics.rescheduled}</span>
          </div>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex items-center gap-1 overflow-x-auto pb-px">
          {(
            [
              { id: 'MASTER', label: 'Master Timetable', icon: Calendar },
              { id: 'SESSION_IDS', label: 'Session IDs', icon: KeyRound },
              { id: 'MERGED', label: `Merged (${metrics.merged})`, icon: Layers },
              { id: 'CLASSROOMS', label: `Halls (${classrooms.length})`, icon: Building },
              { id: 'CONFLICTS', label: 'Conflict Check', icon: AlertTriangle },
              { id: 'AUDIT', label: `Audit (${auditHistory.length})`, icon: History }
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

      {activeTab === 'MASTER' && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Department:</span>
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium cursor-pointer"
              >
                <option value="ALL">All Departments ({departments.length})</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <span className="text-slate-500 tabular-nums">
              {filteredMasterSessions.length} sessions
            </span>
          </div>

          <WeeklyTimetable
            sessions={filteredMasterSessions}
            currentRole="ADMIN"
            onCancel={(s) => setSelectedSessionForCancel(s)}
            onReschedule={(s) => setSelectedSessionForReschedule(s)}
            title="College Master Schedule"
            subtitle="Administrators can inspect, reschedule, or cancel any session across all departments."
          />
        </div>
      )}

      {activeTab === 'SESSION_IDS' && <SessionIdDirectory />}
      {activeTab === 'MERGED' && <MergedClassManager />}
      {activeTab === 'CLASSROOMS' && <ClassroomManagement />}
      {activeTab === 'CONFLICTS' && <ConflictReportView />}
      {activeTab === 'AUDIT' && <AuditHistoryView />}

      <CsvImportModal isOpen={isCsvModalOpen} onClose={() => setIsCsvModalOpen(false)} />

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
    </div>
  );
};
