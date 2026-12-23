import React, { useState, useEffect } from 'react';
import { WorkoutGroup, Exercise } from '../types';
import { Check, Plus } from 'lucide-react';
import { plural, repRange } from '../utils/display';
import { Button } from './ui/controls';
import { Sheet } from './ui/Sheet';

interface LinkExerciseModalProps {
  group: WorkoutGroup;
  allExercises: Exercise[];
  onSave: (exerciseIds: string[]) => void;
  onCreateNew: () => void;
  onClose: () => void;
}

export const LinkExerciseModal: React.FC<LinkExerciseModalProps> = ({
  group,
  allExercises,
  onSave,
  onCreateNew,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds(group.exerciseIds || []);
  }, [group]);

  const toggleExerciseSelection = (exerciseId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(exerciseId)) {
        return prev.filter((id) => id !== exerciseId);
      } else {
        return [...prev, exerciseId];
      }
    });
  };

  const handleSave = () => {
    onSave(selectedIds);
  };

  return (
    <Sheet
      id="modal-link-exercises"
      title={`Lifts in ${group.name}`}
      subtitle="New picks go to the end. Reorder them from the Train screen."
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="lg" className="flex-1" onClick={handleSave}>
            Save {plural(selectedIds.length, 'lift')}
          </Button>
        </>
      }
    >
      {allExercises.length === 0 ? (
        <p className="py-4 text-[0.9375rem] text-muted">You don't track any lifts yet. Create your first one below.</p>
      ) : (
        <ul className="divide-y divide-line">
          {allExercises.map((exercise) => {
            const isSelected = selectedIds.includes(exercise.id);
            return (
              <li key={exercise.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  onClick={() => toggleExerciseSelection(exercise.id)}
                  className="flex min-h-16 w-full items-center gap-4 py-2 text-left"
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isSelected ? 'bg-ivory text-ink' : 'bg-ground text-transparent ring-1 ring-line-strong ring-inset'
                    }`}
                  >
                    <Check size={18} strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold break-words">{exercise.name}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {plural(exercise.numberOfSets, 'set')} of {repRange(exercise.targetMinReps, exercise.targetMaxReps)}
                    </span>
                  </span>
                  <span className="text-[0.9375rem] font-semibold">{exercise.workingWeight} kg</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Button size="lg" className="mt-3 w-full" onClick={onCreateNew}>
        <Plus size={18} aria-hidden="true" />
        Create a new lift
      </Button>
    </Sheet>
  );
};
