import { PerformedSet, WorkoutSession } from '../types';

export interface ExerciseLogEntry {
  sessionId: string;
  date: Date;
  weight: number;
  /** "57.5 kg", or "55–60 kg" when sets used different weights */
  weightLabel: string;
  /** "10, 10, 9", or "10 × 60, 8 × 55" when sets used different weights */
  repsLabel: string;
  isVarying: boolean;
  sets: PerformedSet[];
  note?: string;
}

/** Every logged session of one lift, oldest first. */
export const getExerciseHistory = (exerciseId: string, history: WorkoutSession[]): ExerciseLogEntry[] =>
  history
    .flatMap((workout) => {
      const found = workout.exercises.find((ex) => ex.exerciseId === exerciseId);
      if (!found) return [];
      const weights = found.sets.map((s) => s.weight);
      const min = weights.length > 0 ? Math.min(...weights) : found.performedWeight;
      const max = weights.length > 0 ? Math.max(...weights) : found.performedWeight;
      const isVarying = min !== max;
      return [
        {
          sessionId: workout.id,
          date: new Date(workout.date),
          weight: found.performedWeight,
          weightLabel: isVarying ? `${min}–${max} kg` : `${found.performedWeight} kg`,
          repsLabel: found.sets.map((s) => (isVarying ? `${s.reps} × ${s.weight}` : `${s.reps}`)).join(', '),
          isVarying,
          sets: found.sets,
          note: found.note,
        },
      ];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
