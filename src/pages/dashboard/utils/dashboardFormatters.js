/**
 * dashboardFormatters.js — Formatters for Dashboard metrics, charts, and tables.
 */

import { formatNumber } from '../../../utils/format';

/**
 * Formats a currency value with standard Indian compact notation (Cr, L, K).
 * e.g. 15000000 -> ₹1.50 Cr, 450000 -> ₹4.50 L, 25000 -> ₹25.0 K
 */
export function formatCompactINR(val) {
  if (val === null || val === undefined || val === '') return '₹0';
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num)) return '₹0';

  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  }
  return `${sign}₹${formatNumber(abs)}`;
}

/**
 * Standard Indian Rupee string formatting with grouping.
 */
export function formatFullINR(val) {
  if (val === null || val === undefined || val === '') return '₹0';
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num)) return '₹0';
  return `₹${formatNumber(num, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/**
 * Formats percentage with safe bounds.
 */
export function formatPercent(val) {
  if (val === null || val === undefined || isNaN(val)) return '0%';
  const num = Number(val);
  return `${num.toFixed(1)}%`;
}

/** Local (not UTC) YYYY-MM-DD, so Indian-time dates never shift by a day. */
export function toLocalISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DEFAULT_PRESET = 'THIS_MONTH';
export const FY_PRESET_PREFIX = 'FY_';

/** Quick ranges shown at the top of the Period dropdown. */
export const QUICK_PRESETS = [
  { value: 'TODAY', label: 'Today' },
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'LAST_MONTH', label: 'Last Month' },
  { value: 'THIS_QUARTER', label: 'This Quarter' },
  { value: 'LAST_30_DAYS', label: 'Last 30 Days' },
];

export const CUSTOM_PRESET = { value: 'CUSTOM', label: 'Custom range…' };

/**
 * Calculates start and end dates from a preset key.
 * Financial-year presets look up their dates from the Financial Year Setup list.
 */
export function getDatesFromPreset(preset, financialYears = []) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based
  const today = toLocalISO(now);

  if (typeof preset === 'string' && preset.startsWith(FY_PRESET_PREFIX)) {
    const fyId = preset.slice(FY_PRESET_PREFIX.length);
    const fy = financialYears.find((f) => String(f.id ?? f.financialYearId) === fyId);
    if (fy && fy.startDate && fy.endDate) {
      return { fromDate: fy.startDate, toDate: fy.endDate };
    }
    return { fromDate: undefined, toDate: undefined };
  }

  switch (preset) {
    case 'TODAY':
      return { fromDate: today, toDate: today };
    case 'THIS_MONTH':
      return { fromDate: toLocalISO(new Date(year, month, 1)), toDate: today };
    case 'LAST_MONTH':
      return {
        fromDate: toLocalISO(new Date(year, month - 1, 1)),
        toDate: toLocalISO(new Date(year, month, 0)),
      };
    case 'THIS_QUARTER': {
      const qMonth = Math.floor(month / 3) * 3;
      return {
        fromDate: toLocalISO(new Date(year, qMonth, 1)),
        toDate: toLocalISO(new Date(year, qMonth + 3, 0)),
      };
    }
    case 'LAST_30_DAYS':
      return { fromDate: toLocalISO(new Date(year, month, now.getDate() - 29)), toDate: today };
    case 'ALL':
    default:
      return { fromDate: undefined, toDate: undefined };
  }
}

/** Whole days an approval request has been waiting, from when it was raised. */
export function daysWaiting(item) {
  const raw = item?.initiatedOn || item?.createdOn;
  if (!raw) return null;
  const started = new Date(raw);
  if (isNaN(started.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - started.getTime()) / 86400000));
}
