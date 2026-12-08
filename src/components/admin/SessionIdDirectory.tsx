/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { KeyRound, Copy, Check, RefreshCw, Search, GraduationCap, UserCheck } from 'lucide-react';
import { SessionIdRecord, useKNUSTStore } from '../../db/store';

export const SessionIdDirectory: React.FC = () => {
  const { fetchAdminSessionIds, rotateSessionId } = useKNUSTStore();

  const [students, setStudents] = useState<SessionIdRecord[]>([]);
  const [lecturers, setLecturers] = useState<SessionIdRecord[]>([]);
  const [activeType, setActiveType] = useState<'STUDENT' | 'LECTURER'>('STUDENT');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rotatingKey, setRotatingKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const loadDirectory = async () => {
    setLoading(true);
    const res = await fetchAdminSessionIds();
    if (res.success) {
      setStudents(res.students || []);
      setLecturers(res.lecturers || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const filteredRecords = useMemo(() => {
    const source = activeType === 'STUDENT' ? students : lecturers;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      r => r.code.toLowerCase().includes(q) || r.sessionId.toLowerCase().includes(q)
    );
  }, [activeType, students, lecturers, search]);

  const handleCopy = async (sessionId: string) => {
    try {
      await navigator.clipboard.writeText(sessionId);
      setCopiedId(sessionId);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setStatusNote(`Session ID: ${sessionId}`);
    }
  };

  const handleRotate = async (rec: SessionIdRecord) => {
    setRotatingKey(rec.entityId);
    setStatusNote(null);
    const res = await rotateSessionId(rec.role, rec.entityId);
    setRotatingKey(null);
    if (res.success && res.record) {
      if (rec.role === 'STUDENT') {
        setStudents(prev => prev.map(item => (item.entityId === rec.entityId ? res.record! : item)));
      } else {
        setLecturers(prev => prev.map(item => (item.entityId === rec.entityId ? res.record! : item)));
      }
      setStatusNote(`Issued new Session ID ${res.record.sessionId} for ${res.record.code}.`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0F3D2E]" />
            <span>Session ID Registry & Access Control</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Distribute Cohort and Lecturer Session IDs to grant scoped timetable access. Rotating an ID revokes prior active tokens immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDirectory}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {statusNote && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
          {statusNote}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setActiveType('STUDENT')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeType === 'STUDENT' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#0F3D2E]" />
            <span>Student Cohorts ({students.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveType('LECTURER')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeType === 'LECTURER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-[#0F3D2E]" />
            <span>Lecturers ({lecturers.length})</span>
          </button>
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or Session ID..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F3D2E]/20"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="max-h-[460px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
              <tr>
                <th className="py-2.5 px-4">{activeType === 'STUDENT' ? 'Student Cohort' : 'Lecturer'}</th>
                <th className="py-2.5 px-4">Issued Session ID</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-400">
                    Loading Session IDs...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-400">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.slice(0, 120).map(rec => (
                  <tr key={rec.entityId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{rec.code}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-800 tracking-wide">{rec.sessionId}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(rec.sessionId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                        >
                          {copiedId === rec.sessionId ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-500" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRotate(rec)}
                          disabled={rotatingKey === rec.entityId}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 text-slate-700 font-medium cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${rotatingKey === rec.entityId ? 'animate-spin' : ''}`} />
                          <span>Rotate</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filteredRecords.length > 120 && (
          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500">
            Showing first 120 of {filteredRecords.length} entries. Use the search box to filter specific cohorts or lecturers.
          </div>
        )}
      </div>
    </div>
  );
};
