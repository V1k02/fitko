import React, { useState, useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import { Exercise } from '../types';
import { alternativesOf, mainLifts } from '../utils/alternatives';
import { signed } from '../utils/display';
import { Button, Field, IconButton, Stepper, Switch } from './ui/controls';
import { Sheet } from './ui/Sheet';

interface ExerciseModalProps {
  exercise?: Exercise | null; // undefined/null indicates creating a new exercise
  allExercises?: Exercise[];
  /** `alternatives` is the full list for a main lift, and left out for a lift that is itself an alternative */
  onSave: (exercise: Exercise, pairedExerciseId?: string, alternatives?: Exercise[]) => void;
  onClose: () => void;
}

interface AlternativeRow {
  key: string;
  name: string;
  weight: string;
  /** Already saved, with settings of its own */
  lift?: Exercise;
}

export const ExerciseModal: React.FC<ExerciseModalProps> = ({
  exercise,
  allExercises = [],
  onSave,
  onClose,
}) => {
  const isEdit = !!exercise && !!exercise.id;

  const [name, setName] = useState('');
  const [workingWeight, setWorkingWeight] = useState(50);
  const [incrementSize, setIncrementSize] = useState(2.5);
  const [targetMinReps, setTargetMinReps] = useState(8);
  const [targetMaxReps, setTargetMaxReps] = useState(12);
  const [numberOfSets, setNumberOfSets] = useState(3);
  const [isSuperset, setIsSuperset] = useState(false);
  const [supersetWithExerciseId, setSupersetWithExerciseId] = useState('');
  const [supersetTag, setSupersetTag] = useState('Superset A');

  // An alternative follows its main lift, which is where supersets and alternatives are set
  const mainLift = exercise?.alternativeOf ? allExercises.find((e) => e.id === exercise.alternativeOf) : undefined;
  const [alternatives, setAlternatives] = useState<AlternativeRow[]>(() =>
    exercise
      ? alternativesOf(exercise.id, allExercises).map((lift) => ({
          key: lift.id,
          name: lift.name,
          weight: String(lift.workingWeight),
          lift,
        }))
      : []
  );
  const updateAlternative = (key: string, change: Partial<AlternativeRow>) =>
    setAlternatives((rows) => rows.map((r) => (r.key === key ? { ...r, ...change } : r)));

  // Filter out the current exercise from available partner options
  const partnerOptions = mainLifts(allExercises || []).filter(
    (ex) => !exercise || ex.id !== exercise.id
  );

  useEffect(() => {
    if (exercise) {
      setName(exercise.name);
      setWorkingWeight(exercise.workingWeight);
      setIncrementSize(exercise.incrementSize);
      setTargetMinReps(exercise.targetMinReps);
      setTargetMaxReps(exercise.targetMaxReps);
      setNumberOfSets(exercise.numberOfSets);
      setIsSuperset(Boolean(exercise.isSuperset));
      setSupersetWithExerciseId(exercise.supersetWithExerciseId || '');
      setSupersetTag(exercise.supersetTag || 'Superset A');
    } else {
      setName('');
      setWorkingWeight(40);
      setIncrementSize(2.5);
      setTargetMinReps(8);
      setTargetMaxReps(10);
      setNumberOfSets(3);
      setIsSuperset(false);
      setSupersetWithExerciseId('');
      setSupersetTag('Superset A');
    }
  }, [exercise]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedIncrement = parseFloat(incrementInputValue);
    const finalIncrement = !isNaN(parsedIncrement) && parsedIncrement !== 0 ? parsedIncrement : incrementSize;
    const parsedWeight = parseFloat(workingWorkingWeightInputValue);
    const finalWeight = !isNaN(parsedWeight) ? parsedWeight : workingWeight;

    const savedExercise: Exercise = {
      ...(exercise ?? {}),
      id: isEdit && exercise ? exercise.id : `exercise-${Date.now()}`,
      name: name.trim(),
      workingWeight: finalWeight,
      incrementSize: finalIncrement,
      targetMinReps: Number(targetMinReps),
      targetMaxReps: Number(targetMaxReps),
      numberOfSets: Number(numberOfSets),
      isSuperset: isSuperset,
      supersetWithExerciseId: isSuperset && supersetWithExerciseId ? supersetWithExerciseId : undefined,
      supersetTag: isSuperset ? (supersetTag.trim() || 'Superset A') : undefined,
    };

    // New alternatives start with this lift's sets, reps and step
    const savedAlternatives = alternatives
      .filter((row) => row.name.trim() || row.lift)
      .map((row): Exercise => {
        const parsed = parseFloat(row.weight);
        return {
          ...(row.lift ?? {
            id: `exercise-${row.key}`,
            incrementSize: finalIncrement,
            targetMinReps: savedExercise.targetMinReps,
            targetMaxReps: savedExercise.targetMaxReps,
            numberOfSets: savedExercise.numberOfSets,
          }),
          name: row.name.trim() || row.lift?.name || '',
          workingWeight: isNaN(parsed) ? row.lift?.workingWeight ?? 0 : parsed,
        };
      });

    onSave(
      savedExercise,
      isSuperset && supersetWithExerciseId ? supersetWithExerciseId : undefined,
      mainLift ? undefined : savedAlternatives
    );
  };

  // Keep track of numeric state strings or directly binds
  const [workingWorkingWeightInputValue, setWorkingWorkingWeightInputValue] = useState('40');
  const [incrementInputValue, setIncrementInputValue] = useState('2.5');

  useEffect(() => {
    setWorkingWorkingWeightInputValue(String(workingWeight));
  }, [workingWeight]);

  useEffect(() => {
    setIncrementInputValue(String(incrementSize));
  }, [incrementSize]);

  const removedNames: string[] = (exercise ? alternativesOf(exercise.id, allExercises) : [])
    .filter((lift) => !alternatives.some((row) => row.key === lift.id))
    .map((lift) => lift.name);
  const isAssisted = Number(incrementInputValue) < 0;
  const previewStep = parseFloat(incrementInputValue) || incrementSize;

  return (
    <Sheet
      id="modal-exercise"
      title={mainLift ? 'Edit alternative' : isEdit ? 'Edit lift' : 'New lift'}
      subtitle={mainLift && `Stands in for ${mainLift.name}. Edit that lift to add or remove alternatives.`}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="exercise-form" variant="primary" size="lg" className="flex-1">
            {isEdit ? 'Save changes' : 'Add lift'}
          </Button>
        </>
      }
    >
      <form id="exercise-form" onSubmit={handleSubmit} className="space-y-6">
        <Field label="Name" htmlFor="exercise-name">
          <input
            id="exercise-name"
            type="text"
            required
            placeholder="Incline dumbbell press"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Working weight (kg)" htmlFor="exercise-weight">
            <input
              id="exercise-weight"
              type="number"
              inputMode="decimal"
              step="0.5"
              required
              value={workingWorkingWeightInputValue}
              onChange={(e) => setWorkingWorkingWeightInputValue(e.target.value)}
              onBlur={() => {
                const val = parseFloat(workingWorkingWeightInputValue);
                setWorkingWeight(isNaN(val) ? 0 : val);
              }}
              className="field text-lg! font-semibold!"
            />
          </Field>
          <Field label="Step (kg)" htmlFor="exercise-step">
            <div className="relative">
              <input
                id="exercise-step"
                type="number"
                step="0.5"
                required
                placeholder="2.5"
                value={incrementInputValue}
                onChange={(e) => setIncrementInputValue(e.target.value)}
                onBlur={() => {
                  const parsed = parseFloat(incrementInputValue);
                  if (!isNaN(parsed) && parsed !== 0) {
                    setIncrementSize(parsed);
                  } else {
                    setIncrementSize(2.5);
                    setIncrementInputValue('2.5');
                  }
                }}
                className="field pr-13! text-lg! font-semibold!"
              />
              <button
                type="button"
                onClick={() => {
                  const toggled = -(parseFloat(incrementInputValue) || 2.5);
                  setIncrementInputValue(String(toggled));
                  setIncrementSize(toggled);
                }}
                aria-label="Switch between adding weight and reducing assistance"
                title="Switch between adding weight and reducing assistance"
                className="absolute inset-y-1 right-1 w-10 rounded-[0.625rem] bg-raised text-lg font-semibold text-ivory transition-colors hover:bg-raised-hover"
              >
                ±
              </button>
            </div>
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-muted">Sets</legend>
          <div className="flex gap-1 rounded-control bg-ground p-1">
            {/* Imported lifts can have more than five sets; keep that value selectable */}
            {Array.from({ length: Math.max(5, numberOfSets) }, (_, i) => i + 1).map((num) => (
              <button
                type="button"
                key={num}
                aria-pressed={numberOfSets === num}
                onClick={() => setNumberOfSets(num)}
                className={`min-h-11 flex-1 rounded-[0.625rem] text-base font-semibold transition-colors ${
                  numberOfSets === num ? 'bg-ivory text-ink' : 'text-muted hover:text-ivory'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-sm font-medium text-muted">Lowest reps</p>
              <Stepper
                label="Lowest reps"
                value={targetMinReps}
                onDecrease={() => setTargetMinReps((r) => Math.max(1, r - 1))}
                onIncrease={() => setTargetMinReps((r) => Math.min(targetMaxReps, r + 1))}
              />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-muted">Target reps</p>
              <Stepper
                label="Target reps"
                value={targetMaxReps}
                onDecrease={() => setTargetMaxReps((r) => Math.max(targetMinReps, r - 1))}
                onIncrease={() => setTargetMaxReps((r) => r + 1)}
              />
            </div>
          </div>
          <p className="mt-4 rounded-control bg-ground px-4 py-3 text-sm leading-relaxed text-muted">
            Hit <strong className="font-semibold text-ivory">{targetMaxReps} reps</strong> on every set and the weight
            changes by <strong className="font-semibold text-ivory">{signed(previewStep)} kg</strong>
            {isAssisted ? ', which means less assistance next time.' : ' for next time.'}
          </p>
        </div>

        {!mainLift && (
          <div id="alternatives-section" className="border-t border-line pt-5">
            <p className="font-semibold">Alternatives</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              Lifts to do instead, each with its own weight and progress. Swipe the card left or right to switch.
            </p>
            {alternatives.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {alternatives.map((row, i) => (
                  <li key={row.key} className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Alternative ${i + 1} name`}
                      placeholder="Machine press"
                      autoFocus={!row.lift && !row.name}
                      value={row.name}
                      onChange={(e) => updateAlternative(row.key, { name: e.target.value })}
                      className="field min-w-0 flex-1"
                    />
                    <div className="relative w-24 shrink-0">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        aria-label={`Alternative ${i + 1} weight in kg`}
                        value={row.weight}
                        onChange={(e) => updateAlternative(row.key, { weight: e.target.value })}
                        className="field pr-9! font-semibold!"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
                        kg
                      </span>
                    </div>
                    <IconButton
                      label={`Remove ${row.name || `alternative ${i + 1}`}`}
                      onClick={() => setAlternatives((rows) => rows.filter((r) => r.key !== row.key))}
                      className="-mr-2"
                    >
                      <X size={20} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
            {removedNames.length > 0 && (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {removedNames.join(' and ')} will move to All lifts, with {removedNames.length === 1 ? 'its' : 'their'}{' '}
                history.
              </p>
            )}
            <Button
              className="mt-4"
              onClick={() =>
                setAlternatives((rows) => [
                  ...rows,
                  { key: `${Date.now()}-alt-${rows.length}`, name: '', weight: workingWorkingWeightInputValue },
                ])
              }
            >
              <Plus size={18} aria-hidden="true" />
              Add alternative
            </Button>
          </div>
        )}

        {!mainLift && <div id="superset-section" className="border-t border-line pt-5">
          <div className="flex items-center justify-between gap-4">
            <label id="superset-label" htmlFor="toggle-superset" className="flex-1">
              <span className="block font-semibold">Superset</span>
              <span className="mt-0.5 block text-sm text-muted">Pair with another lift, minimal rest between</span>
            </label>
            <Switch
              id="toggle-superset"
              checked={isSuperset}
              labelledBy="superset-label"
              onChange={() => {
                const next = !isSuperset;
                setIsSuperset(next);
                if (next && !supersetTag) {
                  setSupersetTag('Superset A');
                }
              }}
            />
          </div>

          {isSuperset && (
            <div className="mt-5 space-y-5">
              <Field
                label="Paired lift"
                htmlFor="select-superset-exercise"
                hint={
                  partnerOptions.length === 0
                    ? 'No other lifts yet. Name the superset now and pair one later.'
                    : undefined
                }
              >
                {partnerOptions.length > 0 && (
                  <select
                    id="select-superset-exercise"
                    value={supersetWithExerciseId}
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      setSupersetWithExerciseId(selectedId);
                      const partner = partnerOptions.find((p) => p.id === selectedId);
                      if (partner?.supersetTag) {
                        setSupersetTag(partner.supersetTag);
                      }
                    }}
                    className="field"
                  >
                    <option value="">None</option>
                    {partnerOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}, {opt.workingWeight} kg{opt.isSuperset ? ` (${opt.supersetTag || 'Superset'})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </Field>

              <Field label="Superset name" htmlFor="input-superset-tag">
                <input
                  type="text"
                  id="input-superset-tag"
                  placeholder="Superset A"
                  value={supersetTag}
                  onChange={(e) => setSupersetTag(e.target.value)}
                  className="field"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Superset A', 'Superset B', 'Superset C', 'Antagonist'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={supersetTag === tag}
                      onClick={() => setSupersetTag(tag)}
                      className={`min-h-10 rounded-control px-3 text-sm font-semibold transition-colors ${
                        supersetTag === tag ? 'bg-ivory text-ink' : 'bg-raised text-muted hover:text-ivory'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          )}
        </div>}
      </form>
    </Sheet>
  );
};
