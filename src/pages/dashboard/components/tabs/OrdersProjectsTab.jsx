/**
 * OrdersProjectsTab.jsx — Confirmed Sales Orders & Top Products Sold Analytics.
 *
 * Dynamically connects to:
 *   - reportService.getOrderBook (filtered to Confirmed orders)
 *   - reportService.getProductSales
 *   - orderConfirmationService.listOrderConfirmations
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
  orderBookData = [],
  latestConfirmedOrdersList = [],
  productSalesData = [],
  fromDate,
  toDate,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const orderSource = orderBookData.length > 0 ? orderBookData : latestConfirmedOrdersList;
  const confirmedOrders = orderSource.filter(
    (order) => String(order.orderStatus || order.status || '').toLowerCase() === 'confirmed'
  );
  const totalOrders = confirmedOrders.length;
  const totalBookedRevenue = confirmedOrders.reduce((acc, curr) => acc + (Number(curr.totalAmount) || 0), 0);

  // Monthly confirmed orders amount trend (Confirmed status only)
  // Pre-seed every month in the selected filter range so 0-order months still appear
  const monthlyRevenueMap = {};
  if (fromDate && toDate) {
    const [startY, startM] = fromDate.split('-').map(Number);
    const [endY, endM] = toDate.split('-').map(Number);
    if (startY && startM && endY && endM) {
      let y = startY;
      let m = startM;
      while (y < endY || (y === endY && m <= endM)) {
        const key = `${y}-${String(m).padStart(2, '0')}`;
        const d = new Date(y, m - 1, 1);
        monthlyRevenueMap[key] = {
          sortKey: key,
          month: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
          value: 0,
        };
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
    }
  }

  confirmedOrders.forEach((order) => {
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
          };
        }
        monthlyRevenueMap[key].value += Number(order.totalAmount) || 0;
      }
    }
  });
  const trendData = Object.values(monthlyRevenueMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const latestOrderSource =
    latestConfirmedOrdersList.length > 0 ? latestConfirmedOrdersList : confirmedOrders;
  const latestConfirmedOrders = [...latestOrderSource]
    .sort((a, b) => {
      const da = a.orderConfirmationDate ? new Date(a.orderConfirmationDate).getTime() : 0;
      const db = b.orderConfirmationDate ? new Date(b.orderConfirmationDate).getTime() : 0;
      return db - da;
    })
    .slice(0, 5);

  const topProducts = [...productSalesData]
    .filter((p) => (Number(p.orderValue) || 0) > 0)
    .sort((a, b) => (Number(b.orderValue) || 0) - (Number(a.orderValue) || 0))
    .slice(0, 5);
  const maxProductValue = topProducts.length > 0 ? Number(topProducts[0].orderValue) || 1 : 1;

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
                        {ord.status || 'Confirmed'}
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
