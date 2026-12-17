/** Display helpers for records and achievements (shared by server and client components). */
import type { Achievement, RecordKind } from '@/engine/streams/records';
import { recordLabel } from '@/engine/streams/records';

export function fmtClock(secs: number): string {
  const s = Math.round(secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

export function fmtRecordValue(kind: RecordKind, value: number): string {
  return kind === 'time' ? fmtClock(value) : `${Math.round(value)} W`;
}

/** "Fastest 5K", "Best 20 min power". */
export function recordTitle(kind: RecordKind, key: number, sport: string): string {
  const label = recordLabel(kind, key);
  if (kind === 'power') return `Best ${label} power`;
  return sport === 'bike' ? `Fastest ${label} ride` : `Fastest ${label}`;
}

/** "Personal record", "2nd best ever", "3rd best ever". */
export function rankLabel(rank: 1 | 2 | 3): string {
  return rank === 1 ? 'Personal record' : rank === 2 ? '2nd best ever' : '3rd best ever';
}

/** How much a record improved on the previous one: "12 s faster", "8 W more". */
export function improvement(a: Achievement): string | null {
  if (a.previousBest == null) return null;
  const diff = Math.abs(a.value - a.previousBest);
  if (diff < 0.5) return null;
  if (a.kind === 'power') return `${Math.round(diff)} W more`;
  return diff < 60 ? `${Math.round(diff)} s faster` : `${fmtClock(diff)} faster`;
}
