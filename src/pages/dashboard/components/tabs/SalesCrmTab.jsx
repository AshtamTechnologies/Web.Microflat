/**
 * SalesCrmTab.jsx — Sales, Inquiries & CRM Analytical Module.
 *
 * Dynamically connects to:
 *   - reportService.getSalesFunnel
 *   - reportService.getLeadSourcePerformance
 *   - reportService.getQuotationRegister
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import SalesFunnelChart from '../widgets/SalesFunnelChart';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from 'recharts';
import {
  IconInquiry,
  IconDeal,
  IconQuotation,
  IconSalesOrder,
  IconChevronRight,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';
import { Badge } from '../../../../components/ui';

function CustomLeadSourceTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.sourceName}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Inquiries:</span>
            <strong className="text-heading">{data.inquiries || 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Orders Won:</span>
            <strong className="text-success font-medium">{data.orders || 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Revenue:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.orderValue || 0)}</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export default function SalesCrmTab({
  funnelData = [],
  leadSourcesData = [],
  quotationsData = [],
  inquirySummary = {},
  inquiriesList = [],
  dealsList = [],
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  // Extract totals dynamically from funnelData & quotes & live inquirySummary
  const inquiryStage = funnelData.find((s) => s.stage?.toLowerCase().includes('inquir')) || {};
  const dealStage = funnelData.find((s) => s.stage?.toLowerCase().includes('deal')) || {};
  const quoteStage = funnelData.find((s) => s.stage?.toLowerCase().includes('quot')) || {};
  const wonStage = funnelData.find((s) => s.stage?.toLowerCase().includes('won') || s.stage?.toLowerCase().includes('order')) || {};

  const totalInquiries =
    inquirySummary.total ||
    inquirySummary.active ||
    inquiriesList.length ||
    inquiryStage.count ||
    0;
  const totalDeals =
    dealsList.length ||
    dealStage.count ||
    0;
  const totalQuotes =
    quotationsData.length ||
    quoteStage.count ||
    0;
  const wonCount = wonStage.count || 0;
  const winRate =
    wonStage.conversionPercent ??
    (totalInquiries > 0 ? Math.round((wonCount / totalInquiries) * 100) : 0);

  return (
    <div className="space-y-6">
      {/* ── 1. Top Sales KPIs Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Inquiries"
          value={totalInquiries}
          subtext="Captured in Period"
          icon={IconInquiry}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/inquiries')}
        />

        <MetricCard
          label="Active Deals"
          value={totalDeals}
          subtext={`Value: ${formatCompactINR(dealStage.value || 0)}`}
          icon={IconDeal}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/deals')}
        />

        <MetricCard
          label="Quotations Issued"
          value={totalQuotes}
          subtext={`Quoted: ${formatCompactINR(quoteStage.value || 0)}`}
          icon={IconQuotation}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/quotations')}
        />

        <MetricCard
          label="Inquiry Win Rate"
          value={`${winRate}%`}
          subtext={`${wonStage.count || 0} Closed Won Orders`}
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          trend={`${winRate}%`}
          trendType={winRate >= 20 ? 'positive' : 'neutral'}
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />
      </div>

      {/* ── 2. Detailed Conversion Funnel & Lead Sources ──────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sales Funnel Chart */}
        <ChartCard
          title="Inquiry & Deal Conversion Pipeline"
          subtitle="Stage-by-stage drop-off and pipeline progression"
          actionText="Manage Inquiries"
          actionLink="/inquiries"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && funnelData.length === 0}
        >
          <SalesFunnelChart
            data={funnelData}
            onStageClick={(entry) => {
              if (entry.stage.includes('Inquir')) navigate('/inquiries');
              else if (entry.stage.includes('Deal')) navigate('/deals');
              else if (entry.stage.includes('Quote')) navigate('/quotations');
              else navigate('/sales-orders');
            }}
          />
        </ChartCard>

        {/* Lead Source Performance */}
        <ChartCard
          title="Lead Channel ROI & Revenue"
          subtitle="Revenue generated by inquiry channel (Exhibitions, Web, Direct)"
          actionText="Full Report"
          actionLink="/reports/lead-source-performance"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && leadSourcesData.length === 0}
          emptyTitle="No Lead Channel Data"
          emptyDescription="No inquiry sources found for the filtered period."
        >
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leadSourcesData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="sourceName"
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(v)}
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip content={<CustomLeadSourceTooltip />} />
                <Bar
                  dataKey="orderValue"
                  fill="#0076BA"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* ── 3. High-Value Quotations Stream ─────────────────────────────────── */}
      <ChartCard
        title="Recent Quotations & Commercial Proposals"
        subtitle="Active commercial offers sent to clients"
        actionText="View All Quotations"
        actionLink="/quotations"
        isLoading={isLoading}
        isEmpty={!isLoading && quotationsData.length === 0}
        emptyTitle="No Quotations"
        emptyDescription="No quotations found for this period."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Quote No</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {quotationsData.slice(0, 5).map((q) => (
                <tr
                  key={q.quotationNo || q.id}
                  onClick={() => navigate(`/quotations`)}
                  className="hover:bg-surface/50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3 font-semibold text-heading font-mono">
                    {q.quotationNo}
                  </td>
                  <td className="py-2.5 px-3 text-heading">{q.clientName || '—'}</td>
                  <td className="py-2.5 px-3 text-text-muted">{q.quotationDate || '—'}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                    {formatFullINR(q.totalAmount)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Badge variant={q.status === 'Won' ? 'success' : 'default'} size="xs">
                      {q.status || 'Active'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
