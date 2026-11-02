import { BodyMeasurementLog, WeeklyWeightData, WeightAnalyticsSummary, WeightTimePeriod } from '../types';

/**
 * Returns Monday at 00:00:00.000 for any given date
 */
export const getMondayOfWeek = (d: Date): Date => {
  const date = new Date(d);
  const day = date.getDay(); // 0 is Sunday, 1 is Monday...
  const diff = (day === 0 ? -6 : 1) - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
};

/**
 * Formats a clean date range string: e.g. "Oct 12 – Oct 18" or "Dec 29, 2025 – Jan 4, 2026"
 */
export const formatDateRange = (start: Date, end: Date): string => {
  const startMonth = start.toLocaleDateString(undefined, { month: 'short' });
  const startDay = start.getDate();
  const startYear = start.getFullYear();

  const endMonth = end.toLocaleDateString(undefined, { month: 'short' });
  const endDay = end.getDate();
  const endYear = end.getFullYear();

  if (startYear === endYear) {
    if (startMonth === endMonth) {
      return `${startMonth} ${startDay} – ${endDay}`;
    }
    return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
  }
  return `${startMonth} ${startDay}, ${startYear} – ${endMonth} ${endDay}, ${endYear}`;
};

/**
 * Filters logs based on the selected time period
 */
export const filterLogsByPeriod = (
  logs: BodyMeasurementLog[],
  period: WeightTimePeriod,
  now: Date = new Date()
): BodyMeasurementLog[] => {
  if (period === 'all') return logs;

  const nowMs = now.getTime();
  let msAgo = 0;

  switch (period) {
    case '7d':
      msAgo = 7 * 24 * 60 * 60 * 1000;
      break;
    case '30d':
      msAgo = 30 * 24 * 60 * 60 * 1000;
      break;
    case '3m':
      msAgo = 90 * 24 * 60 * 60 * 1000;
      break;
    case '6m':
      msAgo = 180 * 24 * 60 * 60 * 1000;
      break;
    case '1y':
      msAgo = 365 * 24 * 60 * 60 * 1000;
      break;
  }

  const cutoff = nowMs - msAgo;
  return logs.filter((l) => new Date(l.date).getTime() >= cutoff);
};

export const getPeriodLabel = (period: WeightTimePeriod): string => {
  switch (period) {
    case '7d':
      return 'Last 7 Days';
    case '30d':
      return 'Last 30 Days';
    case '3m':
      return 'Past 3 Months';
    case '6m':
      return 'Past 6 Months';
    case '1y':
      return 'Past 1 Year';
    case 'all':
      return 'All Time';
  }
};

/**
 * Compute the full analytics summary for weight tracking:
 * - Daily averages (handling multiple weigh-ins on the same day)
 * - Weekly averages (using daily averages)
 * - Weekly weight changes compared to the previous week
 * - Statistical trend using linear regression over weekly averages
 * - Target weight and target rate tracking
 */
