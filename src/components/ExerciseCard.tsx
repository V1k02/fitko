import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, DragControls } from 'motion/react';
import { ArrowUp, Check, ChevronDown, GripVertical, Link2, Pencil, Trash2 } from 'lucide-react';
import { Exercise, WorkoutSession } from '../types';
import { daysAgo, longDate, plural, relativeDay, repRange, signed } from '../utils/display';
import { mainLiftOf, supersetPartnerOf } from '../utils/alternatives';
import { getExerciseHistory } from '../utils/exerciseHistory';
import { Button, Menu } from './ui/controls';
import { SetColumns } from './ui/SetColumns';
import { TrendChart } from './ui/TrendChart';

interface ExerciseCardProps {
  exercise: Exercise;
  allExercises?: Exercise[];
  history: WorkoutSession[];
  /** The first lift in this split not trained today: it gets the primary button. */
  isNext?: boolean;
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
  isNext = false,
  onStartLogging,
  onEdit,
  onDelete,
  onDeleteLog,
  onOpenAnalytics,
  dragControls,
  isDragging = false,
}) => {
  const [showHistory, setShowHistory] = useState(false);

  const log = useMemo(() => getExerciseHistory(exercise.id, history), [exercise.id, history]);
  const latest = log[log.length - 1];
  // A superset belongs to the place in the split, so alternatives show it too
  const main = mainLiftOf(exercise, allExercises);
  const partner = supersetPartnerOf(exercise, allExercises);

  const doneToday = latest ? daysAgo(latest.date) === 0 : false;
  const wentUp = latest ? exercise.workingWeight > latest.weight : false;
  const historyId = `exercise-history-${exercise.id}`;

  return (
    <article
      id={`exercise-card-${exercise.id}`}
      className={`rounded-panel bg-panel transition-shadow ${
        isDragging ? 'shadow-[0_24px_60px_-12px_rgb(0_0_0/0.75)] ring-2 ring-ivory/60' : ''
      }`}
    >
      <div className="flex items-start gap-1 pt-3 pr-2 pl-5">
        <div className="min-w-0 flex-1 pt-2">
          <h3 className="text-lg font-bold leading-tight break-words">{exercise.name}</h3>
          <p className="mt-1 text-sm leading-snug text-muted">
            {plural(exercise.numberOfSets, 'set')} of {repRange(exercise.targetMinReps, exercise.targetMaxReps)}, then{' '}
            {signed(exercise.incrementSize)}&nbsp;kg
            {exercise.incrementSize < 0 && ' (assisted)'}
          </p>
        </div>
        {dragControls && (
          <div
            role="button"
            tabIndex={-1}
            aria-label={`Drag to reorder ${exercise.name}`}
            title="Drag to reorder"
            onPointerDown={(e) => {
              // Reordering, not swiping to an alternative
              e.stopPropagation();
              dragControls.start(e);
            }}
            style={{ touchAction: 'none' }}
            className="inline-flex size-11 shrink-0 cursor-grab items-center justify-center rounded-control text-faint transition-colors select-none hover:bg-raised hover:text-ivory active:cursor-grabbing"
          >
            <GripVertical size={19} />
          </div>
        )}
        <Menu
          label={`Options for ${exercise.name}`}
          items={[
            { label: 'Edit lift', icon: <Pencil size={18} />, onSelect: () => onEdit(exercise), id: `btn-edit-${exercise.id}` },
            {
              label: 'Delete lift',
              icon: <Trash2 size={18} />,
              confirmLabel: 'Tap again to delete',
              onSelect: () => onDelete(exercise.id),
              id: `btn-delete-${exercise.id}`,
            },
          ]}
        />
      </div>

      {main.isSuperset && (
        <p id={`superset-badge-${exercise.id}`} className="mx-5 mt-2 flex items-start gap-2 text-sm leading-snug text-ivory">
          <Link2 size={16} className="mt-0.5 shrink-0 text-faint" aria-hidden="true" />
          <span>
            {main.supersetTag || 'Superset'}
            {partner && ` with ${partner.name}, ${partner.workingWeight} kg`}
          </span>
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 px-5">
        <div className="shrink-0">
          <p className="flex items-baseline gap-2">
            <span className="figure text-[clamp(2.75rem,15vw,3.5rem)]">{exercise.workingWeight}</span>
            <span className="text-lg font-medium text-muted">kg</span>
          </p>
          <p className="mt-2.5 text-sm leading-snug text-muted">
            {!latest ? (
              'Not logged yet'
            ) : wentUp ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-gold">
                <ArrowUp size={16} strokeWidth={2.6} aria-hidden="true" />
                Up from {latest.weight} kg
              </span>
            ) : (
              <>
                Last: {latest.weightLabel}, {relativeDay(latest.date)}
              </>
            )}
          </p>
        </div>
        <SetColumns
          reps={latest?.sets.map((s) => s.reps) ?? []}
          targetMin={exercise.targetMinReps}
          targetMax={exercise.targetMaxReps}
          planned={exercise.numberOfSets}
        />
      </div>

      <div className="mt-5 flex gap-2 px-5 pb-5">
        <Button
          id={`btn-log-${exercise.id}`}
          variant={isNext ? 'primary' : 'quiet'}
          size="lg"
          className="flex-1"
          onClick={() => onStartLogging(exercise)}
        >
          {doneToday ? (
            <>
              <Check size={19} strokeWidth={2.6} aria-hidden="true" />
              Log again
            </>
          ) : (
            'Log sets'
          )}
        </Button>
        <Button
          id={`btn-history-toggle-${exercise.id}`}
          size="lg"
          variant="ghost"
          aria-expanded={showHistory}
          aria-controls={historyId}
          onClick={() => setShowHistory((v) => !v)}
          className="px-3!"
        >
          Progress
          <ChevronDown size={18} className={`transition-transform duration-200 ${showHistory ? 'rotate-180' : ''}`} />
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {showHistory && (
          <motion.div
            id={historyId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
            // Dragging along the chart reads values, it does not swipe the card
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="border-t border-line px-5 pt-5 pb-3">
              {log.length === 0 ? (
                <p className="pb-3 text-[0.9375rem] text-muted">
                  Log this lift once and its progress shows up here.
                </p>
              ) : (
                <>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h4 className="font-semibold">Weight lifted</h4>
                    <button
                      type="button"
                      onClick={() => onOpenAnalytics?.(exercise)}
                      className="-my-2 min-h-11 text-sm font-semibold text-ivory underline decoration-line-strong underline-offset-4 hover:decoration-ivory"
                    >
                      Sets and notes
                    </button>
                  </div>
                  <TrendChart
                    height={150}
                    ariaLabel={`${exercise.name} weight across ${plural(log.length, 'session')}`}
                    line={log.map((l) => ({
                      id: l.sessionId,
                      t: l.date.getTime(),
                      v: l.weight,
                      title: longDate(l.date),
                      value: l.weightLabel,
                      detail: `${l.repsLabel} reps`,
                    }))}
                  />
                  <ul className="mt-3 max-h-60 divide-y divide-line overflow-y-auto border-t border-line [scrollbar-width:thin]">
                    {[...log].reverse().map((l) => (
                      <li key={l.sessionId} className="flex items-center gap-3 py-1 text-sm">
                        <span className="w-24 shrink-0 text-muted">{longDate(l.date)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="font-semibold">{l.weightLabel}</span>
                          <span className="ml-2 text-muted">{l.repsLabel}</span>
                        </span>
                        <Menu
                          label={`Options for ${longDate(l.date)}`}
                          items={[
                            {
                              label: 'Delete log',
                              icon: <Trash2 size={18} />,
                              confirmLabel: 'Tap again to delete',
                              onSelect: () => onDeleteLog?.(exercise.id, l.sessionId),
                            },
                          ]}
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
};
