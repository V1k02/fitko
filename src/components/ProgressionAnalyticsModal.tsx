import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Exercise, WorkoutSession } from '../types';
import { formatWeight } from '../utils/workoutUtils';
import {
  TrendingUp,
  Calendar,
  X,
  MessageSquare,
  Trash2,
  Dumbbell,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ProgressionAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: Exercise;
  history: WorkoutSession[];
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
}

export const ProgressionAnalyticsModal: React.FC<ProgressionAnalyticsModalProps> = ({
  isOpen,
  onClose,
  exercise,
  history,
  onDeleteLog,
}) => {
  const [timeSpan, setTimeSpan] = useState<'week' | 'month' | '6months' | 'all'>('all');
  const [selectedHistoryIndex, setSelectedHistoryIndex] = useState<number | null>(null);
  const [pendingDeleteDetailLogId, setPendingDeleteDetailLogId] = useState<string | null>(null);

  // Lock body scroll while modal is active
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Find all previous sessions for this exercise in history to plot stats
  const exerciseHistory = useMemo(() => {
    return history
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
  }, [history, exercise.id]);

  // Filter history based on selected timeframe
  const filteredHistory = useMemo(() => {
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

  // Set latest session selected initially or when exercise changes
  useEffect(() => {
    if (exerciseHistory.length > 0) {
      setSelectedHistoryIndex(exerciseHistory.length - 1);
    } else {
      setSelectedHistoryIndex(null);
    }
  }, [exerciseHistory]);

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

  if (!isOpen) return null;

  const modalContent = (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="progression-analytics-title"
        className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="glass-primary border border-white/15 w-full max-w-2xl rounded-3xl p-5 sm:p-6 flex flex-col max-h-[90vh] shadow-2xl relative overflow-hidden bg-zinc-950/80 backdrop-blur-xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Close Button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 bg-white/10 border border-white/15 hover:bg-white/20 p-2.5 rounded-full text-white/60 hover:text-white transition-colors cursor-pointer z-10"
            title="Close modal"
          >
            <X size={18} />
          </button>

          {/* Title & Stats Indicator - Stays Fixed at Top */}
          <div className="mb-4 flex items-start gap-3.5 shrink-0 pr-10">
            <div className="p-3 bg-white/[0.08] text-emerald-400 border border-white/10 rounded-2xl">
              <TrendingUp size={22} />
            </div>
            <div>
              <h4 id="progression-analytics-title" className="text-xl font-bold text-white leading-tight">
                Progression Analytics
              </h4>
              <p className="text-xs text-white/50 font-mono mt-1">
                {exercise.name} • {exerciseHistory.length} total sessions
              </p>
            </div>
          </div>

          {/* Segmented Timeframe Selector Control */}
          <div className="mb-4 shrink-0 bg-black/40 border border-white/10 p-1 rounded-2xl flex gap-1">
            {(['week', 'month', '6months', 'all'] as const).map((span) => {
              const label = {
                week: '1 Week',
                month: '1 Month',
                '6months': '6 Months',
                all: 'All Time',
              }[span];
              const active = timeSpan === span;
              return (
                <button
                  key={span}
                  onClick={() => handleTimeSpanChange(span)}
                  className={`flex-1 text-center py-2 px-1 sm:px-1.5 rounded-xl text-[10px] sm:text-xs font-mono font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-white/15 text-white border border-white/20 shadow-sm font-bold'
                      : 'text-white/50 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Scrollable Container for Modal Body Content */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 select-text min-h-0 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[5px]">
            {/* SVG Chart Container */}
            <div className="bg-white/[0.03] border border-white/[0.08] p-4 rounded-2xl">
              {filteredHistory.length > 0 ? (
                <>
                  <div className="relative w-full aspect-[10/3]">
                    <svg className="w-full h-full" viewBox="0 0 500 150">
                      {/* SVG Filters & Definitions */}
                      <defs>
                        <linearGradient id="progression-emerald-gradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* Grid lines */}
                      <line x1="0" y1="30" x2="500" y2="30" stroke="#1f2937" strokeWidth="0.5" strokeDasharray="3" />
                      <line x1="0" y1="75" x2="500" y2="75" stroke="#1f2937" strokeWidth="0.5" strokeDasharray="3" />
                      <line x1="0" y1="120" x2="500" y2="120" stroke="#1f2937" strokeWidth="0.5" strokeDasharray="3" />

                      {/* Calculate Points */}
                      {(() => {
                        const weights = filteredHistory.map((h) => h.weight);
                        const minW = Math.min(...weights) - 5 > 0 ? Math.min(...weights) - 5 : 0;
                        const maxW = Math.max(...weights) + 5;
                        const range = maxW - minW || 10;

                        const points = filteredHistory.map((h, idx) => {
                          const x = filteredHistory.length > 1
                            ? (idx / (filteredHistory.length - 1)) * 460 + 20
                            : 250;
                          const ratio = (h.weight - minW) / range;
                          const y = 135 - ratio * 110;
                          const fullIndex = exerciseHistory.findIndex((eh) => eh.date.getTime() === h.date.getTime());
                          return { x, y, weight: h.weight, date: h.date, note: h.note, index: fullIndex };
                        });

                        const pathD = points.reduce(
                          (acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`),
                          ''
                        );

                        return (
                          <>
                            {/* Rich Area Gradient Fill */}
                            {points.length > 1 && (
                              <path
                                d={`${pathD} L ${points[points.length - 1].x} 150 L ${points[0].x} 150 Z`}
                                fill="url(#progression-emerald-gradient)"
                              />
                            )}

                            {/* Line */}
                            <path
                              d={pathD}
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />

                            {/* Interactive Clickable Circles */}
                            {points.map((p, i) => {
                              const isSelected = selectedHistoryIndex === p.index;
                              return (
                                <g
                                  key={i}
                                  className="cursor-pointer group"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedHistoryIndex(p.index);
                                  }}
                                >
                                  {/* Larger touch hotspot */}
                                  <circle
                                    cx={p.x}
                                    cy={p.y}
                                    r="24"
                                    fill="transparent"
                                    pointerEvents="all"
                                  />
                                  <circle
                                    cx={p.x}
                                    cy={p.y}
                                    r={isSelected ? '7' : '5'}
                                    fill={isSelected ? '#10b981' : '#09090b'}
                                    stroke={isSelected ? '#ffffff' : '#10b981'}
                                    strokeWidth="2.5"
                                    className="transition-all duration-150 group-hover:scale-125"
                                  />
                                  {isSelected && (
                                    <text
                                      x={p.x}
                                      y={p.y - 12}
                                      textAnchor="middle"
                                      className="text-[10px] font-black font-mono fill-emerald-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
                                    >
                                      {formatWeight(p.weight)}
                                    </text>
                                  )}
                                </g>
                              );
                            })}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-white/40 mt-2 px-1">
                    <span>
                      {filteredHistory[0].date.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span>
                      {filteredHistory[filteredHistory.length - 1].date.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <Calendar size={32} className="text-white/20 mb-3" />
                  <p className="text-sm font-bold text-white/70 font-sans">No workout sessions logged</p>
                  <p className="text-xs text-white/40 font-mono mt-1">
                    in the selected timeframe ({
                      timeSpan === 'week' ? 'last 7 days' :
                      timeSpan === 'month' ? 'last 30 days' :
                      timeSpan === '6months' ? 'last 180 days' : ''
                    })
                  </p>
                </div>
              )}
            </div>

            {/* Highlight Panel for selected lift */}
            {selectedHistoryIndex !== null && exerciseHistory[selectedHistoryIndex] ? (
              (() => {
                const selectedLift = exerciseHistory[selectedHistoryIndex];
                return (
                  <motion.div
                    key={selectedHistoryIndex}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-black/40 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 shrink-0"
                  >
                    <div className="flex justify-between items-start flex-wrap gap-2 border-b border-white/10 pb-2.5">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-white/80">
                          <Calendar size={14} className="text-emerald-400" />
                          <span className="text-xs font-mono font-bold">
                            {selectedLift.date.toLocaleDateString(undefined, {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono text-white/50">Weight Lifted:</span>
                          <span className="text-xs font-bold font-mono text-emerald-400">
                            {selectedLift.isVarying
                              ? `${formatWeight(selectedLift.minWeight, '')}–${formatWeight(selectedLift.maxWeight)}`
                              : formatWeight(selectedLift.weight)}
                          </span>
                        </div>
                      </div>

                      {pendingDeleteDetailLogId === selectedLift.sessionId ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-150">
                          <button
                            onClick={() => {
                              onDeleteLog?.(exercise.id, selectedLift.sessionId);
                              setSelectedHistoryIndex(null);
                              setPendingDeleteDetailLogId(null);
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white font-mono font-bold text-[10px] px-3 py-1.5 rounded-xl shadow-sm transition-colors cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            onClick={() => setPendingDeleteDetailLogId(null)}
                            className="bg-white/10 hover:bg-white/15 text-white/70 hover:text-white font-mono font-bold text-[10px] px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setPendingDeleteDetailLogId(selectedLift.sessionId);
                          }}
                          className="bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold px-2.5 py-1.5 rounded-xl border border-red-500/25 flex items-center gap-1 cursor-pointer transition text-[10px] uppercase font-mono"
                          title="Delete this entry"
                        >
                          <Trash2 size={11} /> Delete Log
                        </button>
                      )}
                    </div>

                    {/* Sets & Reps Details */}
                    <div className="flex items-center gap-2 overflow-x-auto py-1">
                      <span className="text-[10px] text-white/40 font-mono uppercase tracking-wider block shrink-0">
                        Sets Recap:
                      </span>
                      <div className="flex gap-1.5 overflow-x-auto">
                        {selectedLift.sets.map((set, setIdx) => (
                          <span
                            key={setIdx}
                            className="text-[11px] font-mono font-bold bg-black/60 border border-white/10 px-2.5 py-1 rounded-lg text-white/80 whitespace-nowrap"
                          >
                            Set {setIdx + 1}: <span className="text-emerald-400">{set.reps} reps</span> @{' '}
                            {formatWeight(set.weight)}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Personal Notes */}
                    <div className="border-t border-white/10 pt-3">
                      <span className="text-[10px] text-white/40 font-mono uppercase tracking-wider block mb-1">
                        Personal Notes
                      </span>
                      {selectedLift.note ? (
                        <div className="bg-emerald-500/5 text-emerald-300 border border-emerald-500/10 italic text-xs p-3 rounded-lg flex gap-2 items-start shadow-inner">
                          <MessageSquare size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <p className="leading-relaxed whitespace-pre-wrap">{selectedLift.note}</p>
                        </div>
                      ) : (
                        <div className="text-xs text-white/40 italic flex gap-1.5 items-center p-1 font-mono">
                          <span className="text-white/20">●</span> No notes recorded for this workout session.
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })()
            ) : null}

            {/* Chronological history list */}
            <div className="flex flex-col pt-1">
              <span className="text-xs font-bold font-mono tracking-widest uppercase text-white/40 block mb-3 px-1">
                Chronological History Log
              </span>
              {filteredHistory.length > 0 ? (
                <div className="space-y-2">
                  {filteredHistory
                    .slice()
                    .reverse()
                    .map((log, index) => {
                      const actualIndex = exerciseHistory.findIndex((eh) => eh.date.getTime() === log.date.getTime());
                      const isSelected = selectedHistoryIndex === actualIndex;
                      return (
                        <div
                          key={index}
                          onClick={() => setSelectedHistoryIndex(actualIndex)}
                          className={`flex flex-col gap-2 p-3 rounded-2xl cursor-pointer border transition-all ${
                            isSelected
                              ? 'bg-black/50 border-emerald-500/50 shadow-md shadow-emerald-500/5'
                              : 'bg-black/20 border-white/5 hover:bg-black/35 hover:border-white/15'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <Calendar size={13} className={isSelected ? 'text-emerald-400' : 'text-white/40'} />
                              <span className={`text-[11px] font-mono ${isSelected ? 'text-white' : 'text-white/60'}`}>
                                {log.date.toLocaleDateString(undefined, {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {log.note && (
                                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold flex items-center gap-0.5">
                                  <MessageSquare size={8} /> Note
                                </span>
                              )}
                              <span className="text-xs font-bold text-white bg-black/40 px-2.5 py-0.5 rounded-lg font-mono border border-white/10">
                                {log.isVarying
                                  ? `${formatWeight(log.minWeight, '')}–${formatWeight(log.maxWeight)}`
                                  : formatWeight(log.weight)}
                              </span>
                              <span className="text-xs font-mono text-emerald-400 font-semibold w-16 text-right">
                                {log.isVarying ? log.repsStr : `${log.repsStr} reps`}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-center py-6 bg-black/20 rounded-2xl border border-white/5">
                  <p className="text-xs font-mono text-white/40">No logs for this timeframe.</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
