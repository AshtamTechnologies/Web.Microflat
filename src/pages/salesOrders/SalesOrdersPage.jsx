/**
 * SalesOrdersPage.jsx — Order Confirmations (Sales Orders) list page.
 *
 * Route: /sales-orders
 * Aligned with Frontend-API-Guide.md §5.4g.
 */

import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  createColumnHelper,
} from '@tanstack/react-table';
import {
  IconAdd,
  IconDownload,
  IconSalesOrder,
  IconView,
  IconEdit,
} from '../../constants/icons';
import {
  PageHeader,
  Button,
  DataTable,
  TableToolbar,
  TableActions,
  Badge,
  SearchableSelect,
  DatePicker,
  IconButton,
} from '../../components/ui';
import { useSalesOrdersContext } from '../../context/SalesOrdersContext';
import {
  formatCurrency,
  getOrderStatusBadgeVariant,
} from '../../models/salesOrders/orderConfirmationModel';
import { formatDate } from '../../utils/dateUtils';
import { triggerPdfDownload } from '../../utils/fileHelpers';

const ORDER_STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

function getOrderSourceDisplay(order) {
  const isDirect = order.orderSource === true || order.isDirectOrder === true;
  const isQuotation = order.orderSource === false || order.isDirectOrder === false || order.quotationId != null;
  return {
    isDirect,
    isQuotation,
    label: order.orderSourceName || (isDirect ? 'Direct' : isQuotation ? 'Quotation' : ''),
  };
}

const SOURCE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Sources' },
  { value: 'QUOTATION', label: 'Quotation Orders' },
  { value: 'DIRECT', label: 'Direct Orders' },
];

const columnHelper = createColumnHelper();

