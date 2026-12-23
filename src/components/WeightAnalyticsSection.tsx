import React, { useState } from 'react';
import { BodyMeasurementLog, UserPreferences, WeightTimePeriod } from '../types';
import { computeWeightAnalytics } from '../utils/weightAnalytics';
import { EnhancedWeightChart } from './EnhancedWeightChart';
import { ChevronDown, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { plural, signed } from '../utils/display';
import { Button, Field, Segmented } from './ui/controls';
import { Sheet } from './ui/Sheet';

interface WeightAnalyticsSectionProps {
  logs: BodyMeasurementLog[];
  preferences: UserPreferences;
  onUpdatePreferences: (prefs: UserPreferences) => void;
}

export const WeightAnalyticsSection: React.FC<WeightAnalyticsSectionProps> = ({
  logs,
  preferences,
  onUpdatePreferences,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<WeightTimePeriod>('30d');
  const [isSettingTargetOpen, setIsSettingTargetOpen] = useState(false);
  const [targetWeightInput, setTargetWeightInput] = useState(
    preferences.targetWeight ? preferences.targetWeight.toString() : ''
  );
  const [targetRateInput, setTargetRateInput] = useState(
    preferences.targetWeeklyRate ? preferences.targetWeeklyRate.toString() : ''
  );
  const [isWeeklyTableExpanded, setIsWeeklyTableExpanded] = useState(false);

  const weightUnit = preferences.weightUnit;

  // Compute full analytics based on current period and targets
  const analytics = computeWeightAnalytics(
    logs,
    selectedPeriod,
    preferences.targetWeight,
    preferences.targetWeeklyRate,
    weightUnit
  );

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = targetWeightInput ? parseFloat(targetWeightInput) : undefined;
    const parsedRate = targetRateInput ? parseFloat(targetRateInput) : undefined;

    onUpdatePreferences({
      ...preferences,
      targetWeight: parsedTarget && parsedTarget > 0 ? parsedTarget : undefined,
      targetWeeklyRate: parsedRate && parsedRate > 0 ? parsedRate : undefined,
    });
    setIsSettingTargetOpen(false);
  };

  const handleClearTargets = () => {
    setTargetWeightInput('');
    setTargetRateInput('');
    onUpdatePreferences({
      ...preferences,
      targetWeight: undefined,
      targetWeeklyRate: undefined,
    });
    setIsSettingTargetOpen(false);
  };

  const periodOptions: Array<{ value: WeightTimePeriod; label: string }> = [
    { value: '7d', label: '7D' },
    { value: '30d', label: '30D' },
    { value: '3m', label: '3M' },
    { value: '6m', label: '6M' },
    { value: '1y', label: '1Y' },
    { value: 'all', label: 'All' },
  ];

  const openTargets = () => {
    setTargetWeightInput(preferences.targetWeight ? String(preferences.targetWeight) : '');
    setTargetRateInput(preferences.targetWeeklyRate ? String(preferences.targetWeeklyRate) : '');
    setIsSettingTargetOpen(true);
  };

  const trend = analytics.regressionWeeklyTrend;
  const { totalChange, remainingWeight, estimatedDate, estimatedWeeks } = analytics;
  const over = analytics.period === 'all' ? 'since you started' : `over the ${analytics.periodLabel.toLowerCase()}`;

  const summary =
    analytics.currentAverageWeight === null
      ? null
      : totalChange === null
      ? 'Weigh in for a second week to see a trend.'
      : totalChange === 0
      ? `No change ${over}.`
      : `${totalChange > 0 ? 'Up' : 'Down'} ${Math.abs(totalChange)} ${weightUnit} ${over}.`;

  const rateNote = !preferences.targetWeeklyRate
    ? null
    : trend === null
    ? `Aiming for ${signed(preferences.targetWeeklyRate)}`
    : {
        on_target: 'On your target rate',
        above_target: `Faster than ${signed(preferences.targetWeeklyRate)}`,
        below_target: `Slower than ${signed(preferences.targetWeeklyRate)}`,
        no_target: null,
      }[analytics.rateComparison];

  const goalNote =
    remainingWeight === null
      ? null
      : remainingWeight > 0
      ? `${remainingWeight} ${weightUnit} to gain`
      : remainingWeight === 0
      ? 'Reached'
      : `${Math.abs(remainingWeight)} ${weightUnit} above it`;

  return (
    <section aria-label="Body weight" className="rounded-panel bg-panel">
      <div className="p-5 sm:p-6">
        {analytics.currentAverageWeight !== null ? (
          <>
            <p className="text-sm font-medium text-muted">Weekly average</p>
            <p className="mt-2 flex items-baseline gap-2.5">
              <span className="figure text-[clamp(3.5rem,19vw,5rem)]">{analytics.currentAverageWeight}</span>
              <span className="text-xl font-medium text-muted">{weightUnit}</span>
            </p>
            <p className="mt-3 text-[0.9375rem] text-ivory">{summary}</p>
          </>
        ) : (
          <>
            <h2 className="display text-xl">{logs.length === 0 ? 'Log your first weigh-in' : 'Nothing in this range'}</h2>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
              {logs.length === 0
                ? 'Weights are averaged by week, so one heavy morning never hides the trend.'
                : 'Pick a longer time range, or log a new weigh-in.'}
            </p>
          </>
        )}

        <Segmented<WeightTimePeriod>
          label="Time range"
          className="mt-6 flex! w-full [&>button]:px-1"
          value={selectedPeriod}
          onChange={setSelectedPeriod}
          options={periodOptions}
        />

        {analytics.currentAverageWeight !== null && (
          <div className="mt-4">
            <EnhancedWeightChart analytics={analytics} weightUnit={weightUnit} />
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 border-t border-line">
        <div className="p-5 sm:px-6">
          <dt className="text-sm text-muted">Trend per week</dt>
          <dd>
            {trend !== null ? (
              <span className="mt-1.5 block text-xl font-bold">
                {signed(trend)} <span className="text-base font-medium text-muted">{weightUnit}</span>
              </span>
            ) : (
              <span className="mt-1.5 block text-[0.9375rem]">Needs 2 weeks</span>
            )}
            {rateNote && <span className="mt-1 block text-sm text-muted">{rateNote}</span>}
          </dd>
        </div>
        <div className="border-l border-line p-5 sm:px-6">
          <dt className="text-sm text-muted">Goal</dt>
          <dd>
            {preferences.targetWeight ? (
              <>
                <span className="mt-1.5 block text-xl font-bold">
                  {preferences.targetWeight} <span className="text-base font-medium text-muted">{weightUnit}</span>
                </span>
                {goalNote && <span className="mt-1 block text-sm text-muted">{goalNote}</span>}
              </>
            ) : (
              <span className="mt-1.5 block text-[0.9375rem]">Not set</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line px-5 py-4 sm:px-6">
        <p className="min-w-0 flex-1 basis-40 text-sm leading-snug text-muted">
          {!preferences.targetWeight
            ? 'Set a goal to see it on the chart.'
            : estimatedDate
            ? `On this trend you get there around ${estimatedDate.toLocaleDateString(undefined, {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}, in about ${plural(estimatedWeeks ?? 0, 'week')}.`
            : remainingWeight !== null && remainingWeight <= 0
            ? 'You are at or past your goal.'
            : trend !== null && trend <= 0
            ? 'Your weight is not trending up, so there is no arrival date yet.'
            : 'A date appears once there are 2 weeks of data.'}
        </p>
        <Button size="sm" onClick={openTargets}>
          <Target size={17} aria-hidden="true" />
          {preferences.targetWeight ? 'Edit goal' : 'Set a goal'}
        </Button>
      </div>

      {analytics.weeklyData.length > 0 && (
        <div className="border-t border-line">
          <button
            type="button"
            aria-expanded={isWeeklyTableExpanded}
            onClick={() => setIsWeeklyTableExpanded((v) => !v)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left font-semibold sm:px-6"
          >
            Week by week
            <ChevronDown
              size={20}
              aria-hidden="true"
              className={`text-muted transition-transform duration-200 ${isWeeklyTableExpanded ? 'rotate-180' : ''}`}
            />
          </button>
          <AnimatePresence initial={false}>
            {isWeeklyTableExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden px-5 sm:px-6"
              >
                <table className="mb-3 w-full text-left text-[0.9375rem]">
                  <thead className="text-sm text-muted">
                    <tr>
                      <th className="py-2 font-medium">Week</th>
                      <th className="py-2 text-right font-medium">Days</th>
                      <th className="py-2 text-right font-medium">Average</th>
                      <th className="py-2 text-right font-medium">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...analytics.weeklyData].reverse().map((w) => (
                      <tr key={w.weekKey} className="border-t border-line">
                        <td className="py-3 pr-2">{w.dateRangeLabel}</td>
                        <td className="py-3 text-right text-muted">{w.daysCount}</td>
                        <td className="py-3 text-right font-semibold">{w.averageWeight}</td>
                        <td className="py-3 text-right text-muted">
                          {w.changeFromPrevious === null ? 'First' : signed(w.changeFromPrevious)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {isSettingTargetOpen && (
          <Sheet
            key="targets"
            title="Weight goal"
            subtitle="Leave a field empty to clear it."
            onClose={() => setIsSettingTargetOpen(false)}
            footer={
              <>
                {preferences.targetWeight && (
                  <Button size="lg" onClick={handleClearTargets}>
                    Remove goal
                  </Button>
                )}
                <Button type="submit" form="target-form" variant="primary" size="lg" className="flex-1">
                  Save goal
                </Button>
              </>
            }
          >
            <form id="target-form" onSubmit={handleSaveTargets} className="space-y-5">
              <Field label={`Goal weight (${weightUnit})`} htmlFor="target-weight">
                <input
                  id="target-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="80"
                  value={targetWeightInput}
                  onChange={(e) => setTargetWeightInput(e.target.value)}
                  className="field"
                />
              </Field>
              <Field
                label={`Gain per week (${weightUnit})`}
                hint={weightUnit === 'kg' ? '0.2 to 0.35 kg a week suits a lean gain.' : '0.45 to 0.75 lbs a week suits a lean gain.'}
                htmlFor="target-rate"
              >
                <input
                  id="target-rate"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  placeholder="0.25"
                  value={targetRateInput}
                  onChange={(e) => setTargetRateInput(e.target.value)}
                  className="field"
                />
              </Field>
            </form>
          </Sheet>
        )}
      </AnimatePresence>
    </section>
  );
};
