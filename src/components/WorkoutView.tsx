import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { Download, ListChecks, Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import { Exercise, WorkoutSession, WorkoutGroup } from '../types';
import { activeLiftOf, alternativesOf, mainLifts } from '../utils/alternatives';
import { daysAgo, plural, relativeDay } from '../utils/display';
import { ExerciseCard } from './ExerciseCard';
import { LiftSlot } from './LiftSlot';
import { PageHeader } from './PageHeader';
import { WeekStrip } from './WeekStrip';
import { HistoryView, WorkoutHistoryModal } from './WorkoutHistoryModal';
import { Button, Menu, MenuItem } from './ui/controls';

interface ReorderableExerciseItemProps {
  exercise: Exercise;
  allExercises: Exercise[];
  history: WorkoutSession[];
  onStartLogging: (exercise: Exercise) => void;
  onEdit: (exercise?: Exercise) => void;
  onDelete: (exerciseId: string) => void;
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
  onOpenAnalytics?: (exercise: Exercise) => void;
  onSwitchAlternative: (mainId: string, liftId: string) => void;
  isDragEnabled: boolean;
  isNext: boolean;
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
  onSwitchAlternative,
  isDragEnabled,
  isNext,
}) => {
  const controls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Reorder.Item
      value={exercise}
      id={exercise.id}
      // Alternatives can differ in height: move neighbours, but never stretch a card
      layout="position"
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
      <LiftSlot
        main={allExercises.find((e) => e.id === exercise.id) ?? exercise}
        allExercises={allExercises}
        onSwitch={onSwitchAlternative}
        renderCard={(lift, isActive) => (
          <ExerciseCard
            exercise={lift}
            allExercises={allExercises}
            history={history}
            isNext={isNext}
            onStartLogging={onStartLogging}
            onEdit={onEdit}
            onDelete={onDelete}
            onDeleteLog={onDeleteLog}
            onOpenAnalytics={onOpenAnalytics}
            dragControls={isDragEnabled ? controls : undefined}
            isDragging={isDragging && isActive}
          />
        )}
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
  onStartLogging: (exercise: Exercise) => void;
  onEditExercise: (exercise?: Exercise) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onDeleteExerciseLog: (exerciseId: string, sessionId: string) => void;
  onSwitchAlternative: (mainId: string, liftId: string) => void;
  onOpenAnalytics?: (exercise: Exercise) => void;
  onShareGroup?: (group: WorkoutGroup) => void;
  onOpenImport?: () => void;
  onEditGroup: (group?: WorkoutGroup) => void;
  onDeleteGroup: (groupId: string) => void;
  onLinkGroup: (group: WorkoutGroup) => void;
  onReorderGroupExercises?: (groupId: string, newExerciseIds: string[]) => void;
  onReorderGlobalExercises?: (newExercises: Exercise[]) => void;
  isSplitHistoryOpen?: boolean;
  setIsSplitHistoryOpen?: (open: boolean) => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  exercises,
  history,
  groups,
  activeGroupId,
  setActiveGroupId,
  onStartLogging,
  onEditExercise,
  onDeleteExercise,
  onDeleteExerciseLog,
  onSwitchAlternative,
  onOpenAnalytics,
  onShareGroup,
  onOpenImport,
  onEditGroup,
  onDeleteGroup,
  onLinkGroup,
  onReorderGroupExercises,
  onReorderGlobalExercises,
  isSplitHistoryOpen,
  setIsSplitHistoryOpen,
}) => {
  const [localShowHistory, setLocalShowHistory] = useState<boolean>(false);
  const showHistory = isSplitHistoryOpen !== undefined ? isSplitHistoryOpen : localShowHistory;
  const setShowHistory = setIsSplitHistoryOpen || setLocalShowHistory;
  const [historyStart, setHistoryStart] = useState<{ view: HistoryView; day?: Date }>({ view: 'calendar' });
  const openHistory = (view: HistoryView, day?: Date) => {
    setHistoryStart({ view, day });
    setShowHistory(true);
  };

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
    return mainLifts(exercises);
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

  // First lift in the list that hasn't been trained today, as itself or as an alternative
  const nextId = useMemo(() => {
    const doneToday = new Set(
      history.filter((h) => daysAgo(new Date(h.date)) === 0).flatMap((h) => h.exercises.map((e) => e.exerciseId))
    );
    return currentExercises.find((e) => ![e, ...alternativesOf(e.id, exercises)].some((l) => doneToday.has(l.id)))?.id;
  }, [history, currentExercises, exercises]);

  const meta = useMemo(() => {
    if (currentExercises.length === 0) return 'No lifts yet';
    const ids = new Set(currentExercises.flatMap((e) => [e, ...alternativesOf(e.id, exercises)].map((l) => l.id)));
    const lastTime = Math.max(
      0,
      ...history.filter((h) => h.exercises.some((e) => ids.has(e.exerciseId))).map((h) => new Date(h.date).getTime())
    );
    const sets = currentExercises.reduce((n, e) => n + activeLiftOf(e, exercises).numberOfSets, 0);
    const summary = `${plural(currentExercises.length, 'lift')}, ${plural(sets, 'set')}.`;
    return lastTime > 0 ? `${summary} Last trained ${relativeDay(new Date(lastTime))}.` : `${summary} Not trained yet.`;
  }, [history, currentExercises, exercises]);

  // Keep the selected split in view when it changes
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const first = row?.firstElementChild as HTMLElement | null;
    if (row && tab && first) row.scrollTo({ left: tab.offsetLeft - first.offsetLeft, behavior: 'smooth' });
  }, [activeGroupId, groups.length]);

  const tabs = [...groups.map((g) => ({ id: g.id, name: g.name })), { id: 'all_exercises', name: 'All lifts' }];

  const splitMenu: MenuItem[] = [
    { label: 'New split', icon: <Plus size={18} />, onSelect: () => onEditGroup(undefined) },
    ...(onOpenImport ? [{ label: 'Import a split', icon: <Download size={18} />, onSelect: onOpenImport }] : []),
    ...(activeGroup
      ? [
          { label: 'Rename split', icon: <Pencil size={18} />, onSelect: () => onEditGroup(activeGroup) },
          {
            label: 'Delete split',
            icon: <Trash2 size={18} />,
            confirmLabel: 'Tap again to delete',
            onSelect: () => onDeleteGroup(activeGroup.id),
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title={
          <div
            ref={tabsRef}
            role="group"
            aria-label="Splits"
            className="no-scrollbar -mx-4 -my-1.5 flex gap-6 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,black_1rem,black_calc(100%-2.5rem),transparent)] sm:-mx-6 sm:px-6 md:mx-0 md:px-0 md:[mask-image:none]"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={activeGroupId === t.id}
                onClick={() => setActiveGroupId(t.id)}
                className={`display shrink-0 py-1.5 text-[1.875rem] whitespace-nowrap transition-colors duration-200 md:text-[2.5rem] ${
                  activeGroupId === t.id ? 'text-ivory' : 'text-muted hover:text-ivory'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        }
        meta={meta}
        actions={
          <Button id="btn-create-exercise" size="sm" variant="quiet" onClick={() => onEditExercise(undefined)}>
            <Plus size={18} aria-hidden="true" />
            Add lift
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8">
        <aside className="lg:order-2">
          <WeekStrip
            history={history}
            onOpenDay={(day) => openHistory('calendar', day)}
            onOpenAll={() => openHistory('list')}
          />
        </aside>

        <section aria-label="Lifts" className="lg:order-1">
          <div className="mb-3 flex items-center gap-1">
            {activeGroup && (
              <>
                <Button size="sm" variant="ghost" className="-ml-3.5" onClick={() => onLinkGroup(activeGroup)}>
                  <ListChecks size={18} aria-hidden="true" />
                  Choose lifts
                </Button>
                {onShareGroup && (
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Shares the routine only, never your weights or history"
                    onClick={() => onShareGroup(activeGroup)}
                  >
                    <Share2 size={18} aria-hidden="true" />
                    Share
                  </Button>
                )}
              </>
            )}
            <div className="ml-auto">
              <Menu label="Split options" items={splitMenu} />
            </div>
          </div>

          {currentExercises.length === 0 ? (
            <div className="rounded-panel bg-panel px-6 py-10">
              <h2 className="display text-xl">
                {exercises.length === 0 ? 'Add your first lift' : `${activeGroup?.name ?? 'This split'} is empty`}
              </h2>
              <p className="mt-2 max-w-sm text-[0.9375rem] leading-relaxed text-muted">
                {exercises.length === 0
                  ? 'Set a weight and a rep range. When you hit the top of the range on every set, the weight goes up for you.'
                  : 'Pick from lifts you already track, or create a new one.'}
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                {exercises.length === 0 || !activeGroup ? (
                  <>
                    <Button id="btn-add-first-exercise" variant="primary" size="lg" onClick={() => onEditExercise(undefined)}>
                      Add a lift
                    </Button>
                    <Button id="btn-create-first-split" size="lg" onClick={() => onEditGroup(undefined)}>
                      Create a split
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="primary" size="lg" onClick={() => onLinkGroup(activeGroup)}>
                      Choose lifts
                    </Button>
                    <Button size="lg" onClick={() => onEditExercise(undefined)}>
                      Create a new lift
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={currentExercises}
              onReorder={handleReorder}
              className="m-0 list-none space-y-3 p-0"
            >
              {currentExercises.map((exercise) => (
                <ReorderableExerciseItem
                  key={exercise.id}
                  exercise={exercise}
                  allExercises={exercises}
                  history={history}
                  isNext={exercise.id === nextId}
                  onStartLogging={onStartLogging}
                  onEdit={onEditExercise}
                  onDelete={onDeleteExercise}
                  onDeleteLog={onDeleteExerciseLog}
                  onOpenAnalytics={onOpenAnalytics}
                  onSwitchAlternative={onSwitchAlternative}
                  isDragEnabled={currentExercises.length > 1}
                />
              ))}
            </Reorder.Group>
          )}
        </section>
      </div>

      <AnimatePresence>
        {showHistory && (
          <WorkoutHistoryModal
            key="history"
            onClose={() => setShowHistory(false)}
            history={history}
            exercises={exercises}
            groups={groups}
            initialView={historyStart.view}
            initialDay={historyStart.day}
            onSelectSplit={(groupId) => {
              setActiveGroupId(groupId);
              setShowHistory(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
