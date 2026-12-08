/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { runAllSchedulingTests, TestResult } from '../../services/testRunner';
import { useKNUSTStore } from '../../db/store';
import { Modal } from '../common/Modal';

interface TestSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TestSuiteModal: React.FC<TestSuiteModalProps> = ({ isOpen, onClose }) => {
  const { departments, studentGroups, courses, lecturers, classrooms, lectureSessions, notifications, auditHistory } = useKNUSTStore();
  const [results, setResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'ALL' | 'MERGED_CLASS' | 'CONFLICTS' | 'CANCELLATION_RESCHEDULING' | 'CSV_IMPORT'>('ALL');

  const runTests = () => {
    setIsRunning(true);
    setTimeout(() => {
      const res = runAllSchedulingTests({
        departments,
        studentGroups,
        courses,
        lecturers,
        classrooms,
        lectureSessions,
        notifications,
        auditHistory
      });
      setResults(res);
      setIsRunning(false);
    }, 80);
  };

  useEffect(() => {
    if (isOpen) runTests();
  }, [isOpen]);

  const totalTests = results.length;
  const passedTests = results.filter(r => r.passed).length;
  const totalExecutionMs = results.reduce((acc, r) => acc + r.executionMs, 0).toFixed(1);

  const filteredResults = results.filter(r =>
    activeCategory === 'ALL' ? true : r.category === activeCategory
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Scheduling Engine Verification Suite"
      subtitle="23 automated scenarios covering merged classes, conflicts, rescheduling, and CSV parsing"
      maxWidth="5xl"
    >
      <div className="space-y-4">
        <div className="bg-slate-900 p-5 rounded-xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base tabular-nums">
                Verification Result: {passedTests} / {totalTests} Passed
              </h3>
              <p className="text-xs text-slate-300 tabular-nums">
                Executed in {totalExecutionMs}ms
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={runTests}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Running...' : 'Re-run Suite'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${passedTests}/${totalTests})` },
              { id: 'MERGED_CLASS', label: 'Merged Classes (1–5)' },
              { id: 'CONFLICTS', label: 'Conflicts (6–9)' },
              { id: 'CANCELLATION_RESCHEDULING', label: 'Cancel & Reschedule (10–18)' },
              { id: 'CSV_IMPORT', label: 'CSV Parser (19–23)' }
            ] as const
          ).map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {filteredResults.map(test => (
            <div
              key={test.id}
              className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                test.passed ? 'bg-white border-slate-200' : 'bg-rose-50 border-rose-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {test.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-400">#{test.id}</span>
                    <h4 className="font-semibold text-slate-900">{test.name}</h4>
                  </div>
                  <p className="text-slate-600 mt-0.5">{test.message}</p>
                </div>
              </div>

              <div className="text-right shrink-0 font-mono text-[11px] tabular-nums">
                <span className={test.passed ? 'text-[#0F3D2E] font-semibold' : 'text-rose-700 font-semibold'}>
                  {test.passed ? 'PASS' : 'FAIL'}
                </span>
                <span className="block text-slate-400">{test.executionMs}ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
