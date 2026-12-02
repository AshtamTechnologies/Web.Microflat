/**
 * src/components/reports/ReportChartSection.jsx
 * Reusable Recharts visualization section for Reports.
 * Supports bar, groupedBar, horizontalBar, donut, and funnelAndChannel layouts.
 */

import { BarChart2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card } from '../ui';

const DEFAULT_COLORS = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
];

function formatMetricValue(val, valueFormat = 'currency') {
  const num = Number(val);
  if (!Number.isFinite(num)) return val ?? '—';
  if (valueFormat === 'percent') return `${num.toFixed(1)}%`;
  if (valueFormat === 'number') return num.toLocaleString('en-IN');
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatAxisTick(val, valueFormat = 'currency') {
  const num = Number(val);
  if (!Number.isFinite(num)) return val;
  if (valueFormat === 'percent') return `${num}%`;
  if (valueFormat === 'number') return num.toLocaleString('en-IN');
  if (Math.abs(num) >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(0)}K`;
  return `₹${num}`;
}

function ChartCard({ title, children }) {
  return (
    <Card padding="md" className="border border-border bg-card shadow-2xs">
      <div className="flex items-center gap-2 mb-4">
        <BarChart2 size={16} className="text-primary shrink-0" />
        <h4 className="text-xs font-bold uppercase tracking-wider text-heading">
          {title}
        </h4>
      </div>
      {children}
    </Card>
  );
}

function extractChartRows(data, dataKey) {
  if (!data) return [];
  if (dataKey && Array.isArray(data[dataKey])) return data[dataKey];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.stages)) return data.stages;
  if (Array.isArray(data.months) && !data.items) return data.months;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.items?.items)) return data.items.items;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export default function ReportChartSection({ chart, data }) {
  if (!chart || !data) return null;

  const valueFormat = chart.valueFormat || 'currency';
  const rows = extractChartRows(data, chart.dataKey);

  if (chart.type === 'funnel') {
    if (rows.length === 0) return null;
    const xKey = chart.xKey || 'stage';
    const yKey = chart.yKey || 'count';
    return (
      <ChartCard title={chart.title || 'Funnel Breakdown'}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 5, right: 24, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => formatAxisTick(v, valueFormat)} />
              <YAxis type="category" dataKey={xKey} tick={{ fontSize: 11 }} width={120} />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Bar dataKey={yKey} fill="#2563eb" radius={[0, 4, 4, 0]}>
                {rows.map((entry, idx) => (
                  <Cell key={entry[xKey] || idx} fill={DEFAULT_COLORS[idx % DEFAULT_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'stackedBar') {
    if (rows.length === 0) return null;
    const xKey = chart.xKey || 'groupName';
    const series = chart.series || [];
    return (
      <ChartCard title={chart.title || 'Stacked Breakdown'}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatAxisTick(v, valueFormat)} />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {series.map((s, idx) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label || s.key}
                  stackId="stack"
                  fill={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'line') {
    if (rows.length === 0) return null;
    const xKey = chart.xKey || 'periodLabel';
    const series = chart.series || [];
    return (
      <ChartCard title={chart.title || 'Trend'}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatAxisTick(v, valueFormat)} />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {series.map((s, idx) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label || s.key}
                  stroke={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'bar') {
    if (rows.length === 0) return null;
    const xKey = chart.xKey || 'name';
    const yKey = chart.yKey || 'value';
    return (
      <ChartCard title={chart.title || 'Visual Metric Breakdown'}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatAxisTick(v, valueFormat)} />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Bar
                dataKey={yKey}
                name={chart.yLabel || yKey}
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'funnelAndChannel') {
    const funnel = Array.isArray(data.funnel) ? data.funnel : [];
    const channels = Array.isArray(data.channels) ? data.channels : [];
    if (funnel.length === 0 && channels.length === 0) return null;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {funnel.length > 0 && (
          <ChartCard title="Sales Funnel (Pipeline Stages)">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnel}
                  layout="vertical"
                  margin={{ top: 5, right: 24, left: 8, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => formatAxisTick(v, 'currency')}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={105}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val, _name, item) => {
                      const count = item?.payload?.count;
                      const conv = item?.payload?.conversionPercent;
                      const extra = [
                        count !== undefined ? `Count: ${count}` : null,
                        conv !== undefined ? `Conv: ${Number(conv).toFixed(1)}%` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ');
                      return [
                        `${formatMetricValue(val, 'currency')}${extra ? ` (${extra})` : ''}`,
                        'Value',
                      ];
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {funnel.map((entry, idx) => (
                      <Cell
                        key={entry.name || idx}
                        fill={DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}

        {channels.length > 0 && (
          <ChartCard title="Lead Channel ROI">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={channels}
                  margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => formatAxisTick(v, 'currency')}
                  />
                  <Tooltip
                    formatter={(val, _name, item) => {
                      const count = item?.payload?.count;
                      const conv = item?.payload?.conversionPercent;
                      const extra = [
                        count !== undefined ? `Inquiries: ${count}` : null,
                        conv !== undefined ? `Conv: ${Number(conv).toFixed(1)}%` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ');
                      return [
                        `${formatMetricValue(val, 'currency')}${extra ? ` (${extra})` : ''}`,
                        'Revenue',
                      ];
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="currentColor"
                    className="text-primary"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}
      </div>
    );
  }

  if (!Array.isArray(data) || data.length === 0) return null;

  if (chart.type === 'groupedBar') {
    const series = chart.series || [];
    return (
      <ChartCard title={chart.title || 'Comparison Breakdown'}>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => formatAxisTick(v, valueFormat)}
              />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {series.map((s, idx) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  fill={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'horizontalBar') {
    return (
      <ChartCard title={chart.title || 'Top Breakdown'}>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 24, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                type="number"
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => formatAxisTick(v, valueFormat)}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Bar
                dataKey="value"
                fill="currentColor"
                className="text-primary"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  if (chart.type === 'donut') {
    return (
      <ChartCard title={chart.title || 'Distribution Breakdown'}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={86}
                paddingAngle={3}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.name || idx}
                    fill={entry.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    );
  }

  // Default / Legacy 'bar' chart
  return (
    <ChartCard title={chart.title || 'Visual Metric Breakdown'}>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => formatAxisTick(v, valueFormat)}
            />
            <Tooltip formatter={(val) => formatMetricValue(val, valueFormat)} />
            <Bar
              dataKey="value"
              fill="currentColor"
              className="text-primary"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
