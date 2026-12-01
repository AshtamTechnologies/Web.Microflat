/**
 * OverviewTab.jsx — Executive Command Center Tab.
 *
 * Fully dynamic:
 *   - Live KPIs from order book, sales funnel, approvals summary & vendor summary
 *   - Revenue Booking Trend Area Chart
 *   - Visual Sales Funnel Snapshot
 *   - Approvals Donut Chart
 *   - Action-ready Pending Items Table
 */

import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import SalesFunnelChart from '../widgets/SalesFunnelChart';
import ApprovalDonutChart from '../widgets/ApprovalDonutChart';
import RevenueTrendChart from '../widgets/RevenueTrendChart';
import {
  IconDeal,
  IconSalesOrder,
  IconApproval,
  IconVendor,
  IconChevronRight,
} from '../../../../constants/icons';
import { formatCompactINR, daysWaiting } from '../../utils/dashboardFormatters';
import { Badge } from '../../../../components/ui';

export default function OverviewTab({
  funnelData = [],
  orderBookData = [],
  quotationsData = [],
  dealsList = [],
  approvalSummary = {},
  vendorSummary = {},
  awaitingMeList = [],
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  // 1. Calculate Executive KPI figures dynamically (only sum stages that carry commercial value)
  const quotesTotalValue = quotationsData.reduce((acc, curr) => acc + (Number(curr.totalAmount) || 0), 0);
  const dealsTotalValue = dealsList.reduce(
    (acc, curr) => acc + (Number(curr.negotiatedValue ?? curr.expectedValue ?? curr.dealValue) || 0),
    0
  );
  const funnelPipelineValue = funnelData.reduce((acc, curr) => {
    const stageLower = String(curr.stage || '').toLowerCase();
    const isWon = stageLower.includes('won') || stageLower.includes('order');
    const isInquiry = stageLower.includes('inquir');
    if (isWon || isInquiry || curr.hasAmount === false) return acc;
    return acc + (Number(curr.value) || 0);
  }, 0);
  const totalPipelineValue = funnelPipelineValue > 0 ? funnelPipelineValue : (quotesTotalValue + dealsTotalValue);

  const totalOrderRevenue = orderBookData.reduce(
    (acc, curr) => acc + (Number(curr.totalAmount) || 0),
    0
  );

  const pendingApprovalsCount =
    Number(approvalSummary.pending) ||
    Number(approvalSummary.totalPending) ||
    awaitingMeList.length ||
    0;

  const totalActiveVendors =
    Number(vendorSummary.active) ||
    Number(vendorSummary.totalActive) ||
    0;

  // 2. Prepare Monthly Revenue Trend dynamically from Order Book records
  const monthlyRevenueMap = {};
  orderBookData.forEach((order) => {
    const rawDate = order.orderConfirmationDate || order.orderDate || order.createdOn;
    if (rawDate) {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyRevenueMap[key]) {
          monthlyRevenueMap[key] = {
            sortKey: key,
            month: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
            value: 0,
            orderCount: 0,
          };
        }
        monthlyRevenueMap[key].value += Number(order.totalAmount) || 0;
        monthlyRevenueMap[key].orderCount += 1;
      }
    }
  });
  const trendData = Object.values(monthlyRevenueMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  // 3. Prepare Approval Donut data dynamically
  const approvalDonutData = [
    {
      name: 'Purchase Requisitions',
      value: Number(approvalSummary.prPending || approvalSummary.purchaseRequisitionPending) || 0,
      color: '#0076BA', // brand500
    },
    {
      name: 'Vendors',
      value: Number(approvalSummary.vendorPending) || 0,
      color: '#16A34A', // success
    },
    {
      name: 'Quotations',
      value: Number(approvalSummary.quotationPending) || 0,
      color: '#D97706', // warning
    },
    {
      name: 'Other',
      value: Number(approvalSummary.otherPending) || 0,
      color: '#64748B', // gray500
    },
  ].filter((item) => item.value > 0);

  // If breakdown not split, show total pending
  const safeDonutData =
    approvalDonutData.length > 0
      ? approvalDonutData.map((d) => ({
          ...d,
          percentage: pendingApprovalsCount
            ? Math.round((d.value / pendingApprovalsCount) * 100)
            : 0,
        }))
      : pendingApprovalsCount > 0
      ? [
          {
            name: 'Waiting for approval',
            value: pendingApprovalsCount,
            color: '#0076BA',
            percentage: 100,
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      {/* ── 1. Top Executive Metric Cards Grid ─────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Open Business Value"
          value={formatCompactINR(totalPipelineValue)}
          subtext="Quotations and deals in this period"
          icon={IconDeal}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/deals')}
        />

        <MetricCard
          label="Confirmed Orders Value"
          value={formatCompactINR(totalOrderRevenue)}
          subtext={`From ${orderBookData.length} confirmed orders`}
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />

        <MetricCard
          label="Waiting for Approval"
          value={pendingApprovalsCount}
          subtext="In all modules"
          currentStatus
          icon={IconApproval}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          trendType={pendingApprovalsCount > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/approvals')}
        />

        <MetricCard
          label="Approved Vendors"
          value={totalActiveVendors}
          subtext="Ready to buy from"
          currentStatus
          icon={IconVendor}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/vendors')}
        />
      </div>

      {/* ── 2. Primary Analytical Visualizations Row ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Sales Conversion Funnel (2 Cols wide) */}
        <div className="lg:col-span-2">
          <ChartCard
            title="From Inquiry to Order"
            subtitle="How many inquiries became deals, quotations and orders"
            actionText="View Inquiries"
            actionLink="/inquiries"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && funnelData.length === 0}
            emptyTitle="Nothing to show yet"
            emptyDescription="No inquiries or deals found for the selected time filter."
          >
            <SalesFunnelChart
              data={funnelData}
              onStageClick={(stage) => {
                if (stage.stage.includes('Inquir')) navigate('/inquiries');
                else if (stage.stage.includes('Deal')) navigate('/deals');
                else if (stage.stage.includes('Quot')) navigate('/quotations');
                else if (stage.stage.includes('Won') || stage.stage.includes('Order')) navigate('/sales-orders');
              }}
            />
          </ChartCard>
        </div>

        {/* Approval Backlog & SLA Distribution (1 Col wide) */}
        <div>
          <ChartCard
            title="Approvals Waiting"
            subtitle="Requests waiting for a decision"
            currentStatus
            actionText="Open Approvals"
            actionLink="/approvals"
            isLoading={isLoading}
            error={error}
          >
            <ApprovalDonutChart
              data={safeDonutData}
              total={pendingApprovalsCount}
              onSegmentClick={() => navigate('/approvals')}
            />
          </ChartCard>
        </div>
      </div>

      {/* ── 3. Revenue Trend & Urgent Action Queue Row ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Booking Curve (2 Cols wide) */}
        <div className="lg:col-span-2">
          <ChartCard
            title="Orders Confirmed Each Month"
            subtitle="Value of confirmed orders, month by month (₹)"
            actionText="All Orders"
            actionLink="/sales-orders"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && trendData.length === 0}
            emptyTitle="No orders yet"
            emptyDescription="No orders were confirmed in the selected period."
          >
            <RevenueTrendChart data={trendData} />
          </ChartCard>
        </div>

        {/* Action-Ready Items Awaiting Current User (1 Col wide) */}
        <div>
          <ChartCard
            title="Waiting for You"
            subtitle="Approvals assigned to you"
            currentStatus
            actionText="View Queue"
            actionLink="/my-queue"
            isLoading={isLoading}
            isEmpty={!isLoading && awaitingMeList.length === 0}
            emptyTitle="All caught up"
            emptyDescription="Nothing is waiting for your approval."
          >
            <div className="divide-y divide-border/60 -my-2">
              {awaitingMeList.slice(0, 5).map((item, idx) => (
                <div
                  key={item.id || item.approvalRequestId || idx}
                  onClick={() => navigate(item.id ? `/approvals/${item.id}` : '/approvals')}
                  className="py-2.5 px-1 flex items-center justify-between gap-2.5 hover:bg-surface/50 rounded-lg transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-heading truncate">
                        {item.vendorCode || item.referenceTitle || `Request #${item.id}`}
                      </span>
                      {item.moduleName && (
                        <Badge variant="role" size="xs">
                          {item.moduleName}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5 truncate">
                      {item.initiatedByName ? `By ${item.initiatedByName}` : 'Waiting for review'}
                      {daysWaiting(item) ? ` • waiting ${daysWaiting(item)} days` : ''}
                    </p>
                  </div>
                  <IconChevronRight
                    size={14}
                    className="text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0"
                  />
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
