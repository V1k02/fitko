import { Exercise, WorkoutSession, ExerciseSession, WorkoutGroup } from '../types';

export function formatWeight(weight: number, suffix: string = 'kg'): string {
  return `${weight}${suffix}`;
}

export function formatSetPerformance(session?: ExerciseSession | null): string {
  if (!session || !session.sets || session.sets.length === 0) return '—';
  return session.sets.map((s) => s.reps).join(' / ');
}

export function getLatestSessionForExercise(exerciseId: string, history: WorkoutSession[]): ExerciseSession | null {
  const sorted = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  for (const session of sorted) {
    const found = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (found) {
      return found;
    }
  }
  return null;
}

export function getInitialExercises(): Exercise[] {
  return [
    {
      id: 'bench-press',
      name: 'Bench Press',
      workingWeight: 57.5,
      incrementSize: 2.5,
      targetMinReps: 8,
      targetMaxReps: 10,
      numberOfSets: 3,
    },
    {
      id: 'barbell-squat',
      name: 'Barbell Squat',
      workingWeight: 80,
      incrementSize: 5,
      targetMinReps: 8,
      targetMaxReps: 12,
      numberOfSets: 3,
    },
    {
      id: 'overhead-press',
      name: 'Overhead Press',
      workingWeight: 40,
      incrementSize: 2.5,
      targetMinReps: 8,
      targetMaxReps: 10,
      numberOfSets: 3,
    },
    {
      id: 'deadlift',
      name: 'Deadlift',
      workingWeight: 100,
      incrementSize: 5,
      targetMinReps: 5,
      targetMaxReps: 5,
      numberOfSets: 1,
    },
  ];
}

export function getInitialWorkoutGroups(): WorkoutGroup[] {
  return [
    {
      id: 'upper-body',
      name: 'Upper Body',
      exerciseIds: ['bench-press', 'overhead-press'],
    },
    {
      id: 'lower-body',
      name: 'Lower Body',
      exerciseIds: ['barbell-squat', 'deadlift'],
    },
  ];
}

export function formatClockTime(isoStr?: string): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDurationText(minutes: number): string {
  if (isNaN(minutes) || minutes <= 0) return '< 1 min';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (hrs > 0) {
    return `${hrs}h`;
  }
  return `${mins} min${mins === 1 ? '' : 's'}`;
}

export interface WorkoutTimingInfo {
  startTime: string;
  endTime: string;
  firstWorkoutTime: string;
  lastWorkoutTime: string;
  durationMinutes: number;
  durationDisplay: string;
  isSingleExercise: boolean;
}

export function getWorkoutTimingInfo(session: WorkoutSession): WorkoutTimingInfo {
  let startTime = session.startTime;
  let endTime = session.endTime;
  let durationMinutes = session.durationMinutes;

  // If not explicitly set on session, inspect set timestamps or fallback to date
  if (!startTime || !endTime) {
    const setTimestamps: number[] = [];
    session.exercises.forEach((ex) => {
      if (ex.completedAt) {
        const t = new Date(ex.completedAt).getTime();
        if (!isNaN(t)) setTimestamps.push(t);
      }
      ex.sets.forEach((s) => {
        if (s.timestamp) {
          const t = new Date(s.timestamp).getTime();
          if (!isNaN(t)) setTimestamps.push(t);
        }
      });
    });

    if (setTimestamps.length > 0) {
      setTimestamps.sort((a, b) => a - b);
      if (!startTime) startTime = new Date(setTimestamps[0]).toISOString();
      if (!endTime) endTime = new Date(setTimestamps[setTimestamps.length - 1]).toISOString();
    } else {
      if (!startTime) startTime = session.date;
      if (!endTime) endTime = session.date;
    }
  }

  const startMs = new Date(startTime).getTime();
  const endMs = new Date(endTime).getTime();
  const diffMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));

  const finalDurationMinutes =
    durationMinutes !== undefined && durationMinutes > 0
      ? durationMinutes
      : diffMinutes;

  const isSingleExercise = session.exercises.length <= 1;

  return {
    startTime,
    endTime,
    firstWorkoutTime: formatClockTime(startTime),
    lastWorkoutTime: formatClockTime(endTime),
    durationMinutes: finalDurationMinutes,
    durationDisplay: formatDurationText(finalDurationMinutes),
    isSingleExercise,
  };
}

