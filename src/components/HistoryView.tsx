import React, { useState } from 'react';
import { Exercise, WorkoutSession } from '../types';
import { formatWeight } from '../utils/workoutUtils';
import { Calendar, Trash2, Dumbbell, ChevronDown, ChevronUp, MessageSquare, Clock } from 'lucide-react';

interface HistoryViewProps {
  history: WorkoutSession[];
  exercises: Exercise[];
  onDeleteExerciseLog: (exerciseId: string, sessionId: string) => void;
  onNavigateToWorkout: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  exercises,
  onDeleteExerciseLog,
  onNavigateToWorkout,
}) => {
  const [expandedSessions, setExpandedSessions] = useState<Record<string, boolean>>({});
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const toggleExpand = (sessionId: string) => {
    setExpandedSessions((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400 font-mono block">
            Archive & Timeline
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
            Workout History
          </h1>
        </div>

        <div className="text-xs font-mono text-white/50 bg-white/[0.06] backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/[0.08] self-start sm:self-auto">
          {history.length} {history.length === 1 ? 'session' : 'sessions'} recorded
        </div>
      </div>

      {sortedHistory.length === 0 ? (
        <div className="glass-secondary rounded-3xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.06] text-white/40 flex items-center justify-center mx-auto border border-white/[0.08]">
            <Calendar size={22} />
          </div>
          <h3 className="text-base font-semibold text-white">No workout history</h3>
          <p className="text-xs text-white/50 max-w-xs mx-auto">
            Your recorded workouts and set details will be chronologically saved here.
          </p>
          <div className="pt-2">
            <button
              onClick={onNavigateToWorkout}
              className="glass-interactive text-white font-semibold py-2 px-4 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Dumbbell size={14} className="text-emerald-400" />
              Start First Workout
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedHistory.map((session) => {
            const dateObj = new Date(session.date);
            const dateTitle = dateObj.toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const timeStr = dateObj.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            });

            const isExpanded = expandedSessions[session.id] !== false; // Default expanded

            // Calculate total volume for session
            let sessionVolume = 0;
            session.exercises.forEach((exSess) => {
              exSess.sets.forEach((s) => {
                sessionVolume += s.weight * s.reps;
              });
            });

            return (
              <div
                key={session.id}
                className="glass-secondary rounded-3xl p-5 space-y-3 transition-all"
              >
                {/* Session Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-emerald-400 border border-white/[0.08]">
                      <Clock size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">
                        {dateTitle}
                      </h3>
                      <span className="text-[11px] text-white/50 font-mono">
                        {timeStr} • {sessionVolume > 0 ? `${Math.round(sessionVolume)}kg volume` : 'Recorded'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleExpand(session.id)}
                    className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>

                {/* Session Exercises Body */}
                {isExpanded && (
                  <div className="pt-2 border-t border-white/[0.06] space-y-3">
                    {session.exercises.map((exSession) => {
                      const matchedEx = exercises.find((e) => e.id === exSession.exerciseId);
                      const exName = matchedEx ? matchedEx.name : 'Custom Exercise';
                      const deleteKey = `${exSession.exerciseId}-${session.id}`;

                      return (
                        <div
                          key={exSession.exerciseId}
                          className="bg-white/[0.03] hover:bg-white/[0.05] rounded-2xl p-3.5 border border-white/[0.05] flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-white/90">
                              {exName}
                            </span>

                            {pendingDeleteId === deleteKey ? (
                              <div className="flex items-center gap-1.5 bg-red-950/40 p-1 px-2 rounded-lg border border-red-500/30">
                                <span className="text-[10px] font-mono text-red-300">Remove?</span>
                                <button
                                  onClick={() => {
                                    onDeleteExerciseLog(exSession.exerciseId, session.id);
                                    setPendingDeleteId(null);
                                  }}
                                  className="text-[10px] font-bold text-white bg-red-500 px-2 py-0.5 rounded cursor-pointer"
                                >
                                  Yes
                                </button>
                                <button
                                  onClick={() => setPendingDeleteId(null)}
                                  className="text-[10px] text-white/60 hover:text-white px-1 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setPendingDeleteId(deleteKey)}
                                className="text-white/30 hover:text-red-400 p-1 rounded-md transition-colors cursor-pointer"
                                title="Delete this logged exercise"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>

                          {/* Sets details list */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {exSession.sets.map((set, setIdx) => (
                              <div
                                key={setIdx}
                                className="bg-white/[0.05] border border-white/[0.06] px-2.5 py-1 rounded-lg text-xs font-mono"
                              >
                                <span className="text-white/40 text-[10px] mr-1">#{setIdx + 1}</span>
                                <span className="text-white font-bold">{set.weight}kg</span>
                                <span className="text-white/50 ml-1">× {set.reps}</span>
                              </div>
                            ))}
                          </div>

                          {/* Notes */}
                          {exSession.note && (
                            <div className="flex items-start gap-1.5 text-xs text-white/60 bg-black/20 p-2 rounded-xl border border-white/5 mt-1">
                              <MessageSquare size={12} className="text-emerald-400 shrink-0 mt-0.5" />
                              <span className="italic">{exSession.note}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
