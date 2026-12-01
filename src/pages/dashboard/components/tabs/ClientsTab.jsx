/**
 * ClientsTab.jsx — Client-wise Business & Account Performance.
 *
 * Dynamically connects to:
 *   - reportService.getClientBusiness
 */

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
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const sortedClients = [...clientBusinessData].sort(
    (a, b) => (Number(b.orderValue) || 0) - (Number(a.orderValue) || 0)
  );
  const topChartClients = sortedClients.slice(0, 8);

  const totalClients = clientBusinessData.length;
  const totalOrderValue = clientBusinessData.reduce((acc, c) => acc + (Number(c.orderValue) || 0), 0);
  const totalOrders = clientBusinessData.reduce((acc, c) => acc + (Number(c.orders) || 0), 0);
  const totalInquiries = clientBusinessData.reduce((acc, c) => acc + (Number(c.inquiries) || 0), 0);
  const avgWinRate =
    totalInquiries > 0
      ? Math.round((totalOrders / totalInquiries) * 100)
      : clientBusinessData.length > 0
      ? Math.round(
          clientBusinessData.reduce((acc, c) => acc + (Number(c.winPercent) || 0), 0) /
            clientBusinessData.length
        )
      : 0;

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
          onClick={() => navigate('/reports/client-business')}
        />

        <MetricCard
          label="Client Orders"
          value={totalOrders}
          subtext={`From ${totalInquiries} inquiries`}
          icon={IconSalesOrder}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />

        <MetricCard
          label="Overall Win Rate"
          value={`${avgWinRate}%`}
          subtext="Inquiries converted to orders"
          icon={IconDeal}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/reports/client-business')}
        />
      </div>

      {/* ── 2. Top Clients by Order Value Chart ───────────────────────────── */}
      <ChartCard
        title="Top Clients by Order Value"
        subtitle="Highest-value client accounts in the selected period"
        actionText="Full Report"
        actionLink="/reports/client-business"
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && topChartClients.length === 0}
        emptyTitle="No client data yet"
        emptyDescription="No client activity recorded in the selected period."
      >
        <div className="w-full h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topChartClients}
              margin={{ top: 10, right: 15, left: -10, bottom: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                vertical={false}
              />
              <XAxis
                dataKey="clientName"
                stroke={chartColors.textMuted || '#94A3B8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(name) =>
                  typeof name === 'string' && name.length > 16 ? `${name.slice(0, 15)}…` : name
                }
              />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                stroke={chartColors.textMuted || '#94A3B8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <RechartsTooltip content={<CustomClientTooltip />} />
              <Bar
                dataKey="orderValue"
                fill="#0076BA"
                radius={[6, 6, 0, 0]}
                barSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* ── 3. Client-wise Business Table ─────────────────────────────────── */}
      <ChartCard
        title="Client-wise Business Breakdown"
        subtitle="Inquiries, quotations, orders and win rate per client"
        actionText="Full Report"
        actionLink="/reports/client-business"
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
                  onClick={() => navigate('/reports/client-business')}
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
