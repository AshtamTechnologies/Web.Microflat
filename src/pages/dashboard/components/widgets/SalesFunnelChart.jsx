/**
 * SalesFunnelChart.jsx — High-clarity Visual Conversion Funnel for Inquiries & Deals.
 *
 * Visualizes:
 *   1. Stage Name (Inquiry -> Deal -> Quotation -> Won Order)
 *   2. Document Count (number of records)
 *   3. Pipeline Value (₹ Cr / L)
 *   4. Conversion retention percentage (%)
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Cell,
} from 'recharts';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';

const STAGE_COLORS = [
  '#0284C7', // Sky Blue - Inquiries
  '#4F46E5', // Indigo - Qualified Deals
  '#D97706', // Amber - Quoting
  '#16A34A', // Emerald - Won Orders
];

function CustomFunnelTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="flex items-center gap-2 mb-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.fillColor || '#0076BA' }}
          />
          <span className="font-semibold text-heading text-sm">{data.stage}</span>
        </div>
        <div className="space-y-1 text-text-muted font-mono">
          <div className="flex justify-between gap-4">
            <span>Documents:</span>
            <strong className="text-heading font-medium">{data.count.toLocaleString()}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Stage Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.value)}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Conversion:</span>
            <strong className="text-success font-medium">{data.conversionPercent}%</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export default function SalesFunnelChart({ data = [], onStageClick }) {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-xs text-text-muted">
        No sales funnel data available for the selected period.
      </div>
    );
  }

  // Format data with color tokens
  const formattedData = data.map((item, index) => ({
    ...item,
    fillColor: STAGE_COLORS[index % STAGE_COLORS.length],
    displayValue: item.value || 0,
  }));

  return (
    <div className="space-y-4">
      {/* Visual Recharts Bar Funnel */}
      <div className="h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={formattedData}
            margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
          >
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
              dataKey="stage"
              stroke={chartColors.textMuted || '#94A3B8'}
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={95}
            />
            <RechartsTooltip content={<CustomFunnelTooltip />} />
            <Bar
              dataKey="displayValue"
              radius={[0, 8, 8, 0]}
              barSize={24}
              cursor={onStageClick ? 'pointer' : 'default'}
              onClick={onStageClick ? (entry) => onStageClick(entry) : undefined}
            >
              {formattedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fillColor} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Step Breakdown Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/50">
        {formattedData.map((item) => (
          <div
            key={item.stage}
            className="p-2.5 rounded-xl bg-surface/60 border border-border/60 text-center"
          >
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.fillColor }}
              />
              <span className="text-[11px] font-medium text-text-muted truncate">
                {item.stage}
              </span>
            </div>
            <div className="text-base font-bold font-mono text-heading">
              {item.count}
            </div>
            <div className="text-[11px] font-mono font-medium text-primary mt-0.5">
              {formatCompactINR(item.value)}
            </div>
            <div className="text-[10px] text-text-muted mt-0.5">
              {item.conversionPercent}% conv.
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
