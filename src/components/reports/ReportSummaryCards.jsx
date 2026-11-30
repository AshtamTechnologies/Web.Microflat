/**
 * src/components/reports/ReportSummaryCards.jsx
 * KPI metric summary cards for report pages.
 * Supports number, currency, percent, and text formats.
 * Stacks vertically on mobile and displays horizontally on desktop.
 */

import React from 'react';
import PropTypes from 'prop-types';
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
              <p className="text-lg font-bold text-heading tracking-tight mt-0.5">
                {formatSummaryValue(item.value, item.format)}
              </p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

ReportSummaryCards.propTypes = {
  summary: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      format: PropTypes.oneOf(['number', 'currency', 'percent', 'text']),
      icon: PropTypes.elementType,
      color: PropTypes.string,
    })
  ),
  isLoading: PropTypes.bool,
  className: PropTypes.string,
};
