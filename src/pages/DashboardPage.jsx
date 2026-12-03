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

// System Services (100% existing APIs)
import {
  reportService,
  myQueueService,
  inquiryService,
  dealService,
  quotationService,
  orderConfirmationService,
  clientService,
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
  const [funnelData, setFunnelData] = useState([]);
  const [orderBookData, setOrderBookData] = useState([]);
  const [myQueueItems, setMyQueueItems] = useState([]);
  const [myQueueTotalCount, setMyQueueTotalCount] = useState(0);
  const [leadSourcesData, setLeadSourcesData] = useState([]);
  const [quotationsData, setQuotationsData] = useState([]);
  const [latestQuotationsList, setLatestQuotationsList] = useState([]);
  const [latestConfirmedOrdersList, setLatestConfirmedOrdersList] = useState([]);
  const [clientBusinessData, setClientBusinessData] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [productSalesData, setProductSalesData] = useState([]);
  const [pendingFollowUpSummary, setPendingFollowUpSummary] = useState([]);
  const [pendingFollowUpItems, setPendingFollowUpItems] = useState([]);
  const [inquirySummary, setInquirySummary] = useState({});
  const [inquiriesList, setInquiriesList] = useState([]);
  const [inquiriesTotalCount, setInquiriesTotalCount] = useState(0);
  const [dealsList, setDealsList] = useState([]);
  const [dealsTotalCount, setDealsTotalCount] = useState(0);

  // ── Unified Dynamic Data Loader ───────────────────────────────────────────
  const fetchDashboardData = useCallback(async (currentFilters) => {
    const params = {};
    if (currentFilters.fromDate) params.FromDate = currentFilters.fromDate;
    if (currentFilters.toDate) params.ToDate = currentFilters.toDate;

    const listDateParams = { pageSize: 50 };
    if (currentFilters.fromDate) listDateParams.fromDate = currentFilters.fromDate;
    if (currentFilters.toDate) listDateParams.toDate = currentFilters.toDate;

    try {
      // Parallel non-blocking execution across all core domain endpoints (paginated endpoints fetch all pages)
      const results = await Promise.allSettled([
        reportService.getSalesFunnel(params),
        fetchAllPages(reportService.getOrderBook, params, { pageKey: 'PageNumber', sizeKey: 'PageSize', pageSize: 50 }),
        fetchAllPages(myQueueService.listQueue, { status: 'Pending', view: 'All' }),
        reportService.getLeadSourcePerformance(params),
        fetchAllPages(reportService.getQuotationRegister, params, { pageKey: 'PageNumber', sizeKey: 'PageSize' }),
        fetchAllPages(reportService.getClientBusiness, params, { pageKey: 'PageNumber', sizeKey: 'PageSize' }),
        inquiryService.getInquirySummary(),
        inquiryService.listInquiries(listDateParams),
        fetchAllPages(dealService.listDeals, listDateParams),
        quotationService.listQuotations(listDateParams),
        fetchAllPages(orderConfirmationService.listOrderConfirmations, { ...listDateParams, status: 'Confirmed' }),
        fetchAllPages(reportService.getPendingFollowUp, {}, { pageKey: 'PageNumber', sizeKey: 'PageSize' }),
        fetchAllPages(reportService.getProductSales, params, { pageKey: 'PageNumber', sizeKey: 'PageSize' }),
        fetchAllPages(clientService.listClients, {}),
      ]);

      // Unpack results safely
      const [
        funnelRes,
        orderBookRes,
        myQueueRes,
        leadRes,
        quoteRes,
        clientBizRes,
        inqSummaryRes,
        inqListRes,
        dealsRes,
        quoteListRes,
        orderListRes,
        followUpRes,
        productSalesRes,
        clientsRes,
      ] = results;

      // Friendly section names, in the same order as the requests above (used if one fails)
      const SECTION_NAMES = [
        'Sales funnel', 'Orders', 'My queue',
        'Inquiry sources', 'Quotations', 'Client business', 'Inquiry summary', 'Inquiries', 'Deals',
        'Latest quotations', 'Latest orders', 'Follow-up tracker', 'Top products', 'Clients',
      ];
      const rawFunnel = funnelRes.status === 'fulfilled' ? extractItems(funnelRes.value) : [];
      const rawOrderBook = orderBookRes.status === 'fulfilled' ? orderBookRes.value.items : [];
      const rawConfirmedOrders = orderListRes.status === 'fulfilled' ? orderListRes.value.items : [];
      const effectiveOrderBook = rawOrderBook.length > 0 ? rawOrderBook : rawConfirmedOrders;
      const rawQuotes = quoteRes.status === 'fulfilled' ? quoteRes.value.items : [];
      const rawInqSummary = inqSummaryRes.status === 'fulfilled' ? (inqSummaryRes.value || {}) : {};
      const rawInquiries = inqListRes.status === 'fulfilled' ? extractItems(inqListRes.value) : [];
      const rawDeals = dealsRes.status === 'fulfilled' ? dealsRes.value.items : [];

      const failedSections = [
        ...new Set(
          results
            .map((r, i) => {
              if (r.status !== 'rejected') return null;
              // If getOrderBook fails but listOrderConfirmations succeeded, Orders data is still available
              if (i === 1 && orderListRes.status === 'fulfilled') return null;
              return SECTION_NAMES[i];
            })
            .filter(Boolean)
        ),
      ];

      const hasDateFilter = Boolean(currentFilters.fromDate || currentFilters.toDate);
      const resolvedInqTotal = hasDateFilter
        ? (inqListRes.status === 'fulfilled' ? (inqListRes.value?.totalCount ?? rawInquiries.length) : 0)
        : (rawInqSummary.total ?? (inqListRes.status === 'fulfilled' ? (inqListRes.value?.totalCount ?? rawInquiries.length) : 0));
      const resolvedDealsTotal = dealsRes.status === 'fulfilled' ? (dealsRes.value.totalCount ?? rawDeals.length) : 0;

      setOrderBookData(effectiveOrderBook);
      setQuotationsData(rawQuotes);
      setLatestQuotationsList(quoteListRes.status === 'fulfilled' ? extractItems(quoteListRes.value) : []);
      setLatestConfirmedOrdersList(rawConfirmedOrders);
      setInquirySummary(rawInqSummary);
      setInquiriesList(rawInquiries);
      setInquiriesTotalCount(resolvedInqTotal);
      setDealsList(rawDeals);
      setDealsTotalCount(resolvedDealsTotal);

      const rawQueueItems = myQueueRes.status === 'fulfilled' ? myQueueRes.value.items : [];
      setMyQueueItems(rawQueueItems);
      setMyQueueTotalCount(
        myQueueRes.status === 'fulfilled'
          ? (myQueueRes.value.totalCount ?? rawQueueItems.length)
          : 0
      );
      setLeadSourcesData(leadRes.status === 'fulfilled' ? extractItems(leadRes.value) : []);
      setClientBusinessData(clientBizRes.status === 'fulfilled' ? clientBizRes.value.items : []);
      setProductSalesData(productSalesRes.status === 'fulfilled' ? productSalesRes.value.items : []);
      setClientsList(clientsRes.status === 'fulfilled' ? clientsRes.value.items : []);
      const rawFollowUpVal = followUpRes.status === 'fulfilled' ? followUpRes.value.firstRes : null;
      setPendingFollowUpSummary(Array.isArray(rawFollowUpVal?.summary) ? rawFollowUpVal.summary : []);
      setPendingFollowUpItems(followUpRes.status === 'fulfilled' ? followUpRes.value.items : []);

      // Resolve funnel data: use report if returned, otherwise synthesize strictly from live API records (zero guessed multipliers)
      if (rawFunnel.length > 0) {
        setFunnelData(rawFunnel);
      } else {
        const confirmedOrderBook = effectiveOrderBook.filter(
          (o) => String(o.orderStatus || o.status || '').toLowerCase() === 'confirmed'
        );
        const totalInq = resolvedInqTotal;
        const totalDeals = resolvedDealsTotal;
        const totalQuotes = rawQuotes.length;
        const totalWon = confirmedOrderBook.length;

        const dealsVal = rawDeals.reduce(
          (acc, d) => acc + (Number(d.negotiatedValue ?? d.expectedValue ?? d.dealValue) || 0),
          0
        );
        const quotesVal = rawQuotes.reduce((acc, q) => acc + (Number(q.totalAmount) || 0), 0);
        const ordersVal = confirmedOrderBook.reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);

        const synthesizedFunnel = [
          {
            stage: 'Inquiries',
            count: totalInq,
            value: null, // Inquiries do not store a commercial price/amount
            hasAmount: false,
            conversionPercent: totalInq > 0 ? 100 : 0,
          },
          {
            stage: 'Deals',
            count: totalDeals,
            value: dealsVal,
            hasAmount: true,
            conversionPercent: totalInq > 0 ? Math.min(100, Math.round((totalDeals / totalInq) * 100)) : 0,
          },
          {
            stage: 'Quotations',
            count: totalQuotes,
            value: quotesVal,
            hasAmount: true,
            conversionPercent: totalInq > 0 ? Math.min(100, Math.round((totalQuotes / totalInq) * 100)) : 0,
          },
          {
            stage: 'Won Orders',
            count: totalWon,
            value: ordersVal,
            hasAmount: true,
            conversionPercent: totalInq > 0 ? Math.min(100, Math.round((totalWon / totalInq) * 100)) : 0,
          },
        ];
        setFunnelData(synthesizedFunnel);
      }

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
            funnelData={funnelData}
            leadSourcesData={leadSourcesData}
            quotationsData={quotationsData}
            latestQuotationsList={latestQuotationsList}
            latestConfirmedOrdersList={latestConfirmedOrdersList}
            pendingFollowUpItems={pendingFollowUpItems}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            inquirySummary={inquirySummary}
            inquiriesList={inquiriesList}
            inquiriesTotalCount={inquiriesTotalCount}
            dealsList={dealsList}
            dealsTotalCount={dealsTotalCount}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'clients' && (
          <ClientsTab
            clientBusinessData={clientBusinessData}
            clientsList={clientsList}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersProjectsTab
            orderBookData={orderBookData}
            latestConfirmedOrdersList={latestConfirmedOrdersList}
            productSalesData={productSalesData}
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
