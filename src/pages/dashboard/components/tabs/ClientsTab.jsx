/**
 * ClientsTab.jsx — Client-wise Business & Account Performance.
 *
 * Dynamically connects to:
 *   - GET /api/dashboard/clients-overview
 */

import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import Donut3DChart from '../widgets/Donut3DChart';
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

function CustomNewClientsTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3 py-2 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading">{label}</div>
        <div className="text-text-muted font-mono mt-0.5">
          New Clients: <strong className="text-primary">{payload[0].value}</strong>
        </div>
      </div>
    );
  }
  return null;
}

export default function ClientsTab({
  clientsOverview = null,
  fromDate,
  toDate,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const reportLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('FromDate', fromDate);
    if (toDate) qp.set('ToDate', toDate);
    const qs = qp.toString();
    return qs ? `/reports/client-business?${qs}` : '/reports/client-business';
  })();

  const kpis = clientsOverview?.kpis || {};
  const topClients = Array.isArray(clientsOverview?.topClients) ? clientsOverview.topClients : [];
  const newClientsByMonth = Array.isArray(clientsOverview?.newClientsByMonth)
    ? clientsOverview.newClientsByMonth
    : [];
  const clientBreakdown = Array.isArray(clientsOverview?.clientBreakdown)
    ? clientsOverview.clientBreakdown
    : [];

  const sortedClients = [...clientBreakdown].sort(
    (a, b) => (Number(b.orderValue) || 0) - (Number(a.orderValue) || 0)
  );
  const top5DonutData = topClients
    .filter((c) => (Number(c.orderValue) || 0) > 0)
    .slice(0, 5)
    .map((c) => ({
      name: c.clientName || 'Unknown',
      value: Number(c.orderValue) || 0,
    }));

  const newClientsTrend = newClientsByMonth.map((m) => ({
    month: m.label || m.monthKey,
    count: Number(m.count) || 0,
  }));

  const activeClients = kpis.activeClients ?? 0;
  const totalClients = kpis.totalClients ?? 0;
  const newClientsInPeriod = kpis.newClientsInPeriod ?? 0;
  const totalOrderValue = Number(kpis.totalClientOrderValue) || 0;
  const totalOrders = clientBreakdown.reduce((acc, c) => acc + (Number(c.orders) || 0), 0);
  const totalInquiries = clientBreakdown.reduce((acc, c) => acc + (Number(c.inquiries) || 0), 0);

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
          value={activeClients}
          subtext={`Of ${totalClients} total clients`}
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
          label="New Clients"
          value={newClientsInPeriod}
          subtext="Added in selected period"
          icon={IconDeal}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/clients')}
        />
      </div>

      {/* ── 2. Top 5 Clients (3D Donut) & New Clients Added ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Top Clients by Order Value"
          subtitle="Top 5 clients in the selected period"
          actionText="Full Report"
          actionLink={reportLink}
          minHeight="min-h-0"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && top5DonutData.length === 0}
          emptyTitle="No client orders yet"
          emptyDescription="No clients have confirmed order value in the selected period."
        >
          <Donut3DChart data={top5DonutData} />
        </ChartCard>

        <ChartCard
          title="New Clients Added"
          subtitle="Per month in the selected period"
          actionText="View Clients"
          actionLink="/clients"
          minHeight="min-h-0"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && newClientsTrend.length === 0}
          emptyTitle="No new clients"
          emptyDescription="No clients added in the selected period."
        >
          <div className="w-full h-[210px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={newClientsTrend}
                margin={{ top: 18, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={14}
                />
                <YAxis
                  allowDecimals={false}
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip content={<CustomNewClientsTooltip />} />
                <Bar
                  dataKey="count"
                  fill="#0076BA"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                  background={{ fill: 'rgba(148, 163, 184, 0.08)', radius: [6, 6, 0, 0] }}
                >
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
        </ChartCard>
      </div>

      {/* ── 3. Client-wise Business Table ─────────────────────────────────── */}
      <ChartCard
        title="Client-wise Business Breakdown"
        subtitle="Inquiries, quotations, orders and order value per client"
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
