/**
 * src/components/reports/ReportSummaryCards.jsx
 * KPI metric summary cards for report pages.
 * Supports number, currency, percent, and text formats.
 * Stacks vertically on mobile and displays horizontally on desktop.
 */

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

function resolveFilterValue(item, summaryFilter) {
  if (!summaryFilter || !item) return null;
  if (typeof summaryFilter.resolveValue === 'function') {
    return summaryFilter.resolveValue(item);
  }
  const raw = summaryFilter.valueFrom === 'value' ? item.value : item.label;
  if (raw === undefined || raw === null || raw === '') return null;
  const str = String(raw).trim();
  if (/^total$/i.test(str) || /^all$/i.test(str)) return null;
  return str;
}

export default function ReportSummaryCards({
  summary = [],
  isLoading = false,
  summaryFilter = null,
  activeFilters = {},
  onCardFilterToggle = null,
  className = '',
}) {
  if (isLoading) {
    const skeletonCount = summary?.length > 0 ? Math.min(summary.length, 6) : 4;
    return (
      <div className={`overflow-x-auto pb-1 ${className}`}>
        <div className="flex items-stretch gap-3 min-w-full">
          {Array.from({ length: skeletonCount }).map((_, i) => (
            <div key={i} className="flex-1 min-w-[200px] h-20 bg-muted/40 animate-pulse rounded-lg border border-border/50" />
          ))}
        </div>
      </div>
    );
  }

  if (!summary || !Array.isArray(summary) || summary.length === 0) {
    return null;
  }

  const filterKey = summaryFilter?.key;
  const currentFilterVal = filterKey ? activeFilters?.[filterKey] : undefined;

  return (
    <div className={`overflow-x-auto pb-1 ${className}`}>
      <div className="flex items-stretch gap-3 min-w-full">
        {summary.map((item, idx) => {
        const Icon = item.icon;
        const display = resolveCardDisplay(item);
        const targetVal = summaryFilter ? resolveFilterValue(item, summaryFilter) : null;
        const isClickable = Boolean(filterKey && targetVal && onCardFilterToggle);
        const isActive =
          isClickable &&
          currentFilterVal !== undefined &&
          currentFilterVal !== null &&
          currentFilterVal !== '' &&
          String(currentFilterVal).toLowerCase() === String(targetVal).toLowerCase();

        const cardBody = (
          <>
            {Icon && (
              <div
                className={`p-2.5 rounded-lg border shrink-0 ${
                  item.color || 'text-primary bg-primary/10 border-primary/20'
                }`}
              >
                <Icon size={18} />
              </div>
            )}
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-text-muted truncate font-medium">{item.label}</p>
                {isActive && (
                  <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    Filtered
                  </span>
                )}
              </div>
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
          </>
        );

        if (isClickable) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onCardFilterToggle(filterKey, isActive ? '' : targetVal)}
              className={`flex-1 min-w-[200px] sm:min-w-[210px] flex items-center gap-3 rounded-xl border p-3 shadow-2xs transition-all cursor-pointer text-left ${
                isActive
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-surface/40'
              }`}
            >
              {cardBody}
            </button>
          );
        }

        return (
          <Card
            key={idx}
            padding="sm"
            className="flex-1 min-w-[200px] sm:min-w-[210px] flex items-center gap-3 border border-border bg-card shadow-2xs hover:border-border/80 transition-colors"
          >
            {cardBody}
          </Card>
        );
      })}
      </div>
    </div>
  );
}
