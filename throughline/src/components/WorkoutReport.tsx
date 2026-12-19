/**
 * The workout report: coach's evaluation, breakdown, next time, progress, and
 * what happened in the body. Server components. The computed wording shows at
 * once; the coach's wording streams in over it the first time it is written.
 */
import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui';
import { fmtClock } from '@/lib/recordFormat';
import type { Units } from '@/lib/units';
import { fmtOutput, type BreakdownItem, type ReportNarration, type Tone, type WorkoutReport } from '@/engine/report/report';

const TONE: Record<Tone, string> = { good: 'text-emerald-300', watch: 'text-amber-300', neutral: 'text-white' };
const MARK: Record<Tone, string> = { good: 'Good. ', watch: 'Worth a look. ', neutral: '' };

function Tile({ item }: { item: BreakdownItem }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-inset ring-white/[0.06]">
      <dt className="text-xs font-medium text-slate-400">{item.label}</dt>
      <dd>
        <span className={`mt-0.5 block text-lg font-semibold tabular-nums tracking-tight ${TONE[item.tone]}`}>{item.value}</span>
        <span className="mt-0.5 block text-xs leading-snug text-slate-500">
          <span className="sr-only">{MARK[item.tone]}</span>
          {item.detail}
        </span>
      </dd>
    </div>
  );
}

/** One slot of prose: our wording until the coach's arrives. */
function Words({ now, later, pick }: { now: ReportNarration; later: Promise<ReportNarration>; pick: (n: ReportNarration) => ReactNode }) {
  return (
    <Suspense fallback={pick(now)}>
      <Later later={later} pick={pick} />
    </Suspense>
  );
}
async function Later({ later, pick }: { later: Promise<ReportNarration>; pick: (n: ReportNarration) => ReactNode }) {
  return <>{pick(await later)}</>;
}

