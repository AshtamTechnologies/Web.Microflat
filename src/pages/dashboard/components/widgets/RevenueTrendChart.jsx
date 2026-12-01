/**
 * RevenueTrendChart.jsx — Monthly Order Booking & Sales Revenue Trend Chart.
 */

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';

function CustomTrendTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{label}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Booked Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.value)}</strong>
          </div>
          {data.payload.orderCount !== undefined && (
            <div className="flex justify-between gap-4 text-[11px]">
              <span>Orders:</span>
              <strong className="text-heading font-medium">{data.payload.orderCount}</strong>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

export default function RevenueTrendChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12 text-xs text-text-muted">
        No revenue or order history recorded for this period.
      </div>
    );
  }

  return (
    <div className="w-full h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 15, left: -10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0076BA" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#0076BA" stopOpacity={0.0} />
            </linearGradient>
          </defs>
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
          />
          <YAxis
            tickFormatter={(v) => formatCompactINR(v)}
            stroke={chartColors.textMuted || '#94A3B8'}
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <RechartsTooltip content={<CustomTrendTooltip />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#0076BA"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#revenueGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
