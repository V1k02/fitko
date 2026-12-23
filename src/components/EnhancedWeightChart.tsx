import React from 'react';
import { WeightAnalyticsSummary } from '../types';
import { longDate, plural, signed } from '../utils/display';
import { TrendChart } from './ui/TrendChart';

interface EnhancedWeightChartProps {
  analytics: WeightAnalyticsSummary;
  weightUnit: string;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const Key: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => (
  <span className="inline-flex items-center gap-2">
    <svg width="18" height="10" aria-hidden="true">
      {children}
    </svg>
    {label}
  </span>
);

export const EnhancedWeightChart: React.FC<EnhancedWeightChartProps> = ({ analytics, weightUnit }) => {
  const { rawMeasurements, weeklyData, regressionWeeklyTrend, targetWeight } = analytics;

  if (rawMeasurements.length === 0) {
    return <p className="py-10 text-center text-[0.9375rem] text-muted">No weigh-ins in this time range.</p>;
  }

  const first = weeklyData[0];
  const last = weeklyData[weeklyData.length - 1];
  // Weeks are drawn at their midpoint, which for the current week can still lie ahead: never plot past today
  const latest = Math.max(Date.now(), ...rawMeasurements.map((m) => m.date.getTime()));
  const weekTime = (t: number) => Math.min(t, latest);
  const fit =
    weeklyData.length >= 2 && regressionWeeklyTrend !== null
      ? {
          from: { t: first.midpointTime, v: first.averageWeight },
          to: {
            t: weekTime(last.midpointTime),
            v:
              first.averageWeight +
              regressionWeeklyTrend * ((weekTime(last.midpointTime) - first.midpointTime) / ONE_WEEK_MS),
          },
        }
      : undefined;

  return (
    <div>
      <TrendChart
        height={210}
        ariaLabel={`Weekly average body weight across ${plural(weeklyData.length, 'week')}`}
        line={weeklyData.map((w) => ({
          id: `week-${w.weekKey}`,
          t: weekTime(w.midpointTime),
          v: w.averageWeight,
          title: `Average, ${w.dateRangeLabel}`,
          value: `${w.averageWeight} ${weightUnit}`,
          detail:
            w.changeFromPrevious === null
              ? plural(w.measurementsCount, 'weigh-in')
              : `${signed(w.changeFromPrevious)} ${weightUnit} on the week before`,
        }))}
        dots={rawMeasurements.map((m) => ({
          id: `raw-${m.id}`,
          t: m.date.getTime(),
          v: m.weight,
          title: longDate(m.date),
          value: `${m.weight} ${weightUnit}`,
          detail: 'Weigh-in',
        }))}
        fit={fit}
        target={targetWeight ? { v: targetWeight, label: `Goal ${targetWeight} ${weightUnit}` } : undefined}
      />
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.8125rem] text-muted">
        <Key label="Weekly average">
          <line x1="0" x2="18" y1="5" y2="5" stroke="var(--color-ivory)" strokeWidth="2" />
        </Key>
        <Key label="Weigh-in">
          <circle cx="9" cy="5" r="3.5" fill="var(--color-faint)" />
        </Key>
        {fit && (
          <Key label="Trend">
            <line x1="0" x2="18" y1="5" y2="5" stroke="var(--color-faint)" strokeWidth="1.5" strokeDasharray="6 4" />
          </Key>
        )}
      </div>
    </div>
  );
};
