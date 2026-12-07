/**
 * OrdersProjectsTab.jsx — Confirmed Sales Orders & Top 5 Products Sold Analytics.
 *
 * Dynamically connects to:
 *   - GET /api/dashboard/orders-overview
 */

import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import RevenueTrendChart from '../widgets/RevenueTrendChart';
import { IconSalesOrder } from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { Badge } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';

export default function OrdersProjectsTab({
  ordersOverview = null,
  fromDate,
  toDate,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const kpis = ordersOverview?.kpis || {};
  const totalOrders = kpis.ordersConfirmedCount ?? 0;
  const totalBookedRevenue = Number(kpis.totalOrderValue) || 0;

  const monthlyTrend = Array.isArray(ordersOverview?.monthlyTrend)
    ? ordersOverview.monthlyTrend
    : [];
  const trendData = monthlyTrend.map((m) => ({
    sortKey: m.monthKey,
    month: m.label || m.monthKey,
    value: Number(m.orderValue) || 0,
  }));

  const latestConfirmedOrders = Array.isArray(ordersOverview?.latestConfirmedOrders)
    ? ordersOverview.latestConfirmedOrders.slice(0, 5)
    : [];

  const topProducts = Array.isArray(ordersOverview?.topProducts)
    ? ordersOverview.topProducts.slice(0, 5)
    : [];
  const maxProductValue =
    topProducts.length > 0 ? Math.max(1, Number(topProducts[0].orderValue) || 1) : 1;

  const productReportLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('FromDate', fromDate);
    if (toDate) qp.set('ToDate', toDate);
    const qs = qp.toString();
    return qs ? `/reports/product-sales?${qs}` : '/reports/product-sales';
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
      {/* ── 1. Sales Orders KPIs ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MetricCard
          label="Orders Confirmed"
          value={totalOrders}
          subtext="In the selected period"
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate(confirmedOrdersLink)}
        />

        <MetricCard
          label="Total Order Value"
          value={formatCompactINR(totalBookedRevenue)}
          subtext="Value of confirmed orders"
          icon={IconSalesOrder}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate(confirmedOrdersLink)}
        />
      </div>

      {/* ── 2. Orders Confirmed Each Month & Top Products Sold ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ChartCard
            title="Orders Confirmed Each Month"
            subtitle="Value of confirmed orders, month by month (₹)"
            actionText="All Orders"
            actionLink={confirmedOrdersLink}
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && trendData.length === 0}
            emptyTitle="No orders yet"
            emptyDescription="No orders were confirmed in the selected period."
          >
            <RevenueTrendChart data={trendData} />
          </ChartCard>
        </div>

        <div className="lg:col-span-1">
          <ChartCard
            title="Top 5 Products Sold"
            subtitle="By order value (₹)"
            actionText="Full Report"
            actionLink={productReportLink}
            minHeight="min-h-0"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && topProducts.length === 0}
            emptyTitle="No product sales"
            emptyDescription="No product order value recorded in this period."
          >
            <div className="space-y-3">
              {topProducts.map((p, idx) => {
                const val = Number(p.orderValue) || 0;
                const widthPct = Math.max(4, Math.round((val / maxProductValue) * 100));
                return (
                  <div
                    key={p.productCode || p.productName || idx}
                    onClick={() => navigate(productReportLink)}
                    className="cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-heading truncate group-hover:text-primary transition-colors">
                        {p.productName || p.productCode || 'Product'}
                      </span>
                      <span className="font-mono font-semibold text-heading shrink-0">
                        {formatCompactINR(val)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0076BA] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* ── 3. Confirmed Orders Table ─────────────────────────────────────── */}
      <ChartCard
        title="Latest 5 Confirmed Orders"
        subtitle="Most recent confirmed orders with the client's PO number"
        actionText="All Sales Orders"
        actionLink="/sales-orders"
        minHeight="min-h-0"
        isLoading={isLoading}
        isEmpty={!isLoading && latestConfirmedOrders.length === 0}
        emptyTitle="No orders"
        emptyDescription="No orders were confirmed in the selected period."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Order No</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3">Client PO No</th>
                <th className="py-2.5 px-3">Order Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {latestConfirmedOrders.map((ord) => {
                const targetId = ord.id ?? ord.orderConfirmationId;
                return (
                  <tr
                    key={ord.orderConfirmationNo || targetId}
                    onClick={() =>
                      navigate(targetId ? `/sales-orders/${targetId}` : '/sales-orders', {
                        state: { from: '/dashboard' },
                      })
                    }
                    className="hover:bg-surface/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-semibold font-mono text-heading">
                      {ord.orderConfirmationNo}
                    </td>
                    <td className="py-2.5 px-3 text-heading">{ord.clientName || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-text-muted">{ord.clientPoNo || '—'}</td>
                    <td className="py-2.5 px-3 text-text-muted">{ord.orderConfirmationDate ? formatDate(ord.orderConfirmationDate) : '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                      {formatFullINR(ord.grandTotal ?? ord.totalAmount)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant="success" size="xs">
                        {ord.orderStatus || ord.status || 'Confirmed'}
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
