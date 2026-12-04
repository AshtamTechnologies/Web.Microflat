/**
 * ChartCard.jsx — Reusable Card container for Dashboard Charts and Analytical Widgets.
 */

import { Card, EmptyState, ErrorBanner } from '../../../components/ui';
import { IconChevronRight } from '../../../constants/icons';
import { Link } from 'react-router-dom';

export default function ChartCard({
  title,
  subtitle,
  badge,
  actionText,
  actionLink,
  onAction,
  isLoading = false,
  error = null,
  isEmpty = false,
  currentStatus = false, // true = shows today's numbers, not affected by the Period filter
  emptyTitle = 'No data available',
  emptyDescription = 'There is no data to display for the selected period.',
  children,
  className = '',
  minHeight = 'min-h-[300px]',
}) {
  return (
    <Card padding="md" className={`bg-bg border border-border flex flex-col ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/60 mb-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-heading text-sm sm:text-base truncate">{title}</h3>
            {badge}
            {currentStatus && (
              <span
                className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface text-text-muted border border-border"
                title="Shows today's numbers. Not affected by the Period filter."
              >
                Current status
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-text-muted mt-0.5 truncate">{subtitle}</p>
          )}
        </div>

        {/* Action Link / Button */}
        {(actionLink || onAction) && (
          <div className="shrink-0">
            {actionLink ? (
              <Link
                to={actionLink}
                state={{ from: '/dashboard' }}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover hover:underline transition-colors py-1 px-1.5 rounded"
              >
                <span>{actionText || 'View Details'}</span>
                <IconChevronRight size={13} aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={onAction}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover hover:underline transition-colors py-1 px-1.5 rounded cursor-pointer"
              >
                <span>{actionText || 'Action'}</span>
                <IconChevronRight size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      <div className={`flex-1 flex flex-col ${isLoading || error || isEmpty ? 'justify-center' : 'justify-start'} ${minHeight} relative`}>
        {isLoading ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 space-y-3 animate-pulse">
            <div className="w-full h-40 bg-border/40 rounded-xl" />
            <div className="flex gap-4 w-1/2 justify-center">
              <div className="h-3 bg-border/60 rounded w-16" />
              <div className="h-3 bg-border/60 rounded w-16" />
              <div className="h-3 bg-border/60 rounded w-16" />
            </div>
          </div>
        ) : error ? (
          <div className="p-4 flex items-center justify-center">
            <ErrorBanner message={typeof error === 'string' ? error : error?.message || 'Could not load this section.'} />
          </div>
        ) : isEmpty ? (
          <div className="p-4 flex items-center justify-center">
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              className="py-4"
            />
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}
