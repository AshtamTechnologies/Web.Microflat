/**
 * src/components/reports/ReportTable.jsx
 * Reusable, paginated, sortable data table for report results.
 * Supports desktop tabular view and mobile card view.
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SearchX,
  Eye,
  Columns3,
  ExternalLink,
} from 'lucide-react';
import {
  TableContainer,
  Th,
  Td,
  Card,
  Badge,
  Button,
  EmptyState,
  Drawer,
  Checkbox,
} from '../ui';
import { formatNumber } from '../../utils/format';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import {
  SHOW_REPORT_DEBUG_BADGES,
  SHOW_FRONTEND_CALC_FIELDS,
  getReportDebugMeta,
  getColumnSourceLabel,
  isFrontendOnlyField,
} from '../../pages/reports/reportDebugMeta';

/**
 * Resolves a badge variant for a status value.
 */
function resolveBadgeVariant(value, column, row) {
  if (typeof column.badgeVariant === 'function') {
    return column.badgeVariant(value, row);
  }
  if (!value) return 'neutral';

  const normalized = String(value).trim().toLowerCase();

  if (
    [
      'active', 'approved', 'won', 'completed', 'verified', 'delivered', 'open',
      'yes', 'clean realization', 'on track', 'within sla', 'on schedule', 'normal',
    ].includes(normalized) ||
    normalized.startsWith('normal (')
  ) {
    return 'active';
  }
  if (
    [
      'pending', 'draft', 'in negotiation', 'scheduled', 'under review',
      'moderate', 'moderate discount', 'due <=3d', 'due this week', 'manufacturing delay', 'urgent (<=3d)',
    ].includes(normalized) ||
    normalized.startsWith('moderate (')
  ) {
    return 'pending';
  }
  if (
    [
      'rejected', 'lost', 'cancelled', 'inactive', 'overdue', 'expired', 'failed',
      'no', 'critical', 'heavy discount',
    ].includes(normalized) ||
    normalized.startsWith('critical (') ||
    normalized.startsWith('breached')
  ) {
    return 'rejected';
  }
  if (['info', 'sent', 'in progress', 'funnel', 'lead channel'].includes(normalized)) {
    return 'info';
  }
  return 'neutral';
}

const PHONE_KEYS = new Set([
  'mobileno',
  'phone',
  'primarycontactphone',
  'phoneno',
  'contactphone',
]);

const EMAIL_KEYS = new Set([
  'email',
  'primarycontactemail',
]);

function renderContactLink(value, key) {
  if (value === null || value === undefined || value === '') return '—';
  const k = String(key || '').toLowerCase();
  const str = String(value).trim();
  if (!str) return '—';
  if (PHONE_KEYS.has(k)) {
    return (
      <a
        href={`tel:${str.replace(/\s+/g, '')}`}
        onClick={(e) => e.stopPropagation()}
        className="text-primary font-medium hover:underline"
      >
        {str}
      </a>
    );
  }
  if (EMAIL_KEYS.has(k)) {
    return (
      <a
        href={`mailto:${str}`}
        onClick={(e) => e.stopPropagation()}
        className="text-primary font-medium hover:underline break-all"
      >
        {str}
      </a>
    );
  }
  return null;
}

