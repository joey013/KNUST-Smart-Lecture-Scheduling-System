/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST SMART CLASS SCHEDULING SYSTEM
 * College of Engineering, Kwame Nkrumah University of Science and Technology (KNUST), Ghana
 */

import React, { useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { NotificationCenter } from './components/layout/NotificationCenter';
import { StudentDashboard } from './components/student/StudentDashboard';
import { LecturerDashboard } from './components/lecturer/LecturerDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { TestSuiteModal } from './components/admin/TestSuiteModal';
import { LoginPortal } from './components/auth/LoginPortal';
import { useKNUSTStore } from './db/store';
import { CheckCircle2 } from 'lucide-react';

export default function App() {
  const { user, isAuthenticated } = useKNUSTStore();

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isTestSuiteOpen, setIsTestSuiteOpen] = useState(false);

  if (!isAuthenticated || !user) {
    return <LoginPortal />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans antialiased">
      <Navbar
        onOpenNotifications={() => setIsNotificationOpen(true)}
        onOpenTestSuite={user.role === 'ADMIN' ? () => setIsTestSuiteOpen(true) : undefined}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {user.role === 'STUDENT' && (
          <StudentDashboard
            selectedGroupId={user.entityId}
            onOpenNotifications={() => setIsNotificationOpen(true)}
          />
        )}

        {user.role === 'LECTURER' && (
          <LecturerDashboard selectedLecturerId={user.entityId} />
        )}

        {user.role === 'ADMIN' && (
          <AdminDashboard onOpenTestSuite={() => setIsTestSuiteOpen(true)} />
        )}
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-[#0F3D2E] text-amber-200 font-bold text-xs flex items-center justify-center">
              CoE
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Kwame Nkrumah University of Science and Technology (KNUST)
              </p>
              <p className="text-[11px] text-slate-500">
                College of Engineering • Smart Class Scheduling System
              </p>
            </div>
          </div>

          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setIsTestSuiteOpen(true)}
              className="text-[#0F3D2E] hover:underline flex items-center gap-1.5 font-medium cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verify Engine (23 Tests)</span>
            </button>
          )}
        </div>
      </footer>

      <NotificationCenter
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
      />

      {user.role === 'ADMIN' && (
        <TestSuiteModal
          isOpen={isTestSuiteOpen}
          onClose={() => setIsTestSuiteOpen(false)}
        />
      )}
    </div>
  );
}
