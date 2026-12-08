/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bell, LogOut, CheckCircle2, KeyRound } from 'lucide-react';
import { useKNUSTStore } from '../../db/store';

interface NavbarProps {
  onOpenNotifications: () => void;
  onOpenTestSuite?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenNotifications,
  onOpenTestSuite
}) => {
  const { user, notifications, logout } = useKNUSTStore();
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const roleLabel =
    user?.role === 'ADMIN'
      ? 'Academic Affairs'
      : user?.role === 'LECTURER'
      ? 'Lecturer'
      : 'Student Cohort';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#0F3D2E] text-amber-200 flex items-center justify-center font-bold text-sm shrink-0">
            CoE
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate">
              KNUST Smart Class Scheduling
            </h1>
            <p className="text-[11px] text-slate-500 truncate">
              College of Engineering • Sem 1 2026/2027
            </p>
          </div>
        </div>

        {/* Zone 2: Authenticated Session Scope */}
        {user && (
          <div className="hidden md:flex items-center gap-3 text-xs text-slate-600 min-w-0">
            <span className="text-slate-400">{roleLabel}:</span>
            <span className="font-semibold text-slate-900 truncate max-w-[220px]">
              {user.displayName}
            </span>
            {user.sessionIdHint && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                <KeyRound className="w-3 h-3 text-slate-400" />
                {user.sessionIdHint}
              </span>
            )}
          </div>
        )}

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {user?.role === 'ADMIN' && onOpenTestSuite && (
            <button
              type="button"
              onClick={onOpenTestSuite}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Run 23 Automated Scheduling Verification Tests"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F3D2E]" />
              <span>Engine Check</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            aria-label="Open notifications"
          >
            <Bell className="w-4 h-4 text-slate-600" />
            <span className="hidden sm:inline">Alerts</span>
            {unreadCount > 0 && (
              <span className="bg-rose-600 text-white font-mono font-semibold text-[10px] px-1.5 py-0.2 rounded-full tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
            title="Sign out and end session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