function Segments({ report, sport, units }: { report: WorkoutReport; sport: string; units: Units }) {
  const useReps = report.repBasis != null && report.reps.length > 1;
  const basis: 'power' | 'speed' = useReps ? report.repBasis! : report.quarters.some((q) => q.watts) ? 'power' : 'speed';
  const rows = useReps
    ? report.reps.map((r, i) => ({ name: `Effort ${i + 1}`, time: r.seconds, speed: r.speed, watts: r.watts, hr: r.hr }))
    : report.quarters.map((q, i) => ({ name: `Quarter ${i + 1}`, time: q.seconds, speed: q.speed, watts: q.watts, hr: q.hr }));
  const value = (r: (typeof rows)[number]) => (basis === 'power' ? r.watts : r.speed) ?? 0;
  const max = Math.max(...rows.map(value));
  if (rows.length < 2 || !(max > 0)) return null;
  return (
    <div className="mt-5 border-t border-white/[0.06] pt-4">
      <h3 className="text-sm font-semibold text-white">{useReps ? 'Each hard effort' : 'How it unfolded, by quarter'}</h3>
      <ul className="mt-3 space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[4.75rem_1fr_auto] items-center gap-2 text-[13px]">
            <span className="text-slate-700">
              {r.name}
              {useReps && <span className="block text-[11px] tabular-nums text-slate-500">{fmtClock(r.time)}</span>}
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
              <span className="block h-full rounded-full bg-lime-400" style={{ width: `${Math.max(4, (value(r) / max) * 100)}%` }} />
            </span>
            <span className="min-w-[6.5rem] text-right tabular-nums text-slate-800">
              {basis === 'power' ? `${r.watts} W` : r.speed ? fmtOutput(sport, r.speed, units) : '-'}
              {r.hr ? <span className="text-slate-500"> · {r.hr} bpm</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EfficiencyLine({ trend }: { trend: NonNullable<WorkoutReport['trend']> }) {
  const W = 320;
  const H = 72;
  const P = 6;
  const t = trend.points.map((p) => Date.parse(p.day));
  const v = trend.points.map((p) => p.value);
  const [t0, t1, lo, hi] = [Math.min(...t), Math.max(...t), Math.min(...v), Math.max(...v)];
  const x = (d: number) => P + ((d - t0) / (t1 - t0 || 1)) * (W - 2 * P);
  const y = (n: number) => H - P - ((n - lo) / (hi - lo || 1)) * (H - 2 * P);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const word = trend.direction === 'flat' ? 'holding level' : trend.direction === 'up' ? `up ${trend.pct}%` : `down ${Math.abs(trend.pct)}%`;
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-20 w-full" role="img" aria-label={`Efficiency over ${trend.points.length} sessions: ${word}`}>
        <polyline
          points={trend.points.map((p, i) => `${x(t[i]).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}
          fill="none" stroke="#a3e635" strokeOpacity={0.45} strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
        />
        {trend.points.map((p, i) => (
          <circle key={`${p.day}-${i}`} cx={x(t[i])} cy={y(p.value)} r={i === v.length - 1 ? 4 : 2.5} fill="#a3e635" />
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[11px] text-slate-500">
        <span>{fmt(trend.points[0].day)}</span>
        <span>Output per heartbeat, higher is fitter</span>
        <span>{fmt(trend.points[trend.points.length - 1].day)}</span>
      </figcaption>
    </figure>
  );
}

export function WorkoutReportView({
  report,
  coach,
  sport,
  units,
  children,
}: {
  report: WorkoutReport;
  /** The same report in the coach's words, when ready. */
  coach: Promise<ReportNarration>;
  sport: string;
  units: Units;
  /** The charts, placed between the breakdown and what comes next. */
  children?: ReactNode;
}) {
  const { effect } = report;
  return (
    <>
      <section className="rounded-3xl surface-hero p-6">
        <p className="text-xs font-medium text-lime-300">Coach&rsquo;s evaluation</p>
        <Words
          now={report}
          later={coach}
          pick={(n) => (
            <>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">{n.headline}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-white/90">{n.evaluation}</p>
            </>
          )}
        />
      </section>

      {report.breakdown.length > 0 && (
        <Card title="Breakdown">
          <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {report.breakdown.map((b) => (
              <Tile key={b.label} item={b} />
            ))}
          </dl>
          <Segments report={report} sport={sport} units={units} />
        </Card>
      )}

      {children}

      {report.next.length > 0 && (
        <Card title="Next time">
          <Words
            now={report}
            later={coach}
            pick={(n) => (
              <ol className="space-y-4">
                {n.next.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-400/15 text-xs font-semibold text-lime-300">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-700">{p.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          />
        </Card>
      )}

      <Card title="Are you getting fitter?">
        <Words now={report} later={coach} pick={(n) => <p className="text-sm leading-relaxed text-slate-800">{n.progress}</p>} />
        {report.trend && <EfficiencyLine trend={report.trend} />}
      </Card>

      {effect && (
        <Card title="What happened in your body">
          <p className="text-sm font-semibold text-lime-300">Main effect: {effect.title.replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase())}</p>
          <Words now={report} later={coach} pick={(n) => <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{n.body}</p>} />
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {effect.fuel && (
              <Tile item={{ label: 'Energy used', value: `~${effect.fuel.kcal.toLocaleString('en-US')} kcal`, detail: `${effect.fuel.carbsLow} to ${effect.fuel.carbsHigh} g from carbohydrate`, tone: 'neutral' }} />
            )}
            <Tile
              item={{
                label: 'Time to absorb it',
                value: effect.recoveryHours[0] === 0 ? `Up to ${effect.recoveryHours[1]} h` : `${effect.recoveryHours[0]} to ${effect.recoveryHours[1]} h`,
                detail: 'Usual wait before another hard session',
                tone: 'neutral',
              }}
            />
          </dl>
          <p className="mt-3 text-xs text-slate-500">These are estimates from your heart rate, power, and time, not measurements or medical advice.</p>
        </Card>
      )}
    </>
  );
}

export interface LatestReport {
  activityId: string;
  sport: string;
  name: string | null;
  day: string;
  daysAgo: number;
  report: WorkoutReport;
}

const when = (d: number) => (d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`);

/** The latest report as a card on the portal. `compact` is the one-line version. */
export async function LatestReportCard({ athleteId, latest, compact = false }: { athleteId: string; latest: Promise<LatestReport | null>; compact?: boolean }) {
  const l = await latest;
  if (!l || (compact && l.daysAgo > 1)) return null;
  const href = `/me/${athleteId}/${l.sport === 'run' ? 'runs' : 'rides'}/${l.activityId}`;
  if (compact) {
    return (
      <Link href={href} className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 text-sm ring-1 ring-inset ring-white/[0.06] transition hover:bg-white/[0.04]">
        <span className="min-w-0 text-slate-400">
          <span className="font-semibold text-white">{l.report.headline}</span> · {when(l.daysAgo).toLowerCase()}&rsquo;s {l.sport === 'bike' ? 'ride' : l.sport}
        </span>
        <span aria-hidden className="shrink-0 font-semibold text-lime-300">Report →</span>
      </Link>
    );
  }
  return (
    <Link href={href} className="block rounded-3xl surface-hero p-5 transition hover:opacity-95 sm:p-6">
      <p className="text-xs font-medium text-lime-300">Latest workout · {when(l.daysAgo)}{l.name ? ` · ${l.name}` : ''}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">{l.report.headline}</h2>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/90">{l.report.progress}</p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {l.report.breakdown.slice(0, 3).map((b) => (
          <div key={b.label} className="rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-inset ring-white/10">
            <div className="text-[11px] font-medium leading-tight text-white/60">{b.label}</div>
            <div className={`mt-0.5 text-sm font-semibold tabular-nums ${TONE[b.tone]}`}>{b.value}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold text-lime-300">Read the full report →</p>
    </Link>
  );
}
