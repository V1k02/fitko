import React, { useState } from 'react';
import { BodyMeasurementLog, UserPreferences, WeightTimePeriod } from '../types';
import { computeWeightAnalytics } from '../utils/weightAnalytics';
import { EnhancedWeightChart } from './EnhancedWeightChart';
import {
  TrendingUp,
  Target,
  Calendar,
  ChevronDown,
  ChevronUp,
  Edit3,
  Check,
  X,
  Scale,
  Award,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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

  const periodOptions: Array<{ id: WeightTimePeriod; label: string }> = [
    { id: '7d', label: '7D' },
    { id: '30d', label: '30D' },
    { id: '3m', label: '3M' },
    { id: '6m', label: '6M' },
    { id: '1y', label: '1Y' },
    { id: 'all', label: 'ALL' },
  ];

  return (
    <div className="space-y-4">
      {/* Period Selector & Unit Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
        {/* Time Period Filter Pills */}
        <div className="flex items-center gap-1 bg-black/30 backdrop-blur-md p-1 rounded-2xl border border-white/10">
          {periodOptions.map(({ id, label }) => {
            const isActive = selectedPeriod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedPeriod(id)}
                className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20 font-black'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Target Weight Settings Button & Unit Quick Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSettingTargetOpen(!isSettingTargetOpen)}
            className={`text-[10px] font-mono font-bold py-1.5 px-3 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
              preferences.targetWeight
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                : 'bg-white/[0.06] border-white/10 text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            <Target size={12} className={preferences.targetWeight ? 'text-amber-400' : 'text-white/50'} />
            <span>{preferences.targetWeight ? `Target: ${preferences.targetWeight} ${weightUnit}` : 'Set Target'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const newUnit = preferences.weightUnit === 'kg' ? 'lbs' : 'kg';
              onUpdatePreferences({ ...preferences, weightUnit: newUnit });
            }}
            className="bg-white/[0.06] hover:bg-white/10 border border-white/10 text-[10px] font-mono font-bold py-1.5 px-2.5 rounded-xl text-white/80 hover:text-emerald-400 transition-all cursor-pointer flex items-center gap-1"
            title="Toggle weight unit"
          >
            <span className="text-white/40">Unit:</span>
            <span className="text-emerald-400 font-bold">{weightUnit.toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Target Setting Dropdown Form */}
      <AnimatePresence>
        {isSettingTargetOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleSaveTargets}
              className="glass-primary border border-white/15 p-5 rounded-3xl space-y-4 shadow-2xl select-text"
            >
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-mono font-bold text-white flex items-center gap-2">
                  <Target size={14} className="text-amber-400" /> Goal & Progress Targets
                </span>
                <button
                  type="button"
                  onClick={() => setIsSettingTargetOpen(false)}
                  className="text-white/40 hover:text-white p-1"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono font-bold uppercase text-white/50 block">
                    Target Body Weight ({weightUnit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 65.0"
                    value={targetWeightInput}
                    onChange={(e) => setTargetWeightInput(e.target.value)}
                    className="w-full bg-black/30 border border-white/15 focus:border-amber-400 rounded-xl py-2 px-3 text-base sm:text-xs font-mono font-bold text-white transition focus:outline-none placeholder-white/20"
                  />
                  <span className="text-[8px] text-white/40 font-mono block">e.g. 65.0 kg or 143.0 lbs</span>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-mono font-bold uppercase text-white/50 block">
                    Desired Gain Rate ({weightUnit}/week)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    placeholder="e.g. 0.25"
                    value={targetRateInput}
                    onChange={(e) => setTargetRateInput(e.target.value)}
                    className="w-full bg-black/30 border border-white/15 focus:border-emerald-400 rounded-xl py-2 px-3 text-base sm:text-xs font-mono font-bold text-white transition focus:outline-none placeholder-white/20"
                  />
                  <span className="text-[8px] text-white/40 font-mono block">Recommended lean gain: 0.20 – 0.35 {weightUnit}/wk</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                {preferences.targetWeight && (
                  <button
                    type="button"
                    onClick={handleClearTargets}
                    className="text-[10px] font-mono text-white/50 hover:text-red-400 px-3 py-1.5 rounded-xl border border-white/10 transition-colors"
                  >
                    Remove Target
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono font-bold text-[10px] px-4 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
                >
                  <Check size={13} strokeWidth={2.5} /> Save Targets
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Analytics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Card 1: Current Weekly Average */}
        <div className="glass-secondary border border-white/10 p-3.5 sm:p-4 rounded-2xl space-y-1 text-left">
          <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider block">
            Current Average
          </span>
          {analytics.currentAverageWeight !== null ? (
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold text-white font-mono">
                  {analytics.currentAverageWeight}
                </span>
                <span className="text-[10px] text-white/50 font-mono font-medium">{weightUnit}</span>
              </div>
              <span className="text-[8px] font-mono text-white/40 block truncate">
                Start: {analytics.startingAverageWeight} {weightUnit}
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-mono text-white/40 font-bold block pt-1">No data</span>
          )}
        </div>

        {/* Card 2: Current Weekly Trend */}
        <div className="glass-secondary border border-white/10 p-3.5 sm:p-4 rounded-2xl space-y-1 text-left">
          <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider block">
            Weekly Trend
          </span>
          {analytics.regressionWeeklyTrend !== null ? (
            <div>
              <div className="flex items-baseline gap-1">
                <span
                  className={`text-xl font-bold font-mono ${
                    analytics.regressionWeeklyTrend > 0
                      ? 'text-emerald-400'
                      : analytics.regressionWeeklyTrend < 0
                      ? 'text-red-400'
                      : 'text-white/60'
                  }`}
                >
                  {analytics.regressionWeeklyTrend > 0
                    ? `+${analytics.regressionWeeklyTrend}`
                    : analytics.regressionWeeklyTrend}
                </span>
                <span className="text-[9px] text-white/40 font-mono">
                  {weightUnit}/wk
                </span>
              </div>
              {/* Rate comparison badge */}
              {preferences.targetWeeklyRate ? (
                <span
                  className={`text-[8px] font-mono font-extrabold uppercase px-1.5 py-0.2 rounded inline-block ${
                    analytics.rateComparison === 'on_target'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : analytics.rateComparison === 'above_target'
                      ? 'bg-sky-500/15 text-sky-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {analytics.rateComparison === 'on_target'
                    ? 'On Target'
                    : analytics.rateComparison === 'above_target'
                    ? 'Above Target'
                    : 'Below Target'}
                </span>
              ) : (
                <span className="text-[8px] font-mono text-white/40 block truncate">
                  Total: {analytics.totalChange !== null && analytics.totalChange > 0 ? `+${analytics.totalChange}` : analytics.totalChange} {weightUnit}
                </span>
              )}
            </div>
          ) : (
            <div>
              <span className="text-[11px] font-mono text-white/50 font-bold block pt-1">
                {analytics.totalWeeks === 1 ? '1 week logged' : 'Need 2+ weeks'}
              </span>
              <span className="text-[8px] font-mono text-white/30 block">for trendline</span>
            </div>
          )}
        </div>

        {/* Card 3: Target Weight & Remaining */}
        <div className="glass-secondary border border-white/10 p-3.5 sm:p-4 rounded-2xl space-y-1 text-left relative">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider block">
              Target Weight
            </span>
            <button
              type="button"
              onClick={() => setIsSettingTargetOpen(true)}
              className="text-white/40 hover:text-amber-400 transition-colors cursor-pointer"
            >
              <Edit3 size={11} />
            </button>
          </div>

          {preferences.targetWeight ? (
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold text-amber-400 font-mono">
                  {preferences.targetWeight}
                </span>
                <span className="text-[10px] text-white/50 font-mono font-medium">{weightUnit}</span>
              </div>
              {analytics.remainingWeight !== null && (
                <span
                  className={`text-[8px] font-mono font-bold block truncate ${
                    analytics.remainingWeight > 0
                      ? 'text-amber-300'
                      : analytics.remainingWeight === 0
                      ? 'text-emerald-400'
                      : 'text-white/40'
                  }`}
                >
                  {analytics.remainingWeight > 0
                    ? `+${analytics.remainingWeight} ${weightUnit} remaining`
                    : analytics.remainingWeight === 0
                    ? 'Target reached!'
                    : `Past target by ${Math.abs(analytics.remainingWeight)} ${weightUnit}`}
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingTargetOpen(true)}
              className="text-[10px] font-mono text-white/40 hover:text-amber-400 underline block pt-1 cursor-pointer"
            >
              + Set target weight
            </button>
          )}
        </div>

        {/* Card 4: Estimated Date or Period Rate */}
        <div className="glass-secondary border border-white/10 p-3.5 sm:p-4 rounded-2xl space-y-1 text-left">
          <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider block">
            {preferences.targetWeight ? 'Target ETA' : 'Period Avg Rate'}
          </span>

          {preferences.targetWeight ? (
            analytics.estimatedDate ? (
              <div>
                <span className="text-sm font-bold text-emerald-400 font-mono block leading-tight pt-0.5">
                  {analytics.estimatedDate.toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="text-[8px] font-mono text-white/40 block truncate">
                  ~{analytics.estimatedWeeks} weeks at current trend
                </span>
              </div>
            ) : (
              <div>
                <span className="text-[10px] font-mono text-white/50 font-bold block pt-1 leading-tight">
                  {analytics.regressionWeeklyTrend !== null && analytics.regressionWeeklyTrend <= 0
                    ? 'Trend not gaining'
                    : analytics.remainingWeight !== null && analytics.remainingWeight <= 0
                    ? 'Goal achieved'
                    : 'Insufficient data'}
                </span>
                <span className="text-[8px] font-mono text-white/30 block">
                  {analytics.regressionWeeklyTrend !== null && analytics.regressionWeeklyTrend <= 0
                    ? 'Gain rate ≤ 0'
                    : 'Waiting for trend'}
                </span>
              </div>
            )
          ) : analytics.averageWeeklyChange !== null ? (
            <div>
              <span className="text-xl font-bold text-white font-mono block">
                {analytics.averageWeeklyChange > 0
                  ? `+${analytics.averageWeeklyChange}`
                  : analytics.averageWeeklyChange}{' '}
                <span className="text-[9px] text-white/40">{weightUnit}/wk</span>
              </span>
              <span className="text-[8px] font-mono text-white/40 block truncate">
                Over {analytics.periodLabel}
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-mono text-white/40 font-bold block pt-1">
              Log 2+ weeks
            </span>
          )}
        </div>
      </div>

      {/* Target Rate Visual Feedback banner when target rate is configured */}
      {preferences.targetWeeklyRate && analytics.regressionWeeklyTrend !== null && (
        <div className="glass-secondary border border-white/10 p-3 rounded-2xl flex items-center justify-between text-[10px] font-mono">
          <div className="flex items-center gap-2">
            <Award
              size={14}
              className={
                analytics.rateComparison === 'on_target'
                  ? 'text-emerald-400'
                  : analytics.rateComparison === 'above_target'
                  ? 'text-sky-400'
                  : 'text-amber-400'
              }
            />
            <span className="text-white/60">
              Target Gain Rate: <strong className="text-white">+{preferences.targetWeeklyRate} {weightUnit}/wk</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-white/40">Actual:</span>
            <span
              className={`font-bold ${
                analytics.regressionWeeklyTrend > 0 ? 'text-emerald-400' : 'text-white/70'
              }`}
            >
              {analytics.regressionWeeklyTrend > 0
                ? `+${analytics.regressionWeeklyTrend}`
                : analytics.regressionWeeklyTrend}{' '}
              {weightUnit}/wk
            </span>
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ml-1 ${
                analytics.rateComparison === 'on_target'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : analytics.rateComparison === 'above_target'
                  ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {analytics.rateComparison === 'on_target'
                ? 'On Target'
                : analytics.rateComparison === 'above_target'
                ? 'Above Target'
                : 'Below Target'}
            </span>
          </div>
        </div>
      )}

      {/* Enhanced Interactive Line & Trend Chart */}
      <EnhancedWeightChart analytics={analytics} weightUnit={weightUnit} />

      {/* Weekly Averages History Breakdown (Requirement 1 & 2) */}
      <div className="glass-secondary border border-white/10 rounded-3xl overflow-hidden shadow-lg">
        <button
          type="button"
          onClick={() => setIsWeeklyTableExpanded(!isWeeklyTableExpanded)}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-emerald-400" />
            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Weekly Average Breakdown ({analytics.weeklyData.length} weeks)
            </span>
          </div>
          <div className="flex items-center gap-1 text-[10px] font-mono text-white/50">
            <span>{isWeeklyTableExpanded ? 'Hide' : 'Show Details'}</span>
            {isWeeklyTableExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
        </button>

        <AnimatePresence>
          {isWeeklyTableExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-white/10"
            >
              {analytics.weeklyData.length === 0 ? (
                <div className="p-4 text-center text-white/40 text-xs font-mono">
                  No weekly data recorded in this period.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06] select-text">
                  {/* Table Header */}
                  <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-black/20 text-[8px] font-mono font-bold uppercase text-white/40">
                    <span className="col-span-5">Week Date Range</span>
                    <span className="col-span-2 text-center">Weigh-ins</span>
                    <span className="col-span-2 text-right">Weekly Avg</span>
                    <span className="col-span-3 text-right">Weekly Change</span>
                  </div>

                  {/* Table Rows (rendered in reverse order so newest week is on top) */}
                  {[...analytics.weeklyData].reverse().map((w, idx) => (
                    <div
                      key={w.weekKey}
                      className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-mono items-center hover:bg-white/[0.04] transition-colors"
                    >
                      {/* Date Range */}
                      <div className="col-span-5 flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-white/90 truncate">
                          {w.dateRangeLabel}
                        </span>
                        {idx === 0 && (
                          <span className="text-[8px] font-bold text-emerald-400 bg-emerald-500/15 px-1.5 py-0.5 rounded-full border border-emerald-500/30 shrink-0">
                            Current
                          </span>
                        )}
                      </div>

                      {/* Days Count */}
                      <span className="col-span-2 text-center text-[10px] text-white/50">
                        {w.daysCount} {w.daysCount === 1 ? 'day' : 'days'}
                      </span>

                      {/* Weekly Average */}
                      <span className="col-span-2 text-right font-bold text-white">
                        {w.averageWeight} <span className="text-[9px] text-white/40">{weightUnit}</span>
                      </span>

                      {/* Weekly Change from previous week */}
                      <div className="col-span-3 text-right">
                        {w.changeFromPrevious === null ? (
                          <span className="text-[10px] text-white/40 font-bold bg-white/[0.06] px-2 py-0.5 rounded-lg border border-white/10">
                            Base week
                          </span>
                        ) : (
                          <span
                            className={`font-bold text-[11px] ${
                              w.changeFromPrevious > 0
                                ? 'text-emerald-400'
                                : w.changeFromPrevious < 0
                                ? 'text-red-400'
                                : 'text-white/40'
                            }`}
                          >
                            {w.formattedChange}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
