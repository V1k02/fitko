import React, { useState, useMemo, useEffect } from 'react';
import { Exercise, WorkoutSession, WorkoutGroup } from '../types';
import { ExerciseCard } from './ExerciseCard';
import { WorkoutHistoryModal } from './WorkoutHistoryModal';
import {
  Dumbbell,
  PlusCircle,
  Sparkles,
  Layers,
  ListPlus,
  Edit3,
  Trash2,
  TrendingUp,
  History,
  GripVertical,
  Share2,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { formatWeight } from '../utils/workoutUtils';

interface ReorderableExerciseItemProps {
  exercise: Exercise;
  allExercises: Exercise[];
  history: WorkoutSession[];
  onStartLogging: (exercise: Exercise) => void;
  onEdit: (exercise?: Exercise) => void;
  onDelete: (exerciseId: string) => void;
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
  onOpenAnalytics?: (exercise: Exercise) => void;
  isDragEnabled: boolean;
}

const ReorderableExerciseItem: React.FC<ReorderableExerciseItemProps> = ({
  exercise,
  allExercises,
  history,
  onStartLogging,
  onEdit,
  onDelete,
  onDeleteLog,
  onOpenAnalytics,
  isDragEnabled,
}) => {
  const controls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Reorder.Item
      value={exercise}
      id={exercise.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={() => setIsDragging(false)}
      whileDrag={{
        scale: 1.015,
        zIndex: 40,
      }}
      className="relative select-none list-none"
    >
      <ExerciseCard
        exercise={exercise}
        allExercises={allExercises}
        history={history}
        onStartLogging={onStartLogging}
        onEdit={onEdit}
        onDelete={onDelete}
        onDeleteLog={onDeleteLog}
        onOpenAnalytics={onOpenAnalytics}
        dragControls={isDragEnabled ? controls : undefined}
        isDragging={isDragging}
      />
    </Reorder.Item>
  );
};

interface WorkoutViewProps {
  exercises: Exercise[];
  history: WorkoutSession[];
  groups: WorkoutGroup[];
  activeGroupId: string;
  setActiveGroupId: (id: string) => void;
  promotionToast: { name: string; oldWeight: number; newWeight: number } | null;
  appBannerMessage: { text: string; type: 'success' | 'error' } | null;
  onStartLogging: (exercise: Exercise) => void;
  onEditExercise: (exercise?: Exercise) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onDeleteExerciseLog: (exerciseId: string, sessionId: string) => void;
  onOpenAnalytics?: (exercise: Exercise) => void;
  onShareGroup?: (group: WorkoutGroup) => void;
  onOpenImport?: () => void;
  onEditGroup: (group?: WorkoutGroup) => void;
  onDeleteGroup: (groupId: string) => void;
  onLinkGroup: (group: WorkoutGroup) => void;
  onReorderGroupExercises?: (groupId: string, newExerciseIds: string[]) => void;
  onReorderGlobalExercises?: (newExercises: Exercise[]) => void;
  pendingDeleteGroupId: string | null;
  setPendingDeleteGroupId: (id: string | null) => void;
  isSplitHistoryOpen?: boolean;
  setIsSplitHistoryOpen?: (open: boolean) => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  exercises,
  history,
  groups,
  activeGroupId,
  setActiveGroupId,
  promotionToast,
  appBannerMessage,
  onStartLogging,
  onEditExercise,
  onDeleteExercise,
  onDeleteExerciseLog,
  onOpenAnalytics,
  onShareGroup,
  onOpenImport,
  onEditGroup,
  onDeleteGroup,
  onLinkGroup,
  onReorderGroupExercises,
  onReorderGlobalExercises,
  pendingDeleteGroupId,
  setPendingDeleteGroupId,
  isSplitHistoryOpen,
  setIsSplitHistoryOpen,
}) => {
  const [localShowHistory, setLocalShowHistory] = useState<boolean>(false);
  const showHistory = isSplitHistoryOpen !== undefined ? isSplitHistoryOpen : localShowHistory;
  const setShowHistory = setIsSplitHistoryOpen || setLocalShowHistory;

  // Summary calculations
  const totalSessions = history.length;
  let daysSinceLast = '—';
  if (totalSessions > 0) {
    const sorted = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastDate = new Date(sorted[0].date);
    const diffMs = new Date().getTime() - lastDate.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    daysSinceLast = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Yesterday' : `${diffDays}d ago`;
  }

  // Active split group filtering
  const activeGroup = groups.find((g) => g.id === activeGroupId);

  // Derive exercises in the exact order saved in the split
  const computedGroupExercises = useMemo<Exercise[]>(() => {
    if (activeGroup) {
      const exMap = new Map<string, Exercise>(exercises.map((e) => [e.id, e]));
      const ordered: Exercise[] = [];
      for (const id of activeGroup.exerciseIds) {
        const found = exMap.get(id);
        if (found) {
          ordered.push(found);
        }
      }
      return ordered;
    }
    return exercises;
  }, [activeGroup, exercises]);

  // Local state for immediate smooth dragging response
  const [currentExercises, setCurrentExercises] = useState<Exercise[]>(computedGroupExercises);

  // Sync state when split changes or exercises are modified
  useEffect(() => {
    setCurrentExercises(computedGroupExercises);
  }, [computedGroupExercises]);

  const handleReorder = (newOrder: Exercise[]) => {
    setCurrentExercises(newOrder);
    if (activeGroup) {
      const newIds = newOrder.map((e) => e.id);
      onReorderGroupExercises?.(activeGroup.id, newIds);
    } else {
      onReorderGlobalExercises?.(newOrder);
    }
  };

  return (
    <div className="space-y-6 select-none animate-in fade-in duration-200">
      {/* Top Header */}
      <header className="flex justify-between items-center glass-primary p-4 sm:p-5 rounded-3xl shadow-lg border border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-zinc-950 flex items-center justify-center font-bold shadow-md shadow-emerald-500/20">
            <Dumbbell size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-white leading-none">
              LIFT.LOGIC
            </h1>
            <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-emerald-400">
              Personal Log
            </span>
          </div>
        </div>

        <button
          id="btn-create-exercise"
          onClick={() => onEditExercise(undefined)}
          className="bg-white/10 hover:bg-white/15 text-white py-2.5 px-4 rounded-2xl flex items-center gap-1.5 cursor-pointer transition active:scale-95 text-xs font-bold border border-white/15 shadow-sm"
        >
          <PlusCircle size={15} className="text-emerald-400" />
          <span>Add Exercise</span>
        </button>
      </header>

      {/* General App Banners and notifications */}
      <AnimatePresence>
        {appBannerMessage && (
          <motion.div
            initial={{ opacity: 0, y: -15, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -15, height: 0 }}
            className="overflow-hidden"
          >
            <div
              className={`p-4 rounded-3xl text-center shadow-lg relative flex flex-col items-center justify-center border backdrop-blur-md ${
                appBannerMessage.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/15 border-red-500/30 text-red-300'
              }`}
            >
              <p className="text-xs font-bold font-mono">{appBannerMessage.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Promo progression alerts banner */}
      <AnimatePresence>
        {promotionToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            className="overflow-hidden"
          >
            <div className="glass-primary border border-emerald-400/40 p-5 rounded-3xl text-center shadow-2xl relative flex flex-col items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-emerald-400 text-zinc-950 flex items-center justify-center absolute -top-4 shadow-lg shadow-emerald-500/30">
                <Sparkles size={16} />
              </div>
              <h4 className="text-emerald-400 font-black text-xs uppercase font-mono tracking-widest mt-1">
                Level-Up Unlocked! 🎉
              </h4>
              <p className="text-xs text-white/90 mt-1 max-w-sm">
                All sets of <strong className="text-white">{promotionToast.name}</strong> hit targets! Working weight auto-increased from{' '}
                <span className="font-mono font-bold text-white/60">{formatWeight(promotionToast.oldWeight)}</span> to{' '}
                <span className="font-mono font-bold text-emerald-400 text-sm">{formatWeight(promotionToast.newWeight)}</span> today.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Summary Metric Counters */}
      <section className="grid grid-cols-3 gap-3 glass-secondary p-3.5 rounded-3xl shadow-xl border border-white/10">
        <div className="text-center p-3 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
          <span className="text-[9px] uppercase tracking-wider text-white/40 font-mono font-bold block">
            Lifts Defined
          </span>
          <span className="text-lg font-bold text-white mt-1 block tabular-nums">
            {exercises.length}
          </span>
        </div>
        <div className="text-center p-3 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
          <span className="text-[9px] uppercase tracking-wider text-white/40 font-mono font-bold block">
            Sessions Logged
          </span>
          <span className="text-lg font-bold text-white mt-1 block tabular-nums">
            {totalSessions}
          </span>
        </div>
        <div
          id="btn-last-workout-metric"
          role="button"
          tabIndex={0}
          onClick={() => setShowHistory(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setShowHistory(true);
            }
          }}
          className="text-center p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] hover:border-emerald-400/40 transition-all cursor-pointer group active:scale-95 flex flex-col justify-center items-center relative overflow-hidden shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 select-none"
          title="Click to view history of splits and last workout details"
        >
          <span className="text-[9px] uppercase tracking-wider text-white/50 group-hover:text-emerald-300 font-mono font-bold flex items-center justify-center gap-1 transition-colors">
            <span>Last Workout</span>
            <History size={10} className="text-emerald-400 opacity-70 group-hover:opacity-100 group-hover:rotate-[-20deg] transition-all" />
          </span>
          <span className="text-sm sm:text-base font-bold text-emerald-400 truncate flex items-center justify-center mt-1 leading-6 group-hover:scale-105 transition-transform tabular-nums text-glass-stat">
            {daysSinceLast}
          </span>
          <span className="text-[8px] text-white/40 group-hover:text-white/80 font-mono tracking-tight transition-colors mt-0.5 flex items-center gap-0.5">
            {totalSessions > 0 ? 'History & splits ↗' : 'No logs yet'}
          </span>
        </div>
      </section>

      {/* Muscle Splits / Routine Filter Bar */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h2 className="text-xs font-bold text-white/60 tracking-wider uppercase flex items-center gap-1.5 font-mono">
            <Layers size={14} className="text-emerald-400" />
            <span>SPLITS/ROUTINES</span>
          </h2>
          <div className="flex items-center gap-1.5">
            {onOpenImport && (
              <button
                type="button"
                onClick={onOpenImport}
                className="text-[10px] bg-white/[0.08] hover:bg-white/[0.14] text-white/80 hover:text-white font-bold px-2.5 py-1.5 rounded-xl border border-white/10 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                title="Import a shared split routine"
              >
                <Download size={11} className="text-emerald-400" /> Import
              </button>
            )}
            <button
              type="button"
              onClick={() => onEditGroup(undefined)}
              className="text-[10px] bg-white/[0.08] hover:bg-white/[0.14] text-emerald-400 font-bold px-2.5 py-1.5 rounded-xl border border-white/10 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            >
              <PlusCircle size={11} /> Add Split
            </button>
          </div>
        </div>

        {/* Scrollable split tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
          {groups.map((g) => {
            const isActive = activeGroupId === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setActiveGroupId(g.id)}
                className={`whitespace-nowrap px-4 py-2.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-500 font-bold shadow-lg shadow-emerald-500/15'
                    : 'bg-white/[0.06] text-white/70 border-white/10 hover:text-white hover:bg-white/[0.10]'
                }`}
              >
                <span>{g.name}</span>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-zinc-950/20 text-zinc-950 font-bold'
                      : 'bg-black/40 text-white/50'
                  }`}
                >
                  {g.exerciseIds.length}
                </span>
              </button>
            );
          })}
          <button
            onClick={() => setActiveGroupId('all_exercises')}
            className={`whitespace-nowrap px-4 py-2.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-2 ${
              activeGroupId === 'all_exercises'
                ? 'bg-emerald-500 text-zinc-950 border-emerald-500 font-bold shadow-lg shadow-emerald-500/15'
                : 'bg-white/[0.06] text-white/70 border-white/10 hover:text-white hover:bg-white/[0.10]'
            }`}
          >
            <span>All Lifts</span>
            <span
              className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md ${
                activeGroupId === 'all_exercises'
                  ? 'bg-zinc-950/20 text-zinc-950 font-bold'
                  : 'bg-black/40 text-white/50'
              }`}
            >
              {exercises.length}
            </span>
          </button>
        </div>
      </section>

      {/* Exercises Section */}
      <section className="space-y-4">
        {/* Group Subheader Info */}
        <div className="flex justify-between items-center glass-secondary p-3.5 sm:p-4 rounded-2xl border border-white/10 gap-3">
          <div className="flex-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{activeGroup ? activeGroup.name : 'All Lifts (Global)'}</span>
            </h3>
          </div>

          {activeGroup && (
            <div className="flex gap-1.5 select-none items-center">
              {onShareGroup && (
                <button
                  type="button"
                  onClick={() => onShareGroup(activeGroup)}
                  className="bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 hover:text-emerald-200 py-1.5 px-2.5 rounded-xl cursor-pointer text-[10px] font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
                  title="Share this split routine (history & weights excluded)"
                >
                  <Share2 size={12} className="text-emerald-400" />
                  <span>Share</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onLinkGroup(activeGroup)}
                className="bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-white py-1.5 px-2.5 rounded-xl cursor-pointer text-[10px] font-bold flex items-center gap-1 transition-all"
                title="Add/Manage exercises for this split"
              >
                <ListPlus size={13} className="text-emerald-400" />
                <span className="hidden sm:inline">Map Lifts</span>
              </button>

              <button
                onClick={() => onEditGroup(activeGroup)}
                className="bg-white/[0.08] hover:bg-white/[0.15] text-white/60 hover:text-white p-2 rounded-xl cursor-pointer transition-all border border-white/10"
                title="Rename Split"
              >
                <Edit3 size={13} />
              </button>

              {pendingDeleteGroupId === activeGroup.id ? (
                <div className="flex items-center gap-1.5 bg-red-950/60 p-1 px-2.5 rounded-xl border border-red-500/30 animate-in fade-in zoom-in-95 duration-150">
                  <span className="text-[10px] font-mono font-bold text-red-300">Delete?</span>
                  <button
                    onClick={() => {
                      onDeleteGroup(activeGroup.id);
                      setPendingDeleteGroupId(null);
                    }}
                    className="bg-red-500 hover:bg-red-600 text-white font-mono font-bold text-[9px] px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setPendingDeleteGroupId(null)}
                    className="text-white/60 hover:text-white font-mono text-[9px] px-1.5 py-0.5 transition-colors cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPendingDeleteGroupId(activeGroup.id)}
                  className="bg-white/[0.08] hover:bg-white/[0.15] text-white/40 hover:text-red-400 p-2 rounded-xl cursor-pointer transition-all border border-white/10"
                  title="Delete Split"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Exercises Cards List or Empty State */}
        {currentExercises.length === 0 ? (
          <div className="glass-secondary border border-white/10 p-8 sm:p-10 rounded-3xl text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center mx-auto text-white/40">
              <Dumbbell size={24} />
            </div>
            <p className="text-sm text-white/80 font-medium">
              {exercises.length === 0
                ? 'No exercises in your routine yet. Add your own custom lifts to get started!'
                : 'This Split layout has no exercises yet.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              {exercises.length === 0 ? (
                <>
                  <button
                    id="btn-add-first-exercise"
                    onClick={() => onEditExercise(undefined)}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-2.5 px-5 rounded-2xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shadow-lg shadow-emerald-500/20"
                  >
                    <PlusCircle size={14} /> Add First Exercise
                  </button>
                  <button
                    id="btn-create-first-split"
                    onClick={() => onEditGroup(undefined)}
                    className="glass-secondary hover:bg-white/10 text-white border border-white/15 py-2.5 px-4 rounded-2xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <PlusCircle size={14} /> Create a Split
                  </button>
                </>
              ) : activeGroup ? (
                <>
                  <button
                    onClick={() => onLinkGroup(activeGroup)}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-2.5 px-4 rounded-2xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shadow-lg shadow-emerald-500/20"
                  >
                    <ListPlus size={14} /> Map Existing Lifts
                  </button>
                  <button
                    onClick={() => onEditExercise(undefined)}
                    className="glass-secondary hover:bg-white/10 text-white border border-white/15 py-2.5 px-4 rounded-2xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <PlusCircle size={14} /> Create Brand New Lift
                  </button>
                </>
              ) : (
                <button
                  onClick={() => onEditExercise(undefined)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-2.5 px-5 rounded-2xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  <PlusCircle size={14} /> Create First Exercise
                </button>
              )}
            </div>
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            values={currentExercises}
            onReorder={handleReorder}
            className="space-y-4 list-none p-0 m-0"
          >
            {currentExercises.map((exercise) => (
              <ReorderableExerciseItem
                key={exercise.id}
                exercise={exercise}
                allExercises={exercises}
                history={history}
                onStartLogging={onStartLogging}
                onEdit={onEditExercise}
                onDelete={onDeleteExercise}
                onDeleteLog={onDeleteExerciseLog}
                onOpenAnalytics={onOpenAnalytics}
                isDragEnabled={currentExercises.length > 1}
              />
            ))}
          </Reorder.Group>
        )}
      </section>

      {/* Workout and Split History Modal */}
      <WorkoutHistoryModal
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        exercises={exercises}
        groups={groups}
        onSelectSplit={(groupId) => {
          setActiveGroupId(groupId);
          setShowHistory(false);
        }}
        onDeleteLog={onDeleteExerciseLog}
      />
    </div>
  );
};
