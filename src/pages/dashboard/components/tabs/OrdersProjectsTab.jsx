/**
 * OrdersProjectsTab.jsx — Sales Orders, Delivery Horizon & Project Status.
 *
 * Dynamically connects to:
 *   - reportService.getOrderBook
 *   - reportService.getPendingDelivery
 *   - reportService.getProjectStatus
 */

import React from 'react';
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
  IconSalesOrder,
  IconProject,
  IconClock,
  IconWarning,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';
import { Badge } from '../../../../components/ui';

export default function OrdersProjectsTab({
  orderBookData = [],
  pendingDeliveryData = [],
  projectStatusData = [],
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const totalOrders = orderBookData.length;
  const totalBookedRevenue = orderBookData.reduce((acc, curr) => acc + (Number(curr.totalAmount) || 0), 0);
  const pendingDeliveriesCount = pendingDeliveryData.length;
  const overdueDeliveries = pendingDeliveryData.filter((d) => (d.daysLeft !== undefined && d.daysLeft < 0) || d.isOverdue).length;

  // Prepare Dispatch Horizon: Overdue, Due This Week (<7d), Due This Month (<30d), Later (>30d)
  const dispatchHorizon = [
    {
      horizon: 'Overdue',
      count: overdueDeliveries,
      color: '#DC2626', // danger
    },
    {
      horizon: 'Next 7 Days',
      count: pendingDeliveryData.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 7).length,
      color: '#D97706', // warning
    },
    {
      horizon: '8-30 Days',
      count: pendingDeliveryData.filter((d) => d.daysLeft > 7 && d.daysLeft <= 30).length,
      color: '#0076BA', // brand500
    },
    {
      horizon: '30+ Days',
      count: pendingDeliveryData.filter((d) => d.daysLeft > 30).length,
      color: '#16A34A', // success
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Orders & Operations KPIs ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Confirmed Orders"
          value={totalOrders}
          subtext="Booked Orders in Period"
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />

        <MetricCard
          label="Order Value"
          value={formatCompactINR(totalBookedRevenue)}
          subtext="Total Revenue Confirmed"
          icon={IconSalesOrder}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/sales-orders')}
        />

        <MetricCard
          label="Pending Dispatches"
          value={pendingDeliveriesCount}
          subtext="Orders in Manufacturing"
          icon={IconClock}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/reports/pending-delivery')}
        />

        <MetricCard
          label="Overdue Deliveries"
          value={overdueDeliveries}
          subtext="Critical Dispatch Delays"
          icon={IconWarning}
          iconColor="text-danger"
          iconBg="bg-danger/10"
          trendType={overdueDeliveries > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/reports/pending-delivery?OverdueOnly=true')}
        />
      </div>

      {/* ── 2. Dispatch Horizon & Project Progress ──────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Dispatch Horizon Bar */}
        <ChartCard
          title="Dispatch Schedule Horizon"
          subtitle="Orders awaiting dispatch by delivery timeline"
          actionText="Dispatch Schedule"
          actionLink="/reports/pending-delivery"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && pendingDeliveryData.length === 0}
        >
          <div className="w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dispatchHorizon}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'} />
                <XAxis dataKey="horizon" fontSize={11} stroke={chartColors.textMuted || '#94A3B8'} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} stroke={chartColors.textMuted || '#94A3B8'} tickLine={false} axisLine={false} />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#0076BA" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Project Tracking */}
        <ChartCard
          title="Active Manufacturing Projects"
          subtitle="Milestones & manufacturing phases"
          actionText="Projects List"
          actionLink="/projects"
          isLoading={isLoading}
          isEmpty={!isLoading && projectStatusData.length === 0}
          emptyTitle="No Projects"
          emptyDescription="No active manufacturing projects found."
        >
          <div className="divide-y divide-border/60 -my-2">
            {projectStatusData.slice(0, 4).map((p, idx) => (
              <div
                key={p.projectCode || p.id || idx}
                onClick={() => navigate('/projects')}
                className="py-2.5 px-1 flex items-center justify-between gap-3 hover:bg-surface/50 rounded-lg cursor-pointer transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-heading font-mono">{p.projectCode}</span>
                    <span className="text-xs text-text-muted truncate">{p.projectName || p.clientName}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-text-muted mt-0.5">
                    <span>Phase: <strong className="text-heading font-medium">{p.currentPhase || 'Fabrication'}</strong></span>
                    {p.delayDays > 0 && (
                      <span className="text-danger font-medium font-mono">+{p.delayDays}d delay</span>
                    )}
                  </div>
                </div>
                <Badge variant={p.delayDays > 0 ? 'danger' : 'success'} size="xs">
                  {p.status || 'Active'}
                </Badge>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* ── 3. Confirmed Orders Table ───────────────────────────────────────── */}
      <ChartCard
        title="Recent Confirmed Orders"
        subtitle="Latest approved sales orders booked with client PO numbers"
        actionText="All Sales Orders"
        actionLink="/sales-orders"
        isLoading={isLoading}
        isEmpty={!isLoading && orderBookData.length === 0}
        emptyTitle="No Orders"
        emptyDescription="No orders recorded for the selected period."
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
              {orderBookData.slice(0, 5).map((ord) => (
                <tr
                  key={ord.orderConfirmationNo || ord.id}
                  onClick={() => navigate('/sales-orders')}
                  className="hover:bg-surface/50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3 font-semibold font-mono text-heading">
                    {ord.orderConfirmationNo}
                  </td>
                  <td className="py-2.5 px-3 text-heading">{ord.clientName || '—'}</td>
                  <td className="py-2.5 px-3 font-mono text-text-muted">{ord.clientPoNo || '—'}</td>
                  <td className="py-2.5 px-3 text-text-muted">{ord.orderConfirmationDate || '—'}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                    {formatFullINR(ord.totalAmount)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Badge variant="success" size="xs">
                      {ord.status || 'Confirmed'}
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
