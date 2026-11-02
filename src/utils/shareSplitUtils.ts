/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Exercise, WorkoutGroup, SharedSplitPayload, SharedSplitExercise } from '../types';

/**
 * Creates a clean, privacy-safe split payload.
 * STRICT PRIVACY REQUIREMENT:
 * - Workout history is completely excluded.
 * - Target weights / working weights are completely excluded.
 * - Only exercise names, sets, target rep ranges, and superset pairings are included.
 */
export function createSharedSplitPayload(
  group: WorkoutGroup,
  allExercises: Exercise[]
): SharedSplitPayload {
  const exMap = new Map(allExercises.map((e) => [e.id, e]));
  const orderedExercises: Exercise[] = [];

  for (const id of group.exerciseIds) {
    const found = exMap.get(id);
    if (found) {
      orderedExercises.push(found);
    }
  }

  const sharedExercises: SharedSplitExercise[] = orderedExercises.map((ex) => {
    let supersetPartnerName: string | undefined = undefined;
    if (ex.supersetWithExerciseId) {
      const partner = exMap.get(ex.supersetWithExerciseId);
      if (partner) {
        supersetPartnerName = partner.name.trim();
      }
    }

    return {
      name: ex.name.trim(),
      numberOfSets: Math.max(1, Number(ex.numberOfSets) || 3),
      targetMinReps: Math.max(1, Number(ex.targetMinReps) || 8),
      targetMaxReps: Math.max(1, Number(ex.targetMaxReps) || 12),
      incrementSize: Number(ex.incrementSize) || 2.5,
      isSuperset: Boolean(ex.isSuperset),
      supersetTag: ex.supersetTag?.trim() || undefined,
      supersetPartnerName,
    };
  });

  return {
    version: 1,
    splitName: group.name.trim() || 'Custom Split',
    exercises: sharedExercises,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Safely encodes a UTF-8 string to base64.
 */
function toBase64Utf8(str: string): string {
  try {
    return btoa(
      encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
        String.fromCharCode(parseInt(p1, 16))
      )
    );
  } catch (err) {
    console.error('Failed to encode base64:', err);
    return '';
  }
}

/**
 * Safely decodes a base64 string to a UTF-8 string.
 */
function fromBase64Utf8(base64: string): string {
  try {
    return decodeURIComponent(
      Array.prototype.map
        .call(atob(base64), (c: string) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (err) {
    console.error('Failed to decode base64:', err);
    return '';
  }
}

/**
 * Serializes the shared split into a compact URL-safe string.
 */
export function encodeSharedSplit(payload: SharedSplitPayload): string {
  const json = JSON.stringify(payload);
  return encodeURIComponent(toBase64Utf8(json));
}

/**
 * Deserializes and validates a shared split string.
 * Enforces sanitization to ensure no weights or history can be injected.
 */
export function decodeSharedSplit(rawString: string): SharedSplitPayload | null {
  if (!rawString || typeof rawString !== 'string') return null;

  try {
    const unencoded = decodeURIComponent(rawString);
    const jsonStr = fromBase64Utf8(unencoded);
    if (!jsonStr) return null;

    const data = JSON.parse(jsonStr);
    if (!data || typeof data !== 'object') return null;

    // Validate splitName
    const splitName = typeof data.splitName === 'string' && data.splitName.trim().length > 0
      ? data.splitName.trim()
      : 'Shared Split';

    // Validate and sanitize exercises array
    if (!Array.isArray(data.exercises) || data.exercises.length === 0) {
      return null;
    }

    const sanitizedExercises: SharedSplitExercise[] = [];
    for (const item of data.exercises) {
      if (!item || typeof item !== 'object' || typeof item.name !== 'string' || !item.name.trim()) {
        continue;
      }

      sanitizedExercises.push({
        name: item.name.trim(),
        numberOfSets: Math.min(20, Math.max(1, Number(item.numberOfSets) || 3)),
        targetMinReps: Math.min(100, Math.max(1, Number(item.targetMinReps) || 8)),
        targetMaxReps: Math.min(100, Math.max(1, Number(item.targetMaxReps) || 12)),
        incrementSize: Number(item.incrementSize) > 0 ? Number(item.incrementSize) : 2.5,
        isSuperset: Boolean(item.isSuperset),
        supersetTag: typeof item.supersetTag === 'string' ? item.supersetTag.trim() : undefined,
        supersetPartnerName:
          typeof item.supersetPartnerName === 'string' ? item.supersetPartnerName.trim() : undefined,
      });
    }

    if (sanitizedExercises.length === 0) {
      return null;
    }

    return {
      version: 1,
      splitName,
      exercises: sanitizedExercises,
      createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
    };
  } catch (err) {
    console.warn('Could not parse shared split payload:', err);
    return null;
  }
}

/**
 * Builds a shareable web link.
 */
export function generateSplitShareUrl(payload: SharedSplitPayload): string {
  const encoded = encodeSharedSplit(payload);
  const origin = window.location.origin;
  const pathname = window.location.pathname;
  return `${origin}${pathname}#share-split=${encoded}`;
}

/**
 * Formats a clean, readable text summary for WhatsApp, Discord, iMessage, etc.
 */
export function generateSplitShareText(payload: SharedSplitPayload, shareUrl?: string): string {
  const lines: string[] = [];
  lines.push(`🏋️ Workout Split: ${payload.splitName}`);
  lines.push(`${payload.exercises.length} Exercises:`);
  lines.push('');

  payload.exercises.forEach((ex, idx) => {
    const repRange =
      ex.targetMinReps === ex.targetMaxReps
        ? `${ex.targetMinReps} reps`
        : `${ex.targetMinReps}–${ex.targetMaxReps} reps`;
    const supersetNote = ex.isSuperset
      ? ` [Superset${ex.supersetPartnerName ? ` w/ ${ex.supersetPartnerName}` : ''}]`
      : '';
    lines.push(`${idx + 1}. ${ex.name} — ${ex.numberOfSets} sets × ${repRange}${supersetNote}`);
  });

  if (shareUrl) {
    lines.push('');
    lines.push(`📲 Open & import into app:`);
    lines.push(shareUrl);
  }

  return lines.join('\n');
}

/**
 * Extracts and parses a shared split from the current URL hash or query params.
 */
export function parseSplitFromUrl(): SharedSplitPayload | null {
  if (typeof window === 'undefined') return null;

  try {
    // Check hash e.g. #share-split=... or #split=...
    const hash = window.location.hash;
    if (hash) {
      const match = hash.match(/#(?:share-split|split)=([^&]+)/);
      if (match && match[1]) {
        const parsed = decodeSharedSplit(match[1]);
        if (parsed) return parsed;
      }
    }

    // Check search params ?share-split=... or ?split=...
    const searchParams = new URLSearchParams(window.location.search);
    const param = searchParams.get('share-split') || searchParams.get('split');
    if (param) {
      const parsed = decodeSharedSplit(param);
      if (parsed) return parsed;
    }
  } catch (err) {
    console.warn('Error reading split from URL:', err);
  }

  return null;
}

/**
 * Clears any split share tokens from the URL bar without reloading.
 */
export function clearSplitFromUrl(): void {
  if (typeof window === 'undefined') return;

  try {
    const cleanUrl = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', cleanUrl);
  } catch (err) {
    console.warn('Failed to clean URL:', err);
  }
}
