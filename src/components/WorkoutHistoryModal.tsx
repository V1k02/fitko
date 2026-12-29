import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Exercise, WorkoutSession, WorkoutGroup } from '../types';
import { getWorkoutTimingInfo } from '../utils/workoutUtils';
import { withAlternatives } from '../utils/alternatives';
import { daysAgo, plural } from '../utils/display';
import { SessionLifts } from './SessionLifts';
import { TrainingCalendar } from './TrainingCalendar';
import { Button, Segmented } from './ui/controls';
import { Sheet } from './ui/Sheet';

export type HistoryView = 'calendar' | 'list';

interface WorkoutHistoryModalProps {
  onClose: () => void;
  history: WorkoutSession[];
  exercises: Exercise[];
  groups: WorkoutGroup[];
  onSelectSplit?: (groupId: string) => void;
  initialView?: HistoryView;
  /** Day to show first in the calendar */
  initialDay?: Date;
}

export const WorkoutHistoryModal: React.FC<WorkoutHistoryModalProps> = ({
  onClose,
  history,
  exercises,
  groups,
  onSelectSplit,
  initialView = 'calendar',
  initialDay,
}) => {
  const [view, setView] = useState<HistoryView>(initialView);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  // Tracks which split session IDs are currently expanded to reveal exercises
  // Default is EMPTY: no individual exercises are shown until a split is clicked
  const [expandedSessionIds, setExpandedSessionIds] = useState<Set<string>>(new Set());

  // Sort history chronologically descending (newest first)
  const sortedSessions = [...history].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const splitsWithAlternatives = withAlternatives(groups, exercises);

  // Helper to identify which split(s) a session belonged to
  const getSplitsForSession = (session: WorkoutSession): WorkoutGroup[] => {
    const sessionExerciseIds = session.exercises.map((e) => e.exerciseId);
    return splitsWithAlternatives.filter((g) =>
      g.exerciseIds.some((id) => sessionExerciseIds.includes(id))
    );
  };

  // Helper to derive a clean display name for the split
  const getSplitDisplayName = (session: WorkoutSession): string => {
    const sessionSplits = getSplitsForSession(session);
    if (sessionSplits.length === 0) return 'Mixed session';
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
    const diffDays = daysAgo(date);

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

  const filters = [
    { id: 'all', name: 'All', count: sortedSessions.length },
    ...groups.map((g) => ({
      id: g.id,
      name: g.name,
      count: sortedSessions.filter((s) => getSplitsForSession(s).some((sg) => sg.id === g.id)).length,
    })),
  ];

  return (
    <Sheet title="History" subtitle={`${plural(history.length, 'session')} logged`} onClose={onClose} size="lg" tall>
      <Segmented
        label="History view"
        value={view}
        onChange={(v) => setView(v as HistoryView)}
        options={[
          { value: 'calendar', label: 'Calendar' },
          { value: 'list', label: 'All sessions' },
        ]}
        className="mb-5 flex!"
      />

      {view === 'calendar' ? (
        <TrainingCalendar
          history={history}
          exercises={exercises}
          getSessionName={getSplitDisplayName}
          initialDay={initialDay}
        />
      ) : (
        <>
          {sortedSessions.length > 0 && groups.length > 0 && (
            <div className="no-scrollbar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6" role="group" aria-label="Filter by split">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={selectedGroupFilter === f.id}
                  onClick={() => setSelectedGroupFilter(f.id)}
                  className={`min-h-10 shrink-0 rounded-control px-3.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                    selectedGroupFilter === f.id ? 'bg-ivory text-ink' : 'bg-raised text-muted hover:text-ivory'
                  }`}
                >
                  {f.name} <span className="ml-1 font-medium opacity-75">{f.count}</span>
                </button>
              ))}
            </div>
          )}

          {filteredSessions.length > 0 ? (
            <ul className="divide-y divide-line">
              {filteredSessions.map((session, index) => {
                const sessionKey = session.id || String(index);
                const sessionSplits = getSplitsForSession(session);
                const stats = getSessionStats(session);
                const timing = getWorkoutTimingInfo(session);
                const isExpanded = expandedSessionIds.has(sessionKey);

                return (
                  <li key={sessionKey}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleSplitExercises(sessionKey)}
                      className="flex w-full items-start justify-between gap-4 py-4 text-left"
                    >
                      <span className="min-w-0">
                        <span className="block text-lg font-bold leading-tight break-words">{getSplitDisplayName(session)}</span>
                        <span className="mt-1 block text-sm text-muted">{getRelativeTime(session.date)}</span>
                        <span className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
                          <span>{plural(stats.exerciseCount, 'lift')}</span>
                          <span>{plural(stats.totalSets, 'set')}</span>
                          <span>{stats.totalVolume.toLocaleString()} kg total</span>
                          <span>{timing.durationDisplay}</span>
                        </span>
                      </span>
                      <ChevronDown
                        size={20}
                        aria-hidden="true"
                        className={`mt-1 shrink-0 text-muted transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mb-4 rounded-2xl bg-ground px-4 pt-1 pb-4">
                            <SessionLifts session={session} exercises={exercises} />
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                              <p className="text-sm text-muted">
                                {timing.firstWorkoutTime === timing.lastWorkoutTime
                                  ? `Finished at ${timing.lastWorkoutTime}`
                                  : `First lift ${timing.firstWorkoutTime}, last ${timing.lastWorkoutTime}`}
                              </p>
                              {sessionSplits.length > 0 && onSelectSplit && (
                                <Button size="sm" onClick={() => onSelectSplit(sessionSplits[0].id)}>
                                  Open {sessionSplits[0].name}
                                </Button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-8 text-[0.9375rem] text-muted">
              {selectedGroupFilter === 'all'
                ? 'Nothing logged yet. Finish a lift and the session appears here.'
                : 'No sessions for this split yet.'}
            </p>
          )}
        </>
      )}
    </Sheet>
  );
};
