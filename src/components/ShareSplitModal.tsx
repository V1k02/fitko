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
import {
  Share2,
  Copy,
  Check,
  ShieldCheck,
  FileText,
  X,
  Dumbbell,
  Layers,
  Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ShareSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: WorkoutGroup;
  allExercises: Exercise[];
}

export const ShareSplitModal: React.FC<ShareSplitModalProps> = ({
  isOpen,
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

  if (!isOpen) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-split-title"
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
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white/70 hover:text-white p-2 rounded-full cursor-pointer transition-colors z-10"
            title="Close"
          >
            <X size={18} />
          </button>

          {/* Modal Header */}
          <div className="flex items-start gap-3.5 mb-4 pr-8">
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 rounded-2xl">
              <Share2 size={22} />
            </div>
            <div>
              <h3 id="share-split-title" className="text-lg sm:text-xl font-bold text-white leading-snug">
                Share Split
              </h3>
              <p className="text-xs text-white/60 font-mono mt-0.5 flex items-center gap-1.5">
                <Layers size={12} className="text-emerald-400" />
                <span className="font-bold text-white">{payload.splitName}</span>
                <span>•</span>
                <span>{payload.exercises.length} exercises</span>
              </p>
            </div>
          </div>

          {/* Privacy Guarantee Box */}
          <div className="bg-emerald-950/30 border border-emerald-500/25 rounded-2xl p-3.5 mb-4 flex items-start gap-3">
            <ShieldCheck size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-emerald-300">Target Weights & History Excluded</p>
              <p className="text-white/70 leading-relaxed text-[11px]">
                Only the exercise names, set counts, and target rep ranges are shared. Your personal
                weights, workout history, and personal logs remain strictly private.
              </p>
            </div>
          </div>

          {/* Exercises Preview List */}
          <div className="flex-1 overflow-y-auto min-h-0 space-y-2 pr-1 mb-5 scrollbar-thin">
            <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 px-1 font-bold">
              Included Routine Preview ({payload.exercises.length} Lifts)
            </div>

            {payload.exercises.length > 0 ? (
              <div className="space-y-1.5">
                {payload.exercises.map((ex, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span className="text-[10px] font-mono text-white/40 w-4">{idx + 1}.</span>
                      <span className="font-semibold text-white truncate">{ex.name}</span>
                      {ex.isSuperset && (
                        <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-mono px-1.5 py-0.2 rounded font-bold">
                          Superset
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-emerald-400 font-bold whitespace-nowrap">
                      {ex.numberOfSets} sets × {ex.targetMinReps === ex.targetMaxReps ? ex.targetMinReps : `${ex.targetMinReps}–${ex.targetMaxReps}`} reps
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] text-center text-xs text-white/50">
                This split has no exercises yet. Add exercises to share.
              </div>
            )}
          </div>

          {/* Share Action Buttons */}
          <div className="space-y-2.5 shrink-0 pt-2 border-t border-white/10">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer active:scale-98"
              >
                {shareSuccess ? (
                  <>
                    <Check size={16} className="stroke-[3]" />
                    <span>Shared!</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Share via App / Messages</span>
                  </>
                )}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  copiedLink
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                    : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/10 text-white'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} className="text-white/60" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  copiedText
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                    : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/10 text-white'
                }`}
              >
                {copiedText ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    <span>Text Copied!</span>
                  </>
                ) : (
                  <>
                    <FileText size={14} className="text-white/60" />
                    <span>Copy as Text</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
