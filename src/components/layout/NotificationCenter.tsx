/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bell, Clock, AlertTriangle, ArrowRight, BookOpen, Layers, X } from 'lucide-react';
import { useKNUSTStore } from '../../db/store';
import { NotificationItem } from '../../types';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose
}) => {
  const { user, notifications, markNotificationAsRead, markAllNotificationsAsRead } = useKNUSTStore();
  const isStudent = user?.role === 'STUDENT';
  const [filter, setFilter] = useState<'ALL' | 'CANCELLATION' | 'RESCHEDULE' | 'MERGED'>('ALL');

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter(notif => {
    if (isStudent && notif.type === 'MERGED_CLASS') return false;
    if (filter === 'ALL') return true;
    if (filter === 'CANCELLATION') return notif.type === 'CANCELLATION';
    if (filter === 'RESCHEDULE') return notif.type === 'RESCHEDULE';
    if (filter === 'MERGED') return !isStudent && notif.type === 'MERGED_CLASS';
    return true;
  });

  const unreadCount = filteredNotifications.filter(n => !n.isRead).length;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/35 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-xl flex flex-col border-l border-slate-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">Schedule Alerts</h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread update${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsAsRead()}
                className="text-xs text-[#0F3D2E] hover:underline font-medium px-2 py-1 rounded cursor-pointer"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Close alerts"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 gap-1.5 text-xs">
          {(isStudent
            ? ([
                { id: 'ALL', label: 'All' },
                { id: 'CANCELLATION', label: 'Cancellations' },
                { id: 'RESCHEDULE', label: 'Rescheduled' }
              ] as const)
            : ([
                { id: 'ALL', label: 'All' },
                { id: 'CANCELLATION', label: 'Cancellations' },
                { id: 'RESCHEDULE', label: 'Rescheduled' },
                { id: 'MERGED', label: 'Merged' }
              ] as const)
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Bell className="w-8 h-8 mx-auto mb-2 stroke-1 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">No schedule alerts</p>
              <p className="text-xs text-slate-400 mt-1">
                Cancellations and reschedules for your classes will appear here.
              </p>
            </div>
          ) : (
            filteredNotifications.map(item => (
              <NotificationCard
                key={item.id}
                item={item}
                onMarkRead={() => markNotificationAsRead(item.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const NotificationCard: React.FC<{ item: NotificationItem; onMarkRead: () => void }> = ({
  item,
  onMarkRead
}) => {
  const getIcon = () => {
    switch (item.type) {
      case 'CANCELLATION':
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />;
      case 'RESCHEDULE':
        return <Clock className="w-3.5 h-3.5 text-amber-600" />;
      case 'MERGED_CLASS':
        return <Layers className="w-3.5 h-3.5 text-indigo-600" />;
      default:
        return <BookOpen className="w-3.5 h-3.5 text-emerald-700" />;
    }
  };

  return (
    <div
      onClick={onMarkRead}
      className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
        item.isRead ? 'border-slate-200 bg-white opacity-80' : 'border-slate-300 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-slate-50 border border-slate-200/80">
            {getIcon()}
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {item.type.replace('_', ' ')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!item.isRead && <span className="w-2 h-2 rounded-full bg-[#0F3D2E]" title="Unread" />}
          <span className="text-[11px] text-slate-400 tabular-nums">
            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      <h4 className="font-semibold text-slate-900 text-sm mt-2">{item.title}</h4>
      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.message}</p>

      {item.details && (
        <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 text-xs space-y-1 border border-slate-200/80">
          {item.details.originalTime && (
            <div className="flex items-center gap-1.5 text-slate-600">
              <span className="text-slate-400">Original:</span>
              <span className="line-through text-slate-500 tabular-nums">{item.details.originalTime}</span>
              {item.details.originalRoom && <span className="text-slate-400">({item.details.originalRoom})</span>}
            </div>
          )}

          {item.details.newTime && (
            <div className="flex items-center gap-1.5 font-medium text-[#0F3D2E]">
              <ArrowRight className="w-3 h-3 shrink-0" />
              <span className="tabular-nums">Moved to: {item.details.newTime}</span>
              {item.details.newRoom && <span className="font-semibold">in {item.details.newRoom}</span>}
            </div>
          )}

          {item.details.reason && (
            <div className="text-slate-600 pt-1 border-t border-slate-200/60 mt-1">
              <span className="font-medium text-slate-700">Reason: </span>
              {item.details.reason}
            </div>
          )}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
        <span>{item.authorName}</span>
        {item.courseCodes.length > 0 && (
          <span className="font-mono text-slate-600">{item.courseCodes.join(', ')}</span>
        )}
      </div>
    </div>
  );
};
