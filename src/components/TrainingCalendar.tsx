import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Exercise, WorkoutSession } from '../types';
import { longDate, plural } from '../utils/display';
import { SessionLifts } from './SessionLifts';
import { IconButton } from './ui/controls';

interface TrainingCalendarProps {
  history: WorkoutSession[];
  exercises: Exercise[];
  getSessionName: (session: WorkoutSession) => string;
  initialDay?: Date;
}

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

/** A month at a glance with trained days filled in. Picking a day lists what was done. */
export const TrainingCalendar: React.FC<TrainingCalendarProps> = ({
  history,
  exercises,
  getSessionName,
  initialDay,
}) => {
  const today = new Date();
  // Nothing can be logged ahead of time, so an upcoming day falls back to today
  const firstPick = initialDay && initialDay < today ? initialDay : today;
  const [month, setMonth] = useState<Date>(startOfMonth(firstPick));
  const [selected, setSelected] = useState<Date | null>(firstPick);

  const byDay = useMemo<Map<string, WorkoutSession[]>>(() => {
    const map = new Map<string, WorkoutSession[]>();
    [...history]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .forEach((s) => {
        const key = new Date(s.date).toDateString();
        map.set(key, [...(map.get(key) ?? []), s]);
      });
    return map;
  }, [history]);

  const daysIn = (m: Date): Date[] =>
    Array.from({ length: new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate() }, (_, i) => {
      return new Date(m.getFullYear(), m.getMonth(), i + 1);
    });
  const trainedIn = (m: Date): Date[] => daysIn(m).filter((d) => byDay.has(d.toDateString()));

  const thisMonth = startOfMonth(today);
  const firstMonth = history.reduce((min, s) => {
    const m = startOfMonth(new Date(s.date));
    return m < min ? m : min;
  }, thisMonth);

  // Land on the latest trained day, so a month with sessions always shows one
  const goTo = (m: Date) => {
    setMonth(m);
    setSelected(trainedIn(m).pop() ?? null);
  };

  const days = daysIn(month);
  const offset = (month.getDay() + 6) % 7;
  const trainedCount = trainedIn(month).length;
  const sessions = selected ? byDay.get(selected.toDateString()) ?? [] : [];

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0" aria-live="polite">
          <h3 className="text-lg font-bold leading-tight">
            {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            {trainedCount === 0 ? 'No training days' : plural(trainedCount, 'training day')}
          </p>
        </div>
        <div className="-mr-2 flex shrink-0">
          <IconButton
            label="Previous month"
            disabled={month <= firstMonth}
            onClick={() => goTo(addMonths(month, -1))}
            className="disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft size={22} />
          </IconButton>
          <IconButton
            label="Next month"
            disabled={month >= thisMonth}
            onClick={() => goTo(addMonths(month, 1))}
            className="disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight size={22} />
          </IconButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7">
        {/* 1 January 2024 was a Monday */}
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden="true" className="pb-1.5 text-center text-xs font-medium text-faint">
            {new Date(2024, 0, i + 1).toLocaleDateString(undefined, { weekday: 'narrow' })}
          </span>
        ))}
        {days.map((d, i) => {
          const isTrained = byDay.has(d.toDateString());
          const isToday = d.toDateString() === today.toDateString();
          const isSelected = d.toDateString() === selected?.toDateString();
          const tone = isTrained
            ? 'bg-ivory text-ink'
            : isToday || isSelected
            ? 'text-ivory group-hover:bg-raised'
            : 'text-muted group-hover:bg-raised';
          const ring = isSelected
            ? 'ring-2 ring-ivory ring-offset-2 ring-offset-panel'
            : isToday && !isTrained
            ? 'ring-2 ring-inset ring-line-strong'
            : '';
          return (
            <button
              key={i}
              type="button"
              disabled={d > today}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${longDate(d)}${isTrained ? ', trained' : ''}`}
              onClick={() => setSelected(d)}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className="group flex h-12 items-center justify-center disabled:opacity-40 disabled:pointer-events-none"
            >
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${tone} ${ring}`}
              >
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      <section aria-live="polite" className="mt-4 border-t border-line pt-5">
        {selected && <h3 className="display text-lg">{longDate(selected)}</h3>}
        {sessions.map((session) => {
          const sets = session.exercises.reduce((n, e) => n + e.sets.length, 0);
          return (
            <div key={session.id} className="mt-1 mb-5">
              <p className="text-[0.9375rem] text-muted">
                {getSessionName(session)}: {plural(session.exercises.length, 'lift')}, {plural(sets, 'set')}
              </p>
              <div className="mt-3 rounded-2xl bg-ground px-4 py-1">
                <SessionLifts session={session} exercises={exercises} />
              </div>
            </div>
          );
        })}
        {sessions.length === 0 && (
          <p className="mt-1 text-[0.9375rem] text-muted">
            {selected ? 'No lifts logged on this day.' : 'No lifts logged this month.'}
          </p>
        )}
      </section>
    </div>
  );
};
