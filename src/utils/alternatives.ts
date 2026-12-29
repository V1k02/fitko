import { Exercise, WorkoutGroup } from '../types';

/*
 * An alternative is a full lift, with its own weight and history, that shares its main lift's place.
 * Splits and supersets only ever refer to the main lift.
 */

export const mainLifts = (all: Exercise[]): Exercise[] => {
  const ids = new Set(all.map((e) => e.id));
  return all.filter((e) => !e.alternativeOf || !ids.has(e.alternativeOf));
};

export const mainLiftOf = (lift: Exercise, all: Exercise[]): Exercise =>
  all.find((e) => e.id === lift.alternativeOf) ?? lift;

export const alternativesOf = (mainId: string, all: Exercise[]): Exercise[] =>
  all.filter((e) => e.alternativeOf === mainId);

/** The lift currently swiped to: the main lift or one of its alternatives. */
export const activeLiftOf = (main: Exercise, all: Exercise[]): Exercise =>
  all.find((e) => e.id === main.activeAlternativeId && e.alternativeOf === main.id) ?? main;

/** The lift to do alongside this one, following whichever alternative is active on the other side. */
export const supersetPartnerOf = (lift: Exercise, all: Exercise[]): Exercise | undefined => {
  const partner = all.find((e) => e.id === mainLiftOf(lift, all).supersetWithExerciseId);
  return partner && activeLiftOf(partner, all);
};

/** Splits with alternatives listed next to their main lifts, for matching logged sessions to a split. */
export const withAlternatives = (groups: WorkoutGroup[], all: Exercise[]): WorkoutGroup[] =>
  groups.map((g) => ({
    ...g,
    exerciseIds: g.exerciseIds.flatMap((id) => [id, ...alternativesOf(id, all).map((e) => e.id)]),
  }));

/** Make `alternatives` the exact set for a main lift. Any that were taken off the list become lifts of their own. */
export const setAlternatives = (all: Exercise[], mainId: string, alternatives: Exercise[]): Exercise[] => {
  const next = new Map(alternatives.map((a) => [a.id, { ...a, alternativeOf: mainId }]));
  const kept = all.map((e) => {
    const saved = next.get(e.id);
    if (saved) {
      next.delete(e.id);
      return saved;
    }
    return e.alternativeOf === mainId ? { ...e, alternativeOf: undefined } : e;
  });
  return [...kept, ...next.values()];
};

/** Delete one lift. When a main lift goes, its first alternative takes over its place in splits and supersets. */
export const removeLift = (
  id: string,
  all: Exercise[],
  groups: WorkoutGroup[]
): { exercises: Exercise[]; groups: WorkoutGroup[] } => {
  const removed = all.find((e) => e.id === id);
  const heir = alternativesOf(id, all)[0];
  const exercises = all
    .filter((e) => e.id !== heir?.id)
    .flatMap((e): Exercise[] => {
      if (e.id === id) {
        if (!heir || !removed) return [];
        return [
          {
            ...heir,
            alternativeOf: undefined,
            isSuperset: removed.isSuperset,
            supersetWithExerciseId: removed.supersetWithExerciseId,
            supersetTag: removed.supersetTag,
          },
        ];
      }
      if (e.alternativeOf === id) return [{ ...e, alternativeOf: heir.id }];
      if (e.supersetWithExerciseId === id) {
        return [
          heir
            ? { ...e, supersetWithExerciseId: heir.id }
            : { ...e, isSuperset: false, supersetWithExerciseId: undefined, supersetTag: undefined },
        ];
      }
      return [e];
    });
  return {
    exercises,
    groups: groups.map((g) => ({
      ...g,
      exerciseIds: g.exerciseIds.flatMap((x) => (x !== id ? [x] : heir ? [heir.id] : [])),
    })),
  };
};
