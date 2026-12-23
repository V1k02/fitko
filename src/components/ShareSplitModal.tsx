/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Exercise, WorkoutGroup, SharedSplitPayload } from '../types';
import {
  createSharedSplitPayload,
  generateSplitShareUrl,
  generateSplitShareText,
} from '../utils/shareSplitUtils';
import { repRange } from '../utils/display';
import { Check, Copy, FileText, Lock, Send } from 'lucide-react';
import { Button } from './ui/controls';
import { Sheet } from './ui/Sheet';

interface ShareSplitModalProps {
  onClose: () => void;
  group: WorkoutGroup;
  allExercises: Exercise[];
}

export const ShareSplitModal: React.FC<ShareSplitModalProps> = ({
  onClose,
  group,
  allExercises,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  // Compute the shared payload
  const payload: SharedSplitPayload = React.useMemo(() => {
    return createSharedSplitPayload(group, allExercises);
  }, [group, allExercises]);

  const shareUrl = React.useMemo(() => {
    return typeof window !== 'undefined' ? generateSplitShareUrl(payload) : '';
  }, [payload]);

  const shareText = React.useMemo(() => {
    return generateSplitShareText(payload, shareUrl);
  }, [payload, shareUrl]);

  const handleCopyLink = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        // Fallback for non-secure contexts
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleCopyText = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareText;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${payload.splitName} - Workout Split`,
          text: `Check out this workout routine: ${payload.splitName} (${payload.exercises.length} exercises)`,
          url: shareUrl,
        });
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 2500);
      } catch (err) {
        // User cancelled or share failed, fallback to copy
        if ((err as Error)?.name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Sheet
      title={`Share ${payload.splitName}`}
      onClose={onClose}
      footer={
        <div className="flex w-full flex-col gap-2.5">
          {canNativeShare && (
            <Button variant="primary" size="lg" onClick={handleNativeShare}>
              {shareSuccess ? <Check size={19} aria-hidden="true" /> : <Send size={19} aria-hidden="true" />}
              {shareSuccess ? 'Shared' : 'Share'}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant={canNativeShare ? 'quiet' : 'primary'} size="lg" onClick={handleCopyLink}>
              {copiedLink ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              {copiedLink ? 'Link copied' : 'Copy link'}
            </Button>
            <Button size="lg" onClick={handleCopyText}>
              {copiedText ? <Check size={18} aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}
              {copiedText ? 'Text copied' : 'Copy text'}
            </Button>
          </div>
        </div>
      }
    >
      <p className="flex items-start gap-3 rounded-control bg-ground px-4 py-3 text-sm leading-relaxed text-muted">
        <Lock size={17} className="mt-0.5 shrink-0 text-ivory" aria-hidden="true" />
        Only lift names, sets and rep ranges are shared. Your weights, history and notes stay on this device.
      </p>

      {payload.exercises.length > 0 ? (
        <ol className="mt-3 divide-y divide-line">
          {payload.exercises.map((ex, idx) => (
            <li key={idx} className="flex min-h-13 items-center justify-between gap-4 py-2.5">
              <span className="min-w-0">
                <span className="font-semibold break-words">{ex.name}</span>
                {ex.isSuperset && <span className="ml-2 text-sm text-muted">Superset</span>}
              </span>
              <span className="shrink-0 text-[0.9375rem] text-muted">
                {ex.numberOfSets} × {repRange(ex.targetMinReps, ex.targetMaxReps)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-5 text-[0.9375rem] text-muted">This split has no lifts yet, so there is nothing to share.</p>
      )}
    </Sheet>
  );
};
