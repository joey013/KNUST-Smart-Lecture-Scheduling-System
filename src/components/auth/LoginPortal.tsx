/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  GraduationCap,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import { useKNUSTStore } from '../../db/store';

type LoginTab = 'STUDENT' | 'LECTURER' | 'ADMIN';

export const LoginPortal: React.FC = () => {
  const {
    adminConfigured,
    isLoading,
    fetchAuthStatus,
    claimAdminPasscode,
    loginWithAdminPasscode,
    loginWithSessionId
  } = useKNUSTStore();

  const [activeTab, setActiveTab] = useState<LoginTab>('STUDENT');
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [showConfirmPasscode, setShowConfirmPasscode] = useState(false);
  const [showHelpNote, setShowHelpNote] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAuthStatus();
  }, []);

  const handleTabSwitch = (tab: LoginTab) => {
    setActiveTab(tab);
    setErrorMsg(null);
    setShowHelpNote(false);
  };

  const handleSessionLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = sessionIdInput.trim();
    if (!trimmed) {
      setErrorMsg(
        activeTab === 'STUDENT'
          ? 'Please enter your Student Cohort Session ID.'
          : 'Please enter your Lecturer Staff Session ID.'
      );
      return;
    }
    const mode = activeTab === 'LECTURER' ? 'LECTURER' : 'STUDENT';
    const res = await loginWithSessionId(trimmed, mode);
    if (!res.success) {
      setErrorMsg(res.error || 'Unable to verify Session ID.');
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (adminConfigured === false) {
      if (adminPasscode.trim().length < 8) {
        setErrorMsg('Administrator passcode must be at least 8 characters.');
        return;
      }
      if (adminPasscode !== confirmPasscode) {
        setErrorMsg('Passcodes do not match.');
        return;
      }
      const res = await claimAdminPasscode(adminPasscode);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to complete administrator setup.');
      }
      return;
    }

    if (!adminPasscode.trim()) {
      setErrorMsg('Please enter your administrator passcode.');
      return;
    }
    const res = await loginWithAdminPasscode(adminPasscode);
    if (!res.success) {
      if (res.needsSetup) {
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error || 'Invalid administrator passcode.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] flex flex-col justify-center items-center px-5 py-10">
      <div className="w-full max-w-[380px] flex flex-col items-center">
        {/* Institutional Lockup */}
        <div className="flex items-center gap-3.5 mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#084723] flex items-center justify-center shadow-xs shrink-0">
            <span className="text-[#FACC15] font-extrabold text-lg tracking-tight">CoE</span>
          </div>
          <div className="h-9 w-px bg-[#084723]/55" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#084723]">
              KNUST • GHANA
            </p>
            <p className="text-[15px] font-bold text-[#084723] mt-0.5">
              College of Engineering
            </p>
          </div>
        </div>

        {/* Portal Title & Subtitle */}
        <div className="text-center mb-6">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#084723] leading-[1.15] tracking-tight">
            Smart Class
            <br />
            Scheduling Portal
          </h1>
          <p className="text-sm text-slate-500 mt-2.5 font-medium">
            Log in to access your dashboard
          </p>
        </div>

        {/* Role Selector (Student / Lecturer / Admin) */}
        <div
          className="w-full grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100 border border-slate-200 mb-5"
          role="tablist"
          aria-label="Select login role"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'STUDENT'}
            onClick={() => handleTabSwitch('STUDENT')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'STUDENT'
                ? 'bg-[#084723] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'LECTURER'}
            onClick={() => handleTabSwitch('LECTURER')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'LECTURER'
                ? 'bg-[#084723] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Lecturer</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ADMIN'}
            onClick={() => handleTabSwitch('ADMIN')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'ADMIN'
                ? 'bg-[#084723] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Sign-In Form */}
        {activeTab !== 'ADMIN' ? (
          <form onSubmit={handleSessionLogin} className="w-full space-y-3.5">
            <div className="relative">
              <User className="w-4 h-4 text-[#084723] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sessionIdInput}
                onChange={(e) => setSessionIdInput(e.target.value)}
                placeholder={
                  activeTab === 'STUDENT'
                    ? 'Student Session ID (e.g. STU-CEY1-...)'
                    : 'Staff Session ID (e.g. LEC-GYASI-...)'
                }
                aria-label={activeTab === 'STUDENT' ? 'Student Session ID' : 'Staff Session ID'}
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-11 pr-4 py-3 text-sm bg-white border border-slate-200 rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#084723]/20 focus:border-[#084723] font-mono uppercase tracking-wide transition-colors"
              />
            </div>

            {errorMsg && (
              <div className="px-4 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-full bg-[#084723] hover:bg-[#0B5A2D] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
            >
              <span>{isLoading ? 'Verifying...' : 'Login'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSubmit} className="w-full space-y-3.5">
            {adminConfigured === false && (
              <div className="px-4 py-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-[#084723] text-center">
                <span className="font-semibold block">First-Launch Administrator Setup</span>
                <span className="text-[11px] text-slate-600">
                  Create an 8+ character passcode to initialize Academic Affairs access.
                </span>
              </div>
            )}

            <div className="relative">
              <Lock className="w-4 h-4 text-[#084723] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPasscode ? 'text' : 'password'}
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder={
                  adminConfigured === false ? 'Create Admin Passcode' : 'Administrator Passcode'
                }
                aria-label="Administrator Passcode"
                autoComplete={adminConfigured === false ? 'new-password' : 'current-password'}
                className="w-full pl-11 pr-11 py-3 text-sm bg-white border border-slate-200 rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#084723]/20 focus:border-[#084723] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPasscode(prev => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
              >
                {showPasscode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            {adminConfigured === false && (
              <div className="relative">
                <Lock className="w-4 h-4 text-[#084723] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirmPasscode ? 'text' : 'password'}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Confirm Passcode"
                  aria-label="Confirm Administrator Passcode"
                  autoComplete="new-password"
                  className="w-full pl-11 pr-11 py-3 text-sm bg-white border border-slate-200 rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#084723]/20 focus:border-[#084723] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPasscode(prev => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label={showConfirmPasscode ? 'Hide confirm passcode' : 'Show confirm passcode'}
                >
                  {showConfirmPasscode ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="px-4 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-full bg-[#084723] hover:bg-[#0B5A2D] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
            >
              <span>
                {isLoading
                  ? 'Authenticating...'
                  : adminConfigured === false
                  ? 'Initialize & Login'
                  : 'Login'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Secondary Recovery / Help Link */}
        <button
          type="button"
          onClick={() => setShowHelpNote(prev => !prev)}
          className="mt-5 text-xs font-medium text-[#084723] underline underline-offset-4 hover:text-[#0B5A2D] cursor-pointer"
        >
          {activeTab === 'ADMIN' ? 'Forgot Passcode?' : 'Forgot Session ID?'}
        </button>

        {showHelpNote && (
          <div className="mt-3 w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 text-[11px] text-slate-600 text-center leading-relaxed">
            {activeTab === 'ADMIN'
              ? 'Administrator passcodes can be rotated by setting ADMIN_ACCESS_CODE in the server environment and restarting.'
              : 'Request a replacement or newly issued Session ID from College of Engineering Academic Affairs.'}
          </div>
        )}

        {/* Footer Wordmark */}
        <p className="mt-8 text-xs font-medium text-slate-400 tracking-wide">
          KNUST CoE
        </p>
      </div>
    </div>
  );
};
