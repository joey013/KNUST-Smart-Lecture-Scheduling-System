/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Layers, Plus, CheckCircle2, Calendar } from 'lucide-react';
import { DayOfWeek } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { Modal } from '../common/Modal';
import { CAMPUS_DAYS } from '../../services/schedulingEngine';

export const MergedClassManager: React.FC = () => {
  const {
    lectureSessions,
    courses,
    studentGroups,
    classrooms,
    lecturers,
    createLectureSession
  } = useKNUSTStore();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [mergedTitle, setMergedTitle] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedLecturerId, setSelectedLecturerId] = useState<string>('');
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roomMap = useMemo(() => new Map(classrooms.map(r => [r.id, r])), [classrooms]);
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const groupMap = useMemo(() => new Map(studentGroups.map(g => [g.id, g])), [studentGroups]);
  const lecturerMap = useMemo(() => new Map(lecturers.map(l => [l.id, l])), [lecturers]);

  const mergedSessions = useMemo(() => lectureSessions.filter(s => s.isMerged), [lectureSessions]);

  const combinedPopulation = useMemo(
    () =>
      selectedGroupIds.reduce((acc, id) => acc + (groupMap.get(id)?.population || 0), 0),
    [selectedGroupIds, groupMap]
  );

  const targetClassroom = roomMap.get(selectedClassroomId);

  const openCreateModal = () => {
    setMergedTitle('');
    setSelectedCourseIds([]);
    setSelectedGroupIds([]);
    setSelectedLecturerId(lecturers[0]?.id || '');
    setSelectedClassroomId(classrooms[0]?.id || '');
    setSelectedDay('Monday');
    setStartTime('08:00');
    setEndTime('10:00');
    setErrorMsg(null);
    setIsCreateModalOpen(true);
  };

  const toggleCourse = (courseId: string) => {
    setSelectedCourseIds(prev =>
      prev.includes(courseId) ? prev.filter(id => id !== courseId) : [...prev, courseId]
    );
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds(prev =>
      prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]
    );
  };

  const handleCreateMerged = async () => {
    if (!mergedTitle.trim()) {
      setErrorMsg('Specify a title for the merged lecture.');
      return;
    }
    if (selectedCourseIds.length === 0) {
      setErrorMsg('Select at least one course.');
      return;
    }
    if (selectedGroupIds.length < 2) {
      setErrorMsg('Select at least 2 student cohorts to form a merged lecture.');
      return;
    }
    if (!selectedClassroomId || !selectedLecturerId) {
      setErrorMsg('Select both a lecturer and a classroom.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await createLectureSession({
      title: mergedTitle.trim(),
      day: selectedDay,
      startTime,
      endTime,
      classroomId: selectedClassroomId,
      primaryLecturerId: selectedLecturerId,
      courseIds: selectedCourseIds,
      studentGroupIds: selectedGroupIds,
      isMerged: true,
      mergedTitle: mergedTitle.trim()
    });

    setSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to schedule merged class.');
      return;
    }
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F3D2E]">
            <Layers className="w-4 h-4" />
            <span>Multi-Department Coordination</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">Merged Class Coordinator</h2>
          <p className="text-xs text-slate-500 max-w-xl mt-0.5">
            Link cohorts from multiple departments into a single shared session with combined student capacity validation.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F3D2E] hover:bg-[#134E3A] text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Merged Lecture</span>
        </button>
      </div>

      <div className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">
          Active Merged Sessions ({mergedSessions.length})
        </h3>

        {mergedSessions.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-400 text-xs">
            No merged classes recorded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mergedSessions.map(session => {
              const room = roomMap.get(session.classroomId);
              const groups = session.studentGroupIds
                .map(id => groupMap.get(id))
                .filter((g): g is NonNullable<typeof g> => Boolean(g));
              const totalStudents = groups.reduce((acc, g) => acc + g.population, 0);
              const lecturer = lecturerMap.get(session.primaryLecturerId);
              const courseCodes = session.courseIds
                .map(id => courseMap.get(id)?.code)
                .filter(Boolean)
                .join(' / ');

              return (
                <div key={session.id} className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">
                        {session.mergedTitle || session.title || courseCodes}
                      </span>
                      <div className="text-xs text-slate-500 mt-0.5">{courseCodes}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded border border-slate-200 tabular-nums shrink-0">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {session.day} {session.startTime}–{session.endTime}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200/70 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px] block">Cohorts</span>
                      <span className="font-semibold text-slate-800">{groups.map(g => g.code).join(' + ')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px] block">Venue</span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {room?.name || 'TBA'} ({totalStudents}/{room?.capacity || 0})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px] block">Lecturer</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {lecturer ? `${lecturer.title} ${lecturer.fullName}` : 'Staff'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Schedule Merged Lecture"
        subtitle="Combine multiple student cohorts into one room with capacity verification"
        maxWidth="2xl"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-800 block mb-1">Merged Lecture Title *</label>
            <input
              type="text"
              value={mergedTitle}
              onChange={(e) => setMergedTitle(e.target.value)}
              placeholder="e.g. Joint Applied Mathematics I"
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg font-medium"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-800 block mb-1">
              Participating Student Groups * (Select at least 2)
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-200">
              {studentGroups.map(group => {
                const isSelected = selectedGroupIds.includes(group.id);
                return (
                  <button
                    type="button"
                    key={group.id}
                    onClick={() => toggleGroup(group.id)}
                    className={`p-2 rounded-lg border text-left cursor-pointer flex items-center justify-between ${
                      isSelected ? 'border-[#0F3D2E] bg-emerald-50 font-semibold text-slate-900' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="truncate">{group.name}</span>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0 ml-2">
                      {group.population}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-1 text-right text-xs font-semibold text-[#0F3D2E] tabular-nums">
              Combined population: {combinedPopulation} students
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-800 block mb-1">Participating Courses *</label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-200">
              {courses.map(course => {
                const isSelected = selectedCourseIds.includes(course.id);
                return (
                  <button
                    type="button"
                    key={course.id}
                    onClick={() => toggleCourse(course.id)}
                    className={`p-2 rounded-lg border text-left cursor-pointer flex items-center justify-between ${
                      isSelected ? 'border-[#0F3D2E] bg-emerald-50 font-semibold text-slate-900' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span>{course.code}</span>
                    <span className="text-[11px] text-slate-500 truncate max-w-[120px]">{course.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-800 block mb-1">Assigned Lecturer</label>
              <select
                value={selectedLecturerId}
                onChange={(e) => setSelectedLecturerId(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium"
              >
                {lecturers.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.title} {l.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-800 block mb-1">Classroom / Auditorium</label>
              <select
                value={selectedClassroomId}
                onChange={(e) => setSelectedClassroomId(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium"
              >
                {classrooms.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} — {r.capacity} seats
                  </option>
                ))}
              </select>
              {targetClassroom && targetClassroom.capacity < combinedPopulation && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">
                  Hall capacity ({targetClassroom.capacity}) is smaller than {combinedPopulation} students.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-semibold text-slate-800 block mb-1">Day</label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium"
              >
                {CAMPUS_DAYS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-800 block mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-center font-semibold"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-800 block mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-center font-semibold"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 font-medium rounded-lg">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateMerged}
              disabled={submitting}
              className="px-4 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white font-semibold rounded-lg cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Scheduling...' : 'Create Merged Class'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
