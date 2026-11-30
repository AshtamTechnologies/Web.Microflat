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

import React from 'react';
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
  IconClock,
  IconWarning,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { Badge } from '../../../../components/ui';

export default function OverviewTab({
  funnelData = [],
  orderBookData = [],
  quotationsData = [],
  inquirySummary = {},
  inquiriesList = [],
  dealsList = [],
  approvalSummary = {},
  vendorSummary = {},
  awaitingMeList = [],
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  // 1. Calculate Executive KPI figures dynamically
  const quotesTotalValue = quotationsData.reduce((acc, curr) => acc + (Number(curr.totalAmount) || 0), 0);
  const dealsTotalValue = dealsList.reduce((acc, curr) => acc + (Number(curr.expectedValue || curr.dealValue || curr.negotiatedValue) || 0), 0);
  const funnelPipelineValue = funnelData.reduce(
    (acc, curr) => (!curr.stage?.toLowerCase().includes('won') && !curr.stage?.toLowerCase().includes('order') ? acc + (Number(curr.value) || 0) : acc),
    0
  );
  const totalPipelineValue = funnelPipelineValue > 0 ? funnelPipelineValue : (quotesTotalValue + dealsTotalValue);
  const totalInquiriesCount = inquirySummary.total || inquirySummary.active || inquiriesList.length || 0;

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
        const key = d.toLocaleString('en-IN', { month: 'short' });
        if (!monthlyRevenueMap[key]) {
          monthlyRevenueMap[key] = { month: key, value: 0, orderCount: 0 };
        }
        monthlyRevenueMap[key].value += Number(order.totalAmount) || 0;
        monthlyRevenueMap[key].orderCount += 1;
      }
    }
  });
  const trendData = Object.values(monthlyRevenueMap);

  // 3. Prepare Approval Donut data dynamically
  const approvalDonutData = [
    {
      name: 'PR Approvals',
      value: Number(approvalSummary.prPending || approvalSummary.purchaseRequisitionPending) || 0,
      color: '#0076BA', // brand500
    },
    {
      name: 'Vendor Approvals',
      value: Number(approvalSummary.vendorPending) || 0,
      color: '#16A34A', // success
    },
    {
      name: 'Quotation Approvals',
      value: Number(approvalSummary.quotationPending) || 0,
      color: '#D97706', // warning
    },
    {
      name: 'Other Approvals',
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
            name: 'Pending Requests',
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
          label="Active Pipeline Value"
          value={formatCompactINR(totalPipelineValue)}
          subtext={totalInquiriesCount > 0 ? `${totalInquiriesCount} Inquiries • ${quotationsData.length} Quotes` : 'Inquiries & Open Quotes'}
          icon={IconDeal}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/deals')}
        />

        <MetricCard
          label="Confirmed Revenue"
          value={formatCompactINR(totalOrderRevenue)}
          subtext={`${orderBookData.length} Confirmed Orders`}
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />

        <MetricCard
          label="Pending Approvals"
          value={pendingApprovalsCount}
          subtext="Requiring Management Review"
          icon={IconApproval}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          trendType={pendingApprovalsCount > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/approvals')}
        />

        <MetricCard
          label="Active Vendors"
          value={totalActiveVendors}
          subtext="Onboarded & Qualified"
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
            title="Sales Conversion Funnel"
            subtitle="Pipeline velocity from Inquiries to Won Sales Orders"
            actionText="View Inquiries"
            actionLink="/inquiries"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && funnelData.length === 0}
            emptyTitle="No Funnel Data"
            emptyDescription="No inquiries or deals found for the selected time filter."
          >
            <SalesFunnelChart
              data={funnelData}
              onStageClick={(stage) => {
                if (stage.stage.includes('Inquir')) navigate('/inquiries');
                else if (stage.stage.includes('Deal')) navigate('/deals');
                else if (stage.stage.includes('Quote')) navigate('/quotations');
                else if (stage.stage.includes('Won') || stage.stage.includes('Order')) navigate('/sales-orders');
              }}
            />
          </ChartCard>
        </div>

        {/* Approval Backlog & SLA Distribution (1 Col wide) */}
        <div>
          <ChartCard
            title="Approval Backlog"
            subtitle="Active requests requiring approval"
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
            title="Monthly Order Book Velocity"
            subtitle="Aggregated sales orders booked over time (₹)"
            actionText="All Orders"
            actionLink="/sales-orders"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && trendData.length === 0}
            emptyTitle="No Order Book History"
            emptyDescription="No orders were placed in the selected time range."
          >
            <RevenueTrendChart data={trendData} />
          </ChartCard>
        </div>

        {/* Action-Ready Items Awaiting Current User (1 Col wide) */}
        <div>
          <ChartCard
            title="Items Awaiting Your Action"
            subtitle="Approvals assigned directly to your queue"
            actionText="View Queue"
            actionLink="/my-queue"
            isLoading={isLoading}
            isEmpty={!isLoading && awaitingMeList.length === 0}
            emptyTitle="Queue is Clean"
            emptyDescription="You have no pending approvals or tasks waiting for review."
          >
            <div className="divide-y divide-border/60 -my-2">
              {awaitingMeList.slice(0, 5).map((item, idx) => (
                <div
                  key={item.id || item.approvalRequestId || idx}
                  onClick={() => navigate('/approvals')}
                  className="py-2.5 px-1 flex items-center justify-between gap-2.5 hover:bg-surface/50 rounded-lg transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-heading truncate">
                        {item.reference || item.documentNo || item.title || `Request #${item.id}`}
                      </span>
                      {item.moduleName && (
                        <Badge variant="role" size="xs">
                          {item.moduleName}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5 truncate">
                      {item.initiatedByName ? `By ${item.initiatedByName}` : 'Pending review'}
                      {item.daysPending ? ` • ${item.daysPending}d pending` : ''}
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