function resolveDefaultRowRoute(reportSlug, row) {
  if (!row) return null;

  if (reportSlug === 'pending-approvals') {
    return row.actionUrl || null;
  }

  if (reportSlug === 'pending-follow-up' || reportSlug === 'sales-activity') {
    const docType = String(row.documentType || '').toLowerCase();
    const docId = row.documentId ?? row.referenceId ?? row.id;
    if (!docId) return null;
    if (docType.includes('inquiry')) return `/inquiries/${docId}`;
    if (docType.includes('deal')) return `/deals/${docId}`;
    if (docType.includes('quotation') || docType.includes('quote')) return `/quotations/${docId}`;
    if (docType.includes('order')) return `/sales-orders/${docId}`;
    return null;
  }

  if (reportSlug === 'lost-business') {
    const docType = String(row.documentType || '').toLowerCase();
    const docId = row.documentId ?? row.referenceId ?? row.id;
    if (!docId) return null;
    if (docType.includes('inquiry')) return `/inquiries/${docId}`;
    if (docType.includes('deal')) return `/deals/${docId}`;
    if (docType.includes('order')) return `/sales-orders/${docId}`;
    if (docType.includes('quotation')) return `/quotations/${docId}`;
    return null;
  }

  if (reportSlug === 'inquiry-register') {
    const id = row.inquiryId ?? row.id;
    return id ? `/inquiries/${id}` : null;
  }
  if (reportSlug === 'deal-pipeline') {
    const id = row.dealId ?? row.id;
    return id ? `/deals/${id}` : null;
  }
  if (reportSlug === 'quotation-register' || reportSlug === 'quotation-expiry' || reportSlug === 'price-discount') {
    const id = row.quotationId ?? row.id;
    return id ? `/quotations/${id}` : null;
  }
  if (reportSlug === 'order-book' || reportSlug === 'pending-delivery') {
    const id = row.orderConfirmationId ?? row.orderId ?? row.id;
    return id ? `/sales-orders/${id}` : null;
  }
  if (reportSlug === 'client-directory' || reportSlug === 'client-business' || reportSlug === 'dormant-clients') {
    const id = row.clientId ?? row.id;
    return id ? `/clients/${id}` : null;
  }
  if (reportSlug === 'product-catalogue' || reportSlug === 'product-sales') {
    const id = row.productId ?? row.id;
    return id ? `/products/${id}` : null;
  }

  return null;
}

/**
 * Formats cell content based on column definition.
 */
