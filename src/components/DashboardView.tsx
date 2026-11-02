import React from 'react';
import { Exercise, WorkoutSession, BodyMeasurementLog, UserPreferences } from '../types';
import { computeWeightAnalytics } from '../utils/weightAnalytics';
import { formatWeight } from '../utils/workoutUtils';
import { Dumbbell, TrendingUp, Calendar, ArrowUpRight, ArrowDownRight, Minus, Sparkles, ChevronRight, Target, Flame } from 'lucide-react';

interface DashboardViewProps {
  exercises: Exercise[];
  history: WorkoutSession[];
  bodyLogs: BodyMeasurementLog[];
  preferences: UserPreferences;
  onNavigateToWorkout: () => void;
  onNavigateToProgress: () => void;
  onStartLogging: (exercise: Exercise) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  exercises,
  history,
  bodyLogs,
  preferences,
  onNavigateToWorkout,
  onNavigateToProgress,
  onStartLogging,
}) => {
  // Compute weight analytics for 30d default
  const analytics = computeWeightAnalytics(bodyLogs, '30d', preferences.targetWeight, preferences.targetWeeklyRate);

  // Latest workout session
  const sortedHistory = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const latestWorkout = sortedHistory[0];

  // Calculate streak / consistency
  const calculateStreak = () => {
    if (sortedHistory.length === 0) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let streak = 0;
    let checkDate = new Date(today);

    // If no workout today, check if yesterday had one
    const datesWithWorkouts = new Set(
      sortedHistory.map((s) => new Date(s.date).toISOString().split('T')[0])
    );

    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (!datesWithWorkouts.has(todayStr) && !datesWithWorkouts.has(yesterdayStr)) {
      return 0; // Streak broken
    }

    let curr = datesWithWorkouts.has(todayStr) ? today : yesterday;
    while (datesWithWorkouts.has(curr.toISOString().split('T')[0])) {
      streak++;
      curr = new Date(curr);
      curr.setDate(curr.getDate() - 1);
    }
    return Math.max(1, streak);
  };

  const streakDays = calculateStreak();

  // Pick an exercise to recommend for quick start (e.g., least recently logged)
  const exerciseLastLoggedTimes = new Map<string, number>();
  sortedHistory.forEach((sess) => {
    sess.exercises.forEach((ex) => {
      if (!exerciseLastLoggedTimes.has(ex.exerciseId)) {
        exerciseLastLoggedTimes.set(ex.exerciseId, new Date(sess.date).getTime());
      }
    });
  });

  const recommendedExercise = exercises.length > 0
    ? [...exercises].sort((a, b) => {
        const timeA = exerciseLastLoggedTimes.get(a.id) || 0;
        const timeB = exerciseLastLoggedTimes.get(b.id) || 0;
        return timeA - timeB; // Oldest logged first
      })[0]
    : null;

  // Format today's date
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Current weight data
  const currentWeight = analytics.currentAverageWeight;
  const weeklyChange = analytics.averageWeeklyChange;
  const trendRate = analytics.regressionWeeklyTrend;

  return (
    <div className="space-y-6 select-none">
      {/* ========================================================================= */}
      {/* 1. Header Greeting & Status                                              */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400 font-mono block">
            {dateFormatted}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
            Progress Overview
          </h1>
        </div>

        {/* Training Readiness Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-white/[0.06] backdrop-blur-md px-3 py-1.5 rounded-full border border-white/[0.08]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium text-white/80">
            {latestWorkout ? 'Consistent Routine' : 'Ready to Train'}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Hero Progression Panel (High Impact Metrics, No Card Soup)           */}
      {/* ========================================================================= */}
      <div className="glass-primary rounded-3xl p-6 sm:p-7 relative overflow-hidden">
        {/* Soft background ambient accent */}
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          {/* Main Metric: Body Weight Progression */}
          <div className="space-y-2 md:pr-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/60 tracking-wide">
                Current Average Weight
              </span>
              <button
                onClick={onNavigateToProgress}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-0.5 cursor-pointer transition-colors"
              >
                Analytics <ChevronRight size={13} />
              </button>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight tabular-nums">
                {currentWeight ? currentWeight.toFixed(1) : '—'}
              </span>
              <span className="text-base font-semibold text-white/50">
                {preferences.weightUnit}
              </span>
            </div>

            {/* Weekly trend status */}
            <div className="flex items-center gap-2 pt-1">
              {weeklyChange !== null ? (
                <div
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    weeklyChange > 0
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : weeklyChange < 0
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/20'
                      : 'bg-white/10 text-white/70 border border-white/10'
                  }`}
                >
                  {weeklyChange > 0 ? (
                    <ArrowUpRight size={13} strokeWidth={2.5} />
                  ) : weeklyChange < 0 ? (
                    <ArrowDownRight size={13} strokeWidth={2.5} />
                  ) : (
                    <Minus size={13} />
                  )}
                  <span>
                    {weeklyChange > 0 ? `+${weeklyChange.toFixed(2)}` : weeklyChange.toFixed(2)} {preferences.weightUnit}/wk
                  </span>
                </div>
              ) : (
                <span className="text-xs text-white/50">Need 2+ weeks for rate</span>
              )}

              {analytics.rateComparison === 'on_target' && (
                <span className="text-[11px] font-medium text-emerald-400/90 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                  On Target
                </span>
              )}
            </div>
          </div>

          {/* Training Activity Metric */}
          <div className="space-y-2 pt-4 md:pt-0 md:px-6">
            <span className="text-xs font-medium text-white/60 tracking-wide block">
              Training Volume & Streak
            </span>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight tabular-nums">
                {history.length}
              </span>
              <span className="text-base font-semibold text-white/50">
                sessions
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-full border border-amber-500/20">
                <Flame size={14} className="text-amber-400 fill-amber-400" />
                <span>{streakDays} day streak</span>
              </div>
              <span className="text-xs text-white/50">
                {exercises.length} tracked lifts
              </span>
            </div>
          </div>

          {/* Goal Progress Metric */}
          <div className="space-y-2 pt-4 md:pt-0 md:pl-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/60 tracking-wide">
                Target Weight Goal
              </span>
              {preferences.targetWeight && (
                <span className="text-xs font-mono font-semibold text-white/80">
                  {preferences.targetWeight} {preferences.weightUnit}
                </span>
              )}
            </div>

            {preferences.targetWeight && currentWeight ? (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight tabular-nums">
                    {Math.abs(preferences.targetWeight - currentWeight).toFixed(1)}
                  </span>
                  <span className="text-base font-semibold text-white/50">
                    {preferences.weightUnit} to go
                  </span>
                </div>

                {/* Minimal Goal Progress Bar */}
                <div className="pt-2">
                  <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            8,
                            analytics.startingAverageWeight
                              ? Math.round(
                                  ((currentWeight - analytics.startingAverageWeight) /
                                    (preferences.targetWeight - analytics.startingAverageWeight)) *
                                    100
                                )
                              : 50
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="py-2">
                <p className="text-xs text-white/50 mb-2">No target weight configured.</p>
                <button
                  onClick={onNavigateToProgress}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <Target size={13} /> Set Weight Goal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Quick Workout Start Card                                              */}
      {/* ========================================================================= */}
      {recommendedExercise && (
        <div className="glass-secondary rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
              <Dumbbell size={20} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                Ready for Next Lift
              </span>
              <h3 className="text-base font-bold text-white leading-tight">
                {recommendedExercise.name}
              </h3>
              <p className="text-xs text-white/60 font-mono mt-0.5">
                Target: {recommendedExercise.numberOfSets} sets @ {recommendedExercise.targetMinReps}–{recommendedExercise.targetMaxReps} reps ({formatWeight(recommendedExercise.workingWeight)})
              </p>
            </div>
          </div>

          <button
            onClick={() => onStartLogging(recommendedExercise)}
            className="glass-interactive text-white font-semibold py-2.5 px-5 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:bg-emerald-500 hover:text-zinc-950 transition-all active:scale-95"
          >
            <span>Log Set Now</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. Recent Workout Activity Timeline                                      */}
      {/* ========================================================================= */}
      <div className="glass-secondary rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-emerald-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Recent Workout Sessions
            </h3>
          </div>
          <button
            onClick={onNavigateToWorkout}
            className="text-xs text-white/60 hover:text-white font-medium flex items-center gap-1 cursor-pointer transition-colors"
          >
            View All Lifts <ChevronRight size={14} />
          </button>
        </div>

        {sortedHistory.length === 0 ? (
          <div className="text-center py-8 text-white/50 space-y-1.5">
            <p className="text-sm font-medium">No workouts logged yet</p>
            <p className="text-xs text-white/40">
              Your training timeline will appear here after your first completed set.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedHistory.slice(0, 3).map((session) => {
              const sessionDate = new Date(session.date);
              const formattedDate = sessionDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });

              return (
                <div
                  key={session.id}
                  className="bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.06] rounded-2xl p-4 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-semibold text-emerald-400">
                      {formattedDate}
                    </span>
                    <span className="text-[11px] text-white/50">
                      {session.exercises.length} {session.exercises.length === 1 ? 'lift' : 'lifts'} performed
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {session.exercises.map((exSession, i) => {
                      const matchedEx = exercises.find((e) => e.id === exSession.exerciseId);
                      const exName = matchedEx ? matchedEx.name : 'Exercise';
                      const bestWeight = Math.max(
                        exSession.performedWeight,
                        ...exSession.sets.map((s) => s.weight)
                      );
                      return (
                        <div
                          key={i}
                          className="bg-white/[0.05] border border-white/[0.05] px-3 py-1.5 rounded-xl text-xs flex items-center gap-2"
                        >
                          <span className="font-medium text-white/90">{exName}</span>
                          <span className="text-white/50 font-mono text-[11px]">
                            {exSession.sets.length}× {bestWeight}kg
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
