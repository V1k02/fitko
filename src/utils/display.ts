/** Presentation helpers shared across views. */

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "+2.5" / "−2.5" / "0", with a real minus sign. */
export const signed = (n: number, digits?: number): string => {
  const abs = digits === undefined ? String(Math.abs(n)) : Math.abs(n).toFixed(digits);
  if (n > 0) return `+${abs}`;
  if (n < 0) return `−${abs}`;
  return abs;
};

export const repRange = (min: number, max: number): string => (min === max ? `${max}` : `${min}–${max}`);

export const shortDate = (d: Date): string =>
  d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export const longDate = (d: Date): string =>
  d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });

/** Whole calendar days between a date and today, in local time. */
export const daysAgo = (d: Date): number => {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  return Math.round((start(new Date()) - start(d)) / 86400000);
};

export const relativeDay = (d: Date): string => {
  const n = daysAgo(d);
  if (n <= 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 14) return `${n} days ago`;
  return `on ${shortDate(d)}`;
};
