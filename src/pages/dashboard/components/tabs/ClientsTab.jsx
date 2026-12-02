/**
 * ClientsTab.jsx — Client-wise Business & Account Performance.
 *
 * Dynamically connects to:
 *   - reportService.getClientBusiness
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  LabelList,
} from 'recharts';
import {
  IconClient,
  IconSalesOrder,
  IconDeal,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';

function CustomClientTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.clientName}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Inquiries:</span>
            <strong className="text-heading">{data.inquiries ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Quotations:</span>
            <strong className="text-heading">{data.quotations ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Orders:</span>
            <strong className="text-success font-medium">{data.orders ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Order Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.orderValue || 0)}</strong>
          </div>
          {data.winPercent !== undefined && data.winPercent !== null && (
            <div className="flex justify-between gap-4">
              <span>Win Rate:</span>
              <strong className="text-heading">{Number(data.winPercent).toFixed(0)}%</strong>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

export default function ClientsTab({
  clientBusinessData = [],
  fromDate,
  toDate,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const reportLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('FromDate', fromDate);
    if (toDate) qp.set('ToDate', toDate);
    const qs = qp.toString();
    return qs ? `/reports/client-business?${qs}` : '/reports/client-business';
  })();

  const sortedClients = [...clientBusinessData].sort(
    (a, b) => (Number(b.orderValue) || 0) - (Number(a.orderValue) || 0)
  );
  const topChartClients = sortedClients
    .filter((c) => (Number(c.orderValue) || 0) > 0)
    .slice(0, 8);

  const totalClients = clientBusinessData.length;
  const totalOrderValue = clientBusinessData.reduce((acc, c) => acc + (Number(c.orderValue) || 0), 0);
  const totalOrders = clientBusinessData.reduce((acc, c) => acc + (Number(c.orders) || 0), 0);
  const totalInquiries = clientBusinessData.reduce((acc, c) => acc + (Number(c.inquiries) || 0), 0);
  const avgWinRate =
    totalInquiries > 0
      ? Math.min(100, Math.round((totalOrders / totalInquiries) * 100))
      : clientBusinessData.length > 0
      ? Math.min(
          100,
          Math.round(
            clientBusinessData.reduce((acc, c) => acc + (Number(c.winPercent) || 0), 0) /
              clientBusinessData.length
          )
        )
      : 0;

  const confirmedOrdersLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('fromDate', fromDate);
    if (toDate) qp.set('toDate', toDate);
    qp.set('status', 'Confirmed');
    return `/sales-orders?${qp.toString()}`;
  })();

  return (
    <div className="space-y-6">
      {/* ── 1. Client KPIs Grid ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Active Clients"
          value={totalClients}
          subtext="With activity in selected period"
          icon={IconClient}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/clients')}
        />

        <MetricCard
          label="Client Order Value"
          value={formatCompactINR(totalOrderValue)}
          subtext="Total across all clients"
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate(reportLink)}
        />

        <MetricCard
          label="Client Orders"
          value={totalOrders}
          subtext={`From ${totalInquiries} inquiries`}
          icon={IconSalesOrder}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate(confirmedOrdersLink)}
        />

        <MetricCard
          label="Overall Win Rate"
          value={`${avgWinRate}%`}
          subtext="Inquiries converted to orders"
          icon={IconDeal}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate(reportLink)}
        />
      </div>

      {/* ── 2. Top Clients by Order Value Chart ───────────────────────────── */}
      <ChartCard
        title="Top Clients by Order Value"
        subtitle="Confirmed orders in period"
        actionText="Full Report"
        actionLink={reportLink}
        minHeight="min-h-0"
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && topChartClients.length === 0}
        emptyTitle="No client orders yet"
        emptyDescription="No clients have confirmed order value in the selected period."
      >
        <div
          className="w-full [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
          style={{ height: `${Math.max(180, topChartClients.length * 46 + 40)}px` }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topChartClients}
              layout="vertical"
              margin={{ top: 8, right: isMobile ? 52 : 68, left: 4, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
              />
              <XAxis
                type="number"
                tickFormatter={(v) => formatCompactINR(v)}
                stroke={chartColors.textMuted || '#94A3B8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="clientName"
                width={isMobile ? 96 : 140}
                stroke={chartColors.textMuted || '#94A3B8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(name) => {
                  const maxLen = isMobile ? 13 : 20;
                  return typeof name === 'string' && name.length > maxLen
                    ? `${name.slice(0, maxLen - 1)}…`
                    : name;
                }}
              />
              <RechartsTooltip content={<CustomClientTooltip />} />
              <Bar
                dataKey="orderValue"
                fill="#2563EB"
                radius={[0, 4, 4, 0]}
                barSize={16}
              >
                <LabelList
                  dataKey="orderValue"
                  position="right"
                  formatter={(v) => formatCompactINR(v)}
                  style={{ fill: chartColors.textMuted || '#64748B', fontSize: 11, fontWeight: 600 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* ── 3. Client-wise Business Table ─────────────────────────────────── */}
      <ChartCard
        title="Client-wise Business Breakdown"
        subtitle="Inquiries, quotations, orders and win rate per client"
        actionText="Full Report"
        actionLink={reportLink}
        minHeight="min-h-0"
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && sortedClients.length === 0}
        emptyTitle="No client data yet"
        emptyDescription="No client activity recorded in the selected period."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3 text-right">Inquiries</th>
                <th className="py-2.5 px-3 text-right">Quotations</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Order Value</th>
                <th className="py-2.5 px-3 text-right">Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {sortedClients.slice(0, 10).map((client, idx) => (
                <tr
                  key={client.clientCode || client.clientName || idx}
                  onClick={() => navigate(reportLink)}
                  className="hover:bg-surface/50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3 font-medium text-heading">
                    {client.clientName || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-text-muted">
                    {client.inquiries ?? 0}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-text-muted">
                    {client.quotations ?? 0}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-heading">
                    {client.orders ?? 0}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                    {formatFullINR(client.orderValue || 0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-text-muted">
                    {client.winPercent !== undefined && client.winPercent !== null
                      ? `${Number(client.winPercent).toFixed(0)}%`
                      : '—'}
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
