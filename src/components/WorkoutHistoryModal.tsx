import React, { useState } from 'react';
import { Exercise, WorkoutSession, WorkoutGroup } from '../types';
import { formatWeight, getWorkoutTimingInfo, formatClockTime } from '../utils/workoutUtils';
import {
  X,
  History,
  Calendar,
  Layers,
  Dumbbell,
  Clock,
  ArrowRight,
  Sparkles,
  ChevronDown,
  MessageSquare,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WorkoutHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: WorkoutSession[];
  exercises: Exercise[];
  groups: WorkoutGroup[];
  onSelectSplit?: (groupId: string) => void;
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
}

export const WorkoutHistoryModal: React.FC<WorkoutHistoryModalProps> = ({
  isOpen,
  onClose,
  history,
  exercises,
  groups,
  onSelectSplit,
}) => {
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  // Tracks which split session IDs are currently expanded to reveal exercises
  // Default is EMPTY: no individual exercises are shown until a split is clicked
  const [expandedSessionIds, setExpandedSessionIds] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  // Sort history chronologically descending (newest first)
  const sortedSessions = [...history].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Helper to resolve exercise name
  const getExerciseName = (exId: string): string => {
    const ex = exercises.find((e) => e.id === exId);
    return ex ? ex.name : exId;
  };

  // Helper to identify which split(s) a session belonged to
  const getSplitsForSession = (session: WorkoutSession): WorkoutGroup[] => {
    const sessionExerciseIds = session.exercises.map((e) => e.exerciseId);
    return groups.filter((g) =>
      g.exerciseIds.some((id) => sessionExerciseIds.includes(id))
    );
  };

  // Helper to derive a clean display name for the split
  const getSplitDisplayName = (session: WorkoutSession): string => {
    const sessionSplits = getSplitsForSession(session);
    if (sessionSplits.length === 0) return 'Custom Split';
    return sessionSplits.map((s) => s.name).join(' & ');
  };

  // Calculate session volume and set counts
  const getSessionStats = (session: WorkoutSession) => {
    let totalSets = 0;
    let totalReps = 0;
    let totalVolume = 0;

    session.exercises.forEach((ex) => {
      ex.sets.forEach((set) => {
        totalSets += 1;
        totalReps += set.reps;
        totalVolume += set.reps * set.weight;
      });
    });

    return {
      totalSets,
      totalReps,
      totalVolume: Math.round(totalVolume),
      exerciseCount: session.exercises.length,
    };
  };

  // Filtered list of sessions by split
  const filteredSessions = sortedSessions.filter((session) => {
    if (selectedGroupFilter === 'all') return true;
    const sessionSplits = getSplitsForSession(session);
    return sessionSplits.some((g) => g.id === selectedGroupFilter);
  });

  // Relative time formatter
  const getRelativeTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffDays === 0) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffDays === 1) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffDays < 7) {
      return `${diffDays} days ago`;
    }
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  // Toggle exercise visibility for a specific split session
  const toggleSplitExercises = (sessionId: string) => {
    setExpandedSessionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) {
        next.delete(sessionId);
      } else {
        next.add(sessionId);
      }
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="split-history-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="glass-primary rounded-3xl p-5 sm:p-7 shadow-2xl border border-white/20 max-w-2xl w-full max-h-[90vh] flex flex-col gap-4 overflow-hidden text-left relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 shrink-0 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Layers size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h2 id="split-history-title" className="text-lg sm:text-xl font-bold text-white tracking-tight leading-tight flex items-center gap-2">
                <span>Split History</span>
              </h2>
              <p className="text-xs text-white/50 mt-0.5">
                Review your split workouts. Click on any split to see the exercises you performed.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Split Filter Tabs */}
        {sortedSessions.length > 0 && groups.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0 [scrollbar-width:none]">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/40 mr-1 shrink-0">
              Filter:
            </span>
            <button
              onClick={() => setSelectedGroupFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                selectedGroupFilter === 'all'
                  ? 'bg-white/20 text-white border border-white/25 shadow-sm'
                  : 'text-white/50 hover:text-white bg-white/[0.04] border border-transparent'
              }`}
            >
              All Splits ({sortedSessions.length})
            </button>
            {groups.map((g) => {
              // Count how many sessions belong to this split
              const count = sortedSessions.filter((s) =>
                getSplitsForSession(s).some((sg) => sg.id === g.id)
              ).length;

              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGroupFilter(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    selectedGroupFilter === g.id
                      ? 'bg-emerald-500 text-zinc-950 font-bold shadow-md shadow-emerald-500/20'
                      : 'text-white/50 hover:text-white bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <span>{g.name}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    selectedGroupFilter === g.id ? 'bg-zinc-950/20 text-zinc-950' : 'bg-white/10 text-white/60'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Modal Body: Scrollable list of Splits (NO exercises initially shown) */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[5px]">
          {filteredSessions.length > 0 ? (
            filteredSessions.map((session, index) => {
              const sessionSplits = getSplitsForSession(session);
              const splitDisplayName = getSplitDisplayName(session);
              const stats = getSessionStats(session);
              const timing = getWorkoutTimingInfo(session);
              const isLatest = index === 0 && selectedGroupFilter === 'all';
              const isExpanded = expandedSessionIds.has(session.id || String(index));
              const sessionKey = session.id || String(index);

              return (
                <div
                  key={sessionKey}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isExpanded
                      ? 'bg-white/[0.07] border-emerald-500/40 shadow-xl'
                      : isLatest
                      ? 'bg-white/[0.05] hover:bg-white/[0.08] border-emerald-500/25 hover:border-emerald-400/40'
                      : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  {/* Clickable Split Header Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSplitExercises(sessionKey)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleSplitExercises(sessionKey);
                      }
                    }}
                    className="p-4 sm:p-4.5 cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                    title={isExpanded ? 'Click to hide exercises' : 'Click on split to view exercises'}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="space-y-2 flex-1 min-w-[200px]">
                        {/* Split Badges & Status */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {isLatest && (
                            <span className="bg-emerald-500 text-zinc-950 font-bold text-[10px] font-mono uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                              <Sparkles size={10} />
                              Last Workout Split
                            </span>
                          )}
                          <span className="text-xs font-mono text-white/50 flex items-center gap-1">
                            <Calendar size={11} className="text-emerald-400/80" />
                            {getRelativeTime(session.date)}
                          </span>
                        </div>

                        {/* Split Name */}
                        <div className="flex items-center gap-2">
                          <Layers size={16} className="text-emerald-400 shrink-0" />
                          <h3 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug">
                            {splitDisplayName}
                          </h3>
                        </div>

                        {/* Split Summary Stats */}
                        <div className="flex items-center gap-3 text-xs font-mono text-white/60 pt-0.5 flex-wrap">
                          <span className="text-white/80 font-semibold">
                            {stats.exerciseCount} {stats.exerciseCount === 1 ? 'exercise' : 'exercises'}
                          </span>
                          <span>•</span>
                          <span>{stats.totalSets} sets</span>
                          <span>•</span>
                          <span>{stats.totalVolume} kg volume</span>
                        </div>

                        {/* Time of First Workout, Time of Last Workout & Workout Length */}
                        <div className="pt-0.5 flex items-center gap-2 flex-wrap">
                          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-xl text-[11px] font-mono text-emerald-300">
                            <Clock size={12} className="text-emerald-400 shrink-0" />
                            <span className="text-white/60">First: <strong className="text-white font-semibold">{timing.firstWorkoutTime}</strong></span>
                            <span className="text-emerald-500/40">→</span>
                            <span className="text-white/60">Last: <strong className="text-white font-semibold">{timing.lastWorkoutTime}</strong></span>
                            <span className="text-emerald-500/40">•</span>
                            <span className="text-white/60">Length: <strong className="text-emerald-300 font-bold">{timing.durationDisplay}</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* Click affordance: Expand/Collapse indicator */}
                      <div className="flex items-center gap-2 self-center shrink-0">
                        <span
                          className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-xl transition-colors flex items-center gap-1.5 border ${
                            isExpanded
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-white/[0.06] text-white/70 border-white/10 group-hover:text-white'
                          }`}
                        >
                          <span>{isExpanded ? 'Hide exercises' : 'Click to view exercises'}</span>
                          <ChevronDown
                            size={14}
                            className={`transition-transform duration-200 text-emerald-400 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ========================================================================= */}
                  {/* EXERCISES SECTION: ONLY SHOWN AFTER CLICKING ON THIS SPLIT                */}
                  {/* ========================================================================= */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden border-t border-white/10 bg-black/20"
                      >
                        <div className="p-4 sm:p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-1.5">
                              <Dumbbell size={12} />
                              <span>Exercises Performed in this Split:</span>
                            </span>

                            {/* Quick shortcut to open/train this split */}
                            {sessionSplits.length > 0 && onSelectSplit && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectSplit(sessionSplits[0].id);
                                  onClose();
                                }}
                                className="text-[10px] font-bold font-mono text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/25 px-2.5 py-1 rounded-lg border border-emerald-500/25 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                                title="Open this split in workout view"
                              >
                                <span>Switch to Split</span>
                                <ArrowRight size={10} />
                              </button>
                            )}
                          </div>

                          {/* Individual Exercise breakdown */}
                          <div className="space-y-2.5">
                            {session.exercises.map((exSession, exIdx) => {
                              const exName = getExerciseName(exSession.exerciseId);

                              return (
                                <div
                                  key={exIdx}
                                  className="bg-white/[0.04] hover:bg-white/[0.06] p-3 rounded-xl border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all"
                                >
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                                        <Dumbbell size={13} className="text-emerald-400" />
                                        {exName}
                                      </span>
                                      <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-md border border-emerald-500/20">
                                        {formatWeight(exSession.performedWeight)}
                                      </span>
                                      {exSession.completedAt && (
                                        <span className="text-[10px] text-white/50 font-mono flex items-center gap-1 bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                                          <Clock size={10} className="text-emerald-400/80" />
                                          {formatClockTime(exSession.completedAt)}
                                        </span>
                                      )}
                                    </div>
                                    {exSession.note && (
                                      <p className="text-[11px] text-white/50 italic mt-1 flex items-center gap-1">
                                        <MessageSquare size={10} />
                                        "{exSession.note}"
                                      </p>
                                    )}
                                  </div>

                                  {/* Set breakdown pills */}
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {exSession.sets.map((set, setIdx) => (
                                      <span
                                        key={setIdx}
                                        className="text-[10px] font-mono bg-white/[0.08] border border-white/10 text-white/80 px-2 py-1 rounded-lg tabular-nums"
                                      >
                                        S{setIdx + 1}: <strong className="text-white">{set.reps}</strong>r @ {set.weight}kg
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 glass-secondary rounded-2xl p-6 border border-white/10 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.06] flex items-center justify-center mx-auto text-white/40">
                <History size={22} />
              </div>
              <h3 className="text-sm font-bold text-white">No split history found</h3>
              <p className="text-xs text-white/50 max-w-sm mx-auto">
                {selectedGroupFilter === 'all'
                  ? 'Once you finish and save sets for any exercise, your split workout history will appear here.'
                  : 'No sessions have been recorded for this specific split routine yet.'}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-2 border-t border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-xl border border-white/15 cursor-pointer transition-all active:scale-95"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
