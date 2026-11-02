import React, { useState, useEffect } from 'react';
import { Exercise, WorkoutSession, PerformedSet, ExerciseSession, WorkoutGroup, BodyMeasurementLog, UserPreferences } from './types';
import { getInitialExercises, formatWeight, getInitialWorkoutGroups, consolidateWorkoutHistory } from './utils/workoutUtils';
import { ActiveSetLogger } from './components/ActiveSetLogger';
import { ExerciseModal } from './components/ExerciseModal';
import { GroupModal } from './components/GroupModal';
import { LinkExerciseModal } from './components/LinkExerciseModal';
import { BodyTracker } from './components/BodyTracker';
import { WorkoutView } from './components/WorkoutView';
import { SettingsView } from './components/SettingsView';
import { Navigation, NavigationTab } from './components/Navigation';
import { NatureBackground } from './components/NatureBackground';
import { ProgressionAnalyticsModal } from './components/ProgressionAnalyticsModal';
import { ShareSplitModal } from './components/ShareSplitModal';
import { ImportSplitModal } from './components/ImportSplitModal';
import { SharedSplitPayload } from './types';
import { parseSplitFromUrl } from './utils/shareSplitUtils';
import { useMobileViewportFix } from './utils/useMobileViewportFix';
import { motion, AnimatePresence } from 'motion/react';

// Generates baseline mock history for body measurements on onboarding
const getInitialBodyLogs = (): BodyMeasurementLog[] => {
  const now = new Date();
  const threeWeeksAgo = new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000).toISOString();
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();
  const todayStr = now.toISOString();

  return [
    {
      id: 'body-log-1',
      date: threeWeeksAgo,
      weight: 78.4,
      arms: 36.2,
      chest: 102.5,
      back: 114.2,
      waist: 84.0,
      thighs: 58.0,
      calves: 38.0,
      note: 'Starting point of cleanly managed training block. Woke up hydrated.',
    },
    {
      id: 'body-log-2',
      date: tenDaysAgo,
      weight: 77.8,
      arms: 36.4,
      chest: 102.8,
      back: 114.7,
      waist: 83.2,
      thighs: 57.8,
      calves: 38.0,
      note: 'Biceps looking fuller. Waist waist measurement trimming down.',
    },
    {
      id: 'body-log-3',
      date: todayStr,
      weight: 77.2,
      arms: 36.7,
      chest: 103.1,
      back: 115.3,
      waist: 82.5,
      thighs: 57.5,
      calves: 38.1,
      note: 'Outstanding shoulder and arm fullness under current energy levels.',
    },
  ];
};

// Generates baseline mock history for onboarding visualization
const getInitialHistory = (): WorkoutSession[] => {
  const now = new Date();
  
  // Create history events relative to today with realistic timing
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const oneWeekAgoStart = new Date(oneWeekAgo.getTime() - 48 * 60 * 1000).toISOString();
  const oneWeekAgoEnd = oneWeekAgo.toISOString();

  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const threeDaysAgoStart = new Date(threeDaysAgo.getTime() - 42 * 60 * 1000).toISOString();
  const threeDaysAgoEnd = threeDaysAgo.toISOString();

  return [
    {
      id: 'session-old',
      date: oneWeekAgoEnd,
      startTime: oneWeekAgoStart,
      endTime: oneWeekAgoEnd,
      durationMinutes: 48,
      splitId: 'upper-body',
      exercises: [
        {
          exerciseId: 'bench-press',
          performedWeight: 57.5,
          completedAt: oneWeekAgoStart,
          sets: [
            { reps: 8, weight: 57.5, timestamp: oneWeekAgoStart },
            { reps: 8, weight: 57.5, timestamp: oneWeekAgoStart },
            { reps: 8, weight: 57.5, timestamp: oneWeekAgoStart },
          ],
        },
        {
          exerciseId: 'barbell-squat',
          performedWeight: 80,
          completedAt: oneWeekAgoEnd,
          sets: [
            { reps: 8, weight: 80, timestamp: oneWeekAgoEnd },
            { reps: 7, weight: 80, timestamp: oneWeekAgoEnd },
            { reps: 6, weight: 80, timestamp: oneWeekAgoEnd },
          ],
        },
      ],
    },
    {
      id: 'session-recent',
      date: threeDaysAgoEnd,
      startTime: threeDaysAgoStart,
      endTime: threeDaysAgoEnd,
      durationMinutes: 42,
      splitId: 'upper-body',
      exercises: [
        {
          exerciseId: 'bench-press',
          performedWeight: 57.5,
          completedAt: threeDaysAgoStart,
          sets: [
            { reps: 10, weight: 57.5, timestamp: threeDaysAgoStart },
            { reps: 10, weight: 57.5, timestamp: threeDaysAgoStart },
            { reps: 10, weight: 57.5, timestamp: threeDaysAgoStart }, // Hit max reps (10) on all sets!
          ],
        },
        {
          exerciseId: 'overhead-press',
          performedWeight: 40,
          completedAt: threeDaysAgoEnd,
          sets: [
            { reps: 8, weight: 40, timestamp: threeDaysAgoEnd },
            { reps: 9, weight: 40, timestamp: threeDaysAgoEnd },
            { reps: 8, weight: 40, timestamp: threeDaysAgoEnd },
          ],
        },
      ],
    },
  ];
};

