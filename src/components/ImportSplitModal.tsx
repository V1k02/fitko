/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Exercise, WorkoutGroup, SharedSplitPayload } from '../types';
import { decodeSharedSplit, clearSplitFromUrl } from '../utils/shareSplitUtils';
import { repRange } from '../utils/display';
import { Button, Field } from './ui/controls';
import { Sheet } from './ui/Sheet';

interface ImportSplitModalProps {
  onClose: () => void;
  preloadedPayload?: SharedSplitPayload | null;
  existingExercises: Exercise[];
  existingGroups: WorkoutGroup[];
  weightUnit?: 'kg' | 'lbs';
  onImportSplit: (newGroup: WorkoutGroup, exercisesToSave: Exercise[]) => void;
}

export const ImportSplitModal: React.FC<ImportSplitModalProps> = ({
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
  }, [preloadedPayload, existingExercises]);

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
      setParseError('That link or code cannot be read. Copy it again and paste the whole thing.');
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
        (e) => !e.alternativeOf && e.name.trim().toLowerCase() === item.name.trim().toLowerCase()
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

  const handleClose = () => {
    clearSplitFromUrl();
    onClose();
  };

  return (
    <Sheet
      title="Import a split"
      subtitle="You get the routine. Starting weights are yours to set."
      onClose={handleClose}
      footer={
        <>
          <Button size="lg" onClick={handleClose}>
            Cancel
          </Button>
          <Button variant="primary" size="lg" className="flex-1" disabled={!activePayload} onClick={handleImport}>
            Import split
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {!preloadedPayload && (
          <Field label="Shared link or code" htmlFor="import-code">
            <textarea
              id="import-code"
              value={pasteInput}
              onChange={(e) => handleParseInput(e.target.value)}
              placeholder="Paste it here"
              rows={2}
              aria-invalid={Boolean(parseError)}
              aria-describedby={parseError ? 'import-error' : undefined}
              className="field resize-none break-all"
            />
            {parseError && (
              <p id="import-error" role="alert" className="mt-2 text-sm font-medium text-danger">
                {parseError}
              </p>
            )}
          </Field>
        )}

        {activePayload && (
          <>
            <Field label="Split name" htmlFor="import-name">
              <input
                id="import-name"
                type="text"
                value={customSplitName}
                onChange={(e) => setCustomSplitName(e.target.value)}
                className="field"
              />
            </Field>

            <div>
              <div className="flex justify-between gap-4 text-sm font-medium text-muted">
                <span>Lifts</span>
                <span>Starting weight ({weightUnit})</span>
              </div>
              <ul className="mt-1 divide-y divide-line">
                {activePayload.exercises.map((ex, idx) => {
                  const currentWeight = exerciseWeights[idx] ?? 20;
                  return (
                    <li key={idx} className="flex items-center justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold break-words">{ex.name}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {ex.numberOfSets} × {repRange(ex.targetMinReps, ex.targetMaxReps)}
                          {ex.isSuperset && ', superset'}
                        </p>
                      </div>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        aria-label={`Starting weight for ${ex.name}`}
                        value={currentWeight === 0 ? '' : currentWeight}
                        onChange={(e) => handleWeightChange(idx, e.target.value)}
                        placeholder="0"
                        className="field w-24! shrink-0 text-center font-semibold!"
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
};
