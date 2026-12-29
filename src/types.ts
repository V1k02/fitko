/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Exercise {
  id: string;
  name: string;
  workingWeight: number; // Current working weight in kg/lbs
  incrementSize: number; // e.g., 2.5 or 5
  targetMinReps: number; // e.g., 8
  targetMaxReps: number; // e.g., 10
  numberOfSets: number;  // e.g., 3
  isSuperset?: boolean;
  supersetWithExerciseId?: string; // ID of paired exercise
  supersetTag?: string; // e.g., 'Superset A', 'Superset 1', or custom label
  alternativeOf?: string; // ID of the main lift this one can stand in for
  activeAlternativeId?: string; // On a main lift: the alternative currently swiped to
}

export interface WorkoutGroup {
  id: string;
  name: string;
  exerciseIds: string[]; // List of exercise IDs in this group
}

export interface PerformedSet {
  reps: number;
  weight: number;
  timestamp: string; // ISO timestamp
}

export interface ExerciseSession {
  exerciseId: string;
  performedWeight: number;
  sets: PerformedSet[];
  note?: string; // Optional user note for this exercise session
  completedAt?: string; // ISO timestamp when this specific exercise was completed
}

export interface WorkoutSession {
  id: string;
  date: string; // ISO timestamp of the workout date
  exercises: ExerciseSession[];
  startTime?: string; // ISO timestamp when completing the first workout/exercise
  endTime?: string;   // ISO timestamp when completing the last workout/exercise
  durationMinutes?: number; // Total workout length in minutes
  splitId?: string;   // Associated split/routine ID
}

export interface BodyMeasurementLog {
  id: string;
  date: string; // ISO timestamp
  weight?: number; // in kg or lbs
  arms?: number; // Biceps size in cm or in
  chest?: number; // Chest size in cm or in
  waist?: number; // Waist size in cm or in
  back?: number; // Back/Shoulders in cm or in
  thighs?: number; // Thighs in cm or in
  calves?: number; // Calves in cm or in
  note?: string;
}

export interface UserPreferences {
  weightUnit: 'kg' | 'lbs';
  sizeUnit: 'cm' | 'in';
  targetWeight?: number; // Optional target weight in user's preferred unit
  targetWeeklyRate?: number; // Optional target weekly rate (e.g. +0.25 kg/week)
  selectedBackgroundId?: string; // ID from NATURE_BACKGROUNDS
  glassIntensity?: 'subtle' | 'balanced' | 'deep';
  reduceMotion?: boolean;
  autoRotateBackground?: boolean;
}

export type WeightTimePeriod = '7d' | '30d' | '3m' | '6m' | '1y' | 'all';

export interface WeeklyWeightData {
  weekKey: string;
  startDate: Date;
  endDate: Date;
  dateRangeLabel: string;
  averageWeight: number;
  daysCount: number;
  measurementsCount: number;
  changeFromPrevious: number | null; // null for first recorded week
  formattedChange: string;
  midpointTime: number; // timestamp in ms for graph x-axis
}

export interface WeightAnalyticsSummary {
  period: WeightTimePeriod;
  periodLabel: string;
  totalMeasurements: number;
  totalWeeks: number;
  currentAverageWeight: number | null;
  startingAverageWeight: number | null;
  totalChange: number | null;
  averageWeeklyChange: number | null;
  regressionWeeklyTrend: number | null; // slope from linear regression (kg/week or lbs/week)
  trendStatus: 'gaining' | 'losing' | 'maintaining' | 'insufficient_data';
  rateComparison: 'below_target' | 'on_target' | 'above_target' | 'no_target';
  targetWeight: number | null;
  remainingWeight: number | null;
  estimatedDate: Date | null;
  estimatedWeeks: number | null;
  weeklyData: WeeklyWeightData[];
  rawMeasurements: Array<{
    id: string;
    date: Date;
    dateStr: string;
    weight: number;
  }>;
}

export interface SharedSplitExercise {
  name: string;
  numberOfSets: number;
  targetMinReps: number;
  targetMaxReps: number;
  incrementSize?: number;
  isSuperset?: boolean;
  supersetTag?: string;
  supersetPartnerName?: string;
}

export interface SharedSplitPayload {
  version: 1;
  splitName: string;
  exercises: SharedSplitExercise[];
  createdAt?: string;
  // NOTE: Workout history, logs, working weights, and user target weights are strictly excluded
}

