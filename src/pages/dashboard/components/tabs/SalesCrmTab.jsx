/**
 * SalesCrmTab.jsx — Sales, Inquiries & CRM Analytical Module.
 *
 * Dynamically connects to:
 *   - reportService.getSalesFunnel
 *   - reportService.getLeadSourcePerformance
 *   - reportService.getQuotationRegister
 */

import { useState } from 'react';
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
  Cell,
  LabelList,
} from 'recharts';
import {
  IconInquiry,
  IconDeal,
  IconQuotation,
  IconSalesOrder,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';
import { Badge } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';

function CustomLeadSourceTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.sourceName}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Inquiries:</span>
            <strong className="text-heading">{data.inquiries ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Won / Lost:</span>
            <strong className="text-heading">
              <span className="text-success">{data.won ?? 0}</span>
              {' / '}
              <span className="text-danger">{data.lost ?? 0}</span>
            </strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Orders:</span>
            <strong className="text-success font-medium">{data.orders ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Win Rate:</span>
            <strong className="text-heading">{data.conversionPercent ?? 0}%</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Order Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.orderValue || 0)}</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function CustomAgeingTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.displayLabel}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Pending Items:</span>
            <strong className="text-heading">{data.count}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Share:</span>
            <strong className="text-heading">{data.percent.toFixed(1)}%</strong>
          </div>
          {data.value > 0 && (
            <div className="flex justify-between gap-4">
              <span>Deal Value:</span>
              <strong className="text-primary font-bold">{formatFullINR(data.value)}</strong>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

const AGEING_BUCKETS = [
  { key: '0-7', displayLabel: '0–7 days', color: '#93C5FD' },
  { key: '8-15', displayLabel: '8–15 days', color: '#60A5FA' },
  { key: '16-30', displayLabel: '16–30 days', color: '#2563EB' },
  { key: '30+', displayLabel: '30+ days', color: '#1E3A8A' },
];

export default function SalesCrmTab({
  funnelData = [],
  leadSourcesData = [],
  quotationsData = [],
  latestQuotationsList = [],
  pendingFollowUpSummary = [],
  pendingFollowUpItems = [],
  fromDate,
  toDate,
  inquirySummary = {},
  inquiriesList = [],
  inquiriesTotalCount = 0,
  dealsList = [],
  dealsTotalCount = 0,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();
  const [sourceMetric, setSourceMetric] = useState('value'); // 'value' | 'count'

  // Extract totals dynamically from funnelData, quotes, deals & live inquirySummary
  const inquiryStage = funnelData.find((s) => s.stage?.toLowerCase().includes('inquir')) || {};
  const dealStage = funnelData.find((s) => s.stage?.toLowerCase().includes('deal')) || {};
  const quoteStage = funnelData.find((s) => s.stage?.toLowerCase().includes('quot')) || {};
  const wonStage = funnelData.find((s) => s.stage?.toLowerCase().includes('won') || s.stage?.toLowerCase().includes('order')) || {};

  const totalInquiries =
    inquiriesTotalCount ||
    inquirySummary.total ||
    inquiriesList.length ||
    inquiryStage.count ||
    0;
  const totalDeals =
    dealsTotalCount ||
    dealsList.length ||
    dealStage.count ||
    0;
  const totalQuotes =
    quotationsData.length ||
    quoteStage.count ||
    0;
  const dealsValue =
    Number(dealStage.value) ||
    dealsList.reduce((acc, d) => acc + (Number(d.negotiatedValue ?? d.expectedValue ?? d.dealValue) || 0), 0);
  const quotesValue =
    Number(quoteStage.value) ||
    quotationsData.reduce((acc, q) => acc + (Number(q.totalAmount) || 0), 0);
  const wonCount = wonStage.count || 0;
  const winRate =
    wonStage.conversionPercent ??
    (totalInquiries > 0 ? Math.round((wonCount / totalInquiries) * 100) : 0);

  const quotationSource = latestQuotationsList.length > 0 ? latestQuotationsList : quotationsData;
  const latestQuotations = [...quotationSource]
    .sort((a, b) => {
      const da = (a.latestRevisionDate || a.quotationDate) ? new Date(a.latestRevisionDate || a.quotationDate).getTime() : 0;
      const db = (b.latestRevisionDate || b.quotationDate) ? new Date(b.latestRevisionDate || b.quotationDate).getTime() : 0;
      return db - da;
    })
    .slice(0, 5);

  // Build Pending Follow-ups by Age data (prefer backend summary, fallback to items)
  const bucketCounts = { '0-7': { count: 0, value: 0 }, '8-15': { count: 0, value: 0 }, '16-30': { count: 0, value: 0 }, '30+': { count: 0, value: 0 } };
  if (pendingFollowUpSummary.length > 0) {
    pendingFollowUpSummary.forEach((s) => {
      const k = String(s.label || '').trim();
      if (bucketCounts[k]) {
        bucketCounts[k].count += Number(s.count) || 0;
        bucketCounts[k].value += Number(s.value) || 0;
      }
    });
  } else {
    pendingFollowUpItems.forEach((item) => {
      const days = Number(item.daysPending) || 0;
      const bucket = item.ageingBucket && bucketCounts[item.ageingBucket]
        ? item.ageingBucket
        : days <= 7
          ? '0-7'
          : days <= 15
            ? '8-15'
            : days <= 30
              ? '16-30'
              : '30+';
      bucketCounts[bucket].count += 1;
      bucketCounts[bucket].value += Number(item.value) || 0;
    });
  }
  const totalFollowUps = Object.values(bucketCounts).reduce((acc, b) => acc + b.count, 0);
  const ageingData = AGEING_BUCKETS.map((b) => {
    const entry = bucketCounts[b.key];
    return {
      ...b,
      count: entry.count,
      value: entry.value,
      percent: totalFollowUps > 0 ? (entry.count / totalFollowUps) * 100 : 0,
    };
  });

  const oldestFollowUps = [...pendingFollowUpItems]
    .sort((a, b) => (Number(b.daysPending) || 0) - (Number(a.daysPending) || 0))
    .slice(0, 5);

  const dateQuery = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('fromDate', fromDate);
    if (toDate) qp.set('toDate', toDate);
    const qs = qp.toString();
    return qs ? `?${qs}` : '';
  })();

  const confirmedOrdersLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('fromDate', fromDate);
    if (toDate) qp.set('toDate', toDate);
    qp.set('status', 'Confirmed');
    return `/sales-orders?${qp.toString()}`;
  })();

  return (
    <div className="space-y-6">
      {/* ── 1. Top Sales KPIs Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Inquiries Received"
          value={totalInquiries}
          subtext="In the selected period"
          icon={IconInquiry}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/inquiries${dateQuery}`)}
        />

        <MetricCard
          label="Active Deals"
          value={totalDeals}
          subtext={`Worth ${formatCompactINR(dealsValue)}`}
          icon={IconDeal}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/deals${dateQuery}`)}
        />

        <MetricCard
          label="Quotations Sent"
          value={totalQuotes}
          subtext={`Worth ${formatCompactINR(quotesValue)}`}
          icon={IconQuotation}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/quotations${dateQuery}`)}
        />

        <MetricCard
          label="Inquiries Turned into Orders"
          value={`${winRate}%`}
          subtext={`${wonCount} orders from ${totalInquiries} inquiries`}
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate(confirmedOrdersLink)}
        />
      </div>

      {/* ── 2. Sales Funnel & Inquiry Sources ──────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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
              const qp = new URLSearchParams();
              if (fromDate) qp.set('fromDate', fromDate);
              if (toDate) qp.set('toDate', toDate);
              const qs = qp.toString();
              const suffix = qs ? `?${qs}` : '';
              if (stage.stage.includes('Inquir')) navigate(`/inquiries${suffix}`);
              else if (stage.stage.includes('Deal')) navigate(`/deals${suffix}`);
              else if (stage.stage.includes('Quot')) navigate(`/quotations${suffix}`);
              else if (stage.stage.includes('Won') || stage.stage.includes('Order')) navigate(`/sales-orders${suffix}`);
            }}
          />
        </ChartCard>

        <ChartCard
          title="Lead Channel Performance"
          subtitle="Inquiries, wins and order value by source"
          actionText="Full Report"
          actionLink={(() => {
            const qp = new URLSearchParams();
            if (fromDate) qp.set('FromDate', fromDate);
            if (toDate) qp.set('ToDate', toDate);
            const qs = qp.toString();
            return qs ? `/reports/lead-source-performance?${qs}` : '/reports/lead-source-performance';
          })()}
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && leadSourcesData.length === 0}
          emptyTitle="No data yet"
          emptyDescription="No inquiry source activity in the selected period."
        >
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-3 text-[11px] text-text-muted">
              {sourceMetric === 'value' ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                  Order Value (₹)
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                    Inquiries
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" />
                    Won
                  </span>
                </>
              )}
            </div>
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSourceMetric('value')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${sourceMetric === 'value'
                    ? 'bg-primary text-white'
                    : 'text-text-muted hover:text-heading'
                  }`}
              >
                Order Value
              </button>
              <button
                type="button"
                onClick={() => setSourceMetric('count')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${sourceMetric === 'count'
                    ? 'bg-primary text-white'
                    : 'text-text-muted hover:text-heading'
                  }`}
              >
                Inquiries &amp; Won
              </button>
            </div>
          </div>
          <div className="w-full h-[230px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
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
                  tickFormatter={(v) => (sourceMetric === 'value' ? formatCompactINR(v) : v)}
                  allowDecimals={sourceMetric === 'value'}
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip content={<CustomLeadSourceTooltip />} />
                {sourceMetric === 'value' ? (
                  <Bar
                    dataKey="orderValue"
                    fill="#0076BA"
                    radius={[6, 6, 0, 0]}
                    barSize={28}
                  />
                ) : (
                  <>
                    <Bar
                      dataKey="inquiries"
                      name="Inquiries"
                      fill="#0076BA"
                      radius={[6, 6, 0, 0]}
                      barSize={20}
                    />
                    <Bar
                      dataKey="won"
                      name="Won"
                      fill="#16A34A"
                      radius={[6, 6, 0, 0]}
                      barSize={20}
                    />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* ── 3. Pending Follow-ups by Age & Oldest Follow-ups ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ChartCard
            title="Open Follow-ups by Age"
            subtitle={`${totalFollowUps} open inquiries & deals pending follow-up`}
            actionText="Full Report"
            actionLink="/reports/pending-follow-up"
            minHeight="min-h-0"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && totalFollowUps === 0}
            emptyTitle="No pending follow-ups"
            emptyDescription="All inquiries and deals are up to date."
          >
            <div className="space-y-4">
              <div className="w-full h-[220px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={ageingData}
                    margin={{ top: 20, right: 16, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="displayLabel"
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip content={<CustomAgeingTooltip />} />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      barSize={48}
                      background={{ fill: 'rgba(148, 163, 184, 0.08)', radius: [6, 6, 0, 0] }}
                    >
                      {ageingData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                      <LabelList
                        dataKey="count"
                        position="top"
                        formatter={(v) => (Number(v) > 0 ? v : '')}
                        style={{ fill: chartColors.textMuted || '#64748B', fontSize: 11, fontWeight: 600 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ageingData.map((b) => (
                  <div
                    key={b.key}
                    className="rounded-xl border border-border/70 bg-surface/60 px-3 py-2"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                      <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: b.color }} />
                      <span className="font-medium truncate">{b.displayLabel}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-base font-bold font-mono text-heading">{b.count}</span>
                      <span className="text-[11px] font-mono text-text-muted">
                        {b.percent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-1">
          <ChartCard
            title="Oldest Pending Follow-ups"
            subtitle="Longest waiting inquiries & deals"
            actionText="Full Report"
            actionLink="/reports/pending-follow-up"
            minHeight="min-h-0"
            isLoading={isLoading}
            isEmpty={!isLoading && oldestFollowUps.length === 0}
            emptyTitle="No pending follow-ups"
            emptyDescription="All inquiries and deals are up to date."
          >
            <div className="divide-y divide-border/60 -my-2">
              {oldestFollowUps.map((item, idx) => {
                const days = Number(item.daysPending) || 0;
                return (
                  <div
                    key={`${item.documentType}-${item.documentNo || idx}`}
                    onClick={() => navigate('/reports/pending-follow-up')}
                    className="py-2.5 px-1 flex items-center justify-between gap-2.5 hover:bg-surface/50 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold font-mono text-heading truncate">
                          {item.documentNo}
                        </span>
                        {item.documentType && (
                          <Badge variant="role" size="xs">
                            {item.documentType}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-text-muted mt-0.5 truncate">
                        {item.clientName || '—'}
                        {item.assignedToName ? ` • ${item.assignedToName}` : ''}
                      </p>
                    </div>
                    <Badge
                      variant={days > 15 ? 'danger' : days > 7 ? 'warning' : 'info'}
                      size="xs"
                    >
                      {days}d
                    </Badge>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* ── 4. High-Value Quotations Stream ─────────────────────────────────── */}
      <ChartCard
        title="Latest Quotations"
        subtitle="Quotations sent to clients"
        actionText="View All Quotations"
        actionLink="/quotations"
        minHeight="min-h-0"
        isLoading={isLoading}
        isEmpty={!isLoading && latestQuotations.length === 0}
        emptyTitle="No quotations"
        emptyDescription="No quotations were sent in the selected period."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Quotation No</th>
                <th className="py-2.5 px-3">Latest Revision</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {latestQuotations.map((q) => {
                const targetId = q.id ?? q.quotationId;
                const revNo = q.latestRevisionNo ?? q.revisionNo ?? q.currentRevision ?? 0;
                const revDate = q.latestRevisionDate || q.quotationDate;
                return (
                  <tr
                    key={q.quotationNo || targetId}
                    onClick={() =>
                      navigate(targetId ? `/quotations/${targetId}` : '/quotations', {
                        state: { from: '/dashboard' },
                      })
                    }
                    className="hover:bg-surface/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-semibold text-heading font-mono">
                      {q.quotationNo}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-heading">
                      Rev {revNo}
                    </td>
                    <td className="py-2.5 px-3 text-heading">{q.clientName || '—'}</td>
                    <td className="py-2.5 px-3 text-text-muted">{revDate ? formatDate(revDate) : '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                      {formatFullINR(q.totalAmount ?? q.grandTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant={q.status === 'Won' ? 'success' : 'default'} size="xs">
                        {q.status || 'Active'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
