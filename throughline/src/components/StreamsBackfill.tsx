'use client';
/**
 * Loads second-by-second data for older Strava workouts, in batches, while
 * the athlete watches their records fill in. Strava limits how fast we can
 * ask, so a long history may finish over a few visits; the daily job also
 * carries on in the background.
 */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export function StreamsBackfill({ athleteId, pending, done }: { athleteId: string; pending: number; done: number }) {
  const router = useRouter();
  const [left, setLeft] = useState(pending);
  const [loaded, setLoaded] = useState(0);
  const [state, setState] = useState<'running' | 'paused' | 'done' | 'error'>('running');
  const started = useRef(false);

  useEffect(() => {
    if (started.current || pending === 0) return;
    started.current = true;
    let stop = false;
    (async () => {
      let sinceRefresh = 0;
      while (!stop) {
        const res = await fetch(`/api/athletes/${athleteId}/streams`, { method: 'POST' }).catch(() => null);
        if (!res?.ok) {
          setState('error');
          return;
        }
        const r = (await res.json()) as { fetched: number; none: number; errors: number; remaining: number; rateLimited: boolean };
        const n = r.fetched + r.none + r.errors;
        setLoaded((x) => x + n);
        sinceRefresh += r.fetched;
        setLeft(r.remaining);
        // Show new records as they arrive, without refreshing on every batch.
        if (sinceRefresh >= 30 || r.remaining === 0 || r.rateLimited) {
          sinceRefresh = 0;
          router.refresh();
        }
        if (r.rateLimited) return setState('paused');
        if (r.remaining === 0 || n === 0) return setState('done');
      }
    })();
    return () => {
      stop = true;
    };
  }, [athleteId, pending, router]);

  if (pending === 0 || state === 'done') return null;
  const total = done + pending;
  const have = done + loaded;
  const pct = Math.min(100, Math.round((have / Math.max(1, total)) * 100));
  return (
    <div className="rounded-xl bg-white/[0.03] p-3 ring-1 ring-inset ring-white/[0.06]" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="text-slate-700">
          {state === 'running' && `Loading your workout history from Strava: ${have} of ${total}`}
          {state === 'paused' && `Loaded ${have} of ${total} workouts. Strava limits how fast we can load, so the rest will follow within a day.`}
          {state === 'error' && `Loaded ${have} of ${total} workouts. The rest will load in the background.`}
        </span>
        <span className="tabular-nums text-slate-500">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-lime-300/70 transition-all" style={{ width: `${pct}%` }} />
      </div>
      {left > 0 && state === 'running' && <p className="mt-1.5 text-xs text-slate-500">Records update as each batch loads.</p>}
    </div>
  );
}
