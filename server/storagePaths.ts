/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';

export const IS_VERCEL = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

export function resolveDataDir(): string {
  if (process.env.KNUST_DATA_DIR) {
    return path.resolve(process.env.KNUST_DATA_DIR);
  }
  if (IS_VERCEL) {
    return path.resolve('/tmp', 'knust-schedule-data');
  }
  return path.resolve(process.cwd(), 'data');
}

export function resolveDraft4CsvPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'KNUST_CoE_Draft4_First_Semester_2026_2027.csv'),
    path.resolve(process.cwd(), 'dist', 'KNUST_CoE_Draft4_First_Semester_2026_2027.csv'),
    path.resolve(process.cwd(), 'KNUST_CoE_Draft4_First_Semester_2026_2027.csv')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}
