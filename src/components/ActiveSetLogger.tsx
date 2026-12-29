import React, { useState, useRef } from 'react';
import { Exercise, PerformedSet } from '../types';
import { motion } from 'motion/react';
import { ArrowUp, Check, Link2 } from 'lucide-react';
import { plural, repRange } from '../utils/display';
import { Button, Field, Stepper } from './ui/controls';
import { Sheet } from './ui/Sheet';
import { setFill } from './ui/SetColumns';

interface ActiveSetLoggerProps {
  exercise: Exercise;
  partnerExercise?: Exercise;
  onSaveSession: (
    sets: PerformedSet[],
    finalWorkingWeight: number,
    note?: string,
    meta?: { startedAt?: string; completedAt?: string }
  ) => void;
  onCancel: () => void;
}

export const ActiveSetLogger: React.FC<ActiveSetLoggerProps> = ({
  exercise,
  partnerExercise,
  onSaveSession,
  onCancel,
}) => {
  const openedAtRef = useRef<string>(new Date().toISOString());

  // Initialize sets based on exercise target configurations
  const [sets, setSets] = useState<{ reps: number; weight: number; completed: boolean; completedAt?: string }[]>(
    Array.from({ length: exercise.numberOfSets }).map(() => ({
      reps: exercise.targetMaxReps,
      weight: exercise.workingWeight,
      completed: false,
    }))
  );

  // The set being edited, or -1 for none. The columns at the top double as the way to pick one.
  const [activeIdx, setActiveIdx] = useState(0);
  const [note, setNote] = useState('');
  const [sessionWorkingWeight, setSessionWorkingWeight] = useState(exercise.workingWeight);

  const updateSetReps = (index: number, change: number) => {
    setSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== index) return s;
        const newReps = Math.max(0, s.reps + change);
        return { ...s, reps: newReps };
      })
    );
  };

  const updateSetWeight = (index: number, change: number) => {
    setSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== index) return s;
        const newWeight = exercise.workingWeight < 0 ? s.weight + change : Math.max(0, s.weight + change);
        return { ...s, weight: parseFloat(newWeight.toFixed(2)) };
      })
    );
  };

  const toggleSetCompleted = (index: number) => {
    setSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== index) return s;
        const willComplete = !s.completed;
        return {
          ...s,
          completed: willComplete,
          completedAt: willComplete ? new Date().toISOString() : undefined,
        };
      })
    );
  };

  const toggleActiveSet = () => {
    const finishing = !sets[activeIdx].completed;
    toggleSetCompleted(activeIdx);
    if (!finishing) return;
    // Move on to the next open set, wrapping round to any that were skipped
    const order = sets.map((_, i) => (activeIdx + 1 + i) % sets.length);
    const next = order.find((i) => i !== activeIdx && !sets[i].completed);
    setActiveIdx(next ?? -1); // all done: close the editor so the outcome takes over
  };

  const completedCount = sets.filter((s) => s.completed).length;
  const allCompleted = sets.length > 0 && sets.every((s) => s.completed);

  // Auto-progression suggestion calculation
  // For assisted exercises (incrementSize < 0, e.g. 40kg assistance, step -2.5kg):
  // Performing sets at current assistance or less (harder) satisfies progression requirement
  const isAssisted = exercise.incrementSize < 0;
  const meetsTarget =
    sets.length > 0 &&
    sets.every((s) => {
      if (s.reps < exercise.targetMaxReps) return false;
      if (isAssisted && exercise.workingWeight > 0) {
        return s.weight <= exercise.workingWeight;
      }
      return s.weight >= exercise.workingWeight;
    });

  const hitTargetMaxOnAll = allCompleted && meetsTarget;
  // With no set ticked off, saving logs every set as planned, so the plan itself can earn the increase
  const willProgress = meetsTarget && (allCompleted || completedCount === 0);

  const nextCalculated = exercise.workingWeight + exercise.incrementSize;
  const suggestedWeight = willProgress
    ? (isAssisted && exercise.workingWeight > 0 ? Math.max(0, nextCalculated) : nextCalculated)
    : exercise.workingWeight;

  const handleSave = () => {
    const completedAt = new Date().toISOString();
    // Only save completed sets, or all if none checked
    const completedSets = sets.filter((s) => s.completed);
    const setsToSave = completedSets.length > 0 ? completedSets : sets;

    const formattedSets: PerformedSet[] = setsToSave.map((s) => ({
      reps: s.reps,
      weight: s.weight,
      timestamp: s.completedAt || completedAt,
    }));

    // Save final weight as suggestedWeight (promoted) if criteria are reached, otherwise the custom manual weight choice
    const finalWeightToSave = willProgress ? suggestedWeight : sessionWorkingWeight;

    onSaveSession(formattedSets, finalWeightToSave, note.trim() || undefined, {
      startedAt: openedAtRef.current,
      completedAt,
    });
  };

  const step = Math.abs(exercise.incrementSize) || 2.5;
  const active = sets[activeIdx];
  const fillFor = (s: (typeof sets)[number]) => setFill(s.reps, exercise.targetMinReps, exercise.targetMaxReps);

  return (
    <Sheet
      title={exercise.name}
      subtitle={`${plural(exercise.numberOfSets, 'set')} of ${repRange(exercise.targetMinReps, exercise.targetMaxReps)} at ${exercise.workingWeight} kg`}
      onClose={onCancel}
      footer={
        <Button variant={allCompleted ? 'primary' : 'quiet'} size="lg" className="flex-1" onClick={handleSave}>
          {allCompleted
            ? 'Finish lift'
            : completedCount > 0
            ? `Save ${plural(completedCount, 'completed set')}`
            : 'Save all sets as planned'}
        </Button>
      }
    >
      {(partnerExercise || exercise.isSuperset) && (
        <p className="mb-5 flex items-start gap-2.5 rounded-control bg-raised px-4 py-3 text-sm leading-snug">
          <Link2 size={17} className="mt-px shrink-0 text-muted" aria-hidden="true" />
          <span>
            <strong className="font-semibold">{exercise.supersetTag || 'Superset'}.</strong>{' '}
            {partnerExercise
              ? `Alternate with ${partnerExercise.name} at ${partnerExercise.workingWeight} kg, minimal rest.`
              : 'Go straight to your paired lift after each set.'}
          </span>
        </p>
      )}

      {/* Sets, filling toward the rep target */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1" role="group" aria-label="Sets">
        {sets.map((set, idx) => {
          const isActive = idx === activeIdx;
          const pct = Math.min(100, (set.reps / Math.max(1, exercise.targetMaxReps)) * 100);
          return (
            <button
              key={idx}
              type="button"
              aria-pressed={isActive}
              aria-label={`Set ${idx + 1}, ${set.reps} reps at ${set.weight} kg, ${set.completed ? 'completed' : 'not completed'}`}
              onClick={() => setActiveIdx(idx)}
              className={`min-w-15 flex-1 rounded-2xl p-1.5 text-center transition-colors ${
                isActive ? 'bg-raised' : 'hover:bg-raised/60'
              }`}
            >
              <span className="relative mx-auto block h-28 w-full max-w-14 overflow-hidden rounded-xl bg-ground">
                <span
                  className={`absolute inset-x-0 bottom-0 flex items-end justify-center rounded-t-md transition-[height,background-color] duration-300 ease-out-expo ${
                    set.completed ? fillFor(set) : 'bg-raised-hover'
                  }`}
                  style={{ height: `${pct}%` }}
                />
                {set.completed && (
                  <Check
                    size={20}
                    strokeWidth={3}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-2 mx-auto text-ink"
                  />
                )}
              </span>
              <span className={`mt-2 block text-base font-bold leading-none ${isActive || set.completed ? 'text-ivory' : 'text-muted'}`}>
                {set.reps}
              </span>
              <span className="mt-1 mb-1 block text-xs leading-none text-muted">{set.weight} kg</span>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-5">
          <div className="space-y-3">
            <Stepper
              label="Weight"
              size="lg"
              value={active.weight}
              unit="kg"
              onDecrease={() => updateSetWeight(activeIdx, -step)}
              onIncrease={() => updateSetWeight(activeIdx, step)}
            />
            <Stepper
              label="Reps"
              size="lg"
              value={active.reps}
              unit={active.reps === 1 ? 'rep' : 'reps'}
              onDecrease={() => updateSetReps(activeIdx, -1)}
              onIncrease={() => updateSetReps(activeIdx, 1)}
            />
          </div>
          <Button
            variant={active.completed ? 'quiet' : 'primary'}
            size="lg"
            className="mt-5 w-full"
            onClick={toggleActiveSet}
          >
            {active.completed ? `Reopen set ${activeIdx + 1}` : `Complete set ${activeIdx + 1}`}
          </Button>
        </div>
      )}

      {allCompleted && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 space-y-5"
        >
          {!active && <p className="text-center text-sm text-muted">Tap a set to change it.</p>}
          {hitTargetMaxOnAll ? (
            <div className="rounded-panel bg-gold p-5 text-gold-ink">
              <p className="font-semibold">Target hit on every set. Next time:</p>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
                <span className="figure text-5xl">{suggestedWeight}</span>
                <span className="text-lg font-semibold">kg</span>
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium">
                {!isAssisted && <ArrowUp size={16} strokeWidth={2.6} aria-hidden="true" />}
                {isAssisted
                  ? `${step} kg less assistance than ${exercise.workingWeight} kg`
                  : `${step} kg more than ${exercise.workingWeight} kg`}
              </p>
            </div>
          ) : (
            <div className="rounded-panel bg-ground p-4">
              <p className="mb-3 text-sm font-medium text-muted">Weight for next time</p>
              <Stepper
                label="Weight for next time"
                value={sessionWorkingWeight}
                unit="kg"
                onDecrease={() =>
                  setSessionWorkingWeight((w) => (exercise.workingWeight < 0 ? w - step : Math.max(0, w - step)))
                }
                onIncrease={() => setSessionWorkingWeight((w) => w + step)}
              />
            </div>
          )}

          <Field label="Notes" htmlFor="session-note">
            <textarea
              id="session-note"
              placeholder="How it felt, RPE, anything to remember"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="field resize-none"
            />
          </Field>
        </motion.div>
      )}
    </Sheet>
  );
};
