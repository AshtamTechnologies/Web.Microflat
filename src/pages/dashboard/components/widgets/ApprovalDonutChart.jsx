/**
 * ApprovalDonutChart.jsx — Interactive Donut Chart for Approvals & Governance.
 */

import { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Sector,
  Tooltip as RechartsTooltip,
} from 'recharts';

function renderActiveShape(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
}

function CustomPieTooltip({ active, payload, unitLabel = 'requests' }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3 py-2 rounded-xl shadow-lg text-xs whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.payload.color }}
          />
          <span className="font-semibold text-heading">{data.name}</span>
        </div>
        <div className="mt-1 text-text-muted font-mono">
          <strong className="text-heading font-medium">{data.value}</strong> {unitLabel} ({data.payload.percentage || '0'}%)
        </div>
      </div>
    );
  }
  return null;
}

export default function ApprovalDonutChart({
  data = [],
  total = 0,
  centerLabel = 'Pending',
  unitLabel = 'requests',
  onSegmentClick,
}) {
  const [activeIndex, setActiveIndex] = useState(null);

  if (!data || data.length === 0 || total === 0) {
    return (
      <div className="text-center py-10 text-xs text-text-muted">
        No pending approval requests. Everything is up to date!
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-around gap-4 py-2">
      {/* Pie Chart Canvas with Center Text */}
      <div className="relative w-[180px] h-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <RechartsTooltip
              content={<CustomPieTooltip unitLabel={unitLabel} />}
              position={{ x: 10, y: -52 }}
              allowEscapeViewBox={{ x: true, y: true }}
              wrapperStyle={{ zIndex: 30, pointerEvents: 'none' }}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={78}
              paddingAngle={3}
              activeIndex={activeIndex}
              activeShape={renderActiveShape}
              onMouseEnter={(_, idx) => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={onSegmentClick ? (entry) => onSegmentClick(entry) : undefined}
              cursor={onSegmentClick ? 'pointer' : 'default'}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center Metric Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="text-2xl font-bold font-mono text-heading leading-tight">
            {total}
          </span>
          <span className="text-[10px] uppercase font-semibold text-text-muted tracking-wider">
            {centerLabel}
          </span>
        </div>
      </div>

      {/* Legend with direct counts & percentage */}
      <div className="flex-1 space-y-2 w-full max-w-[220px]">
        {data.map((item, idx) => (
          <div
            key={item.name}
            onMouseEnter={() => setActiveIndex(idx)}
            onMouseLeave={() => setActiveIndex(null)}
            className={`flex items-center justify-between p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
              activeIndex === idx ? 'bg-surface font-semibold text-heading' : 'text-text-muted hover:bg-surface/50'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate">{item.name}</span>
            </div>
            <div className="font-mono text-right shrink-0 ml-2">
              <strong className="text-heading font-medium">{item.value}</strong>
              <span className="text-[10px] text-text-muted ml-1">({item.percentage}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
