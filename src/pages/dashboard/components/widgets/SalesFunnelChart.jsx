/**
 * SalesFunnelChart.jsx — Tapered Trapezoid Funnel for Inquiries & Sales Pipeline.
 *
 * Visualizes:
 *   1. All 4 CRM Pipeline Stages (Inquiries -> Deals -> Quotations -> Won Orders)
 *   2. Smooth tapered funnel silhouette ending in a flat bottom spout (no hourglass distortion when parallel Deals < Quotations)
 *   3. Left-side color-matched stage labels, exact live counts, and horizontal connector lines
 *   4. Interactive hover tooltip showing Count, Commercial Value (where applicable), and Conversion %
 */

import { useState } from 'react';
import { formatCompactINR, formatFullINR } from '../../utils/dashboardFormatters';

const STAGE_COLORS = [
  '#F59E0B', // Warm Amber - Inquiries
  '#0891B2', // Cyan / Teal - Deals
  '#0076BA', // Brand Blue - Quotations
  '#16A34A', // Emerald Green - Won Orders
];

export default function SalesFunnelChart({ data = [], wonBreakdown = null, onStageClick }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-xs text-text-muted">
        No sales funnel data available for the selected period.
      </div>
    );
  }

  const formattedData = data.map((item, index) => {
    const isInquiryStage = String(item.stage || '').toLowerCase().includes('inquir');
    const numericCount = Number(item.count) || 0;
    const hasAmount =
      item.hasAmount !== undefined
        ? Boolean(item.hasAmount)
        : !(isInquiryStage && (!item.value || Number(item.value) === 0));

    return {
      ...item,
      count: numericCount,
      hasAmount,
      value: item.value !== null && item.value !== undefined ? Number(item.value) : null,
      conversionPercent: Number(item.conversionPercent) || 0,
      fillColor: STAGE_COLORS[index % STAGE_COLORS.length],
    };
  });

  const maxCount = Math.max(...formattedData.map((d) => d.count), 0);

  if (maxCount === 0) {
    return (
      <div className="text-center py-10 text-xs text-text-muted">
        No funnel activity recorded for the selected period.
      </div>
    );
  }

  // SVG Coordinate Geometry (viewBox: 560 x 236)
  const svgWidth = 560;
  const svgHeight = 236;
  const topPad = 8;
  const bottomPad = 8;
  const rowCount = formattedData.length;
  const rowHeight = (svgHeight - topPad - bottomPad) / rowCount;

  const funnelCenterX = 376;
  const maxFunnelWidth = 324; // spans x = 214 .. 538
  const minSpoutWidth = 112;  // clean spout width for final Won Orders rectangle

  // Check if counts strictly taper downward; if a parallel stage dips & rebounds (e.g. Deals < Quotations),
  // use a smooth monotonic funnel silhouette so the funnel never pinches into an hourglass.
  const isMonotonic = formattedData.every(
    (item, idx) => idx === 0 || item.count <= formattedData[idx - 1].count
  );

  const stageWidths = formattedData.map((item, idx) => {
    if (isMonotonic) {
      const ratio = item.count / maxCount;
      return minSpoutWidth + ratio * (maxFunnelWidth - minSpoutWidth);
    }
    const stepRatio = rowCount > 1 ? 1 - idx / rowCount : 1;
    return minSpoutWidth + stepRatio * (maxFunnelWidth - minSpoutWidth);
  });

  const hoveredItem = hoveredIndex !== null ? formattedData[hoveredIndex] : null;

  return (
    <div className="space-y-4 relative">
      {/* Tapered Trapezoid Funnel with Left Labels & Connector Lines */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto max-h-[250px] overflow-visible select-none"
          role="img"
          aria-label="Sales Conversion Funnel Chart"
        >
          {formattedData.map((item, idx) => {
            const yTop = topPad + idx * rowHeight;
            const yBottom = yTop + rowHeight;
            const midY = yTop + rowHeight / 2;

            const topW = stageWidths[idx];
            // Last stage forms a flat-sided spout rectangle; others taper smoothly into the next stage
            const bottomW = idx < rowCount - 1 ? stageWidths[idx + 1] : topW;

            const topLeft = funnelCenterX - topW / 2;
            const topRight = funnelCenterX + topW / 2;
            const bottomLeft = funnelCenterX - bottomW / 2;
            const bottomRight = funnelCenterX + bottomW / 2;

            const leftEdgeAtMid = (topLeft + bottomLeft) / 2;
            const isHovered = hoveredIndex === idx;
            const isDimmed = hoveredIndex !== null && hoveredIndex !== idx;

            const points = `${topLeft},${yTop} ${topRight},${yTop} ${bottomRight},${yBottom} ${bottomLeft},${yBottom}`;

            return (
              <g
                key={item.stage}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onStageClick && onStageClick(item)}
                className={onStageClick ? 'cursor-pointer' : 'cursor-default'}
                style={{
                  opacity: isDimmed ? 0.55 : 1,
                  transition: 'opacity 180ms ease',
                }}
              >
                {/* Left Stage Label & Exact Live Count */}
                <text
                  x="4"
                  y={midY - 3}
                  fill={item.fillColor}
                  fontSize="13"
                  fontWeight="600"
                  className="font-sans"
                >
                  {item.stage}
                </text>
                <text
                  x="4"
                  y={midY + 13}
                  fill={item.fillColor}
                  fontSize="12.5"
                  fontWeight="700"
                  className="font-mono"
                >
                  {item.count.toLocaleString('en-IN')}
                </text>

                {/* Horizontal Connector Line touching the trapezoid edge */}
                <line
                  x1="96"
                  y1={midY}
                  x2={Math.max(104, leftEdgeAtMid - 4)}
                  y2={midY}
                  stroke={item.fillColor}
                  strokeWidth={isHovered ? '1.8' : '1'}
                  strokeOpacity={isHovered ? 0.95 : 0.45}
                />

                {/* Trapezoid Slice (with horizontal split on Won Orders when wonBreakdown is provided) */}
                {idx === rowCount - 1 &&
                wonBreakdown &&
                (wonBreakdown.fromInquiryCount > 0 || wonBreakdown.directCount > 0) ? (
                  <g
                    style={{
                      filter: isHovered ? 'brightness(1.07)' : 'none',
                      transition: 'filter 150ms ease',
                    }}
                  >
                    <rect
                      x={topLeft}
                      y={yTop}
                      width={topW}
                      height={rowHeight / 2}
                      fill="#16A34A"
                      stroke="var(--bg, #ffffff)"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={topLeft}
                      y={midY}
                      width={topW}
                      height={rowHeight / 2}
                      fill="#15803D"
                      stroke="var(--bg, #ffffff)"
                      strokeWidth="1.5"
                    />
                    {/* Right-side connector & split counts */}
                    <line
                      x1={topRight + 4}
                      y1={yTop + rowHeight * 0.25}
                      x2={topRight + 16}
                      y2={yTop + rowHeight * 0.25}
                      stroke="#16A34A"
                      strokeWidth="1.2"
                    />
                    <text
                      x={topRight + 20}
                      y={yTop + rowHeight * 0.25 + 4}
                      fill="#16A34A"
                      fontSize="11"
                      fontWeight="600"
                      className="font-sans"
                    >
                      Inquiry: {wonBreakdown.fromInquiryCount}
                    </text>
                    <line
                      x1={topRight + 4}
                      y1={yTop + rowHeight * 0.75}
                      x2={topRight + 16}
                      y2={yTop + rowHeight * 0.75}
                      stroke="#15803D"
                      strokeWidth="1.2"
                    />
                    <text
                      x={topRight + 20}
                      y={yTop + rowHeight * 0.75 + 4}
                      fill="#15803D"
                      fontSize="11"
                      fontWeight="600"
                      className="font-sans"
                    >
                      Direct: {wonBreakdown.directCount}
                    </text>
                  </g>
                ) : (
                  <polygon
                    points={points}
                    fill={item.fillColor}
                    stroke="var(--bg, #ffffff)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    style={{
                      filter: isHovered ? 'brightness(1.07)' : 'none',
                      transition: 'filter 150ms ease',
                    }}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating Frosted-Glass Tooltip on Hover */}
        {hoveredItem && (
          <div className="absolute top-2 right-2 z-20 pointer-events-none bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs min-w-[190px]">
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: hoveredItem.fillColor }}
              />
              <span className="font-semibold text-heading text-sm">{hoveredItem.stage}</span>
            </div>
            <div className="space-y-1 text-text-muted font-mono">
              <div className="flex justify-between gap-4">
                <span>Documents:</span>
                <strong className="text-heading font-semibold">
                  {hoveredItem.count.toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span>Amount:</span>
                <strong className={hoveredItem.hasAmount ? 'text-primary font-bold' : 'text-text-muted font-normal'}>
                  {hoveredItem.hasAmount && hoveredItem.value !== null
                    ? formatFullINR(hoveredItem.value)
                    : 'Count only (N/A)'}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span>Conversion:</span>
                <strong className="text-success font-semibold">{hoveredItem.conversionPercent}%</strong>
              </div>
              {wonBreakdown &&
                (hoveredItem.stage.toLowerCase().includes('won') ||
                  hoveredItem.stage.toLowerCase().includes('order')) && (
                  <div className="pt-1 mt-1 border-t border-border/60 space-y-0.5 text-[11px]">
                    <div className="flex justify-between gap-4">
                      <span>From Inquiry:</span>
                      <strong className="text-heading">{wonBreakdown.fromInquiryCount}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span>Direct Orders:</span>
                      <strong className="text-heading">{wonBreakdown.directCount}</strong>
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>

      {/* Step Breakdown Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/50">
        {formattedData.map((item, idx) => (
          <div
            key={item.stage}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => onStageClick && onStageClick(item)}
            className={`p-2.5 rounded-xl bg-surface/60 border transition-colors text-center ${
              onStageClick ? 'cursor-pointer hover:border-primary/40' : ''
            } ${hoveredIndex === idx ? 'border-primary/50 bg-surface' : 'border-border/60'}`}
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
              {item.count.toLocaleString('en-IN')}
            </div>
            <div
              className={`text-[11px] font-mono mt-0.5 ${
                item.hasAmount ? 'font-medium text-primary' : 'text-text-muted'
              }`}
            >
              {item.hasAmount && item.value !== null ? formatCompactINR(item.value) : '—'}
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
