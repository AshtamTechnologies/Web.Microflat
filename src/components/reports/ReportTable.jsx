/**
 * src/components/reports/ReportTable.jsx
 * Reusable, paginated, sortable data table for report results.
 * Supports desktop tabular view and mobile card view.
 */

import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  SearchX,
} from 'lucide-react';
import {
  TableContainer,
  Th,
  Td,
  Card,
  Badge,
  Button,
  EmptyState,
} from '../ui';
import { formatNumber } from '../../utils/format';
import { formatDate } from '../../utils/dateUtils';

/**
 * Resolves a badge variant for a status value.
 */
function resolveBadgeVariant(value, column, row) {
  if (typeof column.badgeVariant === 'function') {
    return column.badgeVariant(value, row);
  }
  if (!value) return 'neutral';

  const normalized = String(value).trim().toLowerCase();

  if (['active', 'approved', 'won', 'completed', 'verified', 'delivered', 'open'].includes(normalized)) {
    return 'active';
  }
  if (['pending', 'draft', 'in negotiation', 'scheduled', 'under review'].includes(normalized)) {
    return 'pending';
  }
  if (['rejected', 'lost', 'cancelled', 'inactive', 'overdue', 'expired', 'failed'].includes(normalized)) {
    return 'rejected';
  }
  if (['info', 'sent', 'in progress'].includes(normalized)) {
    return 'info';
  }
  return 'neutral';
}

/**
 * Formats cell content based on column definition.
 */
function renderCellValue(column, row, index) {
  if (typeof column.render === 'function') {
    return column.render(row[column.key], row, index);
  }

  const value = row[column.key];

  switch (column.format) {
    case 'currency': {
      if (value === null || value === undefined || value === '') return '—';
      if (typeof value === 'string' && (value.startsWith('₹') || value.startsWith('$') || value.startsWith('€'))) {
        return value;
      }
      return `₹${formatNumber(value)}`;
    }
    case 'number':
      return value === null || value === undefined || value === '' ? '—' : formatNumber(value);

    case 'percent': {
      if (value === null || value === undefined || value === '') return '—';
      if (typeof value === 'string' && value.endsWith('%')) return value;
      return `${formatNumber(value)}%`;
    }
    case 'date':
      return formatDate(value);

    case 'badge':
      return (
        <Badge variant={resolveBadgeVariant(value, column, row)} size="sm">
          {value !== null && value !== undefined && value !== '' ? String(value) : '—'}
        </Badge>
      );

    case 'link': {
      const href = typeof column.getHref === 'function' ? column.getHref(row) : column.href;
      const displayVal = value !== null && value !== undefined && value !== '' ? String(value) : '—';
      if (href) {
        if (href.startsWith('http://') || href.startsWith('https://')) {
          return (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">
              {displayVal}
            </a>
          );
        }
        return (
          <Link to={href} className="text-primary font-medium hover:underline">
            {displayVal}
          </Link>
        );
      }
      return displayVal;
    }

    case 'text':
    default:
      return value !== null && value !== undefined && value !== '' ? String(value) : '—';
  }
}

