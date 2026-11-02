import React, { useState } from 'react';
import { WeightAnalyticsSummary } from '../types';
import { Info } from 'lucide-react';

interface EnhancedWeightChartProps {
  analytics: WeightAnalyticsSummary;
  weightUnit: string;
}

interface TooltipInfo {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  value: string;
}

export const EnhancedWeightChart: React.FC<EnhancedWeightChartProps> = ({ analytics, weightUnit }) => {
  const [activeTooltip, setActiveTooltip] = useState<TooltipInfo | null>(null);

  const { rawMeasurements, weeklyData, regressionWeeklyTrend, targetWeight } = analytics;

  if (rawMeasurements.length === 0) {
    return (
      <div className="glass-secondary rounded-3xl p-8 flex flex-col items-center justify-center text-center select-none border border-white/10">
        <Info size={18} className="text-white/40 mb-2" />
        <p className="text-xs text-white/80 font-medium">No weight logs found in this period.</p>
        <p className="text-[10px] text-white/40 font-mono mt-0.5">Log measurements to generate progression curves.</p>
      </div>
    );
  }

  const width = 580;
  const height = 190;
  const paddingLeft = 48;
  const paddingRight = 48;
  const paddingTop = 26;
  const paddingBottom = 30;

  // Compute X time bounds
  const rawTimes = rawMeasurements.map((m) => m.date.getTime());
  const weeklyTimes = weeklyData.map((w) => w.midpointTime);
  const allTimes = [...rawTimes, ...weeklyTimes];
  const minTime = Math.min(...allTimes);
  const maxTime = Math.max(...allTimes);
  const timeRange = maxTime - minTime === 0 ? 1 : maxTime - minTime;
  const isSingleTime = maxTime === minTime;

  // Compute Y value bounds
  const rawValues = rawMeasurements.map((m) => m.weight);
  const weeklyValues = weeklyData.map((w) => w.averageWeight);
  const allValues = [...rawValues, ...weeklyValues];

  if (targetWeight !== null && targetWeight > 0) {
    // Include targetWeight in bounds if within 25% of data range so the chart doesn't compress excessively
    const dataMin = Math.min(...allValues);
    const dataMax = Math.max(...allValues);
    const spread = Math.max(2, dataMax - dataMin);
    if (targetWeight >= dataMin - spread * 2 && targetWeight <= dataMax + spread * 2) {
      allValues.push(targetWeight);
    }
  }

  let minY = Math.min(...allValues);
  let maxY = Math.max(...allValues);

  // Add visual breathing padding above and below
  const ySpan = maxY - minY === 0 ? 1.5 : maxY - minY;
  minY = Math.floor((minY - ySpan * 0.12) * 10) / 10;
  maxY = Math.ceil((maxY + ySpan * 0.15) * 10) / 10;
  const yRange = maxY - minY === 0 ? 1 : maxY - minY;

  const scaleX = (timeMs: number) => {
    if (isSingleTime) return (width - paddingLeft - paddingRight) / 2 + paddingLeft;
    const ratio = (timeMs - minTime) / timeRange;
    return paddingLeft + ratio * (width - paddingLeft - paddingRight);
  };

  const scaleY = (val: number) => {
    const ratio = (val - minY) / yRange;
    return height - paddingBottom - ratio * (height - paddingTop - paddingBottom);
  };

  // Build weekly average line path
  let weeklyLinePath = '';
  if (weeklyData.length > 1) {
    weeklyData.forEach((w, idx) => {
      const x = scaleX(w.midpointTime);
      const y = scaleY(w.averageWeight);
      if (idx === 0) {
        weeklyLinePath += `M ${x} ${y}`;
      } else {
        weeklyLinePath += ` L ${x} ${y}`;
      }
    });
  }

  // Build trendline path using linear regression over weekly averages
  let trendlinePath = '';
  if (weeklyData.length >= 2 && regressionWeeklyTrend !== null) {
    const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
    const t0 = weeklyData[0].midpointTime;
    const y0 = weeklyData[0].averageWeight;

    // Line from first week to last week
    const firstX = scaleX(weeklyData[0].midpointTime);
    const lastX = scaleX(weeklyData[weeklyData.length - 1].midpointTime);

    // Using regression slope and intercept
    const weeksElapsed = (weeklyData[weeklyData.length - 1].midpointTime - t0) / ONE_WEEK_MS;
    const startPredictedY = y0;
    const endPredictedY = y0 + regressionWeeklyTrend * weeksElapsed;

    const startY = scaleY(startPredictedY);
    const endY = scaleY(endPredictedY);

    trendlinePath = `M ${firstX} ${startY} L ${lastX} ${endY}`;
  }

  // Target weight line Y
  const targetLineY = targetWeight !== null ? scaleY(targetWeight) : null;
  const isTargetInView = targetLineY !== null && targetLineY >= paddingTop && targetLineY <= height - paddingBottom;

  return (
    <div className="glass-secondary rounded-3xl p-5 sm:p-6 space-y-3.5 relative overflow-hidden backdrop-blur-md border border-white/10 shadow-xl">
      {/* Legend & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[9px] font-mono">
        <div className="flex flex-wrap items-center gap-3">
          {/* Raw Measurements Legend */}
          <div className="flex items-center gap-1.5 text-white/50">
            <span className="w-2 h-2 rounded-full bg-white/40 border border-white/20" />
            <span>Raw Log</span>
          </div>

          {/* Weekly Average Legend */}
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <span className="w-3.5 h-0.5 bg-emerald-400 rounded-full" />
            <span>Weekly Avg</span>
          </div>

          {/* Trendline Legend */}
          {weeklyData.length >= 2 && regressionWeeklyTrend !== null && (
            <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <span className="w-3.5 h-0.5 bg-sky-300 border-b border-dashed border-sky-300" />
              <span>Trendline ({regressionWeeklyTrend > 0 ? `+${regressionWeeklyTrend}` : regressionWeeklyTrend} {weightUnit}/wk)</span>
            </div>
          )}

          {/* Target Weight Legend */}
          {targetWeight !== null && (
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <span className="w-3 h-0.5 bg-amber-300 border-b border-dashed border-amber-300" />
              <span>Target ({targetWeight} {weightUnit})</span>
            </div>
          )}
        </div>

        {/* Range Label */}
        <span className="text-white/40 font-mono text-[8px] uppercase tracking-wider">
          Range: {minY} – {maxY} {weightUnit}
        </span>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full aspect-[2.9/1] select-none" onMouseLeave={() => setActiveTooltip(null)}>
        <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient id="chart-grid-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#27272a" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#27272a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#27272a" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          <line x1={paddingLeft} y1={paddingTop} x2={width - paddingRight} y2={paddingTop} stroke="url(#chart-grid-fade)" strokeWidth="1" strokeDasharray="3" />
          <line x1={paddingLeft} y1={(paddingTop + height - paddingBottom) / 2} x2={width - paddingRight} y2={(paddingTop + height - paddingBottom) / 2} stroke="url(#chart-grid-fade)" strokeWidth="1" strokeDasharray="3" />
          <line x1={paddingLeft} y1={height - paddingBottom} x2={width - paddingRight} y2={height - paddingBottom} stroke="url(#chart-grid-fade)" strokeWidth="1" strokeDasharray="3" />

          {/* Y-Axis Value Labels */}
          <text x={paddingLeft - 8} y={paddingTop + 3} fill="#71717a" fontSize="8" fontFamily="monospace" textAnchor="end">{maxY}</text>
          <text x={paddingLeft - 8} y={(paddingTop + height - paddingBottom) / 2 + 3} fill="#71717a" fontSize="8" fontFamily="monospace" textAnchor="end">{((maxY + minY) / 2).toFixed(1)}</text>
          <text x={paddingLeft - 8} y={height - paddingBottom + 3} fill="#71717a" fontSize="8" fontFamily="monospace" textAnchor="end">{minY}</text>

          {/* Target Weight Horizontal Line */}
          {isTargetInView && targetLineY !== null && (
            <g>
              <line
                x1={paddingLeft}
                y1={targetLineY}
                x2={width - paddingRight}
                y2={targetLineY}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.85"
              />
              <text
                x={width - paddingRight + 4}
                y={targetLineY + 3}
                fill="#f59e0b"
                fontSize="8"
                fontFamily="monospace"
                fontWeight="bold"
              >
                Target
              </text>
            </g>
          )}

          {/* Long-term Trendline */}
          {trendlinePath && (
            <path
              d={trendlinePath}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeDasharray="5 3"
              strokeLinecap="round"
              opacity="0.9"
            />
          )}

          {/* Weekly Average Connecting Line */}
          {weeklyLinePath && (
            <path
              d={weeklyLinePath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Raw Measurements as individual points */}
          {rawMeasurements.map((m) => {
            const cx = scaleX(m.date.getTime());
            const cy = scaleY(m.weight);

            return (
              <g
                key={`raw-${m.id}`}
                className="cursor-pointer"
                onMouseEnter={() =>
                  setActiveTooltip({
                    x: cx,
                    y: cy,
                    title: m.dateStr,
                    subtitle: 'Raw Measurement',
                    value: `${m.weight} ${weightUnit}`,
                  })
                }
                onClick={() =>
                  setActiveTooltip({
                    x: cx,
                    y: cy,
                    title: m.dateStr,
                    subtitle: 'Raw Measurement',
                    value: `${m.weight} ${weightUnit}`,
                  })
                }
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill="#71717a"
                  stroke="#18181b"
                  strokeWidth="1.5"
                  className="hover:r-5 hover:fill-zinc-200 transition-all"
                />
              </g>
            );
          })}

          {/* Weekly Average Nodes */}
          {weeklyData.map((w) => {
            const cx = scaleX(w.midpointTime);
            const cy = scaleY(w.averageWeight);

            return (
              <g
                key={`wk-${w.weekKey}`}
                className="cursor-pointer"
                onMouseEnter={() =>
                  setActiveTooltip({
                    x: cx,
                    y: cy,
                    title: w.dateRangeLabel,
                    subtitle: `Weekly Avg (${w.daysCount} days weighed)`,
                    value: `${w.averageWeight} ${weightUnit} (${w.formattedChange})`,
                  })
                }
                onClick={() =>
                  setActiveTooltip({
                    x: cx,
                    y: cy,
                    title: w.dateRangeLabel,
                    subtitle: `Weekly Avg (${w.daysCount} days weighed)`,
                    value: `${w.averageWeight} ${weightUnit} (${w.formattedChange})`,
                  })
                }
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="5"
                  fill="#10b981"
                  stroke="#18181b"
                  strokeWidth="2"
                  className="hover:scale-125 transition-all"
                />
                <text
                  x={cx}
                  y={cy - 9}
                  fill="#ffffff"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor="middle"
                  className="opacity-90"
                >
                  {w.averageWeight}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Tooltip Overlay */}
        {activeTooltip && (
          <div
            className="absolute z-20 pointer-events-none glass-primary border border-white/20 shadow-2xl rounded-2xl px-3 py-2 text-left transform -translate-x-1/2 -translate-y-full mb-2 max-w-[220px]"
            style={{
              left: `${Math.min(85, Math.max(15, (activeTooltip.x / width) * 100))}%`,
              top: `${Math.max(10, (activeTooltip.y / height) * 100)}%`,
            }}
          >
            <span className="text-[9px] font-mono text-white/50 block">{activeTooltip.title}</span>
            <span className="text-[11px] font-mono font-bold text-white block">{activeTooltip.value}</span>
            <span className="text-[9px] font-mono text-emerald-400 block mt-0.5">{activeTooltip.subtitle}</span>
          </div>
        )}
      </div>

      {/* Date Labels below chart */}
      <div className="flex justify-between text-[8px] font-mono text-white/40 px-6">
        <span>{rawMeasurements[0]?.dateStr}</span>
        {rawMeasurements.length > 2 && (
          <span>{rawMeasurements[Math.floor(rawMeasurements.length / 2)]?.dateStr}</span>
        )}
        <span>{rawMeasurements[rawMeasurements.length - 1]?.dateStr}</span>
      </div>
    </div>
  );
};
