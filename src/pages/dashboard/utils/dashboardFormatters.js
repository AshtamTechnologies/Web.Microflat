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
