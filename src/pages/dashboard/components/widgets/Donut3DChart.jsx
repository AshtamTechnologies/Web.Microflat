/**
 * Donut3DChart.jsx — Pure SVG 3D-Extruded Donut Chart for Top Clients.
 *
 * Renders an elliptical 3D donut with an extruded depth skirt, interactive slice
 * hover tooltip, and a right-side legend showing value and percentage share.
 */

import { useState } from 'react';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';

const SLICE_COLORS = [
  { top: '#2563EB', side: '#1D4ED8' }, // Blue
  { top: '#16A34A', side: '#15803D' }, // Green
  { top: '#F59E0B', side: '#D97706' }, // Amber
  { top: '#7C3AED', side: '#6D28D9' }, // Purple
  { top: '#0891B2', side: '#0E7490' }, // Cyan
];

function polarToEllipse(cx, cy, rx, ry, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + rx * Math.cos(rad),
    y: cy + ry * Math.sin(rad),
  };
}

function buildRingSlicePath(cx, cy, rxOut, ryOut, rxIn, ryIn, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  // Handle single 100% slice by slightly clamping below 360
  const safeEnd = sweep >= 359.99 ? startAngle + 359.95 : endAngle;
  const largeArc = safeEnd - startAngle > 180 ? 1 : 0;

  const p1 = polarToEllipse(cx, cy, rxOut, ryOut, startAngle);
  const p2 = polarToEllipse(cx, cy, rxOut, ryOut, safeEnd);
  const p3 = polarToEllipse(cx, cy, rxIn, ryIn, safeEnd);
  const p4 = polarToEllipse(cx, cy, rxIn, ryIn, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rxOut} ${ryOut} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rxIn} ${ryIn} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

export default function Donut3DChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const validData = data.filter((d) => Number(d.value) > 0).slice(0, 5);
  const total = validData.reduce((acc, d) => acc + (Number(d.value) || 0), 0);

  if (validData.length === 0 || total === 0) {
    return (
      <div className="text-center py-10 text-xs text-text-muted">
        No client orders recorded for this period.
      </div>
    );
  }

  const cx = 130;
  const cy = 90;
  const rxOut = 98;
  const ryOut = 60;
  const rxIn = 52;
  const ryIn = 32;
  const depth = 16;

  let currentAngle = 0;
  const slices = validData.map((item, idx) => {
    const val = Number(item.value) || 0;
    const pct = (val / total) * 100;
    const angleSpan = (val / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angleSpan;
    currentAngle = endAngle;
    const palette = SLICE_COLORS[idx % SLICE_COLORS.length];

    return {
      ...item,
      value: val,
      pct,
      startAngle,
      endAngle,
      topColor: palette.top,
      sideColor: palette.side,
    };
  });

  const hoveredItem = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative py-1">
      <div className="relative w-[260px] h-[200px] shrink-0">
        <svg viewBox="0 0 260 200" className="w-full h-full select-none overflow-visible" role="img" aria-label="Top 5 Clients 3D Donut Chart">
          {/* 3D Extruded Bottom Layer */}
          <g transform={`translate(0, ${depth})`}>
            {slices.map((s, idx) => (
              <path
                key={`side-${s.name}-${idx}`}
                d={buildRingSlicePath(cx, cy, rxOut, ryOut, rxIn, ryIn, s.startAngle, s.endAngle)}
                fill={s.sideColor}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
                style={{
                  opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.5 : 1,
                  transition: 'opacity 150ms ease',
                }}
              />
            ))}
          </g>

          {/* 3D Top Surface */}
          <g>
            {slices.map((s, idx) => (
              <path
                key={`top-${s.name}-${idx}`}
                d={buildRingSlicePath(cx, cy, rxOut, ryOut, rxIn, ryIn, s.startAngle, s.endAngle)}
                fill={s.topColor}
                stroke="#ffffff"
                strokeWidth="1.5"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.55 : 1,
                  transform: hoveredIdx === idx ? 'translateY(-3px)' : 'none',
                  transition: 'opacity 150ms ease, transform 150ms ease',
                }}
              />
            ))}
          </g>

          {/* Center Total */}
          <text x={cx} y={cy - 2} textAnchor="middle" className="fill-heading font-mono font-bold text-[13px]">
            {formatCompactINR(total)}
          </text>
          <text x={cx} y={cy + 13} textAnchor="middle" className="fill-text-muted font-semibold text-[9px] uppercase tracking-wider">
            Top {slices.length}
          </text>
        </svg>

        {hoveredItem && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-bg/95 backdrop-blur-md border border-border px-3 py-1.5 rounded-xl shadow-lg text-xs whitespace-nowrap">
            <div className="flex items-center gap-1.5 font-semibold text-heading">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredItem.topColor }} />
              <span>{hoveredItem.name}</span>
            </div>
            <div className="text-text-muted font-mono mt-0.5">
              <strong className="text-primary">{formatFullINR(hoveredItem.value)}</strong> ({hoveredItem.pct.toFixed(1)}%)
            </div>
          </div>
        )}
      </div>

      {/* Right-Side Legend */}
      <div className="flex-1 w-full space-y-2">
        {slices.map((s, idx) => (
          <div
            key={`legend-${s.name}-${idx}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
              hoveredIdx === idx ? 'bg-surface font-semibold text-heading' : 'text-text-muted hover:bg-surface/60'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.topColor }} />
              <span className="truncate text-heading font-medium">{s.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 font-mono">
              <span className="text-heading font-semibold">{formatCompactINR(s.value)}</span>
              <span className="text-[11px] text-text-muted w-11 text-right">{s.pct.toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
