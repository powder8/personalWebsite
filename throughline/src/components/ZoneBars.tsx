/**
 * Time in zones as horizontal bars. Server component.
 */
import type { ZoneBand } from '@/engine/streams/zones';
import { fmtClock } from '@/lib/recordFormat';

const COLORS = ['#64748b', '#38bdf8', '#4ade80', '#facc15', '#fb923c', '#f43f5e'];

export function ZoneBars({ zones, unit, basis }: { zones: ZoneBand[]; unit: string; basis: string }) {
  const total = zones.reduce((a, z) => a + z.seconds, 0);
  if (total < 60) return null;
  return (
    <div>
      <div className="space-y-1.5">
        {zones.map((z, i) => {
          const pct = (z.seconds / total) * 100;
          const next = zones[i + 1]?.lo;
          return (
            <div key={z.name} className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-2 text-[13px]">
              <span className="truncate text-slate-800">
                Z{i + 1} {z.name}
              </span>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: COLORS[i] ?? COLORS[5] }} />
              </div>
              <span className="text-right tabular-nums text-slate-400" title={next ? `${z.lo} to ${next - 1} ${unit}` : `${z.lo}+ ${unit}`}>
                {z.seconds >= 30 ? fmtClock(z.seconds) : '-'}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-500">{basis}</p>
    </div>
  );
}
