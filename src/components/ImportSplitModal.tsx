/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Exercise, WorkoutGroup, SharedSplitPayload, SharedSplitExercise } from '../types';
import { decodeSharedSplit, clearSplitFromUrl } from '../utils/shareSplitUtils';
import {
  Download,
  Check,
  X,
  Layers,
  Sparkles,
  ShieldCheck,
  Dumbbell,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImportSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  preloadedPayload?: SharedSplitPayload | null;
  existingExercises: Exercise[];
  existingGroups: WorkoutGroup[];
  weightUnit?: 'kg' | 'lbs';
  onImportSplit: (newGroup: WorkoutGroup, exercisesToSave: Exercise[]) => void;
}

export const ImportSplitModal: React.FC<ImportSplitModalProps> = ({
  isOpen,
  onClose,
  preloadedPayload = null,
  existingExercises,
  existingGroups,
  weightUnit = 'kg',
  onImportSplit,
}) => {
  const [pasteInput, setPasteInput] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [activePayload, setActivePayload] = useState<SharedSplitPayload | null>(preloadedPayload);
  const [customSplitName, setCustomSplitName] = useState('');
  const [exerciseWeights, setExerciseWeights] = useState<Record<number, number>>({});

  useEffect(() => {
    if (preloadedPayload) {
      setActivePayload(preloadedPayload);
      setCustomSplitName(preloadedPayload.splitName);
      // Initialize default weights (e.g. 20kg or 0)
      const initialWeights: Record<number, number> = {};
      preloadedPayload.exercises.forEach((ex, idx) => {
        // Check if an existing exercise with the same name already exists to suggest the user's current weight
        const existing = existingExercises.find(
          (e) => e.name.trim().toLowerCase() === ex.name.trim().toLowerCase()
        );
        initialWeights[idx] = existing ? existing.workingWeight : 20;
      });
      setExerciseWeights(initialWeights);
    } else {
      setActivePayload(null);
      setPasteInput('');
      setParseError(null);
    }
  }, [preloadedPayload, existingExercises, isOpen]);

  const handleParseInput = (raw: string) => {
    setPasteInput(raw);
    setParseError(null);

    if (!raw.trim()) {
      setActivePayload(null);
      return;
    }

    let token = raw.trim();
    // If it's a URL, extract the fragment or param
    if (token.includes('#share-split=')) {
      token = token.split('#share-split=')[1];
    } else if (token.includes('#split=')) {
      token = token.split('#split=')[1];
    } else if (token.includes('?share-split=')) {
      token = token.split('?share-split=')[1].split('&')[0];
    } else if (token.includes('?split=')) {
      token = token.split('?split=')[1].split('&')[0];
    }

    const decoded = decodeSharedSplit(token);
    if (decoded) {
      setActivePayload(decoded);
      setCustomSplitName(decoded.splitName);
      const initialWeights: Record<number, number> = {};
      decoded.exercises.forEach((ex, idx) => {
        const existing = existingExercises.find(
          (e) => e.name.trim().toLowerCase() === ex.name.trim().toLowerCase()
        );
        initialWeights[idx] = existing ? existing.workingWeight : 20;
      });
      setExerciseWeights(initialWeights);
    } else {
      setParseError('Could not read shared split. Please verify the link or code.');
    }
  };

  const handleWeightChange = (index: number, val: string) => {
    const num = parseFloat(val);
    setExerciseWeights((prev) => ({
      ...prev,
      [index]: isNaN(num) ? 0 : Math.max(0, num),
    }));
  };

  const handleImport = () => {
    if (!activePayload) return;

    const trimmedName = customSplitName.trim() || activePayload.splitName || 'Imported Split';

    // Unique ID for the new group
    const baseSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let newGroupId = baseSlug || 'imported-split';
    let counter = 1;
    while (existingGroups.some((g) => g.id === newGroupId)) {
      newGroupId = `${baseSlug}-${counter++}`;
    }

    // Process exercises: reuse existing if exact match or create new
    const updatedExercises = [...existingExercises];
    const createdGroupExerciseIds: string[] = [];

    // Map to preserve superset linkages
    const nameToIdMap = new Map<string, string>();

    activePayload.exercises.forEach((item, idx) => {
      const existingMatch = existingExercises.find(
        (e) => e.name.trim().toLowerCase() === item.name.trim().toLowerCase()
      );

      const assignedWeight = exerciseWeights[idx] ?? (existingMatch ? existingMatch.workingWeight : 20);

      if (existingMatch) {
        // Reuse the existing exercise
        createdGroupExerciseIds.push(existingMatch.id);
        nameToIdMap.set(item.name.toLowerCase(), existingMatch.id);
      } else {
        // Create new exercise
        const exId = `ex-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`;
        const newExercise: Exercise = {
          id: exId,
          name: item.name,
          workingWeight: assignedWeight,
          incrementSize: item.incrementSize || 2.5,
          targetMinReps: item.targetMinReps,
          targetMaxReps: item.targetMaxReps,
          numberOfSets: item.numberOfSets,
          isSuperset: item.isSuperset,
          supersetTag: item.supersetTag,
        };
        updatedExercises.push(newExercise);
        createdGroupExerciseIds.push(exId);
        nameToIdMap.set(item.name.toLowerCase(), exId);
      }
    });

    // Link superset partner IDs for new exercises if applicable
    activePayload.exercises.forEach((item) => {
      if (item.isSuperset && item.supersetPartnerName) {
        const thisId = nameToIdMap.get(item.name.toLowerCase());
        const partnerId = nameToIdMap.get(item.supersetPartnerName.toLowerCase());
        if (thisId && partnerId && thisId !== partnerId) {
          const exIndex = updatedExercises.findIndex((e) => e.id === thisId);
          if (exIndex >= 0) {
            updatedExercises[exIndex] = {
              ...updatedExercises[exIndex],
              isSuperset: true,
              supersetWithExerciseId: partnerId,
            };
          }
        }
      }
    });

    const newGroup: WorkoutGroup = {
      id: newGroupId,
      name: trimmedName,
      exerciseIds: createdGroupExerciseIds,
    };

    onImportSplit(newGroup, updatedExercises);
    clearSplitFromUrl();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-split-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-5 bg-black/70 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="glass-primary border border-white/15 w-full max-w-lg rounded-3xl p-5 sm:p-6 flex flex-col max-h-[90vh] shadow-2xl relative overflow-hidden bg-zinc-950/85 backdrop-blur-xl my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            onClick={() => {
              clearSplitFromUrl();
              onClose();
            }}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white/70 hover:text-white p-2 rounded-full cursor-pointer transition-colors z-10"
            title="Close"
          >
            <X size={18} />
          </button>

          {/* Header */}
          <div className="flex items-start gap-3.5 mb-4 pr-8">
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 rounded-2xl">
              <Download size={22} />
            </div>
            <div>
              <h3 id="import-split-title" className="text-lg sm:text-xl font-bold text-white leading-snug">
                Import Workout Split
              </h3>
              <p className="text-xs text-white/60 font-mono mt-0.5">
                Add this routine to your muscle splits
              </p>
            </div>
          </div>

          {/* Privacy Notice Card */}
          <div className="bg-emerald-950/25 border border-emerald-500/20 rounded-2xl p-3 mb-4 flex items-start gap-2.5">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-white/75 leading-relaxed">
              <strong>Clean routine template:</strong> The author's weights and workout history were not included. You can assign your own starting weight for each exercise.
            </p>
          </div>

          {/* Input field if not preloaded */}
          {!preloadedPayload && (
            <div className="space-y-2 mb-4">
              <label className="text-[11px] font-mono font-bold text-white/70 uppercase">
                Paste Shared Link or Code
              </label>
              <textarea
                value={pasteInput}
                onChange={(e) => handleParseInput(e.target.value)}
                placeholder="Paste split link (https://...#share-split=...) or code here..."
                rows={2}
                className="w-full bg-black/40 border border-white/15 focus:border-emerald-400 rounded-xl p-2.5 text-xs text-white placeholder-white/30 focus:outline-none transition-colors font-mono resize-none"
              />
              {parseError && (
                <div className="flex items-center gap-1.5 text-red-400 text-xs font-mono">
                  <AlertCircle size={13} />
                  <span>{parseError}</span>
                </div>
              )}
            </div>
          )}

          {/* Active Split Preview */}
          {activePayload ? (
            <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-1 mb-4 scrollbar-thin">
              {/* Split Name Editor */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-white/50 font-bold">
                  Split Name
                </label>
                <input
                  type="text"
                  value={customSplitName}
                  onChange={(e) => setCustomSplitName(e.target.value)}
                  placeholder="e.g. Upper Body, Leg Day"
                  className="w-full bg-white/[0.06] border border-white/15 focus:border-emerald-400 rounded-xl px-3 py-2 text-sm text-white font-bold focus:outline-none transition-colors"
                />
              </div>

              {/* Exercises with starting weights */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider text-white/50 font-bold px-1">
                  <span>Included Exercises ({activePayload.exercises.length})</span>
                  <span>Your Starting Weight ({weightUnit})</span>
                </div>

                <div className="space-y-2">
                  {activePayload.exercises.map((ex, idx) => {
                    const repRange =
                      ex.targetMinReps === ex.targetMaxReps
                        ? `${ex.targetMinReps} reps`
                        : `${ex.targetMinReps}–${ex.targetMaxReps} reps`;
                    const currentWeight = exerciseWeights[idx] ?? 20;

                    return (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white text-xs truncate">
                              {ex.name}
                            </span>
                            {ex.isSuperset && (
                              <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-mono px-1 rounded font-bold shrink-0">
                                Superset
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-white/50 mt-0.5">
                            {ex.numberOfSets} sets × {repRange}
                          </div>
                        </div>

                        {/* Starting Weight input */}
                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={currentWeight === 0 ? '' : currentWeight}
                            onChange={(e) => handleWeightChange(idx, e.target.value)}
                            placeholder="0"
                            className="w-16 bg-black/50 border border-white/20 focus:border-emerald-400 rounded-xl px-2 py-1.5 text-xs text-center font-mono font-bold text-emerald-400 focus:outline-none"
                          />
                          <span className="text-[10px] font-mono text-white/40">{weightUnit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            !preloadedPayload && (
              <div className="py-8 text-center text-white/40 text-xs font-mono">
                Paste a shared link above to preview and customize the routine.
              </div>
            )
          )}

          {/* Action buttons */}
          <div className="pt-3 border-t border-white/10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                clearSplitFromUrl();
                onClose();
              }}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white/80 hover:text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!activePayload}
              onClick={handleImport}
              className={`flex-1 py-2.5 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg ${
                activePayload
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/20 cursor-pointer active:scale-98'
                  : 'bg-white/10 text-white/30 cursor-not-allowed'
              }`}
            >
              <Download size={14} />
              <span>Import to My Splits</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
