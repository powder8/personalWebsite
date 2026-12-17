/**
 * The per-second part of a workout page: records set, charts, time in zones
 * and efficiency. Server component; the charts themselves are a client island.
 */
import { Card } from '@/components/ui';
import { WorkoutCharts } from '@/components/WorkoutCharts';
import { ZoneBars } from '@/components/ZoneBars';
import { AchievementBadges } from '@/components/AchievementBadges';
import type { WorkoutData } from '@/server/workoutData';
import type { Units } from '@/lib/units';

export function WorkoutDataSection({ data, sport, units }: { data: WorkoutData; sport: string; units: Units }) {
  const m = data.metrics;
  return (
    <>
      <AchievementBadges items={data.achievements} />
      {data.series ? (
        <Card title="Through the workout">
          <WorkoutCharts series={data.series} sport={sport} units={units} />
        </Card>
      ) : data.status == null ? (
        <Card>
          <p className="text-sm text-slate-400">Detailed charts for this workout will appear once its second-by-second data loads from Strava.</p>
        </Card>
      ) : null}
      {(data.hr || data.power) && (
        <Card title="Time in zones">
          <div className="space-y-5">
            {data.power && (
              <ZoneBars zones={data.power.zones} unit="W" basis={`Power zones from your FTP of ${data.power.ftp} W.`} />
            )}
            {data.hr && (
              <ZoneBars zones={data.hr.zones} unit="bpm" basis={`Heart-rate zones from your max heart rate of ${data.hr.maxHr} bpm, measured over the last year.`} />
            )}
          </div>
        </Card>
      )}
      {m && (m.normalizedPower || m.decouplingPct != null) && (
        <Card title="Effort">
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {m.normalizedPower != null && (
              <div>
                <dt className="text-slate-500">Normalized power</dt>
                <dd className="text-lg font-semibold tabular-nums text-white">{m.normalizedPower} W</dd>
              </div>
            )}
            {m.avgPower != null && m.normalizedPower != null && m.avgPower > 0 && (
              <div>
                <dt className="text-slate-500">Variability</dt>
                <dd className="text-lg font-semibold tabular-nums text-white">{(m.normalizedPower / m.avgPower).toFixed(2)}</dd>
              </div>
            )}
            {m.decouplingPct != null && (
              <div>
                <dt className="text-slate-500">Heart-rate drift</dt>
                <dd className="text-lg font-semibold tabular-nums text-white">{m.decouplingPct.toFixed(1)}%</dd>
              </div>
            )}
          </dl>
          {m.decouplingPct != null && (
            <p className="mt-3 text-xs text-slate-500">
              {m.decouplingPct < 5
                ? 'Your heart rate held steady against your output into the second half: a sign of good aerobic endurance.'
                : 'Your heart rate rose against your output in the second half. Under 5% on long steady sessions is the usual mark of solid endurance.'}
            </p>
          )}
        </Card>
      )}
    </>
  );
}
