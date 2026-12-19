/**
 * Records set in one workout, shown at the top of its page. Server component.
 */
import type { Achievement } from '@/engine/streams/records';
import { fmtRecordValue, improvement, rankLabel, recordTitle } from '@/lib/recordFormat';

const MEDAL: Record<1 | 2 | 3, string> = {
  1: 'bg-lime-300/15 text-lime-200 ring-lime-300/30',
  2: 'bg-white/[0.06] text-white/90 ring-white/15',
  3: 'bg-amber-700/20 text-amber-200 ring-amber-600/30',
};

/** A breakthrough day can set a dozen at once; the rest fold away. */
const SHOWN = 4;

function Badges({ items }: { items: Achievement[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((a) => {
        const up = improvement(a);
        return (
          <li key={`${a.kind}:${a.key}`} className={`rounded-xl px-3 py-2 ring-1 ring-inset ${MEDAL[a.rank]}`}>
            <p className="text-[11px] uppercase tracking-wide opacity-80">{rankLabel(a.rank)}</p>
            <p className="text-sm font-medium">
              {recordTitle(a.kind, a.key, a.sport)}: <span className="tabular-nums">{fmtRecordValue(a.kind, a.value)}</span>
            </p>
            {up && <p className="text-xs opacity-80">{up} than before</p>}
          </li>
        );
      })}
    </ul>
  );
}

export function AchievementBadges({ items }: { items: Achievement[] }) {
  if (items.length === 0) return null;
  const prs = items.filter((a) => a.rank === 1).length;
  return (
    <section aria-label="Records in this workout" className="rounded-2xl bg-gradient-to-br from-lime-300/10 to-emerald-400/5 p-4 ring-1 ring-inset ring-lime-300/20">
      <p className="text-sm font-semibold text-lime-100">
        {prs > 0 ? (prs === 1 ? 'You set a personal record' : `You set ${prs} personal records`) : 'One of your best efforts'}
      </p>
      <Badges items={items.slice(0, SHOWN)} />
      {items.length > SHOWN && (
        <details className="mt-3">
          <summary className="cursor-pointer py-1 text-sm font-medium text-lime-200">Show {items.length - SHOWN} more</summary>
          <Badges items={items.slice(SHOWN)} />
        </details>
      )}
    </section>
  );
}
