/**
 * MetricCard.jsx — Reusable Dashboard KPI Metric Card.
 *
 * MicroFlat Design System:
 *   - Semantic tokens & typography (Inter + IBM Plex Mono)
 *   - Pulse skeleton animation when isLoading = true
 *   - Dynamic trend indicator (+% / -%)
 *   - Accessible button semantics when onClick is provided
 */

import { Card } from '../../../components/ui';
import { IconChevronRight, IconArrowUp, IconArrowDown } from '../../../constants/icons';

export default function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconColor = 'text-primary',
  iconBg = 'bg-primary/10',
  trend,
  trendType = 'neutral', // 'positive' | 'negative' | 'neutral'
  onClick,
  isLoading = false,
  currentStatus = false, // true = shows today's number, not affected by the Period filter
  className = '',
}) {
  if (isLoading) {
    return (
      <Card padding="md" className={`bg-bg relative overflow-hidden border border-border ${className}`}>
        <div className="flex items-start justify-between gap-3 animate-pulse">
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="h-3 bg-border/60 rounded w-24" />
            <div className="h-8 bg-border/80 rounded w-32" />
            <div className="h-2.5 bg-border/40 rounded w-20" />
          </div>
          <div className="w-10 h-10 rounded-xl bg-border/50 shrink-0" />
        </div>
      </Card>
    );
  }

  const isInteractive = Boolean(onClick);

  return (
    <Card
      padding="md"
      onClick={isInteractive ? onClick : undefined}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={(e) => {
        if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`bg-bg relative overflow-hidden border border-border group transition-all duration-200 ${
        isInteractive
          ? 'cursor-pointer hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5'
          : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span
              className="text-[11px] sm:text-xs font-semibold text-text-muted uppercase tracking-wide block truncate"
              title={label}
            >
              {label}
            </span>
            {isInteractive && (
              <IconChevronRight
                size={13}
                className="text-text-muted opacity-0 group-hover:opacity-100 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 ml-1"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-heading truncate">
            {value ?? '—'}
          </div>

          {(subtext || trend !== undefined) && (
            <div className="flex items-center gap-1.5 text-xs text-text-muted truncate">
              {trend !== undefined && (
                <span
                  className={`inline-flex items-center gap-0.5 font-medium px-1.5 py-0.2 rounded text-[11px] ${
                    trendType === 'positive'
                      ? 'bg-success/10 text-success'
                      : trendType === 'negative'
                      ? 'bg-danger/10 text-danger'
                      : 'bg-surface text-text-muted border border-border'
                  }`}
                >
                  {trendType === 'positive' && <IconArrowUp size={11} />}
                  {trendType === 'negative' && <IconArrowDown size={11} />}
                  {trend}
                </span>
              )}
              {subtext && <span className="truncate">{subtext}</span>}
            </div>
          )}

          {currentStatus && (
            <span
              className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface text-text-muted border border-border"
              title="Shows today's numbers. Not affected by the Period filter."
            >
              Current status
            </span>
          )}
        </div>

        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBg} ${iconColor}`}
            aria-hidden="true"
          >
            <Icon size={22} />
          </div>
        )}
      </div>
    </Card>
  );
}
