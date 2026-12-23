import React from 'react';

/** Reps against the top of the target range. Gold is reserved for a set that reached it. */
export const setFill = (reps: number, min: number, max: number): string =>
  reps >= max ? 'bg-gold' : reps >= min ? 'bg-ivory' : 'bg-faint';

interface SetColumnsProps {
  reps: number[];
  targetMin: number;
  targetMax: number;
  /** Sets the lift calls for: any not performed are drawn as empty columns. */
  planned: number;
}

/**
 * The app's core rule, drawn: one column per set, filling toward the rep target.
 * When every column reaches the top, the working weight goes up.
 */
export const SetColumns: React.FC<SetColumnsProps> = ({ reps, targetMin, targetMax, planned }) => {
  const count = Math.max(reps.length, planned);
  const label =
    reps.length > 0
      ? `Last session: ${reps.join(', ')} reps. Target is ${targetMax} on every set.`
      : `No session logged yet. Target is ${targetMax} reps on ${planned} sets.`;
  const width = count > 6 ? 'w-3' : count > 4 ? 'w-4' : 'w-6';

  return (
    <div role="img" aria-label={label} className="flex items-end gap-1.5">
      {Array.from({ length: count }).map((_, i) => {
        const r = reps[i];
        const pct = r === undefined ? 0 : Math.min(100, (r / Math.max(1, targetMax)) * 100);
        return (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className={`relative h-16 overflow-hidden rounded-md bg-raised ${width}`}>
              <div
                className={`absolute inset-x-0 bottom-0 rounded-t-[4px] ${r === undefined ? '' : setFill(r, targetMin, targetMax)}`}
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="text-[0.8125rem] font-medium leading-none text-muted">{r ?? '–'}</span>
          </div>
        );
      })}
    </div>
  );
};