export default function ReportTable({
  columns = [],
  data = [],
  totalCount = 0,
  pageNumber = 1,
  pageSize = 20,
  onPageChange,
  isLoading = false,
  emptyMessage = 'No data found for the selected filters.',
  mobileCardRenderer,
  className = '',
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (colKey) => {
    setSortConfig((prev) => {
      if (prev.key === colKey) {
        if (prev.direction === 'asc') return { key: colKey, direction: 'desc' };
        return { key: null, direction: 'asc' };
      }
      return { key: colKey, direction: 'asc' };
    });
  };

  const sortedData = useMemo(() => {
    if (!sortConfig.key || !Array.isArray(data)) return data || [];
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortConfig.direction === 'asc'
        ? String(aVal).localeCompare(String(bVal), undefined, { numeric: true })
        : String(bVal).localeCompare(String(aVal), undefined, { numeric: true });
    });
  }, [data, sortConfig]);

  const effectiveTotal = totalCount > 0 ? totalCount : data.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));
  const startRecord = effectiveTotal === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const endRecord = Math.min(pageNumber * pageSize, effectiveTotal);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* ── DESKTOP VIEW (>= md): Full Data Table ── */}
      <div className="hidden md:block">
        <Card padding="none" className="overflow-hidden border border-border bg-bg shadow-2xs">
          <TableContainer
            tableStyle={{ width: '100%' }}
            tableClassName="w-full text-left border-collapse text-xs table-fixed"
          >
            <thead className="bg-surface/90 border-b border-border">
              <tr>
                {columns.map((col, idx) => {
                  const isSorted = sortConfig.key === col.key;
                  return (
                    <Th
                      key={col.key || idx}
                      className="cursor-pointer select-none group/th transition-colors hover:bg-surface"
                      style={col.width ? { width: col.width } : undefined}
                      onClick={() => handleSort(col.key)}
                    >
                      <div className="flex items-center justify-between gap-1 w-full min-w-0">
                        <span className="truncate">{col.label}</span>
                        <span className="shrink-0 text-text-muted">
                          {isSorted ? (
                            sortConfig.direction === 'asc' ? (
                              <ChevronUp size={14} className="text-primary" />
                            ) : (
                              <ChevronDown size={14} className="text-primary" />
                            )
                          ) : (
                            <ArrowUpDown size={12} className="opacity-0 group-hover/th:opacity-60 transition-opacity" />
                          )}
                        </span>
                      </div>
                    </Th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-border bg-bg">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, rIdx) => (
                  <tr key={`skel-${rIdx}`} className="animate-pulse">
                    {columns.map((_, cIdx) => (
                      <td key={`skel-cell-${cIdx}`} className="py-3.5 px-4">
                        <div className="h-4 bg-surface rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sortedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length || 1} className="py-16 text-center text-text-muted">
                    <EmptyState
                      icon={SearchX}
                      title={emptyMessage}
                      description="Try adjusting your filter parameters to view report data."
                    />
                  </td>
                </tr>
              ) : (
                sortedData.map((row, rowIdx) => (
                  <tr
                    key={row.id || rowIdx}
                    className="transition-colors hover:bg-surface/50"
                  >
                    {columns.map((col, cIdx) => (
                      <Td
                        key={col.key || cIdx}
                        style={col.width ? { width: col.width } : undefined}
                        className={`py-3 px-4 ${col.align === 'right' ? 'text-right' : ''}`}
                      >
                        {renderCellValue(col, row, rowIdx)}
                      </Td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </TableContainer>

          {/* Desktop Pagination */}
          {!isLoading && effectiveTotal > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface/30 text-xs text-text-muted">
              <div>
                Showing <strong className="text-heading font-medium">{startRecord}</strong> to{' '}
                <strong className="text-heading font-medium">{endRecord}</strong> of{' '}
                <strong className="text-heading font-medium">{effectiveTotal}</strong> records
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onPageChange?.(pageNumber - 1)}
                  disabled={pageNumber <= 1}
                  className="h-7 px-2"
                >
                  <ChevronLeft size={14} className="mr-0.5" />
                  Previous
                </Button>

                <span className="font-mono tabular-nums px-2">
                  Page {pageNumber} of {totalPages}
                </span>

                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onPageChange?.(pageNumber + 1)}
                  disabled={pageNumber >= totalPages}
                  className="h-7 px-2"
                >
                  Next
                  <ChevronRight size={14} className="ml-0.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── MOBILE VIEW (< md): Card List ── */}
      <div className="block md:hidden space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <Card key={`m-skel-${idx}`} padding="sm" className="animate-pulse space-y-2 border border-border">
              <div className="h-4 bg-surface rounded w-1/2" />
              <div className="h-3 bg-surface rounded w-3/4" />
              <div className="h-3 bg-surface rounded w-1/3" />
            </Card>
          ))
        ) : sortedData.length === 0 ? (
          <div className="p-8 text-center bg-surface border border-border rounded-xl">
            <SearchX size={24} className="mx-auto text-text-muted opacity-60 mb-2" />
            <p className="text-xs font-semibold text-heading">{emptyMessage}</p>
            <p className="text-2xs text-text-muted mt-0.5">
              Try adjusting your filter parameters to view report data.
            </p>
          </div>
        ) : (
          sortedData.map((row, rowIdx) =>
            mobileCardRenderer ? (
              <React.Fragment key={row.id || rowIdx}>
                {mobileCardRenderer(row, rowIdx)}
              </React.Fragment>
            ) : (
              <Card
                key={row.id || rowIdx}
                padding="sm"
                className="space-y-1.5 border border-border bg-card shadow-2xs"
              >
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-center justify-between text-xs py-1 border-b border-border/40 last:border-b-0"
                  >
                    <span className="text-text-muted font-medium">{col.label}</span>
                    <span className="text-foreground font-semibold text-right">
                      {renderCellValue(col, row, rowIdx)}
                    </span>
                  </div>
                ))}
              </Card>
            )
          )
        )}

        {/* Mobile Pagination */}
        {!isLoading && effectiveTotal > 0 && (
          <div className="flex items-center justify-between text-xs text-text-muted px-1 pt-2">
            <span>
              Page {pageNumber} of {totalPages} ({effectiveTotal} records)
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onPageChange?.(pageNumber - 1)}
                disabled={pageNumber <= 1}
                className="h-7 px-2"
              >
                <ChevronLeft size={14} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onPageChange?.(pageNumber + 1)}
                disabled={pageNumber >= totalPages}
                className="h-7 px-2"
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

ReportTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      format: PropTypes.oneOf(['text', 'currency', 'number', 'percent', 'date', 'badge', 'link']),
      width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      align: PropTypes.oneOf(['left', 'center', 'right']),
      render: PropTypes.func,
      getHref: PropTypes.func,
      href: PropTypes.string,
      badgeVariant: PropTypes.func,
    })
  ).isRequired,
  data: PropTypes.array,
  totalCount: PropTypes.number,
  pageNumber: PropTypes.number,
  pageSize: PropTypes.number,
  onPageChange: PropTypes.func,
  isLoading: PropTypes.bool,
  emptyMessage: PropTypes.string,
  mobileCardRenderer: PropTypes.func,
  className: PropTypes.string,
};
