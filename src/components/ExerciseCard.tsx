import React, { useState } from 'react';
import { Exercise, WorkoutSession, ExerciseSession } from '../types';
import { formatSetPerformance, formatWeight, getLatestSessionForExercise } from '../utils/workoutUtils';
import { Dumbbell, History, Edit2, Trash2, ChevronDown, ChevronUp, TrendingUp, Calendar, X, MessageSquare, Sparkles, Zap, GripVertical } from 'lucide-react';
import { motion, AnimatePresence, DragControls } from 'motion/react';
import { ProgressionAnalyticsModal } from './ProgressionAnalyticsModal';

interface ExerciseCardProps {
  exercise: Exercise;
  allExercises?: Exercise[];
  history: WorkoutSession[];
  onStartLogging: (exercise: Exercise) => void;
  onEdit: (exercise: Exercise) => void;
  onDelete: (exerciseId: string) => void;
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
  onOpenAnalytics?: (exercise: Exercise) => void;
  dragControls?: DragControls;
  isDragging?: boolean;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  allExercises = [],
  history,
  onStartLogging,
  onEdit,
  onDelete,
  onDeleteLog,
  onOpenAnalytics,
  dragControls,
  isDragging = false,
}) => {
  const [showHistory, setShowHistory] = useState(false);
  const [showDetailedGraphModal, setShowDetailedGraphModal] = useState(false);
  const [selectedHistoryIndex, setSelectedHistoryIndex] = useState<number | null>(null);
  const [pendingDeleteExercise, setPendingDeleteExercise] = useState(false);
  const [pendingDeleteLogId, setPendingDeleteLogId] = useState<string | null>(null);
  const [pendingDeleteDetailLogId, setPendingDeleteDetailLogId] = useState<string | null>(null);

  // Get latest session details
  const latestSession = getLatestSessionForExercise(exercise.id, history);

  // Find partner exercise if in a superset
  const partnerExercise = (allExercises || []).find((e) => e.id === exercise.supersetWithExerciseId);

  // Calculate if latest session had varying weights
  const latestSets = latestSession?.sets || [];
  const latestWeights = latestSets.map((s) => s.weight);
  const minLatestW = latestWeights.length > 0 ? Math.min(...latestWeights) : latestSession?.performedWeight || 0;
  const maxLatestW = latestWeights.length > 0 ? Math.max(...latestWeights) : latestSession?.performedWeight || 0;
  const isLatestVarying = minLatestW !== maxLatestW;
  const latestPerformanceRepsStr = isLatestVarying
    ? latestSets.map((s) => `${formatWeight(s.weight, '')}x${s.reps}`).join(' / ')
    : `${formatSetPerformance(latestSession)} reps`;

  // Find all previous sessions for this exercise in history to plot stats
  const exerciseHistory = history
    .map((workout) => {
      const sess = workout.exercises.find((ex) => ex.exerciseId === exercise.id);
      if (!sess) return null;

      const sessionSets = sess.sets;
      const sessionWeights = sessionSets.map((s) => s.weight);
      const minSessionW = sessionWeights.length > 0 ? Math.min(...sessionWeights) : sess.performedWeight;
      const maxSessionW = sessionWeights.length > 0 ? Math.max(...sessionWeights) : sess.performedWeight;
      const isVarying = minSessionW !== maxSessionW;

      const repsFormatted = isVarying
        ? sessionSets.map((s) => `${formatWeight(s.weight, '')}x${s.reps}`).join(' / ')
        : sessionSets.map((s) => s.reps).join(' / ');

      return {
        sessionId: workout.id,
        date: new Date(workout.date),
        weight: sess.performedWeight,
        minWeight: minSessionW,
        maxWeight: maxSessionW,
        isVarying,
        repsStr: repsFormatted,
        sets: sessionSets,
        maxReps: Math.max(...sessionSets.map((s) => s.reps), 0),
        note: sess.note,
      };
    })
    .filter((h): h is NonNullable<typeof h> => h !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime()); // Chronological order

  const [timeSpan, setTimeSpan] = useState<'week' | 'month' | '6months' | 'all'>('all');

  const filteredHistory = React.useMemo(() => {
    return exerciseHistory.filter((item) => {
      if (timeSpan === 'all') return true;
      const now = new Date();
      const itemDate = new Date(item.date);
      const diffTime = now.getTime() - itemDate.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      
      if (timeSpan === 'week') return diffDays <= 7;
      if (timeSpan === 'month') return diffDays <= 30;
      if (timeSpan === '6months') return diffDays <= 180;
      return true;
    });
  }, [exerciseHistory, timeSpan]);

  const handleTimeSpanChange = (span: 'week' | 'month' | '6months' | 'all') => {
    setTimeSpan(span);
    
    // Automatically select the latest available lift in the new filtered history
    const filtered = exerciseHistory.filter((item) => {
      if (span === 'all') return true;
      const now = new Date();
      const diffTime = now.getTime() - item.date.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      
      if (span === 'week') return diffDays <= 7;
      if (span === 'month') return diffDays <= 30;
      if (span === '6months') return diffDays <= 180;
      return true;
    });

    if (filtered.length > 0) {
      const latestItem = filtered[filtered.length - 1];
      const fullIndex = exerciseHistory.findIndex((eh) => eh.date.getTime() === latestItem.date.getTime());
      setSelectedHistoryIndex(fullIndex);
    } else {
      setSelectedHistoryIndex(null);
    }
  };

  // Determine recommendation info
  const isIncremented = latestSession ? exercise.workingWeight > latestSession.performedWeight : false;
  const recommendedWeight = exercise.workingWeight;

  return (
    <div
      id={`exercise-card-${exercise.id}`}
      className={`glass-secondary rounded-3xl p-5 sm:p-6 transition-all shadow-xl space-y-4 ${
        isDragging
          ? 'border-emerald-500/60 shadow-2xl shadow-emerald-500/25 ring-2 ring-emerald-400/40 bg-zinc-900/90'
          : 'hover:border-white/20'
      }`}
    >
      {/* Header section with Exercise title and config */}
      <div className="flex justify-between items-start gap-2">
        <div className="flex items-start gap-2 sm:gap-2.5 flex-1 min-w-0">
          {dragControls && (
            <div
              role="button"
              tabIndex={0}
              aria-label={`Hold and drag to reorder ${exercise.name}`}
              onPointerDown={(e) => {
                dragControls.start(e);
              }}
              style={{ touchAction: 'none' }}
              className="mt-0.5 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center -ml-1 text-white/30 hover:text-white hover:bg-white/10 active:text-emerald-400 active:bg-emerald-500/20 rounded-xl cursor-grab active:cursor-grabbing transition-colors select-none touch-none shrink-0"
              title="Hold and drag up or down to reorder"
            >
              <GripVertical size={18} />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-white/[0.08] text-emerald-400 flex items-center justify-center border border-white/[0.08] shrink-0">
                <Dumbbell size={15} strokeWidth={2.2} />
              </span>
              <span className="truncate">{exercise.name}</span>
            </h3>
            <p className="text-xs text-white/50 font-mono mt-1">
              Goal: {exercise.numberOfSets} sets × {exercise.targetMinReps}–{exercise.targetMaxReps} reps
              <span className="mx-2 text-white/20">•</span>
              <span className={exercise.incrementSize < 0 ? "text-cyan-400 font-medium" : "text-emerald-400/90"}>
                {exercise.incrementSize > 0 ? `+${exercise.incrementSize}` : `${exercise.incrementSize}`}kg
                {exercise.incrementSize < 0 && (
                  <span className="text-[10px] text-cyan-300/70 ml-1 font-sans font-normal">(assisted)</span>
                )}
              </span>
            </p>

            {/* Superset indicator badge */}
            {exercise.isSuperset && (
              <div className="flex items-center gap-2 mt-2 flex-wrap" id={`superset-badge-${exercise.id}`}>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm">
                  <Zap size={11} className="fill-amber-400 text-amber-400" />
                  <span>{exercise.supersetTag || 'SUPERSET'}</span>
                  {partnerExercise && (
                    <span className="text-white/80 font-normal">
                      • paired with <strong className="text-white font-semibold">{partnerExercise.name}</strong> ({partnerExercise.workingWeight}kg)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          {pendingDeleteExercise ? (
            <div className="flex items-center gap-1.5 bg-red-950/40 p-1 px-2.5 rounded-xl border border-red-500/30 animate-in fade-in zoom-in-95 duration-150">
              <span className="text-[10px] font-mono font-bold text-red-300">Delete?</span>
              <button
                onClick={() => {
                  onDelete(exercise.id);
                  setPendingDeleteExercise(false);
                }}
                className="bg-red-500 hover:bg-red-600 text-white font-mono font-bold text-[9px] px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
              >
                Yes
              </button>
              <button
                onClick={() => setPendingDeleteExercise(false)}
                className="text-white/60 hover:text-white font-mono text-[9px] px-1.5 py-0.5 transition-colors cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <>
              <button
                id={`btn-edit-${exercise.id}`}
                onClick={() => onEdit(exercise)}
                className="p-2 text-white/40 hover:text-white transition-colors hover:bg-white/[0.08] rounded-xl cursor-pointer"
                title="Edit exercise"
              >
                <Edit2 size={14} />
              </button>
              <button
                id={`btn-delete-${exercise.id}`}
                onClick={() => setPendingDeleteExercise(true)}
                className="p-2 text-white/30 hover:text-red-400 transition-colors hover:bg-white/[0.08] rounded-xl cursor-pointer"
                title="Delete exercise"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Grid: Last Session vs Today Recommendation */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        {/* Last performance */}
        <div className="bg-white/[0.04] p-3.5 rounded-2xl border border-white/[0.06]">
          <span className="text-[10px] text-white/40 font-mono uppercase tracking-wider block mb-1">
            Last Session
          </span>
          {latestSession ? (
            <div>
              <div className="text-sm font-bold text-white tabular-nums">
                {isLatestVarying ? `${formatWeight(minLatestW, '')}–${formatWeight(maxLatestW)}` : formatWeight(latestSession.performedWeight)}
              </div>
              <div className="text-[11px] font-mono text-white/60 tracking-wide mt-0.5 truncate">
                {latestPerformanceRepsStr}
              </div>
            </div>
          ) : (
            <div className="text-xs text-white/40 italic py-1">No session yet</div>
          )}
        </div>

        {/* Recommended today */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between ${
            isIncremented
              ? 'bg-emerald-500/[0.08] border-emerald-500/30'
              : 'bg-white/[0.04] border-white/[0.06]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-white/40 font-mono uppercase tracking-wider block">
                Today's Target
              </span>
              {isIncremented && (
                <span className="text-[9px] bg-emerald-400 text-zinc-950 font-bold uppercase py-0.5 px-1.5 rounded-full flex items-center gap-0.5">
                  <TrendingUp size={9} /> Up
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-white flex items-baseline gap-1 mt-1">
              <span className="text-base text-emerald-400 font-extrabold font-mono tabular-nums">
                {formatWeight(recommendedWeight)}
              </span>
              {isIncremented && <span className="text-emerald-400 text-xs">↑</span>}
            </div>
          </div>
          <div className="text-[10px] text-white/40 mt-1 truncate">
            {isIncremented ? 'Max reps achieved!' : 'Match weight or push reps'}
          </div>
        </div>
      </div>

      {/* Primary Log CTA & History Toggle */}
      <div className="flex gap-2 items-center pt-1">
        <button
          id={`btn-log-${exercise.id}`}
          onClick={() => onStartLogging(exercise)}
          className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-3 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 shadow-lg shadow-emerald-500/15"
        >
          <Dumbbell size={15} strokeWidth={2.2} />
          <span>Log Workout Sets</span>
        </button>

        <button
          id={`btn-history-toggle-${exercise.id}`}
          onClick={() => setShowHistory(!showHistory)}
          className={`p-3 rounded-2xl border font-semibold text-xs flex items-center gap-1 transition-all cursor-pointer ${
            showHistory
              ? 'bg-white/15 text-white border-white/20'
              : 'bg-white/[0.06] text-white/60 border-white/10 hover:text-white hover:bg-white/10'
          }`}
        >
          <History size={16} />
          {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Sliding Inline Exercise History & Visual Progression Chart */}
      <AnimatePresence initial={false}>
        {showHistory && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-white/10 space-y-4">
              <div className="flex items-center justify-between mb-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenAnalytics) {
                      onOpenAnalytics(exercise);
                    } else {
                      setShowDetailedGraphModal(true);
                    }
                  }}
                  className="text-xs font-bold text-white/70 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <TrendingUp size={13} className="text-emerald-400" /> Progression Curve
                </button>
                <span className="text-[10px] text-white/40 font-mono">
                  {exerciseHistory.length} sessions logged
                </span>
              </div>

              {/* Simple Custom SVG Progression curve chart */}
              {exerciseHistory.length > 0 ? (
                <div
                  onClick={() => {
                    if (onOpenAnalytics) {
                      onOpenAnalytics(exercise);
                    } else {
                      setShowDetailedGraphModal(true);
                    }
                  }}
                  className="bg-black/30 hover:bg-black/20 border border-white/10 hover:border-emerald-500/40 p-3 rounded-2xl flex flex-col justify-center cursor-pointer transition-all relative group shadow-inner"
                  title="Press to expand history and notes"
                >
                  <div className="text-[9px] text-white/40 group-hover:text-emerald-400 font-mono text-right mb-1 transition-colors flex justify-end items-center gap-0.5">
                    Click to Open Detailed Graph & Notes ↗
                  </div>
                  <div className="relative w-full aspect-[3/1] select-none">
                    <svg className="w-full h-full" viewBox="0 0 300 100">
                      {/* Grid lines */}
                      <line x1="0" y1="20" x2="300" y2="20" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3" />
                      <line x1="0" y1="50" x2="300" y2="50" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3" />
                      <line x1="0" y1="80" x2="300" y2="80" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3" />

                      {/* Map coordinates */}
                      {(() => {
                        const weights = exerciseHistory.map((h) => h.weight);
                        const minW = Math.min(...weights) - 5 > 0 ? Math.min(...weights) - 5 : 0;
                        const maxW = Math.max(...weights) + 5;
                        const range = maxW - minW || 10;

                        const points = exerciseHistory.map((h, index) => {
                          const x = exerciseHistory.length > 1
                            ? (index / (exerciseHistory.length - 1)) * 280 + 10
                            : 150;
                          const ratio = (h.weight - minW) / range;
                          // Invert Y axis for SVG
                          const y = 90 - ratio * 80;
                          return { x, y, weight: h.weight, date: h.date, repsStr: h.repsStr };
                        });

                        const pathD = points.reduce(
                          (acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`),
                          ''
                        );

                        return (
                          <>
                            {/* Area Fill */}
                            {points.length > 1 && (
                              <path
                                d={`${pathD} L ${points[points.length - 1].x} 100 L ${points[0].x} 100 Z`}
                                fill="url(#emerald-gradient)"
                                opacity="0.1"
                              />
                            )}

                            {/* Chart Line */}
                            <path
                              d={pathD}
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />

                            {/* Data points */}
                            {points.map((p, i) => (
                              <g key={i}>
                                <circle
                                  cx={p.x}
                                  cy={p.y}
                                  r="4"
                                  fill="#0a0e14"
                                  stroke="#10b981"
                                  strokeWidth="2"
                                />
                                {/* Value popup */}
                                {p.y < 85 && (
                                  <text
                                    x={p.x}
                                    y={p.y - 8}
                                    textAnchor="middle"
                                    className="text-[9px] font-bold font-mono fill-white/80"
                                  >
                                    {p.weight}kg
                                  </text>
                                )}
                              </g>
                            ))}

                            {/* Gradient definition */}
                            <defs>
                              <linearGradient id="emerald-gradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-white/40 mt-1.5 px-2 bg-white/[0.04] p-1 rounded-lg">
                    <span>{exerciseHistory[0].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                    <span>Progression Curve (Weight Lifted)</span>
                    <span>{exerciseHistory[exerciseHistory.length - 1].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 bg-white/[0.03] rounded-2xl border border-white/[0.06]">
                  <p className="text-xs text-white/50 font-medium">Add performance stats by logging a session.</p>
                </div>
              )}

              {/* History chronological list */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-white/70 block mb-1">Workout Logs</span>
                {exerciseHistory.length > 0 ? (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 font-sans">
                    {exerciseHistory
                      .slice()
                      .reverse()
                      .map((log, index) => (
                        <div
                          key={index}
                          className="flex justify-between items-center bg-white/[0.04] border border-white/[0.07] p-2.5 rounded-xl"
                        >
                          <div className="flex items-center gap-2">
                            <Calendar size={12} className="text-white/40" />
                            <span className="text-[11px] text-white/60 font-mono">
                              {log.date.toLocaleDateString(undefined, {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-bold text-white bg-white/10 px-2 py-0.5 rounded-md font-mono border border-white/10">
                              {log.isVarying ? `${formatWeight(log.minWeight, '')}–${formatWeight(log.maxWeight)}` : formatWeight(log.weight)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-mono text-emerald-400 font-semibold">
                                {log.isVarying ? log.repsStr : `${log.repsStr} reps`}
                              </span>
                              {pendingDeleteLogId === log.sessionId ? (
                                <div className="flex items-center gap-1 bg-red-950/60 px-1.5 py-0.5 rounded border border-red-500/25 animate-in fade-in zoom-in-95 duration-150">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteLog?.(exercise.id, log.sessionId);
                                      setPendingDeleteLogId(null);
                                    }}
                                    className="bg-red-500 hover:bg-red-600 text-white font-mono font-bold text-[8px] px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                                  >
                                    Del
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPendingDeleteLogId(null);
                                    }}
                                    className="text-white/60 hover:text-white font-mono font-bold text-[8px] px-1.5 py-0.5 transition-colors cursor-pointer"
                                  >
                                    X
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPendingDeleteLogId(log.sessionId);
                                  }}
                                  className="text-white/30 hover:text-red-400 p-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                                  title="Delete log"
                                >
                                  <Trash2 size={12} strokeWidth={2.2} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-600 italic">No previous logs for this exercise.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detailed Progression Graph & Chronic Lift Logs Modal Fallback */}
      {showDetailedGraphModal && (
        <ProgressionAnalyticsModal
          isOpen={showDetailedGraphModal}
          onClose={() => setShowDetailedGraphModal(false)}
          exercise={exercise}
          history={history}
          onDeleteLog={onDeleteLog}
        />
      )}
    </div>
  );
};