export default function App() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [groups, setGroups] = useState<WorkoutGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string>('all_exercises');
  
  // Tab Routing ('workouts' / 'body' / 'settings')
  const [activeTab, setActiveTab] = useState<NavigationTab>('workouts');
  const [bodyLogs, setBodyLogs] = useState<BodyMeasurementLog[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>({ weightUnit: 'kg', sizeUnit: 'cm' });
  const { isKeyboardOpen } = useMobileViewportFix();

  // Interactive UI routers
  const [activeLoggingExercise, setActiveLoggingExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null | undefined>(null); // undefined for create, null for inactive, Exercise for edit
  const [analyticsExercise, setAnalyticsExercise] = useState<Exercise | null>(null);
  const [isSplitHistoryOpen, setIsSplitHistoryOpen] = useState<boolean>(false);
  const [promotionToast, setPromotionToast] = useState<{ name: string; oldWeight: number; newWeight: number } | null>(null);
  const [appBannerMessage, setAppBannerMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showBanner = (text: string, type: 'success' | 'error' = 'success') => {
    setAppBannerMessage({ text, type });
    setTimeout(() => {
      setAppBannerMessage(null);
    }, 4000);
  };

  // Group editing / mapping routers
  const [editingGroup, setEditingGroup] = useState<WorkoutGroup | null | undefined>(null); // undefined for create, null for inactive, WorkoutGroup for edit
  const [linkingGroup, setLinkingGroup] = useState<WorkoutGroup | null>(null);
  const [sharingGroup, setSharingGroup] = useState<WorkoutGroup | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [preloadedImportPayload, setPreloadedImportPayload] = useState<SharedSplitPayload | null>(null);
  const [associateNewExerciseWithGroup, setAssociateNewExerciseWithGroup] = useState<string | null>(null);
  const [pendingDeleteGroupId, setPendingDeleteGroupId] = useState<string | null>(null);
  const [pendingResetAlert, setPendingResetAlert] = useState<boolean>(false);
  const [isLoggingBodyStats, setIsLoggingBodyStats] = useState<boolean>(false);

  // Automatically detect and preview shared split links from URL
  useEffect(() => {
    const checkUrlForSplit = () => {
      const parsed = parseSplitFromUrl();
      if (parsed) {
        setPreloadedImportPayload(parsed);
        setIsImportModalOpen(true);
      }
    };

    checkUrlForSplit();
    window.addEventListener('hashchange', checkUrlForSplit);
    return () => window.removeEventListener('hashchange', checkUrlForSplit);
  }, []);

  // Safe localStorage helper functions
  const safeGetItem = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const safeSetItem = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`Failed to write to localStorage key: ${key}`, e);
    }
  };

  const safeRemoveItem = (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`Failed to remove localStorage key: ${key}`, e);
    }
  };

  const defaultPreferences: UserPreferences = {
    weightUnit: 'kg',
    sizeUnit: 'cm',
    selectedBackgroundId: 'alpine-lake',
    glassIntensity: 'balanced',
    reduceMotion: false,
    autoRotateBackground: false,
  };

  // Load state from local storage on mount
  useEffect(() => {
    // 1. Exercises
    try {
      const storedExercises = safeGetItem('lift_progression_exercises');
      if (storedExercises) {
        const parsed = JSON.parse(storedExercises);
        if (Array.isArray(parsed)) {
          setExercises(parsed);
        } else {
          throw new Error('Invalid exercises format');
        }
      } else {
        const initialExs = getInitialExercises();
        setExercises(initialExs);
        safeSetItem('lift_progression_exercises', JSON.stringify(initialExs));
      }
    } catch {
      const initialExs = getInitialExercises();
      setExercises(initialExs);
      safeSetItem('lift_progression_exercises', JSON.stringify(initialExs));
    }

    // 2. Workout Splits / Groups & Active Split persistence
    let loadedGroups: WorkoutGroup[] = [];
    try {
      const storedGroups = safeGetItem('lift_progression_groups');
      const storedActiveGroupId = safeGetItem('lift_progression_active_group_id');

      if (storedGroups) {
        const parsed = JSON.parse(storedGroups);
        if (Array.isArray(parsed)) {
          loadedGroups = parsed;
          setGroups(parsed);
        } else {
          throw new Error('Invalid groups format');
        }
      } else {
        loadedGroups = getInitialWorkoutGroups();
        setGroups(loadedGroups);
        safeSetItem('lift_progression_groups', JSON.stringify(loadedGroups));
      }

      if (storedActiveGroupId && (storedActiveGroupId === 'all_exercises' || loadedGroups.some((g) => g.id === storedActiveGroupId))) {
        setActiveGroupId(storedActiveGroupId);
      } else if (loadedGroups.length > 0) {
        setActiveGroupId(loadedGroups[0].id);
      } else {
        setActiveGroupId('all_exercises');
      }
    } catch {
      const initialGps = getInitialWorkoutGroups();
      loadedGroups = initialGps;
      setGroups(initialGps);
      safeSetItem('lift_progression_groups', JSON.stringify(initialGps));
      if (initialGps.length > 0) {
        setActiveGroupId(initialGps[0].id);
      }
    }

    // 3. Workout History (consolidates fragmented individual splits into full workout sessions)
    try {
      const storedHistory = safeGetItem('lift_progression_history');
      if (storedHistory) {
        const parsed = JSON.parse(storedHistory);
        if (Array.isArray(parsed)) {
          const consolidated = consolidateWorkoutHistory(parsed, loadedGroups);
          setHistory(consolidated);
          safeSetItem('lift_progression_history', JSON.stringify(consolidated));
        } else {
          throw new Error('Invalid history format');
        }
      } else {
        const initialHist = getInitialHistory();
        setHistory(initialHist);
        safeSetItem('lift_progression_history', JSON.stringify(initialHist));
      }
    } catch {
      const initialHist = getInitialHistory();
      setHistory(initialHist);
      safeSetItem('lift_progression_history', JSON.stringify(initialHist));
    }

    // 4. Body Measurement Logs
    try {
      const storedBodyLogs = safeGetItem('lift_progression_body_logs');
      if (storedBodyLogs) {
        const parsed = JSON.parse(storedBodyLogs);
        if (Array.isArray(parsed)) {
          setBodyLogs(parsed);
        } else {
          throw new Error('Invalid body logs format');
        }
      } else {
        const initialLogs = getInitialBodyLogs();
        setBodyLogs(initialLogs);
        safeSetItem('lift_progression_body_logs', JSON.stringify(initialLogs));
      }
    } catch {
      const initialLogs = getInitialBodyLogs();
      setBodyLogs(initialLogs);
      safeSetItem('lift_progression_body_logs', JSON.stringify(initialLogs));
    }

    // 5. User Preferences (with safe merging of all schema defaults)
    try {
      const storedPreferences = safeGetItem('lift_progression_preferences');
      if (storedPreferences) {
        const parsed = JSON.parse(storedPreferences);
        const mergedPrefs: UserPreferences = {
          ...defaultPreferences,
          ...parsed,
        };
        setPreferences(mergedPrefs);
        safeSetItem('lift_progression_preferences', JSON.stringify(mergedPrefs));
      } else {
        setPreferences(defaultPreferences);
        safeSetItem('lift_progression_preferences', JSON.stringify(defaultPreferences));
      }
    } catch {
      setPreferences(defaultPreferences);
      safeSetItem('lift_progression_preferences', JSON.stringify(defaultPreferences));
    }
  }, []);

  // Sync state helpers
  const saveExercisesState = (updated: Exercise[]) => {
    setExercises(updated);
    safeSetItem('lift_progression_exercises', JSON.stringify(updated));
  };

  const saveHistoryState = (updated: WorkoutSession[]) => {
    setHistory(updated);
    safeSetItem('lift_progression_history', JSON.stringify(updated));
  };

  const saveGroupsState = (updated: WorkoutGroup[]) => {
    setGroups(updated);
    safeSetItem('lift_progression_groups', JSON.stringify(updated));
  };

  const saveBodyLogsState = (updated: BodyMeasurementLog[]) => {
    setBodyLogs(updated);
    safeSetItem('lift_progression_body_logs', JSON.stringify(updated));
  };

  const savePreferencesState = (updated: UserPreferences) => {
    const merged = { ...defaultPreferences, ...updated };
    setPreferences(merged);
    safeSetItem('lift_progression_preferences', JSON.stringify(merged));
  };

  const handleSetActiveGroupId = (id: string) => {
    setActiveGroupId(id);
    safeSetItem('lift_progression_active_group_id', id);
  };


  // Create or update group/split
  const handleSaveGroup = (name: string) => {
    if (editingGroup) {
      // Edit renamed group
      const updated = groups.map((g) => (g.id === editingGroup.id ? { ...g, name } : g));
      saveGroupsState(updated);
    } else {
      // Create fresh group
      const newGroup: WorkoutGroup = {
        id: `group-${Date.now()}`,
        name,
        exerciseIds: [],
      };
      const updated = [...groups, newGroup];
      saveGroupsState(updated);
      handleSetActiveGroupId(newGroup.id);
    }
    setEditingGroup(null);
  };

  // Delete a group split
  const handleDeleteGroup = (groupId: string) => {
    const updated = groups.filter((g) => g.id !== groupId);
    saveGroupsState(updated);
    if (activeGroupId === groupId) {
      handleSetActiveGroupId(updated.length > 0 ? updated[0].id : 'all_exercises');
    }
  };

  // Import a shared split
  const handleImportSplit = (newGroup: WorkoutGroup, exercisesToSave: Exercise[]) => {
    saveExercisesState(exercisesToSave);
    const updatedGroups = [...groups, newGroup];
    saveGroupsState(updatedGroups);
    handleSetActiveGroupId(newGroup.id);
    showBanner(`Split "${newGroup.name}" imported with ${newGroup.exerciseIds.length} lifts!`, 'success');
  };

  // Associate existing exercises with a split
  const handleSaveLinkedExercises = (exerciseIds: string[]) => {
    if (!linkingGroup) return;
    const updated = groups.map((g) => {
      if (g.id === linkingGroup.id) {
        return { ...g, exerciseIds };
      }
      return g;
    });
    saveGroupsState(updated);
    setLinkingGroup(null);
  };

  // Reorder exercises inside a split
  const handleReorderGroupExercises = (groupId: string, newExerciseIds: string[]) => {
    const updated = groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, exerciseIds: newExerciseIds };
      }
      return g;
    });
    saveGroupsState(updated);
  };

  // Reorder global exercises
  const handleReorderGlobalExercises = (newExercises: Exercise[]) => {
    saveExercisesState(newExercises);
  };

  // Create or update exercise
  const handleSaveExercise = (exercise: Exercise, pairedExerciseId?: string) => {
    const exists = exercises.some((e) => e.id === exercise.id);
    const partnerId = pairedExerciseId || exercise.supersetWithExerciseId;
    const previous = exercises.find((e) => e.id === exercise.id);
    const oldPartnerId = previous?.supersetWithExerciseId;

    let updated: Exercise[];
    if (exists) {
      updated = exercises.map((e) => {
        if (e.id === exercise.id) {
          return exercise;
        }
        // If old partner was unlinked or switched, clear old partner's link
        if (oldPartnerId && e.id === oldPartnerId && (!exercise.isSuperset || oldPartnerId !== partnerId)) {
          return {
            ...e,
            isSuperset: false,
            supersetWithExerciseId: undefined,
            supersetTag: undefined,
          };
        }
        // If newly paired partner, link bidirectionally
        if (exercise.isSuperset && partnerId && e.id === partnerId) {
          return {
            ...e,
            isSuperset: true,
            supersetWithExerciseId: exercise.id,
            supersetTag: exercise.supersetTag || e.supersetTag || 'Superset A',
          };
        }
        return e;
      });
    } else {
      updated = [...exercises, exercise];
      // If newly created exercise was paired with an existing exercise
      if (exercise.isSuperset && partnerId) {
        updated = updated.map((e) => {
          if (e.id === partnerId) {
            return {
              ...e,
              isSuperset: true,
              supersetWithExerciseId: exercise.id,
              supersetTag: exercise.supersetTag || e.supersetTag || 'Superset A',
            };
          }
          return e;
        });
      }
    }
    saveExercisesState(updated);

    // If we've spawned this while looking inside a specific group, auto-associate it!
    if (!exists && associateNewExerciseWithGroup) {
      const updatedGroups = groups.map((g) => {
        if (g.id === associateNewExerciseWithGroup) {
          if (!g.exerciseIds.includes(exercise.id)) {
            return { ...g, exerciseIds: [...g.exerciseIds, exercise.id] };
          }
        }
        return g;
      });
      saveGroupsState(updatedGroups);
      setAssociateNewExerciseWithGroup(null);
    }

    setEditingExercise(null);
  };

  // Delete exercise from entire database
  const handleDeleteExercise = (exerciseId: string) => {
    const updatedExs = exercises
      .filter((e) => e.id !== exerciseId)
      .map((e) => {
        if (e.supersetWithExerciseId === exerciseId) {
          return {
            ...e,
            isSuperset: false,
            supersetWithExerciseId: undefined,
            supersetTag: undefined,
          };
        }
        return e;
      });
    saveExercisesState(updatedExs);

    // Clean reference from all groups
    const updatedGps = groups.map((g) => ({
      ...g,
      exerciseIds: g.exerciseIds.filter((id) => id !== exerciseId),
    }));
    saveGroupsState(updatedGps);
  };

  // Trigger set logging end / save session
  const handleSaveWorkoutSession = (
    sets: PerformedSet[],
    finalWorkingWeight: number,
    note?: string,
    meta?: { startedAt?: string; completedAt?: string }
  ) => {
    if (!activeLoggingExercise) return;

    // Check if the weight actually progressed
    const progressed = finalWorkingWeight > activeLoggingExercise.workingWeight;

    const completionTime = meta?.completedAt || new Date().toISOString();
    const nowMs = new Date(completionTime).getTime();

    const maxWeightInSession = sets.length > 0 
      ? Math.max(...sets.map((s) => s.weight)) 
      : activeLoggingExercise.workingWeight;

    const newExSession: ExerciseSession = {
      exerciseId: activeLoggingExercise.id,
      performedWeight: maxWeightInSession,
      sets: sets,
      note: note,
      completedAt: completionTime,
    };

    // Determine current split
    const currentSplitId = activeGroupId !== 'all_exercises' ? activeGroupId : undefined;
    const matchingGroup = groups.find((g) => g.exerciseIds.includes(activeLoggingExercise.id));
    const resolvedSplitId = currentSplitId || matchingGroup?.id;

    // Check if there is an existing ongoing/today session to merge into
    const candidateIdx = history.findIndex((session) => {
      const sessionDate = new Date(session.date);
      const sessionEndDate = new Date(session.endTime || session.date);

      // Must be on the exact same calendar day
      const isSameDay = sessionDate.toDateString() === new Date(completionTime).toDateString();
      if (!isSameDay) return false;

      const hoursSinceLast = (nowMs - sessionEndDate.getTime()) / (1000 * 60 * 60);

      // If completed within 3.5 hours of previous exercise on same day -> part of same workout session
      if (hoursSinceLast >= 0 && hoursSinceLast <= 3.5) {
        return true;
      }

      // If in the same split on the same calendar day (within 6 hours)
      const matchesSplit =
        (resolvedSplitId && session.splitId === resolvedSplitId) ||
        (session.splitId &&
          groups.find((g) => g.id === session.splitId)?.exerciseIds.includes(activeLoggingExercise.id));

      if (matchesSplit && hoursSinceLast >= 0 && hoursSinceLast <= 6) {
        return true;
      }

      return false;
    });

    let updatedHistory: WorkoutSession[];

    if (candidateIdx !== -1) {
      // Merge with existing workout session: keep the time of the first workout, update time of last workout
      const existing = history[candidateIdx];
      const sessionStartTime = existing.startTime || existing.date;
      const sessionEndTime = completionTime;
      const startMs = new Date(sessionStartTime).getTime();
      const endMs = new Date(sessionEndTime).getTime();
      const durationMinutes = Math.max(1, Math.round((endMs - startMs) / 60000));

      // Update or append exercise in the session
      const existingExIdx = existing.exercises.findIndex((e) => e.exerciseId === activeLoggingExercise.id);
      let updatedExercises: ExerciseSession[];
      if (existingExIdx !== -1) {
        updatedExercises = existing.exercises.map((e, idx) => (idx === existingExIdx ? newExSession : e));
      } else {
        updatedExercises = [...existing.exercises, newExSession];
      }

      const updatedSession: WorkoutSession = {
        ...existing,
        startTime: sessionStartTime,
        endTime: sessionEndTime,
        durationMinutes,
        splitId: existing.splitId || resolvedSplitId,
        exercises: updatedExercises,
      };

      updatedHistory = history.map((s, idx) => (idx === candidateIdx ? updatedSession : s));
    } else {
      // First exercise of a new workout session:
      // Start time and end time are both the completion time of this first workout
      const initialDuration = meta?.startedAt
        ? Math.max(0, Math.round((nowMs - new Date(meta.startedAt).getTime()) / 60000))
        : 0;

      const newWorkoutSession: WorkoutSession = {
        id: `session-${Date.now()}`,
        date: completionTime,
        startTime: completionTime, // Time when completing the first workout
        endTime: completionTime,   // Time of the last workout
        durationMinutes: initialDuration,
        splitId: resolvedSplitId,
        exercises: [newExSession],
      };

      updatedHistory = [newWorkoutSession, ...history];
    }

    saveHistoryState(updatedHistory);

    // Update weight progression inside master exercise state
    const updatedExercises = exercises.map((ex) => {
      if (ex.id === activeLoggingExercise.id) {
        return {
          ...ex,
          workingWeight: finalWorkingWeight,
        };
      }
      return ex;
    });
    saveExercisesState(updatedExercises);

    // If weights were auto-progressed, show a toast to notify!
    if (progressed) {
      setPromotionToast({
        name: activeLoggingExercise.name,
        oldWeight: activeLoggingExercise.workingWeight,
        newWeight: finalWorkingWeight,
      });
      // dismiss after 5 seconds
      setTimeout(() => {
        setPromotionToast(null);
      }, 5000);
    }

    // Reset active logging controller
    setActiveLoggingExercise(null);
  };

  // Clear all data back to clean empty slate (deletes all preloaded lifts)
  const handleClearAllData = () => {
    setExercises([]);
    safeSetItem('lift_progression_exercises', JSON.stringify([]));

    setHistory([]);
    safeSetItem('lift_progression_history', JSON.stringify([]));

    setGroups([]);
    safeSetItem('lift_progression_groups', JSON.stringify([]));

    setBodyLogs([]);
    safeSetItem('lift_progression_body_logs', JSON.stringify([]));

    handleSetActiveGroupId('all_exercises');
    setActiveTab('workouts');
    showBanner('All preloaded lifts and data cleared. You have a fresh slate!', 'success');
  };

  // Restore preloaded sample exercises and splits
  const handleRestoreSampleData = () => {
    const initialExs = getInitialExercises();
    const initialGps = getInitialWorkoutGroups();
    const initialHist = getInitialHistory();
    const initialLogs = getInitialBodyLogs();

    saveExercisesState(initialExs);
    saveGroupsState(initialGps);
    saveHistoryState(initialHist);
    saveBodyLogsState(initialLogs);
    if (initialGps.length > 0) {
      handleSetActiveGroupId(initialGps[0].id);
    } else {
      handleSetActiveGroupId('all_exercises');
    }
    showBanner('Sample lifts and splits restored successfully!', 'success');
  };

  // Body stat tracker operations
  const handleSaveBodyLog = (newLog: BodyMeasurementLog) => {
    let updated: BodyMeasurementLog[];

    // Check if modifying an existing log by ID first
    const existingByIdIdx = bodyLogs.findIndex((l) => l.id === newLog.id);
    if (existingByIdIdx !== -1) {
      updated = bodyLogs.map((l) => (l.id === newLog.id ? newLog : l));
    } else {
      const dateKey = new Date(newLog.date).toDateString();
      const existingIdx = bodyLogs.findIndex((l) => new Date(l.date).toDateString() === dateKey);

      if (existingIdx !== -1) {
        const existing = bodyLogs[existingIdx];
        const merged: BodyMeasurementLog = {
          ...existing,
          ...newLog,
          id: existing.id,
          note: newLog.note 
            ? (existing.note && existing.note !== newLog.note ? `${existing.note} | ${newLog.note}` : newLog.note) 
            : existing.note
        };

        // Ensure explicit newer values merge cleanly over old ones
        (Object.keys(newLog) as Array<keyof BodyMeasurementLog>).forEach((k) => {
          if (newLog[k] !== undefined) {
            (merged as any)[k] = newLog[k];
          }
        });

        updated = bodyLogs.map((l) => (l.id === existing.id ? merged : l));
      } else {
        updated = [...bodyLogs, newLog];
      }
    }

    saveBodyLogsState(updated);
  };

  const handleDeleteBodyLog = (id: string) => {
    const updated = bodyLogs.filter((l) => l.id !== id);
    saveBodyLogsState(updated);
  };

  // Delete individual exercise log / session from history
  const handleDeleteExerciseLog = (exerciseId: string, sessionId: string) => {
    const updatedHistory = history.map((session) => {
      if (session.id === sessionId) {
        const updatedExs = session.exercises.filter((ex) => ex.exerciseId !== exerciseId);
        return {
          ...session,
          exercises: updatedExs,
        };
      }
      return session;
    }).filter((session) => session.exercises.length > 0);

    saveHistoryState(updatedHistory);
  };

  // Export backup data as a JSON file
  const handleExportData = () => {
    const backup = {
      exercises,
      history,
      groups,
      bodyLogs,
      preferences,
      version: '1.0.0',
      exportedAt: new Date().toISOString()
    };
    const datastr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", datastr);
    downloadAnchor.setAttribute("download", `lift_logic_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import backup data from an uploaded file
  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && typeof parsed === 'object') {
          // Validate structure
          if (Array.isArray(parsed.exercises)) {
            setExercises(parsed.exercises);
            safeSetItem('lift_progression_exercises', JSON.stringify(parsed.exercises));
          }
          if (Array.isArray(parsed.history)) {
            setHistory(parsed.history);
            safeSetItem('lift_progression_history', JSON.stringify(parsed.history));
          }
          if (Array.isArray(parsed.groups)) {
            setGroups(parsed.groups);
            safeSetItem('lift_progression_groups', JSON.stringify(parsed.groups));
            if (parsed.groups.length > 0) {
              handleSetActiveGroupId(parsed.groups[0].id);
            }
          }
          if (Array.isArray(parsed.bodyLogs)) {
            setBodyLogs(parsed.bodyLogs);
            safeSetItem('lift_progression_body_logs', JSON.stringify(parsed.bodyLogs));
          }
          if (parsed.preferences && typeof parsed.preferences === 'object') {
            const mergedPrefs = { ...defaultPreferences, ...parsed.preferences };
            setPreferences(mergedPrefs);
            safeSetItem('lift_progression_preferences', JSON.stringify(mergedPrefs));
          }
          showBanner('Data imported successfully!', 'success');
        } else {
          showBanner('Invalid backup file structure.', 'error');
        }
      } catch (err) {
        showBanner('Failed to parse backup file. Please make sure it is a valid backup JSON.', 'error');
      }
    };
    fileReader.readAsText(file);
    // clear input value to allow uploading same file again
    e.target.value = '';
  };

  // Compute summary metrics for motivation panel
  const getWorkoutSummaryStats = () => {
    const totalSessions = history.length;
    let daysSinceLast = '—';
    if (totalSessions > 0) {
      const sorted = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const lastDate = new Date(sorted[0].date);
      const diffMs = new Date().getTime() - lastDate.getTime();
      const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
      daysSinceLast = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Yesterday' : `${diffDays}d ago`;
    }

    return {
      totalSessions,
      daysSinceLast,
      totalExercises: exercises.length,
    };
  };

  const stats = getWorkoutSummaryStats();

  // Find the selected active split group
  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const activeGroupExercises = activeGroup
    ? activeGroup.exerciseIds
        .map((id) => exercises.find((ex) => ex.id === id))
        .filter((ex): ex is Exercise => Boolean(ex))
    : exercises;

  return (
    <div className="relative min-h-screen text-zinc-100 font-sans antialiased overflow-x-clip">
      {/* Nature Background with Liquid Glass Scrim */}
      <NatureBackground
        selectedId={preferences.selectedBackgroundId}
        autoRotate={preferences.autoRotateBackground}
        intensity={preferences.glassIntensity}
        reduceMotion={preferences.reduceMotion}
      />

      {/* Persistent Navigation (Top Bar on Desktop, Floating Capsule on Mobile) */}
      <Navigation
        activeTab={activeTab}
        isKeyboardOpen={isKeyboardOpen}
        isHidden={
          Boolean(
            activeLoggingExercise ||
            isSplitHistoryOpen ||
            editingExercise !== null ||
            isLoggingBodyStats ||
            editingGroup !== null ||
            linkingGroup !== null ||
            sharingGroup !== null ||
            isImportModalOpen ||
            analyticsExercise !== null
          )
        }
        onSelectTab={(tab) => {
          if (isLoggingBodyStats) {
            setIsLoggingBodyStats(false);
          }
          setActiveTab(tab);
        }}
        quickStat={
          bodyLogs.length > 0 && bodyLogs[0].weight
            ? `${bodyLogs[0].weight} ${preferences.weightUnit}`
            : `${stats.totalSessions} sessions`
        }
      />

      {/* Main Viewport Container - disappears when Progression Analytics is open */}
      <main className={`relative z-10 w-full max-w-xl mx-auto px-4 sm:px-6 pt-4 pb-28 md:pt-20 md:pb-12 min-h-screen flex flex-col transition-opacity duration-300 ${
        analyticsExercise ? 'opacity-0 pointer-events-none invisible' : 'opacity-100'
      }`}>
        <div className="w-full flex-1">
          <AnimatePresence mode="wait">
            {activeTab === 'workouts' && (
              <motion.div
                key="workouts-tab"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <WorkoutView
                  exercises={exercises}
                  history={history}
                  groups={groups}
                  activeGroupId={activeGroupId}
                  setActiveGroupId={handleSetActiveGroupId}
                  promotionToast={promotionToast}
                  appBannerMessage={appBannerMessage}
                  onStartLogging={(ex) => setActiveLoggingExercise(ex)}
                  onEditExercise={(ex) => {
                    setAssociateNewExerciseWithGroup(activeGroupId !== 'all_exercises' ? activeGroupId : null);
                    setEditingExercise(ex);
                  }}
                  onDeleteExercise={handleDeleteExercise}
                  onDeleteExerciseLog={handleDeleteExerciseLog}
                  onOpenAnalytics={(ex) => setAnalyticsExercise(ex)}
                  onShareGroup={(g) => setSharingGroup(g)}
                  onOpenImport={() => {
                    setPreloadedImportPayload(null);
                    setIsImportModalOpen(true);
                  }}
                  onEditGroup={(g) => setEditingGroup(g)}
                  onDeleteGroup={handleDeleteGroup}
                  onLinkGroup={(g) => setLinkingGroup(g)}
                  onReorderGroupExercises={handleReorderGroupExercises}
                  onReorderGlobalExercises={handleReorderGlobalExercises}
                  pendingDeleteGroupId={pendingDeleteGroupId}
                  setPendingDeleteGroupId={setPendingDeleteGroupId}
                  isSplitHistoryOpen={isSplitHistoryOpen}
                  setIsSplitHistoryOpen={setIsSplitHistoryOpen}
                />
              </motion.div>
            )}

            {activeTab === 'body' && (
              <motion.div
                key="body-tab"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <BodyTracker
                  logs={bodyLogs}
                  preferences={preferences}
                  onSaveLog={handleSaveBodyLog}
                  onDeleteLog={handleDeleteBodyLog}
                  onUpdatePreferences={savePreferencesState}
                  isLoggingBodyStats={isLoggingBodyStats}
                  setIsLoggingBodyStats={setIsLoggingBodyStats}
                />
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div
                key="settings-tab"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <SettingsView
                  preferences={preferences}
                  onUpdatePreferences={savePreferencesState}
                  onExportData={handleExportData}
                  onImportData={handleImportData}
                  onClearAllData={handleClearAllData}
                  onRestoreSampleData={handleRestoreSampleData}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Active Set Logger Pop-up Screen (Centered Modal) */}
        <AnimatePresence>
          {activeLoggingExercise && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="active-logger-title"
              className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/60 backdrop-blur-md overflow-y-auto"
              onClick={() => setActiveLoggingExercise(null)}
            >
              <motion.div
                key="logger"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-lg my-auto relative"
                onClick={(e) => e.stopPropagation()}
              >
                <ActiveSetLogger
                  exercise={activeLoggingExercise}
                  partnerExercise={
                    activeLoggingExercise.supersetWithExerciseId
                      ? exercises.find((e) => e.id === activeLoggingExercise.supersetWithExerciseId)
                      : undefined
                  }
                  onSaveSession={handleSaveWorkoutSession}
                  onCancel={() => setActiveLoggingExercise(null)}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Modal for Creating or Editing Exercises */}
        {editingExercise !== null && (
          <ExerciseModal
            exercise={editingExercise}
            allExercises={exercises}
            onSave={handleSaveExercise}
            onClose={() => {
              setEditingExercise(null);
              setAssociateNewExerciseWithGroup(null);
            }}
          />
        )}

        {/* Modal for Creating or Editing splits */}
        {editingGroup !== null && (
          <GroupModal
            group={editingGroup}
            onSave={handleSaveGroup}
            onClose={() => setEditingGroup(null)}
          />
        )}

        {/* Modal for mapping exercises inside a split */}
        {linkingGroup !== null && (
          <LinkExerciseModal
            group={linkingGroup}
            allExercises={exercises}
            onSave={handleSaveLinkedExercises}
            onCreateNew={() => {
              setAssociateNewExerciseWithGroup(linkingGroup.id);
              setEditingExercise(undefined);
              setLinkingGroup(null); // safely pivot
            }}
            onClose={() => setLinkingGroup(null)}
          />
        )}
      </main>

      {/* Progression Analytics Modal (hides background scenery and main feed for total focus) */}
      {analyticsExercise && (
        <ProgressionAnalyticsModal
          isOpen={Boolean(analyticsExercise)}
          onClose={() => setAnalyticsExercise(null)}
          exercise={analyticsExercise}
          history={history}
          onDeleteLog={handleDeleteExerciseLog}
        />
      )}

      {/* Share Split Modal (history and weights strictly excluded) */}
      {sharingGroup && (
        <ShareSplitModal
          isOpen={Boolean(sharingGroup)}
          onClose={() => setSharingGroup(null)}
          group={sharingGroup}
          allExercises={exercises}
        />
      )}

      {/* Import Split Modal */}
      <ImportSplitModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setPreloadedImportPayload(null);
        }}
        preloadedPayload={preloadedImportPayload}
        existingExercises={exercises}
        existingGroups={groups}
        weightUnit={preferences.weightUnit}
        onImportSplit={handleImportSplit}
      />
    </div>
  );
}
