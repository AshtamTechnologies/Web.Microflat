/**
 * VendorDashboardPage — Executive overview of vendor onboarding, approval pipeline, and category distribution.
 *
 * Route: /vendors/dashboard
 * Fully Dynamic Executive Dashboard:
 *   - Real-time KPI Metrics from GET /api/vendors/summary (Total, Active, Pending Approval, Inactive).
 *   - Visual Recharts:
 *       1. Approval Pipeline (Donut chart with minAngle={10}, activeShape pop-out, and interactive bidirectional legend).
 *       2. Vendors by Category (Horizontal bar chart with distinct colors for Goods, Services, Others & Unassigned).
 *   - Interactive Pending Approvals panel from GET /api/vendors?approvalStatus=2.
 *   - Recently Added Vendors stream from GET /api/vendors?pageSize=5.
 *   - Responsive layout adapting from 4-across desktop to stacked mobile.
 *   - Consistent UI using MicroFlat design system components and tokens.
 */

import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Sector,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';

import {
  IconAdd,
  IconBuilding2,
  IconCalendar,
  IconChevronRight,
  IconClock,
  IconLocation,
  IconRefresh,
  IconSparkles,
  IconSuccess,
  IconVendor,
  IconView,
  IconXCircle,
} from '../../constants/icons';

import {
  Button,
  Card,
  Badge,
  PageHeader,
  IconButton,
  EmptyState,
  ErrorBanner,
} from '../../components/ui';
import { chartColors } from '../../config/chartColors';
import { formatDate } from '../../utils/dateUtils';
import { vendorService } from '../../services';

/* ── Format Percentage Helper (<0.1% for low non-zero values) ──────────────── */
function formatPercentage(count, total) {
  if (!total || count <= 0) return '0%';
  const raw = (count / total) * 100;
  if (raw < 0.1) return '<0.1%';
  if (raw < 1) return `${raw.toFixed(1)}%`;
  return `${Math.round(raw)}%`;
}

/* ── Custom Pie Tooltip ─────────────────────────────────────────────────────── */
function CustomPieTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3 py-2 rounded-xl shadow-lg text-xs">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.payload.color }}
          />
          <span className="font-semibold text-heading">{data.name}</span>
        </div>
        <div className="mt-1 text-text-muted font-mono">
          <strong className="text-heading font-medium">{data.value.toLocaleString()}</strong> {data.value === 1 ? 'vendor' : 'vendors'} ({data.payload.percentage})
        </div>
      </div>
    );
  }
  return null;
}

/* ── Active Pie Shape on Hover ─────────────────────────────────────────────── */
function renderActiveShape(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 5}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
}

/* ── Custom Bar Tooltip (Category Distribution) ────────────────────────────── */
function CustomBarTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3 py-2 rounded-xl shadow-lg text-xs">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.payload.color }}
          />
          <span className="font-semibold text-heading">{data.payload.category}</span>
        </div>
        <div className="mt-1 text-text-muted font-mono">
          <strong className="text-heading font-medium">{data.value.toLocaleString()}</strong> {data.value === 1 ? 'vendor' : 'vendors'} ({data.payload.percentage})
        </div>
      </div>
    );
  }
  return null;
}

