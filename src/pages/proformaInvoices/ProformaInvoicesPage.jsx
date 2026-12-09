import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
} from '@tanstack/react-table';
import toast from 'react-hot-toast';
import {
  PageHeader,
  DataTable,
  TableToolbar,
  TableActions,
  SearchableSelect,
  DatePicker,
  Badge,
  Button,
} from '../../components/ui';
import { IconFileText } from '../../constants/icons';
import { proformaInvoiceService } from '../../services';
import { formatCurrency } from '../../mocks/quotations';
import { formatDate } from '../../utils/dateUtils';

const columnHelper = createColumnHelper();

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Issued', label: 'Issued' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'All Types' },
  { value: 'Local', label: 'Local' },
  { value: 'Export', label: 'Export' },
];

const RECEIVED_OPTIONS = [
  { value: 'ALL', label: 'All Payments' },
  { value: 'true', label: 'Paid' },
  { value: 'false', label: 'Unpaid' },
];

const STATUS_BADGE_MAP = {
  Draft: 'neutral',
  Issued: 'info',
  Cancelled: 'danger',
};

export default function ProformaInvoicesPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [receivedFilter, setReceivedFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 20;

  const fetchList = useCallback(async () => {
    if (fromDate && toDate && fromDate > toDate) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await proformaInvoiceService.listProformaInvoices({
        pageNumber,
        pageSize,
        search: searchQuery,
        status: statusFilter,
        invoiceType: typeFilter,
        isReceived: receivedFilter === 'ALL' ? undefined : receivedFilter === 'true',
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotalCount(data?.totalCount ?? 0);
      setTotalPages(data?.totalPages ?? 1);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to load Proforma Invoices');
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, pageSize, searchQuery, statusFilter, typeFilter, receivedFilter, fromDate, toDate]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setReceivedFilter('ALL');
    setFromDate('');
    setToDate('');
    setPageNumber(1);
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    statusFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    receivedFilter !== 'ALL' ||
    fromDate ||
    toDate
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor('proformaInvoiceNo', {
        header: 'PI NO.',
        size: 160,
        cell: (info) => {
          const row = info.row.original;
          return (
            <button
              type="button"
              onClick={() => navigate(`/proforma-invoices/${row.id}`)}
              className="font-mono text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              {info.getValue() || `PI-${row.id}`}
            </button>
          );
        },
      }),
      columnHelper.accessor('proformaInvoiceDate', {
        header: 'DATE',
        size: 110,
        cell: (info) => (
          <span className="font-mono text-xs text-text-muted">
            {info.getValue() ? formatDate(info.getValue()) : '—'}
          </span>
        ),
      }),
      columnHelper.accessor('invoiceType', {
        header: 'TYPE',
        size: 95,
        cell: (info) => (
          <Badge variant={info.getValue() === 'Export' ? 'info' : 'neutral'} size="sm">
            {info.getValue() || 'Local'}
          </Badge>
        ),
      }),
      columnHelper.accessor('orderConfirmationNo', {
        header: 'OC NO.',
        size: 150,
        cell: (info) => {
          const row = info.row.original;
          return row.orderConfirmationId ? (
            <button
              type="button"
              onClick={() => navigate(`/sales-orders/${row.orderConfirmationId}`)}
              className="font-mono text-xs text-heading hover:text-primary hover:underline cursor-pointer"
            >
              {info.getValue() || `OC-${row.orderConfirmationId}`}
            </button>
          ) : (
            <span className="text-xs text-text-muted">—</span>
          );
        },
      }),
      columnHelper.accessor('buyerName', {
        header: 'BUYER',
        size: 200,
        cell: (info) => (
          <span className="text-xs font-medium text-heading truncate block max-w-[200px]" title={info.getValue()}>
            {info.getValue() || '—'}
          </span>
        ),
      }),
      columnHelper.accessor('currencyCode', {
        header: 'CURRENCY',
        size: 90,
        cell: (info) => <span className="font-mono text-xs">{info.getValue() || 'INR'}</span>,
      }),
      columnHelper.accessor('totalAmount', {
        header: 'TOTAL',
        size: 120,
        cell: (info) => {
          const row = info.row.original;
          return (
            <span className="font-mono text-xs text-heading">
              {formatCurrency(info.getValue() || 0, row.currencyCode || 'INR')}
            </span>
          );
        },
      }),
      columnHelper.accessor('claimAmount', {
        header: 'CLAIMED',
        size: 125,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-xs">
              <span className="font-mono font-semibold text-heading">
                {formatCurrency(info.getValue() || 0, row.currencyCode || 'INR')}
              </span>
              {row.claimPercent !== null && row.claimPercent !== undefined && (
                <span className="text-3xs text-text-muted ml-1">({row.claimPercent}%)</span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('receivedAmount', {
        header: 'RECEIVED',
        size: 130,
        cell: (info) => {
          const row = info.row.original;
          if (row.receivedAmount === null || row.receivedAmount === undefined) {
            return <span className="text-xs text-text-muted">—</span>;
          }
          return (
            <div className="flex items-center gap-1.5">
              <Badge variant="success" size="sm">Paid</Badge>
              <span className="font-mono text-2xs text-heading">
                {formatCurrency(row.receivedAmount, row.currencyCode || 'INR')}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'STATUS',
        size: 105,
        cell: (info) => {
          const val = info.getValue() || 'Draft';
          return (
            <Badge variant={STATUS_BADGE_MAP[val] || 'neutral'} size="sm">
              {val}
            </Badge>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'ACTION',
        size: 100,
        cell: (info) => {
          const row = info.row.original;
          const isDraft = (row.status || '').toLowerCase() === 'draft';
          return (
            <TableActions
              onView={() => navigate(`/proforma-invoices/${row.id}`)}
              viewTooltip="View Proforma Invoice"
              onEdit={isDraft ? () => navigate(`/proforma-invoices/${row.id}/edit`) : undefined}
              editTooltip="Edit Draft Proforma Invoice"
              className="justify-end"
            />
          );
        },
      }),
    ],
    [navigate]
  );

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Proforma Invoices"
        subtitle="Manage pre-dispatch payment requests created from Confirmed Order Confirmations."
        icon={<IconFileText className="text-primary" />}
      />

      <TableToolbar
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPageNumber(1);
        }}
        searchPlaceholder="Search by PI no, OC no, client PO no, or buyer..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        <div className="w-full sm:w-36">
          <SearchableSelect
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNumber(1);
            }}
          />
        </div>
        <div className="w-full sm:w-36">
          <SearchableSelect
            options={TYPE_OPTIONS}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPageNumber(1);
            }}
          />
        </div>
        <div className="w-full sm:w-36">
          <SearchableSelect
            options={RECEIVED_OPTIONS}
            value={receivedFilter}
            onChange={(e) => {
              setReceivedFilter(e.target.value);
              setPageNumber(1);
            }}
          />
        </div>
        <div className="w-full sm:w-36">
          <DatePicker
            placeholder="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(val) => {
              const next = typeof val === 'string' ? val : (val?.target?.value ?? '');
              if (next && toDate && next > toDate) {
                toast.error('From Date cannot be later than To Date.');
                return;
              }
              setFromDate(next);
              setPageNumber(1);
            }}
          />
        </div>
        <div className="w-full sm:w-36">
          <DatePicker
            placeholder="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(val) => {
              const next = typeof val === 'string' ? val : (val?.target?.value ?? '');
              if (next && fromDate && next < fromDate) {
                toast.error('To Date cannot be earlier than From Date.');
                return;
              }
              setToDate(next);
              setPageNumber(1);
            }}
          />
        </div>
      </TableToolbar>

      <DataTable
        table={table}
        columns={columns}
        isLoading={isLoading}
        totalCount={totalCount}
        entityName="proforma invoices"
        emptyTitle="No Proforma Invoices found"
        emptyDescription="Open a Confirmed Order Confirmation and click Create Proforma Invoice to generate one."
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-text-muted pt-1">
          <span>
            Page {pageNumber} of {totalPages} ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="xs"
              disabled={pageNumber >= totalPages}
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
