/**
 * RevenueTrendChart.jsx — Monthly Confirmed Sales Orders Trend Chart.
 *
 * Uses a linear AreaChart (no spline arch distortion) with explicit data dots,
 * horizontal scroll on narrow mobile viewports when > 6 months are plotted,
 * and a compact monthly summary strip below.
 */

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
            <span>Confirmed Amount:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.value)}</strong>
          </div>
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
        No confirmed order history recorded for this period.
      </div>
    );
  }

  const isManyMonths = data.length > 6;
  const summaryItems = isManyMonths
    ? data.filter((item) => Number(item.value) > 0)
    : data;

  return (
    <div className="space-y-4">
      <div className="w-full overflow-x-auto pb-1">
        <div
          className={`${isManyMonths ? 'min-w-[520px] sm:min-w-0' : 'w-full'} h-[240px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 14, right: 20, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0076BA" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0076BA" stopOpacity={0.02} />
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
                interval="preserveStartEnd"
                minTickGap={16}
                padding={{ left: 16, right: 16 }}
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
                type="linear"
                dataKey="value"
                stroke="#0076BA"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#revenueGrad)"
                dot={{ r: 4.5, fill: '#0076BA', stroke: '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#0076BA', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {summaryItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-1">
          {summaryItems.map((item) => (
            <div
              key={item.sortKey || item.month}
              className="rounded-xl border border-border/70 bg-surface/60 px-3 py-2 text-center"
            >
              <div className="text-[11px] font-medium text-text-muted truncate">{item.month}</div>
              <div
                className={`text-sm font-bold font-mono mt-0.5 ${
                  Number(item.value) > 0 ? 'text-primary' : 'text-text-muted'
                }`}
              >
                {formatCompactINR(item.value)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
