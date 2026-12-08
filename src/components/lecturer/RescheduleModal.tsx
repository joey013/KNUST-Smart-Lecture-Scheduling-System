/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  AlertOctagon,
  ShieldCheck,
  Check,
  Building
} from 'lucide-react';
import { ConflictCheckResult, DayOfWeek, LectureSession } from '../../types';
import { ClassroomAvailabilityResponse, useKNUSTStore } from '../../db/store';
import { CAMPUS_DAYS } from '../../services/schedulingEngine';
import { Modal } from '../common/Modal';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: LectureSession | null;
}

export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  isOpen,
  onClose,
  session
}) => {
  const {
    classrooms,
    courses,
    studentGroups,
    checkClassroomAvailability,
    validateRescheduleSlot,
    rescheduleLectureSession
  } = useKNUSTStore();

  const [proposedDay, setProposedDay] = useState<DayOfWeek>('Monday');
  const [proposedStartTime, setProposedStartTime] = useState('10:00');
  const [proposedEndTime, setProposedEndTime] = useState('12:00');
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [availability, setAvailability] = useState<ClassroomAvailabilityResponse | null>(null);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [conflictResult, setConflictResult] = useState<ConflictCheckResult | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const groups = session ? studentGroups.filter(g => session.studentGroupIds.includes(g.id)) : [];
  const totalStudents = groups.reduce((acc, g) => acc + (g.population || 0), 0);

  useEffect(() => {
    if (session && isOpen) {
      setProposedDay(session.day);
      setProposedStartTime(session.startTime);
      setProposedEndTime(session.endTime);
      setSelectedClassroomId(session.classroomId);
      setReason(session.rescheduledReason || '');
      setConflictResult(null);
      setGeneralError(null);
    }
  }, [session, isOpen]);

  // Query server for real-time hall availability whenever proposed slot changes
  useEffect(() => {
    if (!session || !isOpen) return;
    let cancelled = false;
    setLoadingRooms(true);
    checkClassroomAvailability({
      day: proposedDay,
      startTime: proposedStartTime,
      endTime: proposedEndTime,
      requiredCapacity: totalStudents,
      excludeSessionId: session.id
    }).then(res => {
      if (cancelled) return;
      setLoadingRooms(false);
      if (res.success && res.result) {
        setAvailability(res.result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [session?.id, isOpen, proposedDay, proposedStartTime, proposedEndTime, totalStudents]);

  if (!session) return null;

  const currentRoom = classrooms.find(r => r.id === session.classroomId);
  const sessionCourses = courses.filter(c => session.courseIds.includes(c.id));
  const selectedRoomObj = classrooms.find(r => r.id === selectedClassroomId);

  const runServerValidation = async (
    day: DayOfWeek,
    startTime: string,
    endTime: string,
    roomId: string
  ) => {
    if (!roomId) {
      setConflictResult(null);
      return;
    }
    const res = await validateRescheduleSlot(session.id, {
      day,
      startTime,
      endTime,
      classroomId: roomId
    });
    if (res.success && res.conflictResult) {
      setConflictResult(res.conflictResult);
    }
  };

  const handleSelectRoom = (roomId: string) => {
    setSelectedClassroomId(roomId);
    runServerValidation(proposedDay, proposedStartTime, proposedEndTime, roomId);
  };

  const handleDayOrTimeChange = (newDay: DayOfWeek, newStart: string, newEnd: string) => {
    setProposedDay(newDay);
    setProposedStartTime(newStart);
    setProposedEndTime(newEnd);
    if (selectedClassroomId) {
      runServerValidation(newDay, newStart, newEnd, selectedClassroomId);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!selectedClassroomId) {
      setGeneralError('Please select an available classroom.');
      return;
    }
    if (!reason.trim()) {
      setGeneralError('Please enter a brief reason for rescheduling.');
      return;
    }

    setIsSubmitting(true);
    setGeneralError(null);

    const res = await rescheduleLectureSession({
      sessionId: session.id,
      newDay: proposedDay,
      newStartTime: proposedStartTime,
      newEndTime: proposedEndTime,
      newClassroomId: selectedClassroomId,
      reason: reason.trim()
    });

    setIsSubmitting(false);

    if (!res.success) {
      if (res.conflictResult) setConflictResult(res.conflictResult);
      setGeneralError(res.error || 'Failed to reschedule lecture.');
      return;
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reschedule Lecture Session"
      subtitle="Select a new slot and verify availability across the college timetable"
      maxWidth="4xl"
    >
      <div className="space-y-4">
        {/* Original Summary */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="font-bold text-slate-900 text-sm block">
              {sessionCourses.map(c => c.code).join(' / ')}: {session.title || sessionCourses.map(c => c.title).join(' / ')}
            </span>
            <div className="flex items-center gap-2 text-slate-600 mt-1">
              <span>Current:</span>
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {session.day} {session.startTime}–{session.endTime}
              </span>
              <span>•</span>
              <span className="font-semibold text-slate-800">{currentRoom?.name || 'TBA'}</span>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-[#0F3D2E] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md self-start md:self-auto tabular-nums">
            {totalStudents} Students ({groups.map(g => g.code).join(', ')})
          </span>
        </div>

        {/* Day & Time Window */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#0F3D2E]" />
            <span>Proposed Day & Time</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-medium text-slate-700 block mb-1">Day</label>
              <select
                value={proposedDay}
                onChange={(e) => handleDayOrTimeChange(e.target.value as DayOfWeek, proposedStartTime, proposedEndTime)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
              >
                {CAMPUS_DAYS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">Start Time</label>
              <input
                type="time"
                value={proposedStartTime}
                onChange={(e) => handleDayOrTimeChange(proposedDay, e.target.value, proposedEndTime)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono text-center font-semibold"
              />
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">End Time</label>
              <input
                type="time"
                value={proposedEndTime}
                onChange={(e) => handleDayOrTimeChange(proposedDay, proposedStartTime, e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono text-center font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Available Rooms */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#0F3D2E]" />
              <span>Select Available Classroom</span>
            </h4>
            <span className="text-xs text-slate-500 tabular-nums">
              Required: <strong className="text-slate-900">{totalStudents} seats</strong>
            </span>
          </div>

          {loadingRooms ? (
            <div className="py-8 text-center text-xs text-slate-400">Checking campus hall availability...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {(availability?.availableClassrooms || []).map(({ classroom, fitsCapacity, excessSeats }) => {
                const isSelected = selectedClassroomId === classroom.id;

                return (
                  <button
                    type="button"
                    key={classroom.id}
                    onClick={() => handleSelectRoom(classroom.id)}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-colors flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#0F3D2E] bg-emerald-50/60 ring-1 ring-[#0F3D2E]'
                        : fitsCapacity
                        ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        : 'border-amber-200 bg-amber-50/40 hover:border-amber-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 text-xs flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#0F3D2E] shrink-0" />
                          <span className="truncate">{classroom.name}</span>
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-700 shrink-0">
                          {classroom.capacity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{classroom.building}</p>
                    </div>

                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className={fitsCapacity ? 'text-[#0F3D2E] font-medium' : 'text-amber-700 font-semibold'}>
                        {fitsCapacity ? `+${excessSeats} spare` : `${excessSeats} deficit`}
                      </span>
                      {isSelected && (
                        <span className="font-semibold text-[#0F3D2E] flex items-center gap-0.5">
                          <Check className="w-3.5 h-3.5" /> Selected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {availability && availability.occupiedClassrooms.length > 0 && (
            <p className="text-[11px] text-slate-400">
              {availability.occupiedClassrooms.length} occupied hall(s) excluded for this time window.
            </p>
          )}
        </div>

        {/* Reason */}
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Reason for Rescheduling <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Lab maintenance; makeup session."
            className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F3D2E]/25 focus:border-[#0F3D2E]"
          />
        </div>

        {/* Server Conflict Check Result */}
        {conflictResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-2 ${
              conflictResult.hasConflicts
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {conflictResult.hasConflicts ? (
                <>
                  <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Conflict Detected</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                  <span>Slot Verified Available</span>
                </>
              )}
            </div>

            {conflictResult.issues.length > 0 && (
              <ul className="list-disc list-inside space-y-1 text-xs pl-1">
                {conflictResult.issues.map((issue, idx) => (
                  <li key={idx} className={issue.severity === 'ERROR' ? 'text-rose-800' : 'text-amber-800'}>
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {generalError && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {generalError}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <div className="text-xs text-slate-500">
            {selectedRoomObj && (
              <span>
                Target: <strong className="text-slate-900">{selectedRoomObj.name}</strong> ({proposedDay}{' '}
                <span className="font-mono tabular-nums">{proposedStartTime}–{proposedEndTime}</span>)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReschedule}
              disabled={isSubmitting || Boolean(conflictResult?.hasConflicts) || !selectedClassroomId}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F3D2E] hover:bg-[#134E3A] text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : 'Confirm & Notify Students'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