export const computeWeightAnalytics = (
  allLogs: BodyMeasurementLog[],
  period: WeightTimePeriod,
  targetWeight?: number,
  targetWeeklyRate?: number,
  weightUnit: 'kg' | 'lbs' = 'kg',
  now: Date = new Date()
): WeightAnalyticsSummary => {
  // 1. Filter logs that actually have weight recorded
  const logsWithWeight = allLogs.filter(
    (l) => l.weight !== undefined && !isNaN(l.weight) && l.weight > 0
  );

  // 2. Filter by period
  const periodLogs = filterLogsByPeriod(logsWithWeight, period, now);

  // Sort chronologically ascending
  const sortedLogs = [...periodLogs].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const rawMeasurements = sortedLogs.map((l) => ({
    id: l.id,
    date: new Date(l.date),
    dateStr: new Date(l.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    weight: l.weight as number,
  }));

  // If no measurements in period, return empty state
  if (sortedLogs.length === 0) {
    return {
      period,
      periodLabel: getPeriodLabel(period),
      totalMeasurements: 0,
      totalWeeks: 0,
      currentAverageWeight: null,
      startingAverageWeight: null,
      totalChange: null,
      averageWeeklyChange: null,
      regressionWeeklyTrend: null,
      trendStatus: 'insufficient_data',
      rateComparison: targetWeeklyRate ? 'below_target' : 'no_target',
      targetWeight: targetWeight ?? null,
      remainingWeight: null,
      estimatedDate: null,
      estimatedWeeks: null,
      weeklyData: [],
      rawMeasurements: [],
    };
  }

  // 3. Group by calendar day to calculate daily average first
  // Key format: YYYY-MM-DD local
  const dailyMap = new Map<string, { date: Date; dateStr: string; weights: number[] }>();

  for (const log of sortedLogs) {
    const d = new Date(log.date);
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, { date: d, dateStr: dayKey, weights: [] });
    }
    dailyMap.get(dayKey)!.weights.push(log.weight as number);
  }

  const dailyEntries = Array.from(dailyMap.values()).map((d) => ({
    date: d.date,
    dateStr: d.dateStr,
    avgWeight: d.weights.reduce((sum, w) => sum + w, 0) / d.weights.length,
    rawCount: d.weights.length,
  }));

  // 4. Group daily averages into Monday-to-Sunday weeks
  const weeklyMap = new Map<
    string,
    {
      monday: Date;
      sunday: Date;
      dailyAverages: number[];
      rawCount: number;
    }
  >();

  for (const entry of dailyEntries) {
    const mon = getMondayOfWeek(entry.date);
    const monKey = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;

    if (!weeklyMap.has(monKey)) {
      const sun = new Date(mon);
      sun.setDate(sun.getDate() + 6);
      sun.setHours(23, 59, 59, 999);
      weeklyMap.set(monKey, {
        monday: mon,
        sunday: sun,
        dailyAverages: [],
        rawCount: 0,
      });
    }

    const wk = weeklyMap.get(monKey)!;
    wk.dailyAverages.push(entry.avgWeight);
    wk.rawCount += entry.rawCount;
  }

  // Sort weeks chronologically ascending
  const sortedWeekEntries = Array.from(weeklyMap.entries()).sort(
    (a, b) => a[1].monday.getTime() - b[1].monday.getTime()
  );

  // 5. Build weekly summary with weekly average and change from previous week
  const weeklyData: WeeklyWeightData[] = [];

  for (let i = 0; i < sortedWeekEntries.length; i++) {
    const [weekKey, data] = sortedWeekEntries[i];
    const avg = data.dailyAverages.reduce((sum, w) => sum + w, 0) / data.dailyAverages.length;
    const roundedAvg = Math.round(avg * 100) / 100;

    let change: number | null = null;
    let formattedChange = 'Base week';

    if (i > 0) {
      const prevAvg = weeklyData[i - 1].averageWeight;
      change = Math.round((roundedAvg - prevAvg) * 100) / 100;

      if (change > 0) {
        formattedChange = `+${change.toFixed(2)} ${weightUnit}/week`;
      } else if (change < 0) {
        formattedChange = `${change.toFixed(2)} ${weightUnit}/week`;
      } else {
        formattedChange = `0.00 ${weightUnit}/week`;
      }
    }

    const midpoint = new Date((data.monday.getTime() + data.sunday.getTime()) / 2);

    weeklyData.push({
      weekKey,
      startDate: data.monday,
      endDate: data.sunday,
      dateRangeLabel: formatDateRange(data.monday, data.sunday),
      averageWeight: roundedAvg,
      daysCount: data.dailyAverages.length,
      measurementsCount: data.rawCount,
      changeFromPrevious: change,
      formattedChange,
      midpointTime: midpoint.getTime(),
    });
  }

  // 6. Calculate statistical trend using linear regression over weekly averages
  const totalWeeks = weeklyData.length;
  const startingAvg = weeklyData[0].averageWeight;
  const currentAvg = weeklyData[totalWeeks - 1].averageWeight;
  const totalChange = Math.round((currentAvg - startingAvg) * 100) / 100;

  let regressionWeeklyTrend: number | null = null;
  let averageWeeklyChange: number | null = null;

  if (totalWeeks >= 2) {
    // Linear regression: x = time in weeks from first week's midpoint, y = weekly average weight
    const t0 = weeklyData[0].midpointTime;
    const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

    const points = weeklyData.map((w) => ({
      t: (w.midpointTime - t0) / ONE_WEEK_MS,
      y: w.averageWeight,
    }));

    const n = points.length;
    let sumT = 0;
    let sumY = 0;
    let sumTY = 0;
    let sumT2 = 0;

    for (const p of points) {
      sumT += p.t;
      sumY += p.y;
      sumTY += p.t * p.y;
      sumT2 += p.t * p.t;
    }

    const denom = n * sumT2 - sumT * sumT;
    if (denom !== 0) {
      const slope = (n * sumTY - sumT * sumY) / denom;
      regressionWeeklyTrend = Math.round(slope * 100) / 100;
    } else {
      regressionWeeklyTrend = 0;
    }

    // Average weekly change over the entire selected period
    const totalWeeksElapsed = (weeklyData[totalWeeks - 1].startDate.getTime() - weeklyData[0].startDate.getTime()) / ONE_WEEK_MS;
    if (totalWeeksElapsed > 0) {
      averageWeeklyChange = Math.round((totalChange / totalWeeksElapsed) * 100) / 100;
    } else {
      averageWeeklyChange = totalChange;
    }
  }

  // Determine trend status
  let trendStatus: 'gaining' | 'losing' | 'maintaining' | 'insufficient_data' = 'insufficient_data';
  if (regressionWeeklyTrend !== null) {
    if (regressionWeeklyTrend > 0.05) {
      trendStatus = 'gaining';
    } else if (regressionWeeklyTrend < -0.05) {
      trendStatus = 'losing';
    } else {
      trendStatus = 'maintaining';
    }
  }

  // 7. Target weight & target rate calculations
  let remainingWeight: number | null = null;
  let estimatedDate: Date | null = null;
  let estimatedWeeks: number | null = null;

  if (targetWeight !== undefined && targetWeight !== null && targetWeight > 0) {
    remainingWeight = Math.round((targetWeight - currentAvg) * 100) / 100;

    // "Do NOT show an estimated date if the current trend is negative, zero, or if there is insufficient data."
    // For weight gain: remainingWeight > 0 and regressionWeeklyTrend > 0
    if (regressionWeeklyTrend !== null && regressionWeeklyTrend > 0.02 && remainingWeight > 0) {
      const weeks = remainingWeight / regressionWeeklyTrend;
      estimatedWeeks = Math.max(1, Math.round(weeks));
      const estMs = now.getTime() + weeks * 7 * 24 * 60 * 60 * 1000;
      estimatedDate = new Date(estMs);
    }
  }

  // Rate comparison: Below target, On target, Above target
  let rateComparison: 'below_target' | 'on_target' | 'above_target' | 'no_target' = 'no_target';
  if (targetWeeklyRate !== undefined && targetWeeklyRate !== null && targetWeeklyRate > 0) {
    if (regressionWeeklyTrend === null) {
      rateComparison = 'below_target';
    } else {
      const delta = regressionWeeklyTrend - targetWeeklyRate;
      // Allow +/- 0.05 kg/week tolerance buffer
      if (Math.abs(delta) <= 0.05) {
        rateComparison = 'on_target';
      } else if (delta < -0.05) {
        rateComparison = 'below_target';
      } else {
        rateComparison = 'above_target';
      }
    }
  }

  return {
    period,
    periodLabel: getPeriodLabel(period),
    totalMeasurements: sortedLogs.length,
    totalWeeks,
    currentAverageWeight: currentAvg,
    startingAverageWeight: startingAvg,
    totalChange,
    averageWeeklyChange,
    regressionWeeklyTrend,
    trendStatus,
    rateComparison,
    targetWeight: targetWeight ?? null,
    remainingWeight,
    estimatedDate,
    estimatedWeeks,
    weeklyData,
    rawMeasurements,
  };
};
