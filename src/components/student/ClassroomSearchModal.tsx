/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { MapPin, CheckCircle2, XCircle, Wind, Tv, Volume2 } from 'lucide-react';
import { Classroom, DayOfWeek } from '../../types';
import { ClassroomAvailabilityResponse, useKNUSTStore } from '../../db/store';
import { CAMPUS_DAYS } from '../../services/schedulingEngine';
import { Modal } from '../common/Modal';

interface ClassroomSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDay?: DayOfWeek;
  initialStartTime?: string;
  initialEndTime?: string;
  onSelectClassroom?: (classroom: Classroom) => void;
  requiredCapacity?: number;
}

export const ClassroomSearchModal: React.FC<ClassroomSearchModalProps> = ({
  isOpen,
  onClose,
  initialDay = 'Monday',
  initialStartTime = '08:00',
  initialEndTime = '10:00',
  onSelectClassroom,
  requiredCapacity = 0
}) => {
  const { classrooms, checkClassroomAvailability } = useKNUSTStore();
  const [day, setDay] = useState<DayOfWeek>(initialDay);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [endTime, setEndTime] = useState(initialEndTime);
  const [minCapacity, setMinCapacity] = useState(requiredCapacity || 0);
  const [buildingFilter, setBuildingFilter] = useState<string>('ALL');
  const [availability, setAvailability] = useState<ClassroomAvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    checkClassroomAvailability({
      day,
      startTime,
      endTime,
      requiredCapacity: minCapacity
    }).then(res => {
      if (cancelled) return;
      setLoading(false);
      if (res.success && res.result) {
        setAvailability(res.result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, day, startTime, endTime, minCapacity]);

  const buildings = Array.from(new Set(classrooms.map(c => c.building)));

  const filteredAvailable = (availability?.availableClassrooms || []).filter(item =>
    buildingFilter === 'ALL' ? true : item.classroom.building === buildingFilter
  );

  const filteredOccupied = (availability?.occupiedClassrooms || []).filter(item =>
    buildingFilter === 'ALL' ? true : item.classroom.building === buildingFilter
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Hall & Classroom Availability"
      subtitle="Check open lecture venues and seat capacities for teaching or makeup sessions"
      maxWidth="4xl"
    >
      <div className="space-y-4">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Day</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium text-slate-800"
            >
              {CAMPUS_DAYS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Time Slot</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-1.5 font-mono text-center font-medium"
              />
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-1.5 font-mono text-center font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Min Capacity</label>
            <input
              type="number"
              min="0"
              step="10"
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono font-medium"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Building</label>
            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium text-slate-800"
            >
              <option value="ALL">All Campus Buildings</option>
              {buildings.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium px-1">
          <span className="inline-flex items-center gap-1.5 text-[#0F3D2E] bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{filteredAvailable.length} Available</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 tabular-nums">
            <XCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>{filteredOccupied.length} Occupied</span>
          </span>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Available Halls ({day} {startTime}–{endTime})
          </h4>

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Checking hall schedule...</div>
          ) : filteredAvailable.length === 0 ? (
            <div className="p-6 bg-slate-50 rounded-xl text-center text-slate-400 text-xs border border-slate-200">
              No available halls match the selected time window and capacity.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {filteredAvailable.map(({ classroom, fitsCapacity }) => (
                <div
                  key={classroom.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0F3D2E]" />
                          <span>{classroom.name}</span>
                        </div>
                        <p className="text-xs text-slate-500">{classroom.building}</p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded font-mono text-xs font-semibold tabular-nums ${
                          fitsCapacity ? 'bg-emerald-50 text-[#0F3D2E] border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {classroom.capacity} seats
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-2.5 text-[11px] text-slate-500">
                      {classroom.hasAirConditioning && (
                        <span className="flex items-center gap-1">
                          <Wind className="w-3 h-3" /> AC
                        </span>
                      )}
                      {classroom.hasProjector && (
                        <span className="flex items-center gap-1">
                          <Tv className="w-3 h-3" /> Projector
                        </span>
                      )}
                      {classroom.hasAudioSystem && (
                        <span className="flex items-center gap-1">
                          <Volume2 className="w-3 h-3" /> Audio
                        </span>
                      )}
                    </div>
                  </div>

                  {onSelectClassroom && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectClassroom(classroom);
                        onClose();
                      }}
                      className="mt-3 w-full py-1.5 bg-[#0F3D2E] text-white font-semibold text-xs rounded-lg hover:bg-[#134E3A] transition-colors cursor-pointer"
                    >
                      Select {classroom.name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {filteredOccupied.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Booked During Slot ({filteredOccupied.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {filteredOccupied.map(({ classroom, courseCodes, occupiedBy }) => (
                <div
                  key={classroom.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-slate-800">{classroom.name}</span>
                    <div className="text-slate-600 text-[11px]">{courseCodes.join('/')}</div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {occupiedBy.startTime}–{occupiedBy.endTime}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