export default function SalesOrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { salesOrders = [], refreshSalesOrders, lookups, isLoading } = useSalesOrdersContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState(() => searchParams.get('fromDate') || '');
  const [toDate, setToDate] = useState(() => searchParams.get('toDate') || '');

  useEffect(() => {
    const urlFrom = searchParams.get('fromDate');
    const urlTo = searchParams.get('toDate');
    const urlStatus = searchParams.get('status');
    if (urlFrom !== null) setFromDate(urlFrom);
    if (urlTo !== null) setToDate(urlTo);
    if (urlStatus !== null) setStatusFilter(urlStatus);
  }, [searchParams]);
  const [sorting, setSorting] = useState([]);
  const [columnSizing, setColumnSizing] = useState({});

  const statusFilterOptions = useMemo(() => {
    if (Array.isArray(lookups?.statuses) && lookups.statuses.length > 0) {
      return [
        { value: 'ALL', label: 'All Statuses' },
        ...lookups.statuses.map((st) => {
          const val = typeof st === 'string' ? st : (st.statusName || st.value || st.status || '');
          const lbl = typeof st === 'string' ? st : (st.statusName || st.label || st.status || val);
          return { value: val, label: lbl };
        }),
      ];
    }
    return ORDER_STATUS_FILTER_OPTIONS;
  }, [lookups]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== 'ALL' || sourceFilter !== 'ALL' || fromDate || toDate
  );

  function handleResetFilters() {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setFromDate('');
    setToDate('');
  }

  // Sync server-side list when filters change
  useEffect(() => {
    if (typeof refreshSalesOrders === 'function') {
      const params = {};
      if (sourceFilter === 'DIRECT') params.orderSource = true;
      else if (sourceFilter === 'QUOTATION') params.orderSource = false;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      refreshSalesOrders(params);
    }
  }, [sourceFilter, statusFilter, fromDate, toDate, debouncedSearch, refreshSalesOrders]);

  const filteredData = useMemo(() => {
    return salesOrders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) {
        return false;
      }

      const { isDirect, isQuotation } = getOrderSourceDisplay(order);
      if (sourceFilter === 'QUOTATION' && !isQuotation) {
        return false;
      }
      if (sourceFilter === 'DIRECT' && !isDirect) {
        return false;
      }

      if (fromDate && order.orderConfirmationDate && order.orderConfirmationDate < fromDate) {
        return false;
      }

      if (toDate && order.orderConfirmationDate && order.orderConfirmationDate > toDate) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const combined = [
          order.orderConfirmationNo,
          order.orderSourceName,
          order.quotationNo,
          order.inquiryNo,
          order.clientName,
          order.clientPoNo,
          order.contactPerson,
          order.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!combined.includes(q)) return false;
      }

      return true;
    });
  }, [salesOrders, statusFilter, sourceFilter, fromDate, toDate, searchQuery]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('orderConfirmationNo', {
        header: 'Order Confirmation',
        size: 165,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <Link
                to={`/sales-orders/${row.id}`}
                className="font-mono font-bold text-primary hover:underline text-xs tracking-wide block"
              >
                {info.getValue()}
              </Link>
              <span className="font-mono text-2xs text-text-muted">
                {row.orderConfirmationDate ? formatDate(row.orderConfirmationDate) : '—'}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor('orderSourceName', {
        header: 'Source',
        size: 110,
        cell: (info) => {
          const row = info.row.original;
          const source = getOrderSourceDisplay(row);
          if (!source.label) return <span className="text-xs text-text-muted">—</span>;
          return (
            <Badge variant={source.isDirect ? 'warning' : 'info'} size="sm">
              {source.label}
            </Badge>
          );
        },
      }),
      columnHelper.accessor('clientName', {
        header: 'Client / Quotation',
        size: 220,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <div
                className="font-semibold text-heading text-xs truncate max-w-[210px]"
                title={info.getValue()}
              >
                {info.getValue()}
              </div>
              <div className="font-mono text-2xs text-text-muted flex items-center gap-1.5 mt-0.5">
                {row.quotationNo ? (
                  row.quotationId ? (
                    <Link
                      to={`/quotations/${row.quotationId}`}
                      className="text-primary hover:underline"
                    >
                      {row.quotationNo}
                    </Link>
                  ) : (
                    <span>{row.quotationNo}</span>
                  )
                ) : (
                  <span className="text-text-muted">—</span>
                )}
                {row.inquiryNo && <span>· {row.inquiryNo}</span>}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('clientPoNo', {
        header: 'Client PO',
        size: 155,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <div className="font-mono font-semibold text-xs text-heading">
                {info.getValue() || '—'}
              </div>
              {row.clientPoDate && (
                <div className="font-mono text-2xs text-text-muted">
                  {formatDate(row.clientPoDate)}
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('expectedDeliveryDate', {
        header: 'Expected Delivery',
        size: 140,
        cell: (info) => (
          <span className="font-mono text-xs text-text-muted">
            {info.getValue() ? formatDate(info.getValue()) : '—'}
          </span>
        ),
      }),
      columnHelper.accessor('grandTotal', {
        header: () => <span className="w-full text-right block">Total</span>,
        size: 140,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-right font-mono font-semibold text-xs text-heading">
              {formatCurrency(info.getValue(), row.currency)}
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        size: 120,
        cell: (info) => {
          const status = info.getValue();
          return (
            <Badge variant={getOrderStatusBadgeVariant(status)} size="sm">
              {status}
            </Badge>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'ACTIONS',
        size: 120,
        enableResizing: false,
        cell: ({ row }) => {
          const order = row.original;
          const isDraft = (order.status || order.orderStatus || '').toLowerCase() === 'draft';
          return (
            <div className="flex items-center justify-end gap-1 w-full">
              <IconButton
                icon={IconDownload}
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerPdfDownload(
                    `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                    {
                      title: 'Order Confirmation',
                      documentType: 'Sales Order Confirmation',
                      fileName: `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                      quotationNo: order.quotationNo,
                      clientName: order.clientName,
                      poNumber: order.clientPoNo,
                      expectedDeliveryDate: order.expectedDeliveryDate,
                      totalAmount: `${order.currency} ${order.grandTotal}`,
                      remarks: `Status: ${order.status} | Source: ${order.orderSourceName}`,
                    }
                  );
                }}
                title="Download Order Confirmation PDF"
                aria-label="Download Order Confirmation PDF"
                className="hover:text-primary hover:bg-surface"
              />
              <IconButton
                icon={IconView}
                size="sm"
                variant="ghost"
                onClick={() => navigate(`/sales-orders/${order.id}`)}
                title="View Sales Order"
                aria-label="View Sales Order"
                className="hover:text-primary hover:bg-surface"
              />
              {isDraft ? (
                <IconButton
                  icon={IconEdit}
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate(`/sales-orders/${order.id}/edit`)}
                  title="Edit Draft Sales Order"
                  aria-label="Edit Draft Sales Order"
                  className="hover:text-primary hover:bg-surface"
                />
              ) : (
                <span className="w-8 h-8 shrink-0 inline-block" aria-hidden="true" />
              )}
            </div>
          );
        },
      }),
    ],
    [navigate]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      columnSizing,
    },
    onSortingChange: setSorting,
    onColumnSizingChange: setColumnSizing,
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title="Sales Orders"
        subtitle="Order confirmations generated from Confirmed quotations after receiving client POs."
        icon={<IconSalesOrder size={24} className="text-primary" />}
        actions={
          <Button
            type="button"
            variant="primary"
            onClick={() => navigate('/sales-orders/new')}
            icon={IconAdd}
          >
            New Sales Order
          </Button>
        }
      />

      <TableToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search OC no, PO no, quotation, client..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        <div className="w-full sm:w-40">
          <SearchableSelect
            id="sales-order-source-filter"
            placeholder="All Sources"
            searchPlaceholder="Search sources..."
            options={SOURCE_FILTER_OPTIONS}
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          />
        </div>

        <div className="w-full sm:w-44">
          <SearchableSelect
            id="sales-order-status-filter"
            placeholder="All Statuses"
            searchPlaceholder="Search statuses..."
            options={statusFilterOptions}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>

        <div className="w-full sm:w-44 sm:min-w-[170px]">
          <DatePicker
            id="sales-order-from-date"
            size="sm"
            placeholder="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="w-full sm:w-44 sm:min-w-[170px]">
          <DatePicker
            id="sales-order-to-date"
            size="sm"
            placeholder="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </TableToolbar>

      <DataTable
        table={table}
        columns={columns}
        isLoading={isLoading}
        totalCount={filteredData.length}
        entityName="sales orders"
        emptyTitle="No sales orders found"
        emptyDescription={
          hasActiveFilters
            ? 'No sales orders match your active search and filter criteria.'
            : 'No sales orders have been created yet.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="text-xs text-primary"
            >
              Clear filters
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => navigate('/sales-orders/new')}
              className="text-xs"
            >
              <IconAdd size={14} className="mr-1.5" />
              New Sales Order
            </Button>
          )
        }
        renderMobileCard={(row) => {
          const order = row.original;
          return (
            <div
              key={order.id}
              className="bg-surface rounded-xl border border-border p-4 shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    to={`/sales-orders/${order.id}`}
                    className="font-mono text-xs font-bold text-primary hover:underline"
                  >
                    {order.orderConfirmationNo}
                  </Link>
                  <div className="text-sm font-semibold text-heading mt-0.5">
                    {order.clientName}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {(() => {
                    const source = getOrderSourceDisplay(order);
                    return source.label ? (
                      <Badge variant={source.isDirect ? 'warning' : 'info'} size="sm">
                        {source.label}
                      </Badge>
                    ) : null;
                  })()}
                  <Badge variant={getOrderStatusBadgeVariant(order.status)} size="sm">
                    {order.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-text-muted pt-2 border-t border-border/60">
                <div>
                  <span className="block text-3xs uppercase tracking-wider">Quotation</span>
                  <span className="font-mono text-heading">{order.quotationNo || '—'}</span>
                </div>
                <div>
                  <span className="block text-3xs uppercase tracking-wider">Client PO</span>
                  <span className="font-mono text-heading">{order.clientPoNo || '—'}</span>
                </div>
                <div>
                  <span className="block text-3xs uppercase tracking-wider">Order Date</span>
                  <span className="font-mono">
                    {order.orderConfirmationDate ? formatDate(order.orderConfirmationDate) : '—'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-3xs uppercase tracking-wider">Total</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatCurrency(order.grandTotal, order.currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-1 pt-2 border-t border-border/60">
                <IconButton
                  icon={IconDownload}
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerPdfDownload(
                      `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                      {
                        title: 'Order Confirmation',
                        documentType: 'Sales Order Confirmation',
                        fileName: `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                        quotationNo: order.quotationNo,
                        clientName: order.clientName,
                        poNumber: order.clientPoNo,
                        expectedDeliveryDate: order.expectedDeliveryDate,
                        totalAmount: `${order.currency} ${order.grandTotal}`,
                        remarks: `Status: ${order.status} | Source: ${order.orderSourceName}`,
                      }
                    );
                  }}
                  title="Download Order Confirmation PDF"
                  aria-label="Download Order Confirmation PDF"
                  className="hover:text-primary hover:bg-surface"
                />
                <IconButton
                  icon={IconView}
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate(`/sales-orders/${order.id}`)}
                  title="View Sales Order"
                  aria-label="View Sales Order"
                  className="hover:text-primary hover:bg-surface"
                />
                {(order.status || order.orderStatus || '').toLowerCase() === 'draft' && (
                  <IconButton
                    icon={IconEdit}
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/sales-orders/${order.id}/edit`)}
                    title="Edit Draft Sales Order"
                    aria-label="Edit Draft Sales Order"
                    className="hover:text-primary hover:bg-surface"
                  />
                )}
              </div>
            </div>
          );
        }}
      />
    </div>
  );
}

