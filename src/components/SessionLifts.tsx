import React from 'react';
import { Exercise, WorkoutSession } from '../types';
import { formatClockTime } from '../utils/workoutUtils';

/** Every lift in a session, with the reps and weight of each set. */
export const SessionLifts: React.FC<{ session: WorkoutSession; exercises: Exercise[] }> = ({ session, exercises }) => (
  <ul className="divide-y divide-line">
    {session.exercises.map((lift, i) => (
      <li key={i} className="py-3">
        <div className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 font-semibold break-words">
            {exercises.find((e) => e.id === lift.exerciseId)?.name ?? 'Deleted lift'}
          </span>
          <span className="shrink-0 text-sm text-muted">{lift.completedAt && formatClockTime(lift.completedAt)}</span>
        </div>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.9375rem]">
          {lift.sets.map((set, j) => (
            <span key={j}>
              {set.reps} <span className="text-muted">× {set.weight} kg</span>
            </span>
          ))}
        </p>
        {lift.note && <p className="mt-2 text-sm leading-relaxed text-muted">{lift.note}</p>}
      </li>
    ))}
  </ul>
);
