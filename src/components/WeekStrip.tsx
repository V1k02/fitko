import React from 'react';
import { ChevronRight } from 'lucide-react';
import { WorkoutSession } from '../types';
import { longDate, plural } from '../utils/display';

interface WeekStripProps {
  history: WorkoutSession[];
  onOpenDay: (day: Date) => void;
  onOpenAll: () => void;
}

/** This week, Monday to Sunday, with trained days filled in. A day opens the calendar, the footer the full list. */
export const WeekStrip: React.FC<WeekStripProps> = ({ history, onOpenDay, onOpenAll }) => {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const trained = new Set(history.map((s) => new Date(s.date).toDateString()));
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const count = days.filter((d) => trained.has(d.toDateString())).length;

  return (
    <div className="rounded-panel bg-panel p-2">
      <div className="grid grid-cols-7 px-2" role="group" aria-label="This week">
        {days.map((d) => {
          const isTrained = trained.has(d.toDateString());
          const isToday = d.toDateString() === today.toDateString();
          return (
            <button
              key={d.toISOString()}
              type="button"
              onClick={() => onOpenDay(d)}
              aria-label={`${longDate(d)}${isTrained ? ', trained' : ''}. Open calendar`}
              className="group flex flex-col items-center gap-2 rounded-control pt-2 pb-3"
            >
              <span className={`text-xs font-medium ${isToday ? 'text-ivory' : 'text-faint'}`}>
                {d.toLocaleDateString(undefined, { weekday: 'narrow' })}
              </span>
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  isTrained
                    ? 'bg-ivory text-ink'
                    : isToday
                    ? 'text-ivory ring-2 ring-inset ring-line-strong group-hover:bg-raised'
                    : 'text-muted group-hover:bg-raised'
                }`}
              >
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mx-2 border-t border-line" />
      <button
        type="button"
        id="btn-last-workout-metric"
        onClick={onOpenAll}
        className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-control px-2 text-left text-sm"
      >
        <span className="text-muted">
          {count === 0 ? 'No sessions yet this week' : `Trained ${plural(count, 'day')} this week`}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-semibold text-ivory">
          {history.length > 0 ? `All ${plural(history.length, 'session')}` : 'History'}
          <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </button>
    </div>
  );
};
