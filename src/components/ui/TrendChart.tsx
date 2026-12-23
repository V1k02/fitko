import React, { useEffect, useRef, useState } from 'react';

export interface TrendPoint {
  id: string;
  /** Time in ms; the x axis is a true time axis. */
  t: number;
  v: number;
  title: string;
  value: string;
  detail?: string;
}

interface TrendChartProps {
  /** The main series, drawn as a 2px line with an end label. */
  line: TrendPoint[];
  /** Secondary observations, drawn as small quiet dots. */
  dots?: TrendPoint[];
  /** Straight dashed fit, from first to last. */
  fit?: { from: { t: number; v: number }; to: { t: number; v: number } };
  target?: { v: number; label: string };
  height?: number;
  ariaLabel: string;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
};

const niceTicks = (min: number, max: number, count = 3): number[] => {
  const span = max - min || 1;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(parseFloat(v.toFixed(4)));
  return ticks;
};

const axisDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** Drawn at 1:1 pixels, so labels stay readable on a phone instead of scaling down with the SVG. */
export const TrendChart: React.FC<TrendChartProps> = ({
  line,
  dots = [],
  fit,
  target,
  height = 180,
  ariaLabel,
  selectedId,
  onSelect,
}) => {
  const { ref, width } = useWidth();
  const [hoverId, setHoverId] = useState<string | null>(null);

  const all = [...line, ...dots];
  const values = all.map((p) => p.v);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const spread = Math.max(1, dataMax - dataMin);
  // Only stretch the scale to the target when that doesn't flatten the data
  const showTarget = target && target.v >= dataMin - spread * 2 && target.v <= dataMax + spread * 2;
  const lo = showTarget ? Math.min(dataMin, target.v) : dataMin;
  const hi = showTarget ? Math.max(dataMax, target.v) : dataMax;
  const flat = hi === lo;
  const ticks = niceTicks(flat ? lo - 1 : lo, flat ? hi + 1 : hi);
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];

  const pad = { top: 22, right: 20, bottom: 26, left: 42 };
  const times = all.map((p) => p.t);
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const x = (t: number) => (t1 === t0 ? pad.left + innerW / 2 : pad.left + ((t - t0) / (t1 - t0)) * innerW);
  const y = (v: number) => pad.top + (1 - (v - y0) / (y1 - y0)) * innerH;

  const path = line.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const last = line[line.length - 1];
  // On a falling line the space above the last point is taken, so its label goes below
  const labelBelow = line.length > 1 && line[line.length - 2].v > last.v && y(last.v) + 22 < height - 14;

  const nearest = (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>): TrendPoint | null => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: TrendPoint | null = null;
    let bestD = Infinity;
    for (const p of all) {
      const d = Math.abs(x(p.t) - px) + Math.abs(y(p.v) - py) * 0.25;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  };

  const hover = all.find((p) => p.id === hoverId) ?? null;
  const markerR = line.length > 24 ? 0 : 4;

  return (
    <div
      ref={ref}
      className={`relative select-none ${onSelect ? 'cursor-pointer' : ''}`}
      style={{ height, touchAction: 'pan-y' }}
      onPointerMove={(e) => setHoverId(nearest(e)?.id ?? null)}
      onPointerDown={(e) => setHoverId(nearest(e)?.id ?? null)}
      onPointerLeave={() => setHoverId(null)}
      onClick={(e) => {
        const p = nearest(e);
        if (p) onSelect?.(p.id);
      }}
    >
      {width > 0 && all.length > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
              <text
                x={pad.left - 10}
                y={y(v) + 4}
                textAnchor="end"
                fontSize="12"
                fill="var(--color-faint)"
              >
                {v}
              </text>
            </g>
          ))}

          <text x={t1 === t0 ? x(t0) : pad.left} y={height - 5} textAnchor={t1 === t0 ? 'middle' : 'start'} fontSize="12" fill="var(--color-faint)">
            {axisDate(t0)}
          </text>
          {t1 !== t0 && (
            <text x={width - pad.right} y={height - 5} textAnchor="end" fontSize="12" fill="var(--color-faint)">
              {axisDate(t1)}
            </text>
          )}

          {showTarget && (
            <g>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y(target.v)}
                y2={y(target.v)}
                stroke="var(--color-gold)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <text x={pad.left + 4} y={y(target.v) - 6} fontSize="12" fontWeight="600" fill="var(--color-muted)">
                {target.label}
              </text>
            </g>
          )}

          {fit && (
            <line
              x1={x(fit.from.t)}
              y1={y(fit.from.v)}
              x2={x(fit.to.t)}
              y2={y(fit.to.v)}
              stroke="var(--color-faint)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
          )}

          {dots.map((p) => (
            <circle key={p.id} cx={x(p.t)} cy={y(p.v)} r={p.id === hoverId ? 5 : 3.5} fill="var(--color-faint)" />
          ))}

          {line.length > 1 && (
            <>
              <path
                d={`${path} L${x(last.t).toFixed(1)} ${height - pad.bottom} L${x(line[0].t).toFixed(1)} ${height - pad.bottom} Z`}
                fill="var(--color-ivory)"
                opacity="0.07"
              />
              <path
                d={path}
                fill="none"
                stroke="var(--color-ivory)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {hover && (
            <line
              x1={x(hover.t)}
              x2={x(hover.t)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="var(--color-line-strong)"
            />
          )}

          {line.map((p) => {
            const active = p.id === hoverId || p.id === selectedId;
            const r = active ? 6 : p === last ? 4.5 : markerR;
            return r > 0 ? (
              <circle
                key={p.id}
                cx={x(p.t)}
                cy={y(p.v)}
                r={r}
                fill="var(--color-ivory)"
                stroke="var(--color-panel)"
                strokeWidth="2"
              />
            ) : null;
          })}

          {last && !hover && (
            <text
              x={Math.min(x(last.t), width - pad.right)}
              y={y(last.v) + (labelBelow ? 21 : -11)}
              textAnchor={line.length > 1 ? 'end' : 'middle'}
              fontSize="13"
              fontWeight="650"
              fill="var(--color-ivory)"
              stroke="var(--color-panel)"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {last.value}
            </text>
          )}
        </svg>
      )}

      {hover && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl bg-ivory px-3 py-2 text-ink shadow-lg"
          style={{
            left: Math.min(Math.max(x(hover.t), 74), Math.max(74, width - 74)),
            top: y(hover.v) > 78 ? y(hover.v) - 12 : y(hover.v) + 14,
            transform: `translate(-50%, ${y(hover.v) > 78 ? '-100%' : '0'})`,
          }}
        >
          <div className="whitespace-nowrap text-sm font-bold">{hover.value}</div>
          <div className="whitespace-nowrap text-xs">{hover.title}</div>
          {hover.detail && <div className="whitespace-nowrap text-xs">{hover.detail}</div>}
        </div>
      )}
    </div>
  );
};

/** Word-sized trend, no axes. */
export const Sparkline: React.FC<{ values: number[] }> = ({ values }) => {
  if (values.length < 2) return <span className="block w-16" aria-hidden="true" />;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => [3 + (i / (values.length - 1)) * 58, 21 - ((v - min) / range) * 18]);
  const [ex, ey] = pts[pts.length - 1];
  return (
    <svg width="64" height="24" aria-hidden="true" className="shrink-0">
      <polyline
        points={pts.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke="var(--color-faint)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={ex} cy={ey} r="3" fill="var(--color-ivory)" />
    </svg>
  );
};