/* ── KPI Metric Card Component with Loading Skeleton ───────────────────────── */
function MetricCard({ label, value, subtext, icon: Icon, iconColor, iconBg, trend, onClick, isLoading }) {
  return (
    <Card
      padding="md"
      onClick={!isLoading ? onClick : undefined}
      className={`bg-bg relative overflow-hidden group transition-all duration-200 ${
        onClick && !isLoading
          ? 'cursor-pointer hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5'
          : ''
      }`}
      role={onClick && !isLoading ? 'button' : undefined}
      tabIndex={onClick && !isLoading ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && !isLoading && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">
              {label}
            </span>
            {onClick && !isLoading && (
              <IconChevronRight
                size={14}
                className="text-text-muted opacity-0 group-hover:opacity-100 group-hover:text-primary group-hover:translate-x-0.5 transition-all"
                aria-hidden="true"
              />
            )}
          </div>
          {isLoading ? (
            <div className="space-y-2 py-1">
              <div className="h-7 w-20 bg-surface animate-pulse rounded" />
              <div className="h-3 w-32 bg-surface animate-pulse rounded" />
            </div>
          ) : (
            <>
              <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-heading">
                {value}
              </div>
              {subtext && (
                <p className="text-xs text-text-muted flex items-center gap-1">
                  {trend}
                  <span>{subtext}</span>
                </p>
              )}
            </>
          )}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg} ${iconColor} transition-transform duration-200 group-hover:scale-105`}>
          <Icon size={20} aria-hidden="true" />
        </div>
      </div>
    </Card>
  );
}

export default function VendorDashboardPage() {
  const navigate = useNavigate();

  // Dynamic Dashboard States
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    draft: 0,
    pendingApproval: 0,
    rejected: 0,
    pendingChanges: 0,
  });
  const [approvalChartData, setApprovalChartData] = useState([]);
  const [categoryChartData, setCategoryChartData] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [recentVendors, setRecentVendors] = useState([]);
  const [hoveredPieIndex, setHoveredPieIndex] = useState(null);

  // Loading & Error States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /* ── Fetch Dashboard Data from Backend APIs ───────────────────────────────── */
  const loadDashboardData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Parallel requests for summary, pending approvals, recent vendors, and category counts
      const [summaryRes, pendingRes, recentRes, goodsRes, servicesRes, othersRes] = await Promise.allSettled([
        vendorService.getVendorSummary(),
        vendorService.listVendors({ approvalStatus: 2, pageSize: 5 }),
        vendorService.listVendors({ pageNumber: 1, pageSize: 5 }),
        vendorService.listVendors({ vendorCategory: 'Goods', pageSize: 1 }),
        vendorService.listVendors({ vendorCategory: 'Services', pageSize: 1 }),
        vendorService.listVendors({ vendorCategory: 'Others', pageSize: 1 }),
      ]);

      // 1. Process Summary KPI Data
      const summaryData = summaryRes.status === 'fulfilled' && summaryRes.value
        ? summaryRes.value
        : {
            total: 0,
            active: 0,
            inactive: 0,
            draft: 0,
            pendingApproval: 0,
            rejected: 0,
            pendingChanges: 0,
          };
      setSummary(summaryData);

      const totalCount = summaryData.total || 0;
      const pendingCount = summaryData.pendingApproval ?? 0;
      const rejectedCount = summaryData.rejected ?? 0;
      const draftCount = summaryData.draft ?? 0;
      const approvedCount = Math.max(0, totalCount - pendingCount - rejectedCount - draftCount);

      // 2. Build Approval Pipeline Chart Data
      const approvalSlices = [
        {
          name: 'Approved',
          value: approvedCount,
          percentage: formatPercentage(approvedCount, totalCount),
          color: chartColors.success,
        },
        {
          name: 'Pending',
          value: pendingCount,
          percentage: formatPercentage(pendingCount, totalCount),
          color: chartColors.warning,
        },
        {
          name: 'Rejected',
          value: rejectedCount,
          percentage: formatPercentage(rejectedCount, totalCount),
          color: chartColors.danger,
        },
      ];
      if (draftCount > 0) {
        approvalSlices.push({
          name: 'Draft',
          value: draftCount,
          percentage: formatPercentage(draftCount, totalCount),
          color: chartColors.gray400 || '#94a3b8',
        });
      }
      setApprovalChartData(approvalSlices);

      // 3. Process Pending Approvals List
      if (pendingRes.status === 'fulfilled' && pendingRes.value) {
        const pendingItems = Array.isArray(pendingRes.value.items)
          ? pendingRes.value.items
          : Array.isArray(pendingRes.value)
          ? pendingRes.value
          : [];
        setPendingApprovals(pendingItems);
      }

      // 4. Process Recently Added Vendors List
      if (recentRes.status === 'fulfilled' && recentRes.value) {
        const recentItems = Array.isArray(recentRes.value.items)
          ? recentRes.value.items
          : Array.isArray(recentRes.value)
          ? recentRes.value
          : [];
        setRecentVendors(recentItems);
      }

      // 5. Build Category Distribution Chart Data (Option 2 with distinct colors)
      const goodsCount = goodsRes.status === 'fulfilled' ? (goodsRes.value?.totalCount ?? 0) : 0;
      const servicesCount = servicesRes.status === 'fulfilled' ? (servicesRes.value?.totalCount ?? 0) : 0;
      const othersCount = othersRes.status === 'fulfilled' ? (othersRes.value?.totalCount ?? 0) : 0;
      const categorizedSum = goodsCount + servicesCount + othersCount;
      const uncategorizedCount = Math.max(0, totalCount - categorizedSum);

      const categoryItems = [
        {
          category: 'Goods',
          count: goodsCount,
          percentage: formatPercentage(goodsCount, totalCount),
          color: chartColors.brand500 || '#0ea5e9',
        },
        {
          category: 'Services',
          count: servicesCount,
          percentage: formatPercentage(servicesCount, totalCount),
          color: chartColors.accent500 || '#6366f1',
        },
        {
          category: 'Others',
          count: othersCount,
          percentage: formatPercentage(othersCount, totalCount),
          color: chartColors.warning || '#f59e0b',
        },
      ];

      if (uncategorizedCount > 0) {
        categoryItems.push({
          category: 'Unassigned',
          count: uncategorizedCount,
          percentage: formatPercentage(uncategorizedCount, totalCount),
          color: chartColors.gray400 || '#94a3b8',
        });
      }
      setCategoryChartData(categoryItems);

      if (isManualRefresh) {
        toast.success('Dashboard metrics refreshed');
      }
    } catch (err) {
      console.error('[VendorDashboardPage] Failed to load dashboard data:', err);
      setError(err?.message || 'Failed to load vendor dashboard metrics.');
      if (isManualRefresh) {
        toast.error('Failed to refresh dashboard');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  // Derived calculations
  const total = summary.total || 0;
  const activeCount = summary.active || 0;
  const activePct = total > 0 ? Math.round((activeCount / total) * 100) : 0;
  const pendingCount = summary.pendingApproval || pendingApprovals.length || 0;
  const inactiveCount = summary.inactive || 0;

  return (
    <div className="space-y-4 sm:space-y-6 w-full pb-8 sm:pb-12">
      {/* ── 1. Page Header ── */}
      <PageHeader
        title="Vendor Dashboard"
        subtitle="Executive overview of vendor onboarding, pipeline, and supplier distribution"
        icon={<IconVendor className="h-6 w-6 sm:h-7 sm:w-7 text-primary shrink-0" aria-hidden="true" />}
        showProcessFlow={false}
        actions={
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="secondary"
              size="md"
              className="w-full sm:w-auto justify-center"
              onClick={() => loadDashboardData(true)}
              disabled={isLoading || isRefreshing}
              title="Refresh Dashboard"
            >
              <IconRefresh
                size={16}
                className={`mr-1.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
            <Link to="/vendors/new" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="w-full sm:w-auto shadow-xs justify-center">
                <IconAdd size={16} className="mr-1.5 shrink-0" aria-hidden="true" />
                <span>Add Vendor</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* ── Error Banner ── */}
      {error && (
        <ErrorBanner
          message={error}
          variant="danger"
          onDismiss={() => setError(null)}
        />
      )}

      {/* ── 2. KPI Metrics Row (4 Cards) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        {/* Total Vendors */}
        <MetricCard
          label="Total Vendors"
          value={total.toLocaleString()}
          subtext="Registered in directory"
          icon={IconBuilding2}
          iconBg="bg-primary/10"
          iconColor="text-primary"
          isLoading={isLoading}
          onClick={() => navigate('/vendors?filter=ALL')}
        />

        {/* Active Vendors */}
        <MetricCard
          label="Active"
          value={activeCount.toLocaleString()}
          subtext={`${activePct}% of total suppliers`}
          icon={IconSuccess}
          iconBg="bg-success/10"
          iconColor="text-success"
          isLoading={isLoading}
          onClick={() => navigate('/vendors?status=ACTIVE&approval=ALL')}
        />

        {/* Pending Approval */}
        <MetricCard
          label="Pending Approval"
          value={pendingCount.toLocaleString()}
          subtext={pendingCount > 0 ? 'Requires QA verification' : 'All reviews cleared'}
          icon={IconClock}
          iconBg="bg-warning/10"
          iconColor="text-warning"
          isLoading={isLoading}
          onClick={() => navigate('/vendors?status=ALL&approval=Pending')}
        />

        {/* Inactive Vendors */}
        <MetricCard
          label="Inactive"
          value={inactiveCount.toLocaleString()}
          subtext={summary.pendingChanges > 0 ? `${summary.pendingChanges} revision(s) in progress` : 'Temporarily suspended'}
          icon={IconXCircle}
          iconBg="bg-danger/10"
          iconColor="text-danger"
          isLoading={isLoading}
          onClick={() => navigate('/vendors?status=INACTIVE&approval=ALL')}
        />
      </div>

      {/* ── 3. Charts Row (2 Cards Side-by-Side) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Chart A: Approval Status Donut */}
        <Card padding="md" className="bg-bg flex flex-col justify-between">
          <div className="border-b border-border pb-3 mb-3 sm:mb-4 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <h2 className="text-sm font-semibold text-heading truncate">Approval Status</h2>
              <p className="text-xs text-text-muted truncate">Breakdown by current review state</p>
            </div>
            <span className="text-xs font-mono text-text-muted bg-surface px-2 py-0.5 rounded border border-border shrink-0">
              {total.toLocaleString()} Total
            </span>
          </div>

          {isLoading ? (
            <div className="h-[220px] sm:h-[240px] w-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
            </div>
          ) : total === 0 ? (
            <EmptyState
              icon={IconBuilding2}
              title="No vendors recorded"
              description="Supplier data will appear here once vendors are onboarded."
              className="py-10"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-center min-h-[220px] sm:min-h-[240px]">
              {/* Donut Chart with guaranteed minAngle for small slices */}
              <div className="sm:col-span-6 h-[190px] sm:h-[220px] w-full flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={approvalChartData}
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      minAngle={10}
                      dataKey="value"
                      activeIndex={hoveredPieIndex}
                      activeShape={renderActiveShape}
                      onMouseEnter={(_, index) => setHoveredPieIndex(index)}
                      onMouseLeave={() => setHoveredPieIndex(null)}
                    >
                      {approvalChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                          stroke={chartColors.bg}
                          strokeWidth={hoveredPieIndex === index ? 3 : 2}
                          className="transition-all duration-200 cursor-pointer"
                        />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<CustomPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Donut Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl sm:text-2xl font-bold font-mono text-heading leading-none">
                    {total.toLocaleString()}
                  </span>
                  <span className="text-2xs sm:text-2xs text-text-muted mt-0.5">Vendors</span>
                </div>
              </div>

              {/* Interactive Legend with Bidirectional Hover */}
              <div className="sm:col-span-6 flex flex-col justify-center space-y-1.5 sm:space-y-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50 pl-0 sm:pl-3">
                {approvalChartData.map((item, index) => {
                  const isHovered = hoveredPieIndex === index;
                  return (
                    <div
                      key={item.name}
                      onMouseEnter={() => setHoveredPieIndex(index)}
                      onMouseLeave={() => setHoveredPieIndex(null)}
                      className={`flex items-center justify-between gap-3 text-xs py-1.5 px-2 rounded-lg cursor-pointer transition-all duration-150 ${
                        isHovered
                          ? 'bg-surface border border-border shadow-xs'
                          : 'hover:bg-surface/50 border border-transparent'
                      }`}
                      title={`${item.name}: ${item.value.toLocaleString()} vendors (${item.percentage})`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-150 ${
                            isHovered ? 'scale-125' : ''
                          }`}
                          style={{ backgroundColor: item.color }}
                        />
                        <span className={`font-medium truncate ${isHovered ? 'text-primary font-semibold' : 'text-heading'}`}>
                          {item.name}
                        </span>
                      </div>
                      <div className="font-mono text-text-muted flex items-center gap-1.5 shrink-0 ml-2">
                        <span className={`font-semibold ${isHovered ? 'text-primary' : 'text-heading'}`}>
                          {item.value.toLocaleString()}
                        </span>
                        <span className="text-2xs text-text-muted">({item.percentage})</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Chart B: Vendors by Category Horizontal Bar Chart (Option 2) */}
        <Card padding="md" className="bg-bg flex flex-col justify-between">
          <div className="border-b border-border pb-3 mb-3 sm:mb-4 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <h2 className="text-sm font-semibold text-heading truncate">Vendors by Category</h2>
              <p className="text-xs text-text-muted truncate">Goods, Services & Others classification</p>
            </div>
            <span className="text-xs text-text-muted font-medium shrink-0">Category Breakdown</span>
          </div>

          {isLoading ? (
            <div className="h-[210px] sm:h-[240px] w-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
            </div>
          ) : total === 0 ? (
            <EmptyState
              icon={IconBuilding2}
              title="No categories found"
              description="Category classification will show once vendors are registered."
              className="py-10"
            />
          ) : (
            <div className="h-[210px] sm:h-[240px] w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChartData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.gray200} horizontal={false} />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: chartColors.gray500, fontFamily: 'var(--font-mono)' }}
                    allowDecimals={false}
                  />
                  <YAxis
                    dataKey="category"
                    type="category"
                    tickLine={false}
                    axisLine={false}
                    width={90}
                    tick={{ fontSize: 11, fill: chartColors.heading, fontWeight: 500 }}
                  />
                  <RechartsTooltip content={<CustomBarTooltip />} />
                  <Bar
                    dataKey="count"
                    radius={[0, 6, 6, 0]}
                    barSize={18}
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* ── 4 & 5. Panels Row: Pending Approvals + Recently Added Vendors ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Panel 4: Pending Approvals */}
        <Card padding="md" className="bg-bg flex flex-col justify-between">
          <div>
            <div className="border-b border-border pb-3 mb-3 sm:mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <IconClock size={16} className="text-warning shrink-0" />
                <h2 className="text-sm font-semibold text-heading truncate">Pending Approvals</h2>
              </div>
              <Badge variant={pendingApprovals.length > 0 ? 'warning' : 'neutral'} className="shrink-0">
                {pendingApprovals.length} Awaiting
              </Badge>
            </div>

            {isLoading ? (
              <div className="divide-y divide-border -mx-3 sm:-mx-5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="px-3 sm:px-5 py-3 animate-pulse flex items-center justify-between">
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-44 bg-surface rounded" />
                      <div className="h-2.5 w-28 bg-surface rounded" />
                    </div>
                    <div className="h-6 w-8 bg-surface rounded" />
                  </div>
                ))}
              </div>
            ) : pendingApprovals.length === 0 ? (
              <div className="py-10 sm:py-12 text-center text-text-muted space-y-2">
                <div className="w-10 h-10 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto mb-2">
                  <IconSuccess size={20} />
                </div>
                <p className="text-xs font-semibold text-heading">No vendors awaiting approval</p>
                <p className="text-2xs text-text-muted">All supplier compliance reviews are up to date.</p>
              </div>
            ) : (
              <div className="divide-y divide-border -mx-3 sm:-mx-5">
                {pendingApprovals.map((vendor) => {
                  const vendorId = vendor.vendorId ?? vendor.id;
                  return (
                    <div
                      key={vendorId}
                      className="px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3 hover:bg-surface/50 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap">
                          <Link
                            to={`/vendors/${vendorId}/effective-dates`}
                            state={{ from: '/vendors/dashboard', backLabel: 'Vendor Dashboard', readOnly: true, isApprovalView: true }}
                            className="text-xs sm:text-sm font-semibold text-heading hover:text-primary transition-colors truncate"
                            title={vendor.vendorName}
                          >
                            {vendor.vendorName}
                          </Link>
                          {vendor.vendorCode && (
                            <span className="font-mono text-2xs px-1.5 py-0.5 bg-surface border border-border text-text rounded font-medium shrink-0">
                              {vendor.vendorCode}
                            </span>
                          )}
                          {vendor.vendorCategory && (
                            <span className="text-3xs px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20 shrink-0">
                              {vendor.vendorCategory}
                            </span>
                          )}
                        </div>
                        <p className="text-2xs text-text-muted flex items-center gap-1.5 font-mono flex-wrap">
                          <IconCalendar size={11} className="shrink-0" />
                          <span>Submitted: {formatDate(vendor.createdOn || vendor.effectiveDate || vendor.currentEffectiveDate)}</span>
                          {vendor.city && (
                            <>
                              <span>•</span>
                              <span className="truncate">{vendor.city}</span>
                            </>
                          )}
                        </p>
                      </div>

                      {/* Action button (View vendor approval) */}
                      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        <IconButton
                          icon={IconView}
                          size="sm"
                          variant="ghost"
                          title="View Vendor Approval"
                          aria-label={`View ${vendor.vendorName}`}
                          onClick={() =>
                            navigate(`/vendors/${vendorId}/effective-dates`, {
                              state: { from: '/vendors/dashboard', backLabel: 'Vendor Dashboard', readOnly: true, isApprovalView: true },
                            })
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom link */}
          <div className="pt-3 sm:pt-4 border-t border-border mt-3 sm:mt-4 flex items-center justify-end">
            <Link
              to="/vendors?status=ALL&approval=Pending"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 group/link"
            >
              <span>View all in directory</span>
              <IconChevronRight size={13} className="group-hover/link:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </Card>

        {/* Panel 5: Recently Added Vendors */}
        <Card padding="md" className="bg-bg flex flex-col justify-between">
          <div>
            <div className="border-b border-border pb-3 mb-3 sm:mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <IconSparkles size={16} className="text-primary shrink-0" />
                <h2 className="text-sm font-semibold text-heading truncate">Recently Added Vendors</h2>
              </div>
              <span className="text-xs text-text-muted font-normal shrink-0">Latest Onboarding</span>
            </div>

            {isLoading ? (
              <div className="divide-y divide-border -mx-3 sm:-mx-5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="px-3 sm:px-5 py-3 animate-pulse flex items-center justify-between">
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-44 bg-surface rounded" />
                      <div className="h-2.5 w-28 bg-surface rounded" />
                    </div>
                    <div className="h-5 w-14 bg-surface rounded" />
                  </div>
                ))}
              </div>
            ) : recentVendors.length === 0 ? (
              <EmptyState
                icon={IconVendor}
                title="No vendors found"
                description="No vendors have been added to the directory yet."
                className="py-10 sm:py-12"
              />
            ) : (
              <div className="divide-y divide-border -mx-3 sm:-mx-5">
                {recentVendors.map((vendor) => {
                  const vendorId = vendor.vendorId ?? vendor.id;
                  return (
                    <div
                      key={vendorId}
                      onClick={() =>
                        navigate(`/vendors/${vendorId}/effective-dates`, {
                          state: { from: '/vendors/dashboard', backLabel: 'Vendor Dashboard', readOnly: true },
                        })
                      }
                      className="px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3 hover:bg-surface/60 transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap">
                          <span className="text-xs sm:text-sm font-semibold text-heading group-hover:text-primary transition-colors truncate">
                            {vendor.vendorName}
                          </span>
                          {vendor.vendorCode && (
                            <span className="font-mono text-2xs px-1.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded font-medium shrink-0">
                              {vendor.vendorCode}
                            </span>
                          )}
                        </div>
                        <p className="text-2xs text-text-muted flex items-center gap-1.5 flex-wrap">
                          <IconLocation size={11} className="shrink-0" />
                          <span className="truncate">{vendor.city || 'Unknown Location'}</span>
                          <span>•</span>
                          <span className="font-mono text-text-muted">
                            {formatDate(vendor.createdOn || vendor.effectiveDate || vendor.currentEffectiveDate)}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <Badge variant={vendor.isActive ? 'active' : 'inactive'} className="text-2xs sm:text-xs">
                          {vendor.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <IconChevronRight size={14} className="text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom link */}
          <div className="pt-3 sm:pt-4 border-t border-border mt-3 sm:mt-4 flex items-center justify-end">
            <Link
              to="/vendors"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 group/link"
            >
              <span>View all vendors</span>
              <IconChevronRight size={13} className="group-hover/link:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
