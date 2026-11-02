import React, { useState, useRef } from 'react';
import { Exercise, PerformedSet } from '../types';
import { formatWeight } from '../utils/workoutUtils';
import { Plus, Minus, Check, X, Save, MessageSquare, Dumbbell, Zap } from 'lucide-react';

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

  const allCompleted = sets.length > 0 && sets.every((s) => s.completed);

  // Auto-progression suggestion calculation
  // For assisted exercises (incrementSize < 0, e.g. 40kg assistance, step -2.5kg):
  // Performing sets at current assistance or less (harder) satisfies progression requirement
  const isAssisted = exercise.incrementSize < 0;
  const hitTargetMaxOnAll =
    sets.length > 0 &&
    sets.every((s) => {
      if (!s.completed || s.reps < exercise.targetMaxReps) return false;
      if (isAssisted && exercise.workingWeight > 0) {
        return s.weight <= exercise.workingWeight;
      }
      return s.weight >= exercise.workingWeight;
    });

  const nextCalculated = exercise.workingWeight + exercise.incrementSize;
  const suggestedWeight = hitTargetMaxOnAll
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
    const finalWeightToSave = hitTargetMaxOnAll ? suggestedWeight : sessionWorkingWeight;

    onSaveSession(formattedSets, finalWeightToSave, note.trim() || undefined, {
      startedAt: openedAtRef.current,
      completedAt,
    });
  };

  return (
    <div className="glass-primary rounded-3xl p-5 sm:p-7 shadow-2xl flex flex-col gap-5 sm:gap-6 select-none max-w-lg mx-auto w-full max-h-[90vh] overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/25 shrink-0">
            <Dumbbell size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h2 id="active-logger-title" className="text-lg font-bold text-white tracking-tight leading-tight">{exercise.name}</h2>
            <p className="text-xs font-mono font-medium text-white/50 mt-0.5">
              Target: {exercise.numberOfSets} sets @ {exercise.targetMinReps}–{exercise.targetMaxReps} reps ({exercise.workingWeight}kg)
            </p>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="text-white/40 hover:text-white p-2 rounded-xl hover:bg-white/10 cursor-pointer active:scale-95 transition-all"
        >
          <X size={18} />
        </button>
      </div>

      {/* Superset Notice */}
      {exercise.isSuperset && (
        <div className="p-3.5 rounded-2xl bg-amber-500/[0.08] border border-amber-500/25 flex items-center gap-3 animate-in fade-in duration-200">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
            <Zap size={14} className="fill-amber-400 text-amber-400" />
          </div>
          <div className="text-xs leading-snug">
            <span className="font-bold text-amber-300 font-mono text-[10px] uppercase block tracking-wider">
              {exercise.supersetTag || 'Superset Active'}
            </span>
            <span className="text-white/80 text-[11px]">
              {partnerExercise
                ? `Alternate sets with ${partnerExercise.name} (${partnerExercise.workingWeight}kg) with minimal rest.`
                : 'Superset mode active. Move straight to your paired lift after each set.'}
            </span>
          </div>
        </div>
      )}

      {/* Sets List */}
      <div className="space-y-3">
        {sets.map((set, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-2xl border transition-all ${
              set.completed
                ? 'bg-emerald-500/[0.08] border-emerald-500/35 shadow-sm'
                : 'bg-white/[0.04] border-white/[0.07]'
            }`}
          >
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              {/* Set Info & Status Checkbox Button */}
              <div className="flex items-center gap-3.5">
                <button
                  onClick={() => toggleSetCompleted(idx)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer border active:scale-90 transition-all ${
                    set.completed
                      ? 'bg-emerald-500 text-zinc-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-white/[0.06] text-white/50 hover:text-white hover:bg-white/10 border-white/10'
                  }`}
                >
                  <Check size={20} strokeWidth={set.completed ? 3.5 : 2} />
                </button>
                <div>
                  <span className={`text-xs font-bold font-mono tracking-wide ${set.completed ? 'text-emerald-400' : 'text-white/90'}`}>
                    SET {idx + 1}
                  </span>
                  <span className="text-[11px] text-white/40 block font-medium mt-0.5">
                    {set.completed ? 'Completed' : 'Tap to finish'}
                  </span>
                </div>
              </div>

              {/* Adjusters Layout */}
              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                {/* Weight Adjuster */}
                <div className="flex flex-col items-center flex-1 sm:flex-none">
                  <span className="text-[9px] font-mono font-semibold text-white/40 uppercase tracking-wider mb-1 self-start sm:self-center">
                    Weight
                  </span>
                  <div className="flex items-center bg-black/30 border border-white/10 rounded-xl p-1 shrink-0 w-full sm:w-auto justify-between">
                    <button
                      onClick={() => updateSetWeight(idx, -(Math.abs(exercise.incrementSize) || 2.5))}
                      className="w-8.5 h-8.5 sm:w-9 sm:h-9 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                      title="Decrease set weight"
                    >
                      <Minus size={13} strokeWidth={2.5} />
                    </button>
                    <span className="px-2 text-center text-xs font-bold font-mono text-white min-w-[54px] tabular-nums">
                      {set.weight}
                      <span className="text-[10px] text-white/40 font-normal ml-0.5">kg</span>
                    </span>
                    <button
                      onClick={() => updateSetWeight(idx, Math.abs(exercise.incrementSize) || 2.5)}
                      className="w-8.5 h-8.5 sm:w-9 sm:h-9 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                      title="Increase set weight"
                    >
                      <Plus size={13} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>

                {/* Reps Adjuster */}
                <div className="flex flex-col items-center flex-1 sm:flex-none">
                  <span className="text-[9px] font-mono font-semibold text-white/40 uppercase tracking-wider mb-1 self-start sm:self-center">
                    Reps
                  </span>
                  <div className="flex items-center bg-black/30 border border-white/10 rounded-xl p-1 shrink-0 w-full sm:w-auto justify-between">
                    <button
                      onClick={() => updateSetReps(idx, -1)}
                      className="w-8.5 h-8.5 sm:w-9 sm:h-9 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                    >
                      <Minus size={13} strokeWidth={2.5} />
                    </button>
                    <span className="px-2 text-center text-xs font-bold font-mono text-white min-w-[36px] tabular-nums">
                      {set.reps}
                    </span>
                    <button
                      onClick={() => updateSetReps(idx, 1)}
                      className="w-8.5 h-8.5 sm:w-9 sm:h-9 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                    >
                      <Plus size={13} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {allCompleted && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Auto program calculation display */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex flex-col gap-2.5">
            <span className="text-[10px] font-mono font-semibold tracking-wider text-white/50 uppercase block">
              Working Weight Outcome
            </span>
            
            {hitTargetMaxOnAll ? (
              <div className="flex items-start gap-2.5">
                <span className="text-xl">🎉</span>
                <div>
                  <p className="text-xs font-bold text-emerald-400">Target hit on all sets!</p>
                  <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
                    Working weight will auto-promote by{' '}
                    <strong className={isAssisted ? 'text-cyan-400 font-mono' : 'text-white font-mono'}>
                      {exercise.incrementSize > 0 ? `+${exercise.incrementSize}` : `${exercise.incrementSize}`}kg
                    </strong>{' '}
                    {isAssisted && <span className="text-cyan-300 font-medium text-[11px]">(less assistance) </span>}
                    to{' '}
                    <strong className="text-emerald-400 font-mono">{suggestedWeight}kg</strong> for your next session.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <span className="text-xs text-white/70 font-medium">Keep same working weight?</span>
                <div className="flex items-center bg-black/30 border border-white/10 rounded-xl p-1">
                  <button
                    onClick={() => setSessionWorkingWeight((w) => exercise.workingWeight < 0 ? w - (Math.abs(exercise.incrementSize) || 2.5) : Math.max(0, w - (Math.abs(exercise.incrementSize) || 2.5)))}
                    className="w-7.5 h-7.5 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                    title="Decrease working weight"
                  >
                    <Minus size={11} strokeWidth={2.5} />
                  </button>
                  <span className="w-16 text-center text-xs font-bold font-mono text-white tabular-nums">
                    {sessionWorkingWeight}kg
                  </span>
                  <button
                    onClick={() => setSessionWorkingWeight((w) => w + (Math.abs(exercise.incrementSize) || 2.5))}
                    className="w-7.5 h-7.5 bg-white/[0.08] hover:bg-white/[0.15] text-white rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-all text-xs"
                    title="Increase working weight"
                  >
                    <Plus size={11} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Session Notes */}
          <div className="flex gap-2 p-3.5 bg-black/25 rounded-2xl border border-white/[0.08] focus-within:border-emerald-400/50 transition-colors">
            <MessageSquare size={16} className="text-white/40 shrink-0 mt-0.5" />
            <textarea
              placeholder="Add workout notes, feeling, RPE, or details..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="bg-transparent border-0 text-base sm:text-xs w-full text-white placeholder-white/40 focus:outline-none resize-none font-sans select-text"
            />
          </div>
        </div>
      )}

      {/* Footer Controls */}
      <div className="grid grid-cols-2 gap-3.5 mt-1">
        <button
          onClick={onCancel}
          className="py-3 px-4 border border-white/10 hover:bg-white/[0.08] text-white/70 hover:text-white rounded-2xl text-xs font-semibold transition active:scale-95 cursor-pointer text-center"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-2xl text-xs transition active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
        >
          <Save size={14} strokeWidth={2.5} />
          Save Sets
        </button>
      </div>
    </div>
  );

};
