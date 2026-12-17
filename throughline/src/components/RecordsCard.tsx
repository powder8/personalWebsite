/**
 * Personal records and recent wins, the first thing on the Progress tab.
 * Server component.
 */
import Link from 'next/link';
import { Card } from '@/components/ui';
import { StreamsBackfill } from '@/components/StreamsBackfill';
import type { RecordsSummary } from '@/server/records';
import type { RecordRow } from '@/engine/streams/records';
import { recordLabel } from '@/engine/streams/records';
import { fmtRecordValue, improvement, rankLabel, recordTitle } from '@/lib/recordFormat';

const SPORT_TITLE: Record<string, string> = { run: 'Running', bike: 'Cycling' };

function fmtDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function activityHref(athleteId: string, sport: string, activityId: string) {
  return `/me/${athleteId}/${sport === 'run' ? 'runs' : 'rides'}/${activityId}`;
}

function RecordTable({ rows, athleteId, title }: { rows: RecordRow[]; athleteId: string; title: string }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1.5 text-[13px] font-medium text-slate-400">{title}</h3>
      <ul className="divide-y divide-white/[0.05]">
        {rows.map((r) => (
          <li key={`${r.sport}:${r.kind}:${r.key}`}>
            <Link
              href={activityHref(athleteId, r.best.sport, r.best.activityId)}
              className="grid grid-cols-[7rem_1fr_auto] items-baseline gap-2 py-2 text-sm transition hover:bg-white/[0.03]"
            >
              <span className="text-slate-700">{recordLabel(r.kind, r.key)}</span>
              <span className="text-right text-lg font-semibold tabular-nums text-white">{fmtRecordValue(r.kind, r.best.value)}</span>
              <span className="w-24 text-right text-xs text-slate-500">{fmtDay(r.best.day)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RecordsCard({ athleteId, summary }: { athleteId: string; summary: RecordsSummary }) {
  const { records, recent, pending, withStreams } = summary;
  if (records.length === 0 && pending === 0) return null;

  const groups: { title: string; rows: RecordRow[] }[] = [];
  for (const sport of ['run', 'bike']) {
    const times = records.filter((r) => r.sport === sport && r.kind === 'time');
    if (times.length) groups.push({ title: `${SPORT_TITLE[sport]}: fastest times`, rows: times });
  }
  const power = records.filter((r) => r.kind === 'power' && r.sport === 'bike');
  if (power.length) groups.push({ title: 'Cycling: best power', rows: power });

  const prs = recent.filter((a) => a.rank === 1);
  return (
    <Card title="Personal records">
      <div className="space-y-5">
        {recent.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-lime-300/10 to-emerald-400/5 p-4 ring-1 ring-inset ring-lime-300/20">
            <p className="text-sm font-semibold text-lime-100">
              {prs.length > 0
                ? `${prs.length} personal record${prs.length === 1 ? '' : 's'} in the last 30 days`
                : `${recent.length} of your best efforts in the last 30 days`}
            </p>
            <ul className="mt-2 space-y-1.5">
              {recent.slice(0, 5).map((a) => {
                const up = improvement(a);
                return (
                  <li key={`${a.activityId}:${a.kind}:${a.key}`}>
                    <Link href={activityHref(athleteId, a.sport, a.activityId)} className="flex items-baseline justify-between gap-3 text-sm hover:underline">
                      <span className="text-slate-800">
                        {recordTitle(a.kind, a.key, a.sport)}{' '}
                        <span className="text-xs text-lime-200/80">{rankLabel(a.rank).toLowerCase()}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-white">
                        {fmtRecordValue(a.kind, a.value)}
                        {up && <span className="ml-2 text-xs text-lime-200/80">{up}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {recent.length > 5 && <p className="mt-2 text-xs text-lime-200/70">And {recent.length - 5} more. Open any workout to see the records it set.</p>}
          </div>
        )}
        {groups.map((g) => (
          <RecordTable key={g.title} rows={g.rows} athleteId={athleteId} title={g.title} />
        ))}
        {records.length === 0 && (
          <p className="text-sm text-slate-400">Your records will appear here as your workout history loads.</p>
        )}
        <StreamsBackfill athleteId={athleteId} pending={pending} done={withStreams} />
      </div>
    </Card>
  );
}
