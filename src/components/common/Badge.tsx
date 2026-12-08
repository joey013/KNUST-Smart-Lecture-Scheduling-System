/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SessionStatus } from '../../types';

interface BadgeProps {
  status?: SessionStatus | 'MERGED' | 'FREE' | 'VALID' | 'WARNING' | 'ERROR';
  children?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<BadgeProps> = ({ status, children, className = '', size = 'sm' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  switch (status) {
    case 'SCHEDULED':
      return (
        <span className={`inline-flex items-center font-medium rounded border border-emerald-200/80 bg-emerald-50/70 text-emerald-800 ${sizeClasses} ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
          {children || 'Scheduled'}
        </span>
      );
    case 'CANCELLED':
      return (
        <span className={`inline-flex items-center font-semibold rounded border border-rose-200 bg-rose-50 text-rose-800 ${sizeClasses} ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mr-1.5" />
          {children || 'Cancelled'}
        </span>
      );
    case 'RESCHEDULED':
      return (
        <span className={`inline-flex items-center font-semibold rounded border border-amber-200 bg-amber-50 text-amber-800 ${sizeClasses} ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mr-1.5" />
          {children || 'Rescheduled'}
        </span>
      );
    case 'MERGED':
      return (
        <span className={`inline-flex items-center font-medium rounded border border-indigo-200 bg-indigo-50/80 text-indigo-800 ${sizeClasses} ${className}`}>
          {children || 'Merged'}
        </span>
      );
    case 'FREE':
      return (
        <span className={`inline-flex items-center font-medium rounded border border-slate-200 bg-slate-100 text-slate-700 ${sizeClasses} ${className}`}>
          {children || 'Free'}
        </span>
      );
    case 'VALID':
      return (
        <span className={`inline-flex items-center font-medium rounded bg-emerald-50 text-emerald-800 border border-emerald-200 ${sizeClasses} ${className}`}>
          {children || 'Valid'}
        </span>
      );
    case 'WARNING':
      return (
        <span className={`inline-flex items-center font-medium rounded bg-amber-50 text-amber-800 border border-amber-200 ${sizeClasses} ${className}`}>
          {children || 'Warning'}
        </span>
      );
    case 'ERROR':
      return (
        <span className={`inline-flex items-center font-medium rounded bg-rose-50 text-rose-800 border border-rose-200 ${sizeClasses} ${className}`}>
          {children || 'Error'}
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center font-medium rounded bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses} ${className}`}>
          {children}
        </span>
      );
  }
};
