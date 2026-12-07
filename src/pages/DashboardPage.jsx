/**
 * DashboardPage.jsx — Main Executive & Operational Command Center for MicroFlat ERP.
 *
 * MicroFlat Design System & Architecture:
 *   - 100% Dynamic data fetching from existing system services.
 *   - No static mock hardcoding: calls reportService, approvalsService, vendorService.
 *   - Global DashboardFilterBar with dynamic Financial Years & Date Range presets.
 *   - Modular tabbed navigation via ScrollableTabs (Overview, Sales & CRM, Procurement, Orders, Approvals).
 *   - Fully responsive grid layouts (Desktop 4-col -> Tablet 2-col -> Mobile stacked).
 *   - Non-blocking parallel data fetching via Promise.allSettled().
 */

import { useState, useEffect, useCallback, useTransition } from 'react';
import {
  PageHeader,
  ScrollableTabs,
  ErrorBanner,
} from '../components/ui';
import {
  IconInquiry,
  IconClient,
  IconSalesOrder,
  IconMyQueue,
} from '../constants/icons';

// Dashboard Modular Components
import DashboardFilterBar from './dashboard/components/DashboardFilterBar';
import QuickActionsRow from './dashboard/components/QuickActionsRow';
import { getDatesFromPreset, DEFAULT_PRESET } from './dashboard/utils/dashboardFormatters';

// Module Tabs
import SalesCrmTab from './dashboard/components/tabs/SalesCrmTab';
import ClientsTab from './dashboard/components/tabs/ClientsTab';
import OrdersProjectsTab from './dashboard/components/tabs/OrdersProjectsTab';
import MyQueueTab from './dashboard/components/tabs/MyQueueTab';

// System Services (Dedicated Dashboard Overview APIs + My Queue)
import {
  dashboardService,
  myQueueService,
} from '../services';

const TABS = [
  { id: 'sales', label: 'Sales', icon: IconInquiry },
  { id: 'clients', label: 'Clients', icon: IconClient },
  { id: 'orders', label: 'Sales Orders', icon: IconSalesOrder },
  { id: 'myQueue', label: 'My Work Queue', icon: IconMyQueue },
];

/**
 * Normalizes API response items whether returned as direct array or paged object.
 */
function extractItems(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.items?.items)) return res.items.items;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

/**
 * Fetches all pages (up to 20 pages) for a paginated API so Dashboard totals are accurate.
 */
