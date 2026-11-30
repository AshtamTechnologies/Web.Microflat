/**
 * src/components/reports/ReportSummaryCards.jsx
 * KPI metric summary cards for report pages.
 * Supports number, currency, percent, and text formats.
 * Stacks vertically on mobile and displays horizontally on desktop.
 */

import React from 'react';
import { Card } from '../ui';
import { formatNumber } from '../../utils/format';

/**
 * Formats a summary metric value based on the specified format type.
 * @param {string|number} value
 * @param {'number'|'currency'|'percent'|'text'} [format]
 * @returns {string}
 */
export function formatSummaryValue(value, format = 'text') {
  if (value === null || value === undefined || value === '') return '—';

  switch (format) {
    case 'currency': {
      if (typeof value === 'string' && (value.startsWith('₹') || value.startsWith('$') || value.startsWith('€'))) {
        return value;
      }
      return `₹${formatNumber(value)}`;
    }
    case 'number':
      return formatNumber(value);
    case 'percent': {
      if (typeof value === 'string' && value.endsWith('%')) {
        return value;
      }
      return `${formatNumber(value)}%`;
    }
    case 'text':
    default:
      return String(value);
  }
}

/**
 * Resolves the primary and secondary display values for a summary item.
 * Supports backend ReportTotalDto schema: { label, count, value }
 */
export function resolveCardDisplay(item) {
  const hasCount = item.count !== undefined && item.count !== null;
  const hasValue = item.value !== undefined && item.value !== null && Number(item.value) !== 0;

  if (hasValue) {
    const isCurrency =
      item.format === 'currency' ||
      /value|revenue|amount|total|sales|cost|orders/i.test(item.label || '');

    const formattedVal = isCurrency
      ? `₹${formatNumber(item.value)}`
      : formatSummaryValue(item.value, item.format);

    return {
      main: formattedVal,
      sub: hasCount && item.count > 0 ? `${formatNumber(item.count)} records` : null,
    };
  }

  if (hasCount) {
    return {
      main: formatNumber(item.count),
      sub: null,
    };
  }

  return {
    main: formatSummaryValue(item.value, item.format),
    sub: null,
  };
}

export default function ReportSummaryCards({ summary = [], isLoading = false, className = '' }) {
  if (isLoading) {
    const skeletonCount = summary?.length > 0 ? summary.length : 4;
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr gap-3 ${className}`}>
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <div key={i} className="h-20 bg-muted/40 animate-pulse rounded-lg border border-border/50" />
        ))}
      </div>
    );
  }

  if (!summary || !Array.isArray(summary) || summary.length === 0) {
    return null;
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr gap-3 ${className}`}>
      {summary.map((item, idx) => {
        const Icon = item.icon;
        const display = resolveCardDisplay(item);

        return (
          <Card
            key={idx}
            padding="sm"
            className="flex items-center gap-3 border border-border bg-card shadow-2xs hover:border-border/80 transition-colors"
          >
            {Icon && (
              <div
                className={`p-2.5 rounded-lg border shrink-0 ${
                  item.color || 'text-primary bg-primary/10 border-primary/20'
                }`}
              >
                <Icon size={18} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-muted truncate font-medium">{item.label}</p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <p className="text-lg font-bold text-heading tracking-tight">
                  {display.main}
                </p>
                {display.sub && (
                  <span className="text-2xs text-text-muted font-normal">
                    ({display.sub})
                  </span>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
