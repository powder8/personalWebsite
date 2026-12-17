'use client';
/**
 * Per-second workout charts: heart rate, pace or speed, power, elevation and
 * cadence stacked on one distance (or time) axis. Hovering or dragging a
 * finger shows every value at that point.
 */
import { useMemo, useRef, useState } from 'react';
import type { ChartSeries } from '@/engine/streams/zones';
import type { Units } from '@/lib/units';

const W = 640;
const PANEL_H = 64;

type Key = 'hr' | 'v' | 'w' | 'alt' | 'cad';

interface Panel {
  key: Key;
  label: string;
  color: string;
  /** Pace charts put faster (a higher speed) at the top, like every pace chart. */
  fill?: boolean;
  fmt: (x: number) => string;
}

const MI = 1609.344;

function paceLabel(mps: number, units: Units): string {
  if (mps < 0.5) return '-';
  const secs = (units === 'mi' ? MI : 1000) / mps;
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return `${m}:${String(s === 60 ? 0 : s).padStart(2, '0')} /${units === 'mi' ? 'mi' : 'km'}`;
}

function clock(t: number): string {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

/** Range for a panel: robust to spikes (2nd to 98th percentile, padded). */
function range(xs: (number | null)[]): [number, number] | null {
  const v = xs.filter((x): x is number => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (v.length < 2) return null;
  const lo = v[Math.floor(v.length * 0.02)];
  const hi = v[Math.ceil(v.length * 0.98) - 1];
  const pad = Math.max(1e-6, (hi - lo) * 0.1);
  return [lo - pad, hi + pad];
}

export function WorkoutCharts({ series, sport, units }: { series: ChartSeries; sport: string; units: Units }) {
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const useDist = !!series.km && series.km[series.km.length - 1] > 0.2;
  const xs = useDist ? series.km!.map((k) => (units === 'mi' ? (k * 1000) / MI : k)) : series.t;
  const xMax = xs[xs.length - 1] || 1;
  const xPos = (i: number) => (xs[i] / xMax) * W;

  const panels = useMemo(() => {
    const out: Panel[] = [];
    if (series.hr?.some((x) => x != null)) out.push({ key: 'hr', label: 'Heart rate', color: '#fb7185', fmt: (x) => `${Math.round(x)} bpm` });
    if (series.v?.some((x) => x != null && x > 0.5))
      out.push(
        sport === 'run'
          ? { key: 'v', label: 'Pace', color: '#38bdf8', fmt: (x) => paceLabel(x, units) }
          : { key: 'v', label: 'Speed', color: '#38bdf8', fmt: (x) => `${(x * (units === 'mi' ? 2.23694 : 3.6)).toFixed(1)} ${units === 'mi' ? 'mph' : 'km/h'}` },
      );
    if (series.w?.some((x) => x != null && x > 0)) out.push({ key: 'w', label: 'Power', color: '#fbbf24', fmt: (x) => `${Math.round(x)} W` });
    if (series.alt?.some((x) => x != null)) out.push({ key: 'alt', label: 'Elevation', color: '#94a3b8', fill: true, fmt: (x) => (units === 'mi' ? `${Math.round(x * 3.28084)} ft` : `${Math.round(x)} m`) });
    if (series.cad?.some((x) => x != null && x > 0)) out.push({ key: 'cad', label: 'Cadence', color: '#a78bfa', fmt: (x) => `${Math.round(x)} ${sport === 'run' ? 'spm' : 'rpm'}` });
    return out;
  }, [series, sport, units]);

  const ranges = useMemo(() => Object.fromEntries(panels.map((p) => [p.key, range(series[p.key] ?? [])])), [panels, series]);

  if (panels.length === 0) return null;

  const onMove = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const target = ((clientX - r.left) / r.width) * xMax;
    // Nearest sample (xs is sorted).
    let lo = 0;
    let hi = xs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    setAt(lo);
  };

  return (
    <div
      ref={box}
      className="relative select-none touch-pan-y"
      onPointerMove={(e) => onMove(e.clientX)}
      onPointerDown={(e) => onMove(e.clientX)}
      onPointerLeave={() => setAt(null)}
    >
      <div className="mb-2 flex min-h-5 flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums">
        {at == null ? (
          <span className="text-slate-500">Hover or drag across the charts to see each value.</span>
        ) : (
          <>
            <span className="text-slate-700">
              {useDist ? `${xs[at].toFixed(2)} ${units === 'mi' ? 'mi' : 'km'}` : ''}
              {useDist ? ' · ' : ''}
              {clock(series.t[at])}
            </span>
            {panels.map((p) => {
              const v = series[p.key]?.[at];
              return (
                <span key={p.key} style={{ color: p.color }}>
                  {v != null ? p.fmt(v) : '-'}
                </span>
              );
            })}
          </>
        )}
      </div>
      <div className="space-y-2">
        {panels.map((p) => {
          const rg = ranges[p.key];
          const ys = series[p.key] ?? [];
          if (!rg) return null;
          const [lo, hi] = rg;
          const y = (v: number) => PANEL_H - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * PANEL_H;
          let d = '';
          let pen = false;
          ys.forEach((v, i) => {
            if (v == null || (p.key === 'v' && v < 0.5)) {
              pen = false;
              return;
            }
            d += `${pen ? 'L' : 'M'}${xPos(i).toFixed(1)} ${y(v).toFixed(1)} `;
            pen = true;
          });
          const area = p.fill && d ? `${d}L${W} ${PANEL_H} L0 ${PANEL_H} Z` : null;
          return (
            <div key={p.key}>
              <div className="mb-0.5 flex justify-between text-[11px] text-slate-500">
                <span>{p.label}</span>
                <span className="tabular-nums">
                  {p.fmt(lo)} to {p.fmt(hi)}
                </span>
              </div>
              <svg viewBox={`0 0 ${W} ${PANEL_H}`} preserveAspectRatio="none" className="block h-16 w-full" aria-label={`${p.label} chart`} role="img">
                {area && <path d={area} fill={p.color} fillOpacity={0.15} />}
                <path d={d} fill="none" stroke={p.color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                {at != null && <line x1={xPos(at)} x2={xPos(at)} y1={0} y2={PANEL_H} stroke="#e2e8f0" strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />}
              </svg>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
        <span>0</span>
        <span>{useDist ? `${xMax.toFixed(1)} ${units === 'mi' ? 'mi' : 'km'}` : clock(xMax)}</span>
      </div>
    </div>
  );
}
