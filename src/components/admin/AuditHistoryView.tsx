/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useKNUSTStore } from '../../db/store';

export const AuditHistoryView: React.FC = () => {
  const { auditHistory } = useKNUSTStore();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditHistory.filter(item => {
      if (actionFilter !== 'ALL' && item.action !== actionFilter) return false;
      if (q) {
        return (
          item.details.toLowerCase().includes(q) ||
          item.performedBy.name.toLowerCase().includes(q) ||
          item.sessionId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditHistory, actionFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <h3 className="font-semibold text-slate-900 text-sm">Scheduling Audit Ledger</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable log of schedule creations, cancellations, reschedulings, merges, and batch timetable imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter actor or details..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]/20 focus:border-[#0F3D2E]"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700"
          >
            <option value="ALL">All Actions ({auditHistory.length})</option>
            <option value="CREATED">Created</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="MERGED">Merged</option>
            <option value="IMPORT">CSV Import</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No audit records found matching criteria.
          </div>
        ) : (
          filteredHistory.slice(0, 100).map(entry => (
            <div key={entry.id} className="p-4 hover:bg-slate-50/70 transition-colors text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${
                    entry.action === 'CANCELLED'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : entry.action === 'RESCHEDULED'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : entry.action === 'MERGED'
                      ? 'bg-slate-100 text-slate-700 border border-slate-200'
                      : entry.action === 'IMPORT'
                      ? 'bg-[#0F3D2E]/10 text-[#0F3D2E] border border-[#0F3D2E]/20'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {entry.action}
                  </span>
                  <span className="font-semibold text-slate-900">{entry.details}</span>
                </div>

                <div className="flex items-center gap-2 text-slate-500 text-[11px] flex-wrap">
                  <span>Actor: <strong className="text-slate-700">{entry.performedBy.name}</strong> ({entry.performedBy.role})</span>
                  <span>•</span>
                  <span className="font-mono">Ref: {entry.sessionId}</span>
                </div>
              </div>

              <div className="text-right text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                {new Date(entry.timestamp).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