function renderCellValue(column, row, index, enableContactLinks = false) {
  if (typeof column.render === 'function') {
    return column.render(row[column.key], row, index);
  }

  const rawValue = row[column.key];
  const value = typeof column.formatValue === 'function' ? column.formatValue(rawValue, row) : rawValue;

  if (enableContactLinks || column.format === 'phone' || column.format === 'email') {
    const linkNode = renderContactLink(value, column.format === 'phone' ? 'phone' : column.format === 'email' ? 'email' : column.key);
    if (linkNode) return linkNode;
  }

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

    case 'datetime':
      return formatDateTime(value);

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
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-primary font-medium hover:underline"
            >
              {displayVal}
            </a>
          );
        }
        return (
          <Link
            to={href}
            onClick={(e) => e.stopPropagation()}
            className="text-primary font-medium hover:underline"
          >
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

function getDefaultColWidth(col) {
  const labelLen = (col.label || col.key || '').length;
  const minFromLabel = Math.max(95, labelLen * 11 + 55);

  if (col.width) return Math.max(col.width, minFromLabel);
  if (col.key === '__actions' || col.key === 'actions') return 80;
  if (col.format === 'badge') return Math.max(130, minFromLabel);
  if (col.format === 'date') return Math.max(130, minFromLabel);
  if (col.format === 'number') return Math.max(135, minFromLabel);
  if (col.format === 'currency') return Math.max(145, minFromLabel);
  if (col.format === 'percent') return Math.max(120, minFromLabel);
  const k = (col.key || '').toLowerCase();
  if (k.includes('title') || k.includes('subject') || k.includes('description') || k.includes('reason') || k.includes('comment')) return Math.max(240, minFromLabel);
  if (k.includes('name') || k.includes('client') || k.includes('vendor')) return Math.max(200, minFromLabel);
  if (k.includes('no') || k.includes('code') || k.includes('ref')) return Math.max(140, minFromLabel);
  return Math.max(150, minFromLabel);
}

export default function ReportTable({
  columns = [],
  allColumns = null,
  data = [],
  totalCount = 0,
  pageNumber = 1,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
  sortConfig: controlledSortConfig,
  onSortChange,
  getRowRoute,
  isLoading = false,
  emptyMessage = 'No data found for the selected filters.',
  reportTitle = 'Report',
  reportSlug = '',
  mobileCardRenderer,
  className = '',
}) {
  const navigate = useNavigate();
  const [internalSortConfig, setInternalSortConfig] = useState({ key: null, direction: 'asc' });
  const sortConfig = controlledSortConfig || internalSortConfig;
  const [columnWidths, setColumnWidths] = useState({});
  const [resizingCol, setResizingCol] = useState(null);
  const [viewRow, setViewRow] = useState(null);

  const defaultHiddenSet = useMemo(
    () => new Set(columns.filter((c) => c.defaultVisible === false).map((c) => c.key)),
    [columns]
  );

  const [hiddenCols, setHiddenCols] = useState(() => defaultHiddenSet);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const colMenuRef = useRef(null);

  useEffect(() => {
    if (!colMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target)) {
        setColMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [colMenuOpen]);

  const toggleColumnVisibility = (colKey) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(colKey)) {
        next.delete(colKey);
      } else if (columns.length - next.size > 1) {
        next.add(colKey);
      }
      return next;
    });
  };

  // Filter visible columns and append Action column with View button if not present
  const visibleColumns = useMemo(
    () => columns.filter((c) => c.key === '__actions' || c.key === 'actions' || !hiddenCols.has(c.key)),
    [columns, hiddenCols]
  );

  const displayColumns = useMemo(() => {
    const hasActionCol = visibleColumns.some((c) => c.key === '__actions' || c.key === 'actions');
    if (hasActionCol) return visibleColumns;

    return [
      ...visibleColumns,
      {
        key: '__actions',
        label: 'Action',
        width: 80,
        align: 'center',
        render: (_, row) => (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              setViewRow(row);
            }}
            className="text-primary hover:bg-primary/10 flex items-center justify-center p-1.5 h-7 w-7 rounded-md mx-auto"
            title="View Record Details"
            aria-label="View record details"
          >
            <Eye size={15} />
          </Button>
        ),
      },
    ];
  }, [visibleColumns]);

  // Column drag-to-resize handler
  const handleResizeStart = (e, colKey) => {
    e.preventDefault();
    e.stopPropagation();
    setResizingCol(colKey);
    const startX = e.clientX;
    const initialWidth = columnWidths[colKey] || getDefaultColWidth(displayColumns.find((c) => c.key === colKey) || {});

    const onMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(75, initialWidth + deltaX);
      setColumnWidths((prev) => ({
        ...prev,
        [colKey]: newWidth,
      }));
    };

    const onMouseUp = () => {
      setResizingCol(null);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  // Calculate total table width to guarantee comfortable horizontal scrolling without squashing
  const totalTableWidth = useMemo(() => {
    return displayColumns.reduce((sum, col) => {
      return sum + (columnWidths[col.key] || getDefaultColWidth(col));
    }, 0);
  }, [displayColumns, columnWidths]);

  // Extract structured field list for View Details Modal
  const modalFields = useMemo(() => {
    if (!viewRow) return [];

    const fieldMap = new Map();

    // 1. First include all explicit columns from allColumns and columns
    const combinedCols = [
      ...(columns || []),
      ...(allColumns || []),
    ];

    combinedCols.forEach((col) => {
      if (!col || col.key === '__actions' || col.key === 'actions' || fieldMap.has(col.key)) return;
      fieldMap.set(col.key, {
        key: col.key,
        label: col.label || col.key,
        rendered: renderCellValue(col, viewRow, 0, true),
        raw: viewRow[col.key],
      });
    });

    // 2. Discover any additional properties returned by the backend API
    const skipKeys = new Set([
      'id', 'moduleId', 'referenceId', 'assignedToUserId', 'clientId', 'vendorId', 'productId',
      'projectId', 'dealId', 'inquiryId', 'quotationId', 'orderId', 'userId', 'companyId',
      'initiatedBy', 'pendingWithUserId', 'pendingWithRoleId', 'approverUserId', 'approverRoleId',
      'actionedBy', 'actionedOnBehalfOf', '__actions', 'actions', '_sourceParams',
    ]);

    Object.keys(viewRow).forEach((key) => {
      const isRawIdKey = /^.+Id$/.test(key);
      const isHiddenCalc = !SHOW_FRONTEND_CALC_FIELDS && isFrontendOnlyField(reportSlug, key);
      if (!fieldMap.has(key) && !skipKeys.has(key) && !isRawIdKey && !isHiddenCalc) {
        const raw = viewRow[key];
        if (typeof raw === 'function') return;

        const label =
          key === 'isActive'
            ? 'Active'
            : key
              .replace(/([A-Z])/g, ' $1')
              .replace(/^./, (s) => s.toUpperCase())
              .trim();

        let rendered = '—';
        if (raw !== null && raw !== undefined && raw !== '') {
          if (typeof raw === 'number') {
            const k = key.toLowerCase();
            if (k.includes('percent')) {
              rendered = `${raw}%`;
            } else if (
              k.includes('value') ||
              k.includes('amount') ||
              k.includes('cost') ||
              k.includes('price') ||
              k.includes('revenue') ||
              k.includes('rate') ||
              k.includes('margin') ||
              k.includes('variance')
            ) {
              rendered = `₹${raw.toLocaleString('en-IN')}`;
            } else {
              rendered = raw.toLocaleString('en-IN');
            }
          } else if (typeof raw === 'boolean') {
            rendered = raw ? 'Yes' : 'No';
          } else if (typeof raw === 'string') {
            const k = key.toLowerCase();
            if (k.includes('date') || k.endsWith('on')) {
              rendered = formatDate(raw);
            } else if (k.includes('status')) {
              rendered = (
                <Badge variant={resolveBadgeVariant(raw, { key }, viewRow)} size="sm">
                  {raw}
                </Badge>
              );
            } else {
              rendered = renderContactLink(raw, key) || raw;
            }
          } else if (Array.isArray(raw)) {
            rendered = `${raw.length} item(s)`;
          } else if (typeof raw === 'object') {
            rendered = JSON.stringify(raw);
          } else {
            rendered = String(raw);
          }
        }

        fieldMap.set(key, {
          key,
          label,
          rendered,
          raw,
        });
      }
    });

    return Array.from(fieldMap.values());
  }, [viewRow, columns, allColumns, reportSlug]);

  const handleSort = (colKey) => {
    const computeNext = (prev) => {
      if (prev.key === colKey) {
        if (prev.direction === 'asc') return { key: colKey, direction: 'desc' };
        return { key: null, direction: 'asc' };
      }
      return { key: colKey, direction: 'asc' };
    };

    if (onSortChange) {
      onSortChange(computeNext(sortConfig));
    } else {
      setInternalSortConfig(computeNext);
    }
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
    <div className={`space-y-3 ${className}`}>
      {/* ── Table Toolbar: Column Visibility Toggle (Desktop) ── */}
      {columns.length > 1 && (
        <div className="hidden md:flex items-center justify-end">
          <div className="relative" ref={colMenuRef}>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => setColMenuOpen((prev) => !prev)}
              icon={<Columns3 size={13} />}
            >
              Columns ({visibleColumns.length}/{columns.length})
            </Button>
            {colMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-60 max-h-72 overflow-y-auto rounded-xl border border-border bg-card shadow-lg p-2 z-30 space-y-1">
                <div className="flex items-center justify-between px-2 py-1 border-b border-border/60 mb-1">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Visible Columns
                  </span>
                  <button
                    type="button"
                    onClick={() => setHiddenCols(new Set(defaultHiddenSet))}
                    className="text-2xs font-medium text-primary hover:underline"
                  >
                    Reset columns
                  </button>
                </div>
                {columns.map((col) => {
                  const isVisible = !hiddenCols.has(col.key);
                  return (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-surface/70 cursor-pointer text-xs text-heading"
                    >
                      <Checkbox
                        checked={isVisible}
                        onChange={() => toggleColumnVisibility(col.key)}
                      />
                      <span className="truncate">{col.label || col.key}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── DESKTOP VIEW (>= md): Full Data Table ── */}
      <div className="hidden md:block">
        <Card padding="none" className="overflow-hidden border border-border bg-bg shadow-2xs">
          <TableContainer
            tableStyle={{ minWidth: `${totalTableWidth}px`, width: '100%' }}
            tableClassName="w-full text-left border-collapse text-xs table-auto"
          >
            <thead className="bg-surface/90 border-b border-border">
              <tr>
                {displayColumns.map((col, idx) => {
                  const isSorted = sortConfig.key === col.key;
                  const isAction = col.key === '__actions';
                  const isStickyFirst = idx === 0 && !isAction;
                  const currentWidth = columnWidths[col.key] || getDefaultColWidth(col);

                  return (
                    <Th
                      key={col.key || idx}
                      title={isAction ? undefined : 'Sorts the rows on this page'}
                      className={`select-none group/th transition-colors bg-surface border-b border-border text-xs font-semibold uppercase tracking-wider text-text-muted hover:bg-surface/80 ${
                        isAction ? 'cursor-default' : 'cursor-pointer'
                      } ${isStickyFirst ? 'sticky left-0 z-20 border-r border-border shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]' : ''}`}
                      style={{ width: `${currentWidth}px`, minWidth: `${currentWidth}px` }}
                      isResizing={resizingCol === col.key}
                      resizeHandler={isAction ? undefined : (e) => handleResizeStart(e, col.key)}
                      onClick={() => {
                        if (!isAction) handleSort(col.key);
                      }}
                    >
                      <div
                        className={`flex items-center gap-1.5 w-full min-w-0 ${
                          col.align === 'right'
                            ? 'justify-end text-right'
                            : col.align === 'center'
                              ? 'justify-center text-center'
                              : 'justify-between text-left'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate" title={col.label}>{col.label}</div>
                          {SHOW_REPORT_DEBUG_BADGES && (() => {
                            const srcLabel = getColumnSourceLabel(reportSlug, col.key);
                            if (!srcLabel) return null;
                            const isFrontend = srcLabel.startsWith('Frontend');
                            return (
                              <div
                                className={`mt-0.5 inline-block rounded px-1 py-0.2 font-mono text-[9px] font-normal normal-case tracking-normal ${
                                  isFrontend
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-primary/10 text-primary'
                                }`}
                                title={srcLabel}
                              >
                                {srcLabel}
                              </div>
                            );
                          })()}
                        </div>
                        {!isAction && (
                          <span className="shrink-0 text-text-muted">
                            {isSorted ? (
                              sortConfig.direction === 'asc' ? (
                                <ChevronUp size={14} className="text-primary" />
                              ) : (
                                <ChevronDown size={14} className="text-primary" />
                              )
                            ) : (
                              <span className="flex flex-col items-center -space-y-1.5 opacity-40 group-hover/th:opacity-90 group-hover/th:text-heading transition-all">
                                <ChevronUp size={11} />
                                <ChevronDown size={11} />
                              </span>
                            )}
                          </span>
                        )}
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
                    {displayColumns.map((col, cIdx) => (
                      <td key={`skel-cell-${cIdx}`} className="py-3.5 px-4 sm:px-5">
                        <div className="h-4 bg-surface rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sortedData.length === 0 ? (
                <tr>
                  <td colSpan={displayColumns.length || 1} className="py-16 text-center text-text-muted">
                    <EmptyState
                      icon={SearchX}
                      title={emptyMessage}
                      description="Try adjusting your filter parameters to view report data."
                    />
                  </td>
                </tr>
              ) : (
                sortedData.map((row, rowIdx) => {
                  const enableTableContactLinks =
                    reportSlug === 'dormant-clients' || reportSlug === 'client-directory';
                  const isOverdueRow =
                    (reportSlug === 'pending-delivery' || reportSlug === 'pending-approvals') &&
                    (row.isOverdue === true ||
                      row.isOverdue === 'Overdue' ||
                      (typeof row.daysLeft === 'number' && row.daysLeft < 0));
                  return (
                  <tr
                    key={row.id || rowIdx}
                    onClick={() => setViewRow(row)}
                    className={`group/tr transition-colors cursor-pointer ${
                      isOverdueRow
                        ? 'bg-danger/5 hover:bg-danger/10'
                        : 'hover:bg-surface/50'
                    }`}
                  >
                    {displayColumns.map((col, cIdx) => {
                      const currentWidth = columnWidths[col.key] || getDefaultColWidth(col);
                      const isStickyFirst = cIdx === 0 && col.key !== '__actions';
                      return (
                        <Td
                          key={col.key || cIdx}
                          style={{ width: `${currentWidth}px`, minWidth: `${currentWidth}px` }}
                          className={`py-3 px-4 sm:px-5 text-xs text-text border-b border-border/70 ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                                ? 'text-center'
                                : 'text-left'
                          } ${
                            isStickyFirst
                              ? `sticky left-0 z-10 border-r border-border shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] ${
                                  isOverdueRow
                                    ? 'border-l-4 border-l-danger bg-red-50 dark:bg-red-950 group-hover/tr:bg-red-100/80 dark:group-hover/tr:bg-red-900/80'
                                    : 'bg-bg group-hover/tr:bg-surface'
                                }`
                              : ''
                          }`}
                        >
                          {renderCellValue(col, row, rowIdx, enableTableContactLinks)}
                        </Td>
                      );
                    })}
                  </tr>
                  );
                })
              )}
            </tbody>
          </TableContainer>

          {/* Desktop Pagination */}
          {!isLoading && effectiveTotal > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface/30 text-xs text-text-muted">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Showing <strong className="text-heading font-medium">{startRecord}</strong> to{' '}
                  <strong className="text-heading font-medium">{endRecord}</strong> of{' '}
                  <strong className="text-heading font-medium">{effectiveTotal}</strong> records
                </span>
                {onPageSizeChange && (
                  <label className="inline-flex items-center gap-1.5 text-2xs text-text-muted">
                    <span>Rows:</span>
                    <select
                      aria-label="Rows per page"
                      value={pageSize}
                      onChange={(e) => onPageSizeChange(Number(e.target.value))}
                      className="rounded-md border border-border bg-card px-1.5 py-0.5 text-xs text-heading focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      {[10, 20, 50, 100].map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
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
                className="space-y-1.5 border border-border bg-card shadow-2xs cursor-pointer hover:border-primary/40 transition-colors"
                onClick={() => setViewRow(row)}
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

                <div className="pt-2 border-t border-border/40 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewRow(row);
                    }}
                    className="text-primary hover:bg-primary/10 flex items-center gap-1 text-2xs h-6 px-2"
                  >
                    <Eye size={12} />
                    <span>View Details</span>
                  </Button>
                </div>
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

      {/* ── View Details Drawer ── */}
      <Drawer
        isOpen={!!viewRow}
        onClose={() => setViewRow(null)}
        title={
          <div className="flex items-center gap-2">
            <span>{reportTitle || 'Record'} Details</span>
            {viewRow?.source && (
              <Badge
                variant={String(viewRow.source).toLowerCase().includes('approval') ? 'info' : 'neutral'}
                size="sm"
              >
                {viewRow.source}
              </Badge>
            )}
            {viewRow?.reference && (
              <span className="text-xs font-mono font-normal text-text-muted">
                ({viewRow.reference})
              </span>
            )}
          </div>
        }
        subtitle="Complete record breakdown, un-truncated fields, and timestamps."
        size="lg"
        footer={(() => {
          const route = viewRow
            ? (typeof getRowRoute === 'function' ? getRowRoute(viewRow) : resolveDefaultRowRoute(reportSlug, viewRow))
            : null;
          return (
            <div className="flex items-center justify-between gap-2 w-full">
              <div>
                {route && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={<ExternalLink size={14} />}
                    onClick={() => {
                      setViewRow(null);
                      navigate(route);
                    }}
                  >
                    Open
                  </Button>
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setViewRow(null)}
              >
                Close
              </Button>
            </div>
          );
        })()}
      >
        {viewRow && (
          <div className="space-y-4 py-1">
            {SHOW_REPORT_DEBUG_BADGES && (() => {
              const meta = getReportDebugMeta(reportSlug);
              if (!meta) return null;
              const isMerged = meta.mode.startsWith('Merged');
              return (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border bg-surface/60 px-3 py-2 text-xs">
                  <span className="font-semibold text-text-muted">QA Source:</span>
                  <Badge variant={isMerged ? 'info' : 'active'} size="sm">
                    {meta.mode}
                  </Badge>
                  {meta.sources.map((src) => (
                    <span
                      key={src}
                      className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-heading border border-border/70"
                    >
                      /api/reports/{src}
                    </span>
                  ))}
                </div>
              );
            })()}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-surface/30 p-4 rounded-xl border border-border">
              {modalFields.map((field) => {
                const k = field.key.toLowerCase();
                const isFullWidth =
                  k.includes('title') ||
                  k.includes('subject') ||
                  k.includes('comment') ||
                  k.includes('reason') ||
                  k.includes('remark') ||
                  k.includes('description');
                const fieldSource = SHOW_REPORT_DEBUG_BADGES
                  ? getColumnSourceLabel(reportSlug, field.key) || 'API (raw DTO)'
                  : null;
                const isFrontend = fieldSource?.startsWith('Frontend');

                return (
                  <div
                    key={field.key}
                    className={`space-y-1 ${isFullWidth ? 'sm:col-span-2' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        {field.label}
                      </span>
                      {fieldSource && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-normal shrink-0 ${
                            isFrontend
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {fieldSource}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-medium text-heading bg-card p-2.5 rounded-lg border border-border/60 break-words leading-relaxed">
                      {field.rendered}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
