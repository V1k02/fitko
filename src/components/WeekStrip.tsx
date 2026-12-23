import React from 'react';
import { ChevronRight } from 'lucide-react';
import { WorkoutSession } from '../types';
import { plural } from '../utils/display';

/** This week, Monday to Sunday, with trained days filled in. Opens the full history. */
export const WeekStrip: React.FC<{ history: WorkoutSession[]; onOpen: () => void }> = ({ history, onOpen }) => {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const trained = new Set(history.map((s) => new Date(s.date).toDateString()));
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const count = days.filter((d) => trained.has(d.toDateString())).length;

  return (
    <button
      type="button"
      id="btn-last-workout-metric"
      onClick={onOpen}
      className="group block w-full rounded-panel bg-panel p-4 text-left transition-colors hover:bg-raised"
    >
      <span className="grid grid-cols-7" aria-hidden="true">
        {days.map((d) => {
          const isTrained = trained.has(d.toDateString());
          const isToday = d.toDateString() === today.toDateString();
          return (
            <span key={d.toISOString()} className="flex flex-col items-center gap-2">
              <span className={`text-xs font-medium ${isToday ? 'text-ivory' : 'text-faint'}`}>
                {d.toLocaleDateString(undefined, { weekday: 'narrow' })}
              </span>
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold ${
                  isTrained
                    ? 'bg-ivory text-ink'
                    : isToday
                    ? 'text-ivory ring-2 ring-inset ring-line-strong'
                    : 'text-muted'
                }`}
              >
                {d.getDate()}
              </span>
            </span>
          );
        })}
      </span>
      <span className="mt-3.5 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="text-muted">
          {count === 0 ? 'No sessions yet this week' : `Trained ${plural(count, 'day')} this week`}
        </span>
        <span className="flex items-center gap-1 font-semibold text-ivory">
          {history.length > 0 ? `All ${plural(history.length, 'session')}` : 'History'}
          <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </span>
    </button>
  );
};
