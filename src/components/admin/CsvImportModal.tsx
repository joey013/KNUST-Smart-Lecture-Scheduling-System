/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  ArrowRight,
  RefreshCw,
  Table,
  Check
} from 'lucide-react';
import {
  parseCsvText,
  autoDetectColumnMapping,
  validateCsvRows,
  DEFAULT_CSV_SAMPLE
} from '../../services/csvParser';
import { useKNUSTStore } from '../../db/store';
import { CsvColumnMapping, CsvValidationItem } from '../../types';
import { Modal } from '../common/Modal';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({ isOpen, onClose }) => {
  const { context, importOfficialDraft4, commitCsvImport } = useKNUSTStore();

  const [rawCsv, setRawCsv] = useState(DEFAULT_CSV_SAMPLE);
  const [step, setStep] = useState<'UPLOAD' | 'MAP' | 'PREVIEW'>('UPLOAD');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [validationItems, setValidationItems] = useState<CsvValidationItem[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoadingOfficial, setIsLoadingOfficial] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(true);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setRawCsv(text);
        processRawCsv(text);
      }
    };
    reader.readAsText(file);
  };

  const processRawCsv = (text: string) => {
    setErrorMsg(null);
    const { headers: parsedHeaders, rows: parsedRows } = parseCsvText(text);
    if (parsedHeaders.length === 0) {
      setErrorMsg('The CSV file appears to be empty or unreadable.');
      return;
    }
    setHeaders(parsedHeaders);
    setRows(parsedRows);
    setMapping(autoDetectColumnMapping(parsedHeaders));
    setStep('MAP');
  };

  const handleLoadOfficialDraft4 = async () => {
    setIsLoadingOfficial(true);
    setErrorMsg(null);
    const res = await importOfficialDraft4();
    setIsLoadingOfficial(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Could not import the official Draft 4 timetable.');
      return;
    }
    setImportSuccessMsg(
      `Imported ${res.importedCount} consolidated lecture sessions from KNUST CoE Draft 4 CSV and provisioned Session IDs for all cohorts and lecturers.`
    );
    setTimeout(() => {
      setImportSuccessMsg(null);
      setStep('UPLOAD');
      onClose();
    }, 1500);
  };

  const handleProceedToPreview = () => {
    if (!mapping) return;
    setValidationItems(validateCsvRows(rows, mapping, context));
    setStep('PREVIEW');
  };

  const handleConfirmImport = async () => {
    if (!mapping) return;
    setIsCommitting(true);
    setErrorMsg(null);
    const res = await commitCsvImport({
      csvText: rawCsv,
      mapping,
      replaceExisting
    });
    setIsCommitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to commit CSV import.');
      return;
    }

    setImportSuccessMsg(
      `Committed ${res.importedCount} lecture sessions and updated Cohort/Lecturer Session IDs.`
    );
    setTimeout(() => {
      setImportSuccessMsg(null);
      setStep('UPLOAD');
      onClose();
    }, 1500);
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([DEFAULT_CSV_SAMPLE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'KNUST_College_of_Engineering_Sample_Timetable.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const validCount = validationItems.filter(v => v.status === 'VALID').length;
  const warningCount = validationItems.filter(v => v.status === 'WARNING').length;
  const errorCount = validationItems.filter(v => v.status === 'ERROR').length;
  const importableCount = validCount + warningCount;

  const displayedPreviewItems =
    validationItems.length > 200
      ? [
          ...validationItems.filter(v => v.status === 'ERROR'),
          ...validationItems.filter(v => v.status === 'WARNING'),
          ...validationItems.filter(v => v.status === 'VALID')
        ].slice(0, 200)
      : validationItems;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="KNUST Timetable CSV Import"
      subtitle="Flexible column mapper, format validation, and automatic Session ID provisioning"
      maxWidth="5xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
              step === 'UPLOAD' ? 'bg-[#0F3D2E] text-white' : 'bg-slate-100 text-slate-700'
            }`}>1</span>
            <span className={step === 'UPLOAD' ? 'font-semibold text-slate-900' : 'text-slate-500'}>Upload / Source</span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
              step === 'MAP' ? 'bg-[#0F3D2E] text-white' : 'bg-slate-100 text-slate-700'
            }`}>2</span>
            <span className={step === 'MAP' ? 'font-semibold text-slate-900' : 'text-slate-500'}>Column Mapping</span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
              step === 'PREVIEW' ? 'bg-[#0F3D2E] text-white' : 'bg-slate-100 text-slate-700'
            }`}>3</span>
            <span className={step === 'PREVIEW' ? 'font-semibold text-slate-900' : 'text-slate-500'}>Validate & Commit</span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-lg flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {importSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-xs rounded-lg flex items-center gap-2">
            <Check className="w-4 h-4 text-[#0F3D2E]" />
            <span>{importSuccessMsg}</span>
          </div>
        )}

        {step === 'UPLOAD' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Table className="w-4 h-4 text-[#0F3D2E]" />
                  <span>KNUST CoE Draft 4 First Semester 2026/2027 CSV Ready</span>
                </h4>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Extracted from both Draft 4 PDFs (18 departments, Years 1–4, 884 consolidated rows, 112 merged sessions).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleLoadOfficialDraft4}
                  disabled={isLoadingOfficial}
                  className="px-3.5 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white font-semibold text-xs rounded-lg cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingOfficial ? 'animate-spin' : ''}`} />
                  <span>{isLoadingOfficial ? 'Importing...' : 'Import Official Draft 4'}</span>
                </button>
                <a
                  href="/KNUST_CoE_Draft4_First_Semester_2026_2027.csv"
                  download="KNUST_CoE_Draft4_First_Semester_2026_2027.csv"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 font-semibold text-xs rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </a>
              </div>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-slate-50/70">
              <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">Upload Custom Timetable CSV</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Select a CSV file from your device or paste raw CSV below.
              </p>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" id="csv-file-input" />
              <div className="mt-3 flex items-center justify-center gap-2">
                <label
                  htmlFor="csv-file-input"
                  className="px-4 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white font-semibold text-xs rounded-lg cursor-pointer"
                >
                  Browse File
                </label>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 font-semibold text-xs rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Sample CSV</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Paste CSV Data</span>
                </label>
                <button
                  type="button"
                  onClick={() => setRawCsv(DEFAULT_CSV_SAMPLE)}
                  className="text-xs text-[#0F3D2E] hover:underline cursor-pointer"
                >
                  Reset Sample
                </button>
              </div>
              <textarea
                rows={5}
                value={rawCsv}
                onChange={(e) => setRawCsv(e.target.value)}
                className="w-full text-xs font-mono p-3 bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#0F3D2E]/20"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => processRawCsv(rawCsv)}
                className="px-4 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white font-semibold text-xs rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Continue to Mapping</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {step === 'MAP' && mapping && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700">
              <span className="font-bold text-slate-900">{rows.length} rows detected.</span> Verify column mappings before validation.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {(Object.keys(mapping) as Array<keyof CsvColumnMapping>).map(fieldKey => (
                <div key={fieldKey} className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                  <label className="font-semibold text-slate-700 capitalize">
                    {fieldKey.replace(/([A-Z])/g, ' $1')}
                  </label>
                  <select
                    value={mapping[fieldKey]}
                    onChange={(e) => setMapping({ ...mapping, [fieldKey]: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-md font-medium"
                  >
                    <option value="">-- Ignore --</option>
                    {headers.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setStep('UPLOAD')}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleProceedToPreview}
                className="px-4 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white font-semibold text-xs rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Validate & Preview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {step === 'PREVIEW' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md font-semibold bg-emerald-50 text-[#0F3D2E] border border-emerald-200 inline-flex items-center gap-1 tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {validCount} Matched
                </span>
                {warningCount > 0 && (
                  <span className="px-2.5 py-1 rounded-md font-semibold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1 tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5" /> {warningCount} Auto-registered
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="px-2.5 py-1 rounded-md font-semibold bg-rose-50 text-rose-800 border border-rose-200 inline-flex items-center gap-1 tabular-nums">
                    <XCircle className="w-3.5 h-3.5" /> {errorCount} Errors
                  </span>
                )}
              </div>

              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                />
                <span>Replace existing timetable on import</span>
              </label>
            </div>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 font-semibold text-slate-700">
                  <tr>
                    <th className="py-2 px-3">Row</th>
                    <th className="py-2 px-3">Course</th>
                    <th className="py-2 px-3">Group</th>
                    <th className="py-2 px-3">Slot</th>
                    <th className="py-2 px-3">Venue</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedPreviewItems.map(item => (
                    <tr key={item.rowIndex} className={item.status === 'ERROR' ? 'bg-rose-50/40' : ''}>
                      <td className="py-2 px-3 font-mono text-slate-400">#{item.rowIndex}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">{item.data.courseCode || '-'}</td>
                      <td className="py-2 px-3">{item.data.studentGroupCode || '-'}</td>
                      <td className="py-2 px-3 font-mono tabular-nums">
                        {item.data.day} {item.data.startTime}–{item.data.endTime}
                      </td>
                      <td className="py-2 px-3">{item.data.classroomName || '-'}</td>
                      <td className="py-2 px-3 font-semibold">{item.status}</td>
                      <td className="py-2 px-3 text-[11px] text-slate-600">{item.messages.join(' • ') || 'OK'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setStep('MAP')}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Back
              </button>

              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={importableCount === 0 || isCommitting}
                className="px-4 py-2 bg-[#0F3D2E] hover:bg-[#134E3A] text-white text-xs font-semibold rounded-lg cursor-pointer inline-flex items-center gap-1.5 disabled:bg-slate-300 disabled:text-slate-500"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isCommitting ? 'Importing...' : `Import ${importableCount} Sessions`}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
