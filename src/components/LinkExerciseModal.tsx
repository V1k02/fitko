import React, { useState, useEffect } from 'react';
import { WorkoutGroup, Exercise } from '../types';
import { X, Save, Layers, PlusCircle, Check } from 'lucide-react';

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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div 
        id="modal-link-exercises"
        className="w-full max-w-sm glass-primary border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] select-none"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500/15 p-2 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Layers size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-tight font-mono">
                Map Split Lifts
              </h3>
              <span className="text-[10px] text-white/50 block font-mono">
                Split: <span className="text-white font-semibold">{group.name}</span>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white p-1.5 rounded-xl hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Exercises Checklist Board */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-0 [scrollbar-width:thin]">
          <div className="flex justify-between items-center px-1">
            <span className="text-[10px] font-mono font-bold tracking-wider text-white/50 uppercase">
              Choose Exercises
            </span>
            <button
              onClick={onCreateNew}
              className="text-[10px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/25 font-bold py-1 px-2.5 rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
            >
              <PlusCircle size={11} />
              New Lift
            </button>
          </div>

          {allExercises.length === 0 ? (
            <div className="text-center py-10 bg-white/[0.03] border border-white/10 rounded-2xl select-none">
              <p className="text-xs text-white/50">No exercises found.</p>
              <button
                onClick={onCreateNew}
                className="mt-3 text-xs bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-2 px-4 rounded-xl transition-all"
              >
                Create Exercise
              </button>
            </div>
          ) : (
            <div className="space-y-2 select-text">
              {allExercises.map((exercise) => {
                const isSelected = selectedIds.includes(exercise.id);
                return (
                  <div
                    key={exercise.id}
                    onClick={() => toggleExerciseSelection(exercise.id)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/35 shadow-sm'
                        : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div>
                      <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-white/70'}`}>
                        {exercise.name}
                      </span>
                      <span className="text-[10px] text-white/50 block font-mono mt-0.5">
                        Current: {exercise.workingWeight}kg
                      </span>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-emerald-500 border-emerald-500 text-zinc-950 shadow-sm'
                          : 'border-white/20 text-transparent bg-black/20'
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 bg-white/[0.02] grid grid-cols-2 gap-3">
          <button
            onClick={onClose}
            className="py-3 px-4 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 rounded-2xl text-xs font-bold transition cursor-pointer text-center"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-2xl text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
          >
            <Save size={13} strokeWidth={2.5} />
            Save Selection
          </button>
        </div>
      </div>
    </div>
  );
};
