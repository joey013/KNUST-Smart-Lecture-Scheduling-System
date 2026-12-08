/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Wind, Tv, Volume2 } from 'lucide-react';
import { Classroom } from '../../types';
import { useKNUSTStore } from '../../db/store';
import { Modal } from '../common/Modal';

export const ClassroomManagement: React.FC = () => {
  const { classrooms, lectureSessions, addClassroom, updateClassroom, deleteClassroom } = useKNUSTStore();

  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('ALL');
  const [editingRoom, setEditingRoom] = useState<Classroom | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState('');
  const [formBuilding, setFormBuilding] = useState('');
  const [formCapacity, setFormCapacity] = useState(150);
  const [formFloor, setFormFloor] = useState('Ground Floor');
  const [formAc, setFormAc] = useState(true);
  const [formProjector, setFormProjector] = useState(true);
  const [formAudio, setFormAudio] = useState(false);
  const [formNotes, setFormNotes] = useState('');

  const buildings = useMemo(
    () => Array.from(new Set(classrooms.map(c => c.building))).sort(),
    [classrooms]
  );

  const bookingCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of lectureSessions) {
      if (s.status !== 'CANCELLED') {
        counts.set(s.classroomId, (counts.get(s.classroomId) || 0) + 1);
      }
    }
    return counts;
  }, [lectureSessions]);

  const filteredClassrooms = useMemo(
    () =>
      classrooms.filter(c => {
        if (buildingFilter !== 'ALL' && c.building !== buildingFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return c.name.toLowerCase().includes(q) || c.building.toLowerCase().includes(q);
        }
        return true;
      }),
    [classrooms, buildingFilter, search]
  );

  const openAddModal = () => {
    setEditingRoom(null);
    setFormName('');
    setFormBuilding('Petroleum Building');
    setFormCapacity(150);
    setFormFloor('Ground Floor');
    setFormAc(true);
    setFormProjector(true);
    setFormAudio(false);
    setFormNotes('');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (room: Classroom) => {
    setEditingRoom(room);
    setFormName(room.name);
    setFormBuilding(room.building);
    setFormCapacity(room.capacity);
    setFormFloor(room.floor || 'Ground Floor');
    setFormAc(room.hasAirConditioning);
    setFormProjector(room.hasProjector);
    setFormAudio(room.hasAudioSystem);
    setFormNotes(room.notes || '');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formBuilding.trim()) {
      setFormError('Classroom name and building are required.');
      return;
    }
    if (formCapacity <= 0) {
      setFormError('Capacity must be at least 1 seat.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const payload = {
      name: formName.trim(),
      building: formBuilding.trim(),
      capacity: Number(formCapacity),
      floor: formFloor,
      hasAirConditioning: formAc,
      hasProjector: formProjector,
      hasAudioSystem: formAudio,
      notes: formNotes
    };

    const res = editingRoom
      ? await updateClassroom(editingRoom.id, payload)
      : await addClassroom(payload);

    setSaving(false);

    if (!res.success) {
      setFormError(res.error || 'Failed to save classroom.');
      return;
    }
    setIsAddModalOpen(false);
  };

  const handleConfirmDelete = async (id: string) => {
    setActionError(null);
    const res = await deleteClassroom(id);
    setConfirmDeleteId(null);
    if (!res.success) {
      setActionError(res.error || 'Unable to delete classroom.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <h3 className="font-bold text-slate-900 text-base">Classroom & Hall Inventory</h3>
          <p className="text-xs text-slate-500">
            Manage campus venues, capacities, multimedia equipment, and building locations.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F3D2E] hover:bg-[#134E3A] text-white cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Classroom</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-700 font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search hall name or building..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F3D2E]/20"
          />
        </div>

        <select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer"
        >
          <option value="ALL">All Buildings ({classrooms.length})</option>
          {buildings.map(b => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredClassrooms.map(room => {
          const activeBookings = bookingCounts.get(room.id) || 0;
          const isConfirming = confirmDeleteId === room.id;

          return (
            <div key={room.id} className="p-4 bg-white rounded-xl border border-slate-200 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{room.name}</h4>
                    <p className="text-xs text-slate-500">{room.building}</p>
                    <span className="text-[11px] text-slate-400">{room.floor || 'Ground Floor'}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 tabular-nums">
                    {room.capacity} seats
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-600">
                  {room.hasAirConditioning && (
                    <span className="flex items-center gap-1">
                      <Wind className="w-3 h-3 text-slate-400" /> AC
                    </span>
                  )}
                  {room.hasProjector && (
                    <span className="flex items-center gap-1">
                      <Tv className="w-3 h-3 text-slate-400" /> Projector
                    </span>
                  )}
                  {room.hasAudioSystem && (
                    <span className="flex items-center gap-1">
                      <Volume2 className="w-3 h-3 text-slate-400" /> Audio
                    </span>
                  )}
                </div>

                {room.notes && (
                  <p className="text-[11px] text-slate-400 mt-2 line-clamp-2">{room.notes}</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 tabular-nums">{activeBookings} active bookings</span>

                {isConfirming ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleConfirmDelete(room.id)}
                      className="px-2 py-1 text-[11px] font-semibold bg-rose-600 text-white rounded cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(room)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                      title="Edit Classroom"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(room.id)}
                      className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded cursor-pointer"
                      title="Delete Classroom"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={editingRoom ? `Edit Classroom: ${editingRoom.name}` : 'Add Campus Classroom'}
        maxWidth="md"
      >
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Classroom Name *</label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. PB 003"
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Building *</label>
            <input
              type="text"
              value={formBuilding}
              onChange={(e) => setFormBuilding(e.target.value)}
              placeholder="e.g. Petroleum Building"
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Capacity *</label>
              <input
                type="number"
                value={formCapacity}
                onChange={(e) => setFormCapacity(Number(e.target.value))}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-semibold"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Floor</label>
              <input
                type="text"
                value={formFloor}
                onChange={(e) => setFormFloor(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="font-semibold text-slate-700 block">Facilities</span>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={formAc} onChange={(e) => setFormAc(e.target.checked)} />
                <span>AC</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={formProjector} onChange={(e) => setFormProjector(e.target.checked)} />
                <span>Projector</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={formAudio} onChange={(e) => setFormAudio(e.target.checked)} />
                <span>PA Audio</span>
              </label>
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Notes</label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>

          {formError && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 font-semibold rounded-lg">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 bg-[#0F3D2E] text-white font-semibold rounded-lg hover:bg-[#134E3A] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Classroom'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
