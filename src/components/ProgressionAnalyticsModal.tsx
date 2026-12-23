import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Exercise, WorkoutSession } from '../types';
import { longDate, plural, signed } from '../utils/display';
import { getExerciseHistory } from '../utils/exerciseHistory';
import { Menu, Segmented } from './ui/controls';
import { Sheet } from './ui/Sheet';
import { TrendChart } from './ui/TrendChart';

type TimeSpan = 'week' | 'month' | '6months' | 'all';

const SPAN_DAYS: Record<TimeSpan, number> = { week: 7, month: 30, '6months': 180, all: Infinity };

export interface ProgressionAnalyticsModalProps {
  onClose: () => void;
  exercise: Exercise;
  history: WorkoutSession[];
  onDeleteLog?: (exerciseId: string, sessionId: string) => void;
}

export const ProgressionAnalyticsModal: React.FC<ProgressionAnalyticsModalProps> = ({
  onClose,
  exercise,
  history,
  onDeleteLog,
}) => {
  const [timeSpan, setTimeSpan] = useState<TimeSpan>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const log = useMemo(() => getExerciseHistory(exercise.id, history), [exercise.id, history]);
  const visible = useMemo(() => {
    const cutoff = Date.now() - SPAN_DAYS[timeSpan] * 86400000;
    return log.filter((l) => l.date.getTime() >= cutoff);
  }, [log, timeSpan]);

  // Falls back to the latest visible session, so a filter or a delete never leaves a stale selection
  const selected = visible.find((l) => l.sessionId === selectedId) ?? visible[visible.length - 1];
  const change = visible.length > 1 ? visible[visible.length - 1].weight - visible[0].weight : null;

  return (
    <Sheet
      title={exercise.name}
      subtitle={
        change === null
          ? plural(log.length, 'session')
          : `${change === 0 ? 'No change in weight' : `${signed(parseFloat(change.toFixed(2)))} kg`} across ${plural(visible.length, 'session')}`
      }
      onClose={onClose}
      size="lg"
    >
      <Segmented<TimeSpan>
        label="Time range"
        className="flex! w-full"
        value={timeSpan}
        onChange={setTimeSpan}
        options={[
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: '6months', label: '6 months' },
          { value: 'all', label: 'All' },
        ]}
      />

      {selected ? (
        <>
          <div className="mt-4">
            <TrendChart
              height={210}
              ariaLabel={`${exercise.name} weight across ${plural(visible.length, 'session')}`}
              selectedId={selected.sessionId}
              onSelect={setSelectedId}
              line={visible.map((l) => ({
                id: l.sessionId,
                t: l.date.getTime(),
                v: l.weight,
                title: longDate(l.date),
                value: l.weightLabel,
                detail: `${l.repsLabel} reps`,
              }))}
            />
          </div>

          <section aria-label="Selected session" className="mt-5 rounded-panel bg-ground p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">{longDate(selected.date)}</p>
                <p className="figure mt-1.5 text-3xl">{selected.weightLabel}</p>
              </div>
              <div className="-mt-2 -mr-2">
                <Menu
                  label="Session options"
                  items={[
                    {
                      label: 'Delete log',
                      icon: <Trash2 size={18} />,
                      confirmLabel: 'Tap again to delete',
                      onSelect: () => onDeleteLog?.(exercise.id, selected.sessionId),
                    },
                  ]}
                />
              </div>
            </div>
            <ol className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {selected.sets.map((set, i) => (
                <li key={i}>
                  <span className="text-sm text-muted">Set {i + 1}</span>
                  <span className="block font-semibold">
                    {set.reps} × {set.weight} kg
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-line pt-4 text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-muted">
              {selected.note || 'No notes for this session.'}
            </p>
          </section>

          <h3 className="mt-7 font-semibold">Sessions</h3>
          <ul className="mt-1 divide-y divide-line">
            {[...visible].reverse().map((l) => {
              const isSelected = l.sessionId === selected.sessionId;
              return (
                <li key={l.sessionId}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(l.sessionId)}
                    className={`flex min-h-13 w-full items-center gap-3 py-2 text-left text-[0.9375rem] transition-colors ${
                      isSelected ? 'text-ivory' : 'text-muted hover:text-ivory'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${isSelected ? 'bg-ivory' : 'bg-raised-hover'}`}
                    />
                    <span className="w-28 shrink-0">{longDate(l.date)}</span>
                    <span className="w-24 shrink-0 font-semibold">{l.weightLabel}</span>
                    <span className="min-w-0 flex-1 truncate text-right">
                      {l.repsLabel}
                      {l.note && <span className="sr-only">, has a note</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="py-12 text-center text-[0.9375rem] text-muted">
          {log.length === 0 ? 'Nothing logged for this lift yet.' : 'No sessions in this time range.'}
        </p>
      )}
    </Sheet>
  );
};
