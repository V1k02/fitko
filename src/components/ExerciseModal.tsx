import React, { useState, useEffect } from 'react';
import { Exercise } from '../types';
import { X, Save, Dumbbell, Sparkles, Zap, Link2 } from 'lucide-react';

interface ExerciseModalProps {
  exercise?: Exercise | null; // undefined/null indicates creating a new exercise
  allExercises?: Exercise[];
  onSave: (exercise: Exercise, pairedExerciseId?: string) => void;
  onClose: () => void;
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

  // Filter out the current exercise from available partner options
  const partnerOptions = (allExercises || []).filter(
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

    onSave(savedExercise, isSuperset && supersetWithExerciseId ? supersetWithExerciseId : undefined);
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

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div 
        id="modal-exercise"
        className="w-full max-w-sm glass-primary border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] select-none"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500/15 p-2 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Dumbbell size={18} />
            </div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight font-mono">
              {isEdit ? 'Edit Exercise' : 'Create New Lift'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white p-1.5 rounded-xl hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0 [scrollbar-width:thin] select-text">
          {/* Exercise Name */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block">
              Lift Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Incline Dumbbell Press"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-2xl py-3 px-4 text-base sm:text-xs font-semibold text-white placeholder-white/30 transition focus:outline-none"
            />
          </div>

          {/* Working Weight & Increment Row - Compact Side-by-Side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block truncate">
                Current Weight (kg)
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={workingWorkingWeightInputValue}
                onChange={(e) => setWorkingWorkingWeightInputValue(e.target.value)}
                onBlur={() => {
                  const val = parseFloat(workingWorkingWeightInputValue);
                  setWorkingWeight(isNaN(val) ? 0 : val);
                }}
                className="w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border border-white/10 focus:border-emerald-400/50 rounded-2xl py-3 px-3.5 text-base sm:text-xs font-bold font-mono text-white transition focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block truncate">
                Progression Step (kg)
              </label>
              <div className="relative flex items-center">
                <input
                  type="number"
                  step="0.5"
                  required
                  placeholder="e.g. 2.5 or -2.5"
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
                  className={`w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border rounded-2xl py-3 pl-3.5 pr-8 text-base sm:text-xs font-bold font-mono text-white transition focus:outline-none ${
                    Number(incrementInputValue) < 0
                      ? 'border-cyan-500/40 focus:border-cyan-400 text-cyan-300'
                      : 'border-white/10 focus:border-emerald-400/50'
                  }`}
                />
                {/* Quick sign toggle button */}
                <button
                  type="button"
                  onClick={() => {
                    const val = parseFloat(incrementInputValue) || 2.5;
                    const toggled = -val;
                    setIncrementInputValue(String(toggled));
                    setIncrementSize(toggled);
                  }}
                  className="absolute right-1.5 px-1.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-[11px] font-mono font-bold transition-all cursor-pointer"
                  title="Toggle positive/negative for assisted exercise"
                >
                  ±
                </button>
              </div>
            </div>
          </div>

          {/* Number of Sets */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block">
              Target Sets Number
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => {
                const active = numberOfSets === num;
                return (
                  <button
                    type="button"
                    key={num}
                    onClick={() => setNumberOfSets(num)}
                    className={`flex-1 text-center py-2.5 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-zinc-950 font-bold shadow-md shadow-emerald-500/20'
                        : 'bg-white/[0.06] border border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reps Targets range selection */}
          <div className="space-y-2 bg-white/[0.04] border border-white/10 p-4 rounded-2xl">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block mb-1">
              Set Repetition Targets
            </label>
            <div className="grid grid-cols-2 gap-3 items-center">
              <div className="space-y-1">
                <span className="text-[9px] font-mono text-white/50 block">Minimum Target</span>
                <div className="flex items-center justify-between bg-black/30 border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setTargetMinReps((r) => Math.max(1, r - 1))}
                    className="w-7 h-7 bg-white/10 hover:bg-white/15 text-white rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold font-mono text-white">{targetMinReps}</span>
                  <button
                    type="button"
                    onClick={() => setTargetMinReps((r) => Math.min(targetMaxReps, r + 1))}
                    className="w-7 h-7 bg-white/10 hover:bg-white/15 text-white rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-mono text-white/50 block">Maximum Target</span>
                <div className="flex items-center justify-between bg-black/30 border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setTargetMaxReps((r) => Math.max(targetMinReps, r - 1))}
                    className="w-7 h-7 bg-white/10 hover:bg-white/15 text-white rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold font-mono text-white">{targetMaxReps}</span>
                  <button
                    type="button"
                    onClick={() => setTargetMaxReps((r) => r + 1)}
                    className="w-7 h-7 bg-white/10 hover:bg-white/15 text-white rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-white/50 italic leading-snug mt-1 font-mono">
              ⚡ Recommendation engine auto-progresses working weight when all sets reach{' '}
              <span className="text-emerald-400 font-bold font-mono">{targetMaxReps}</span> reps!
            </p>
          </div>

          {/* Superset Option Section */}
          <div className="bg-white/[0.04] border border-white/10 p-4 rounded-2xl space-y-3.5" id="superset-section">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                    isSuperset
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      : 'bg-white/[0.06] text-white/50 border-white/10'
                  }`}
                >
                  <Zap size={16} className={isSuperset ? 'fill-amber-400' : ''} />
                </div>
                <div>
                  <label htmlFor="toggle-superset" className="text-xs font-bold text-white block cursor-pointer">
                    Superset
                  </label>
                  <span className="text-[10px] text-white/50 block font-mono">
                    Pair lifts back-to-back with minimal rest
                  </span>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                id="toggle-superset"
                role="switch"
                aria-checked={isSuperset}
                onClick={() => {
                  const next = !isSuperset;
                  setIsSuperset(next);
                  if (next && !supersetTag) {
                    setSupersetTag('Superset A');
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isSuperset ? 'bg-amber-500' : 'bg-white/15'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    isSuperset ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {isSuperset && (
              <div className="space-y-3 pt-3 border-t border-white/10 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Pair with another exercise dropdown */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="select-superset-exercise"
                      className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/60 block"
                    >
                      Pair With Existing Lift
                    </label>
                    {supersetWithExerciseId && (
                      <button
                        type="button"
                        onClick={() => setSupersetWithExerciseId('')}
                        className="text-[10px] text-amber-400/80 hover:text-amber-300 font-mono underline cursor-pointer"
                      >
                        Clear pairing
                      </button>
                    )}
                  </div>

                  {partnerOptions.length > 0 ? (
                    <select
                      id="select-superset-exercise"
                      value={supersetWithExerciseId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        setSupersetWithExerciseId(selectedId);
                        if (selectedId) {
                          const partner = partnerOptions.find((p) => p.id === selectedId);
                          if (partner?.supersetTag) {
                            setSupersetTag(partner.supersetTag);
                          }
                        }
                      }}
                      className="w-full bg-black/40 hover:bg-black/60 focus:bg-black/70 border border-white/15 focus:border-amber-400/60 rounded-xl py-2.5 px-3 text-xs font-semibold text-white transition focus:outline-none cursor-pointer"
                    >
                      <option value="" className="bg-zinc-900 text-white/70">
                        -- Select partner lift --
                      </option>
                      {partnerOptions.map((opt) => (
                        <option key={opt.id} value={opt.id} className="bg-zinc-900 text-white">
                          {opt.name} ({opt.workingWeight}kg){opt.isSuperset ? ` • [${opt.supersetTag || 'Superset'}]` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[11px] text-white/50 bg-black/25 p-2.5 rounded-xl border border-white/10 font-mono">
                      No other lifts created yet. You can assign a Superset Tag below and link another exercise to it later.
                    </p>
                  )}
                </div>

                {/* Superset Tag / Group Label */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="input-superset-tag"
                    className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/60 block"
                  >
                    Superset Tag / Label
                  </label>
                  <div className="flex gap-1.5 mb-1.5 flex-wrap">
                    {['Superset A', 'Superset B', 'Superset C', 'Antagonist'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSupersetTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          supersetTag === tag
                            ? 'bg-amber-500 text-zinc-950 shadow-sm'
                            : 'bg-white/[0.06] text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    id="input-superset-tag"
                    placeholder="e.g. Superset A, Push/Pull Pair..."
                    value={supersetTag}
                    onChange={(e) => setSupersetTag(e.target.value)}
                    className="w-full bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.12] border border-white/15 focus:border-amber-400/60 rounded-xl py-2 px-3 text-xs font-mono font-bold text-white placeholder-white/30 transition focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer Save & Cancel Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 rounded-2xl text-xs font-bold transition cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-2xl text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
            >
              <Save size={13} strokeWidth={2.5} />
              Save Lift
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