/**
 * Consolidates fragmented workout sessions from previous saves that occurred during
 * the same workout into a single unified WorkoutSession.
 */
export function consolidateWorkoutHistory(
  sessions: WorkoutSession[],
  groups: WorkoutGroup[] = []
): WorkoutSession[] {
  if (!Array.isArray(sessions) || sessions.length === 0) return [];

  // Sort chronologically ascending to merge forward
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const consolidated: WorkoutSession[] = [];

  for (const session of sorted) {
    const sessionDate = new Date(session.date);
    const sessionTime = sessionDate.getTime();

    // Check if this exercise belongs to an existing consolidated session
    const matchIndex = consolidated.findIndex((target) => {
      const targetDate = new Date(target.date);
      const targetEndTime = new Date(target.endTime || target.date).getTime();

      // Must be on the exact same calendar day
      if (targetDate.toDateString() !== sessionDate.toDateString()) {
        return false;
      }

      // Proximity check: completed within 3.5 hours of each other
      const diffHours = Math.abs(sessionTime - targetEndTime) / (1000 * 60 * 60);
      if (diffHours <= 3.5) {
        return true;
      }

      // Check if they share the same split/group
      const targetExerciseIds = target.exercises.map((e) => e.exerciseId);
      const sessionExerciseIds = session.exercises.map((e) => e.exerciseId);
      const sameGroup = groups.some(
        (g) =>
          g.exerciseIds.some((id) => targetExerciseIds.includes(id)) &&
          g.exerciseIds.some((id) => sessionExerciseIds.includes(id))
      );

      if (sameGroup && diffHours <= 6) {
        return true;
      }

      if (session.splitId && target.splitId && session.splitId === target.splitId && diffHours <= 6) {
        return true;
      }

      return false;
    });

    if (matchIndex !== -1) {
      const target = consolidated[matchIndex];

      // Merge exercises
      const mergedExercises = [...target.exercises];
      for (const ex of session.exercises) {
        const existingExIdx = mergedExercises.findIndex(
          (e) => e.exerciseId === ex.exerciseId
        );
        if (existingExIdx !== -1) {
          // Keep newest sets
          mergedExercises[existingExIdx] = ex;
        } else {
          mergedExercises.push(ex);
        }
      }

      const earliestStart =
        new Date(target.startTime || target.date).getTime() <=
        new Date(session.startTime || session.date).getTime()
          ? target.startTime || target.date
          : session.startTime || session.date;

      const latestEnd =
        new Date(target.endTime || target.date).getTime() >=
        new Date(session.endTime || session.date).getTime()
          ? target.endTime || target.date
          : session.endTime || session.date;

      const startMs = new Date(earliestStart).getTime();
      const endMs = new Date(latestEnd).getTime();
      const duration = Math.max(1, Math.round((endMs - startMs) / 60000));

      consolidated[matchIndex] = {
        ...target,
        exercises: mergedExercises,
        startTime: earliestStart,
        endTime: latestEnd,
        durationMinutes: duration,
        splitId: target.splitId || session.splitId,
      };
    } else {
      const start = session.startTime || session.date;
      const end = session.endTime || session.date;
      const startMs = new Date(start).getTime();
      const endMs = new Date(end).getTime();
      const duration =
        session.durationMinutes !== undefined
          ? session.durationMinutes
          : Math.max(0, Math.round((endMs - startMs) / 60000));

      consolidated.push({
        ...session,
        startTime: start,
        endTime: end,
        durationMinutes: duration,
      });
    }
  }

  // Return sorted descending (newest first)
  return consolidated.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}