async function fetchAllPages(fetcher, baseParams = {}, { pageKey = 'pageNumber', sizeKey = 'pageSize', pageSize = 100 } = {}) {
  const firstRes = await fetcher({ ...baseParams, [pageKey]: 1, [sizeKey]: pageSize });
  const items = extractItems(firstRes);
  const totalPages = Number(firstRes?.totalPages ?? firstRes?.items?.totalPages ?? 1);
  const totalCount = firstRes?.totalCount ?? firstRes?.items?.totalCount ?? items.length;
  if (totalPages <= 1) {
    return { firstRes, items, totalCount };
  }
  const lastPage = Math.min(totalPages, 20);
  const pageResults = await Promise.allSettled(
    Array.from({ length: lastPage - 1 }, (_, i) =>
      fetcher({ ...baseParams, [pageKey]: i + 2, [sizeKey]: pageSize })
    )
  );
  let allItems = items;
  pageResults.forEach((r) => {
    if (r.status === 'fulfilled') allItems = allItems.concat(extractItems(r.value));
  });
  return { firstRes, items: allItems, totalCount };
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('sales');
  const [, startTransition] = useTransition();

  // ── Global Filter State ───────────────────────────────────────────────────
  const initialDates = getDatesFromPreset(DEFAULT_PRESET);
  const [filters, setFilters] = useState({
    datePreset: DEFAULT_PRESET,
    fromDate: initialDates.fromDate,
    toDate: initialDates.toDate,
  });

  const [lastUpdated, setLastUpdated] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [loadWarning, setLoadWarning] = useState('');

  // ── Live Domain Data States ───────────────────────────────────────────────
  const [salesOverview, setSalesOverview] = useState(null);
  const [clientsOverview, setClientsOverview] = useState(null);
  const [ordersOverview, setOrdersOverview] = useState(null);
  const [myQueueItems, setMyQueueItems] = useState([]);
  const [myQueueTotalCount, setMyQueueTotalCount] = useState(0);

  // ── Unified Dynamic Data Loader ───────────────────────────────────────────
  const fetchDashboardData = useCallback(async (currentFilters) => {
    const periodParams = {};
    if (currentFilters.fromDate) periodParams.fromDate = currentFilters.fromDate;
    if (currentFilters.toDate) periodParams.toDate = currentFilters.toDate;

    try {
      const results = await Promise.allSettled([
        dashboardService.getSalesOverview(periodParams),
        dashboardService.getClientsOverview(periodParams),
        dashboardService.getOrdersOverview(periodParams),
        fetchAllPages(myQueueService.listQueue, { status: 'Pending', view: 'All' }),
      ]);

      const [salesRes, clientsRes, ordersRes, myQueueRes] = results;

      const SECTION_NAMES = ['Sales', 'Clients', 'Orders', 'My queue'];
      const failedSections = results
        .map((r, i) => (r.status === 'rejected' ? SECTION_NAMES[i] : null))
        .filter(Boolean);

      setSalesOverview(salesRes.status === 'fulfilled' ? (salesRes.value || null) : null);
      setClientsOverview(clientsRes.status === 'fulfilled' ? (clientsRes.value || null) : null);
      setOrdersOverview(ordersRes.status === 'fulfilled' ? (ordersRes.value || null) : null);

      const rawQueueItems = myQueueRes.status === 'fulfilled' ? myQueueRes.value.items : [];
      setMyQueueItems(rawQueueItems);
      setMyQueueTotalCount(
        myQueueRes.status === 'fulfilled'
          ? (myQueueRes.value.totalCount ?? rawQueueItems.length)
          : 0
      );

      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setError(null);
      setLoadWarning(
        failedSections.length > 0
          ? `Some numbers could not be loaded (${failedSections.join(', ')}). They are shown as empty. Press Refresh to try again.`
          : ''
      );
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err?.message || 'The dashboard could not be loaded. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load and filter change trigger
  useEffect(() => {
    let active = true;
    const run = async () => {
      if (active) await fetchDashboardData(filters);
    };
    run();
    return () => {
      active = false;
    };
  }, [filters, fetchDashboardData]);

  // Filter change handler sets loading before effect runs
  function handleFilterChange(nextFilters) {
    setIsLoading(true);
    setError(null);
    setLoadWarning('');
    setFilters(nextFilters);
  }

  // Tab switch handler with smooth concurrent transition
  function handleTabChange(tabId) {
    startTransition(() => {
      setActiveTab(tabId);
    });
  }

  // Refresh handler
  function handleRefresh() {
    setIsRefreshing(true);
    setError(null);
    setLoadWarning('');
    fetchDashboardData(filters);
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <PageHeader
        title="Dashboard"
        subtitle="A quick look at sales, purchasing, orders and approvals"
      />

      {/* ── Quick Actions ─────────────────────────────────────────────────── */}
      <QuickActionsRow />

      {/* ── Global Filter Bar ─────────────────────────────────────────────── */}
      <DashboardFilterBar
        filters={filters}
        onChange={handleFilterChange}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
      />

      {/* ── Error Banner (if critical failure) ─────────────────────────────── */}
      {(error || loadWarning) && (
        <ErrorBanner
          variant={error ? 'danger' : 'warning'}
          message={typeof error === 'string' ? error : loadWarning}
        />
      )}

      {/* ── Module Tabs Navigation ────────────────────────────────────────── */}
      <div className="border-b border-border/80">
        <ScrollableTabs
          tabs={TABS}
          activeTab={activeTab}
          onChange={handleTabChange}
          variant="underline"
        />
      </div>

      {/* ── Active Tab Viewport ────────────────────────────────────────────── */}
      <div className="pt-1">
        {activeTab === 'sales' && (
          <SalesCrmTab
            salesOverview={salesOverview}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'clients' && (
          <ClientsTab
            clientsOverview={clientsOverview}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersProjectsTab
            ordersOverview={ordersOverview}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'myQueue' && (
          <MyQueueTab
            myQueueItems={myQueueItems}
            myQueueTotalCount={myQueueTotalCount}
            isLoading={isLoading}
            error={error}
          />
        )}
      </div>
    </div>
  );
}
