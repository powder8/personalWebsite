/**
 * The workout report for one activity: gathers the data, builds the report
 * (engine/report), and has the coach put it into words.
 *
 * The model only rephrases facts we computed. Its reply is checked for numbers
 * we didn't supply, and any failure falls back to our own wording.
 */
import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { and, asc, desc, eq, gt, gte, isNotNull, isNull, lt, lte, ne } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from '@/db';
import { activities, activityFeedback, athletes, checkIns, plannedSessions, plans, sleepRecords, workoutReports } from '@/db/schema';
import { getAthleteWeightKg } from '@/db/powerConfig';
import { gapFromSplits, type GapSplit } from '@/engine/plan';
import { ungrounded } from '@/engine/report/grounding';
import { buildReport, type PlannedSession, type ReportNarration, type WorkoutReport } from '@/engine/report/report';
import type { LatestReport } from '@/components/WorkoutReport';
import type { PastSession } from '@/engine/report/compare';
import { shapeOf } from '@/engine/report/shape';
import type { StreamMetrics } from '@/engine/streams/metrics';
import { payloadHash } from '@/lib/hash';
import { asUnits } from '@/lib/units';
import { getStreams } from './activityStreams';
import { athleteToday } from './athleteToday';
import { evaluateBodyStatus } from './bodyStatus';
import { sendPushToAthlete } from './push';
import { getWorkoutData, type WorkoutData } from './workoutData';

const REPORT_SPORTS = new Set(['run', 'bike', 'swim']);
/** A workout this recent is still about now: the next session and today's body status apply. */
const RECENT_DAYS = 3;
const DAY = 86400000;

type Activity = typeof activities.$inferSelect;

const dayOf = (d: Date) => d.toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

function climbPerKm(a: { elevationGainMeters: number | null; distanceMeters: number | null }): number | null {
  return a.elevationGainMeters != null && a.distanceMeters ? a.elevationGainMeters / (a.distanceMeters / 1000) : null;
}

async function pastSessions(db: DB, athleteId: string, act: Activity): Promise<PastSession[]> {
  const rows = await db
    .select({
      id: activities.id,
      startTime: activities.startTime,
      avgHr: activities.avgHr,
      distanceMeters: activities.distanceMeters,
      elevationGainMeters: activities.elevationGainMeters,
      m: activities.streamMetrics,
    })
    .from(activities)
    .where(
      and(
        eq(activities.athleteId, athleteId),
        eq(activities.sport, act.sport),
        isNotNull(activities.streamMetrics),
        lt(activities.startTime, act.startTime),
        gte(activities.startTime, new Date(act.startTime.getTime() - 180 * DAY)),
      ),
    );
  // Ride efficiency is in watts with a power meter and speed without; never mix them.
  const usesPower = (m: StreamMetrics | null) => act.sport === 'bike' && m?.normalizedPower != null;
  const mine = usesPower(act.streamMetrics as StreamMetrics | null);
  return rows.flatMap((r) => {
    const m = r.m as StreamMetrics;
    if (usesPower(m) !== mine) return [];
    return [{
      activityId: r.id,
      day: dayOf(r.startTime),
      movingSeconds: m.movingSeconds,
      avgHr: m.avgHr ?? r.avgHr,
      efficiency: m.efficiency ?? null,
      decouplingPct: m.decouplingPct ?? null,
      climbPerKm: climbPerKm(r),
    }];
  });
}

async function plannedOn(db: DB, athleteId: string, sport: Activity['sport'], day: string): Promise<PlannedSession | null> {
  const [p] = await db
    .select({
      sessionType: plannedSessions.sessionType,
      meters: plannedSessions.targetDistanceMeters,
      seconds: plannedSessions.targetDurationSeconds,
      paceFastSecPerKm: plannedSessions.targetPaceFastSecPerKm,
      paceSlowSecPerKm: plannedSessions.targetPaceSlowSecPerKm,
      wattsLow: plannedSessions.targetPowerLowWatts,
      wattsHigh: plannedSessions.targetPowerHighWatts,
    })
    .from(plannedSessions)
    .innerJoin(plans, eq(plannedSessions.planId, plans.id))
    .where(
      and(
        eq(plannedSessions.athleteId, athleteId),
        eq(plannedSessions.day, day),
        eq(plannedSessions.discipline, sport as 'run' | 'bike' | 'swim'),
        ne(plannedSessions.sessionType, 'rest'),
        eq(plans.status, 'published'),
      ),
    )
    .limit(1);
  return p ?? null;
}

async function nextPlanned(db: DB, athleteId: string, after: string) {
  const [n] = await db
    .select({
      day: plannedSessions.day,
      sport: plannedSessions.discipline,
      sessionType: plannedSessions.sessionType,
      meters: plannedSessions.targetDistanceMeters,
      seconds: plannedSessions.targetDurationSeconds,
    })
    .from(plannedSessions)
    .innerJoin(plans, eq(plannedSessions.planId, plans.id))
    .where(
      and(eq(plannedSessions.athleteId, athleteId), gt(plannedSessions.day, after), ne(plannedSessions.sessionType, 'rest'), eq(plans.status, 'published')),
    )
    .orderBy(asc(plannedSessions.day))
    .limit(1);
  return n ?? null;
}

async function dayContext(db: DB, athleteId: string, activityId: string, day: string) {
  const [sleep, [check], [felt]] = await Promise.all([
    db
      .select({ day: sleepRecords.day, sec: sleepRecords.totalSleepSeconds })
      .from(sleepRecords)
      .where(and(eq(sleepRecords.athleteId, athleteId), lte(sleepRecords.day, day), isNotNull(sleepRecords.totalSleepSeconds)))
      .orderBy(desc(sleepRecords.day))
      .limit(22),
    db
      .select({ energy: checkIns.energy, soreness: checkIns.soreness })
      .from(checkIns)
      .where(and(eq(checkIns.athleteId, athleteId), eq(checkIns.day, day)))
      .limit(1),
    db
      .select({ feel: activityFeedback.feel, unwell: activityFeedback.unwell })
      .from(activityFeedback)
      .where(and(eq(activityFeedback.athleteId, athleteId), eq(activityFeedback.activityId, activityId)))
      .limit(1),
  ]);
  const that = sleep.find((s) => s.day === day);
  const before = sleep.filter((s) => s.day !== day);
  return {
    sleepHours: that ? that.sec! / 3600 : null,
    sleepUsualHours: before.length >= 5 ? before.reduce((a, s) => a + s.sec!, 0) / before.length / 3600 : null,
    energy: check?.energy ?? null,
    soreness: check?.soreness ?? null,
    feel: (felt?.feel as 'strong' | 'fine' | 'rough' | null) ?? null,
    unwell: felt?.unwell ?? false,
  };
}

/**
 * The computed report, in our own wording. Null when there's no per-second
 * data to build it from (the caller shows the short debrief instead).
 */
export async function computeWorkoutReport(db: DB, athleteId: string, act: Activity, workout?: WorkoutData): Promise<WorkoutReport | null> {
  if (!REPORT_SPORTS.has(act.sport) || act.streamsStatus !== 'ok' || !act.streamMetrics) return null;
  const metrics = act.streamMetrics as StreamMetrics;
  if (metrics.movingSeconds < 8 * 60) return null;
  const day = dayOf(act.startTime);
  const today = await athleteToday(athleteId);
  const recent = Math.abs(daysBetween(day, today)) <= RECENT_DAYS;
  const [streams, data, past, planned, next, weightKg, context, status, [ath]] = await Promise.all([
    getStreams(db, athleteId, act.id),
    workout ?? getWorkoutData(db, athleteId, act, today),
    pastSessions(db, athleteId, act),
    plannedOn(db, athleteId, act.sport, day),
    recent ? nextPlanned(db, athleteId, day) : null,
    getAthleteWeightKg(db, athleteId),
    dayContext(db, athleteId, act.id, day),
    recent ? evaluateBodyStatus(db, athleteId, today).catch(() => null) : null,
    db.select({ units: athletes.units }).from(athletes).where(eq(athletes.id, athleteId)).limit(1),
  ]);
  if (!streams) return null;
  const gap = act.sport === 'run' ? gapFromSplits(act.splits as GapSplit[] | null) : null;
  const view = status?.view;
  return buildReport({
    activityId: act.id,
    day,
    sport: act.sport,
    units: asUnits(ath?.units),
    distanceMeters: act.distanceMeters,
    movingSeconds: act.durationSeconds ?? metrics.movingSeconds,
    climbMeters: act.elevationGainMeters,
    gapSecPerKm: gap?.significant ? gap.gapSecPerKm : null,
    avgHr: metrics.avgHr ?? act.avgHr,
    metrics,
    shape: shapeOf(streams, act.sport),
    hr: data.hr,
    power: data.power,
    achievements: data.achievements,
    past,
    planned,
    next,
    weightKg,
    ...context,
    holdBack: view?.forceEasy ? `${view.headline}. ${view.today[0] ?? 'Keep the next few days easy.'}` : null,
  });
}

// ---------------------------------------------------------------------------
// The coach's words
// ---------------------------------------------------------------------------

const Narration = z.object({
  headline: z.string(),
  evaluation: z.string(),
  next: z.array(z.object({ title: z.string(), detail: z.string() })),
  progress: z.string(),
  body: z.string(),
});

const SYSTEM = `You are an endurance coach writing a report on one workout for the athlete who did it. They are a self-coached amateur who reads it on a phone.

You get a list of facts. Rewrite them as a coach who watched the session: connect them, say what mattered most, and explain why. Every statement must follow from the facts. Use only numbers that appear in the facts, written the same way. Do not add paces, heart rates, dates, or events.

Fields:
- headline: at most 6 words, specific to this workout.
- evaluation: 3 to 4 sentences. What went well, what to improve, and the most likely reason.
- next: the same points as the "Next time" facts, in the same order and the same number, none added. title is at most 8 words; detail is 1 to 2 sentences.
- progress: 2 to 3 sentences on whether they are getting fitter, as cautiously as the facts put it. One session proves little.
- body: 3 to 4 sentences on what happened in the body during this workout and what it does with it next. Plain words; explain any physiology term you use.

Style: second person, active voice, short sentences, plain text. No exclamation marks, no emoji, no em dashes. Be honest and warm. Never make the athlete feel guilty, never tell them to make up missed training, never suggest more training than the facts do, and never diagnose or give medical advice.`;

const reportModel = () => process.env.ANTHROPIC_REPORT_MODEL ?? 'claude-opus-5-5';

async function narrate(report: WorkoutReport): Promise<ReportNarration | null> {
  const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
  const res = await client.messages.parse({
    model: reportModel(),
    max_tokens: 8000,
    output_config: { effort: 'low', format: zodOutputFormat(Narration) },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Facts about the workout:\n${report.facts.map((f) => `- ${f}`).join('\n')}` }],
  });
  const n = res.stop_reason === 'end_turn' ? res.parsed_output : null;
  if (!n || !n.evaluation || !n.progress || !n.headline || n.next.length !== report.next.length) return null;
  const prose = [n.headline, n.evaluation, n.progress, n.body, ...n.next.flatMap((p) => [p.title, p.detail])].join('\n');
  const invented = ungrounded(prose, report.facts);
  if (invented.length) {
    console.warn('workout report: dropped wording with numbers not in the facts', invented.slice(0, 5));
    return null;
  }
  return { ...n, body: report.effect ? n.body : '' };
}

/**
 * The report in the coach's words: stored wording if the facts are unchanged,
 * otherwise written now (unless `write` is false, for pages that can't wait).
 */
export async function narrateWorkoutReport(
  db: DB,
  athleteId: string,
  activityId: string,
  report: WorkoutReport,
  { write = true }: { write?: boolean } = {},
): Promise<WorkoutReport> {
  if (!process.env.ANTHROPIC_API_KEY) return report;
  const signature = payloadHash(JSON.stringify(report.facts));
  try {
    const [row] = await db.select().from(workoutReports).where(eq(workoutReports.activityId, activityId)).limit(1);
    if (row?.signature === signature && row.narration) return { ...report, ...(row.narration as ReportNarration) };
    if (!write) return report;
    const narration = await narrate(report);
    // Remember a rejected attempt too, so each page view doesn't retry it.
    const values = { signature, narration: narration ?? pickWording(report), model: narration ? reportModel() : null, updatedAt: new Date() };
    await db
      .insert(workoutReports)
      .values({ activityId, athleteId, ...values })
      .onConflictDoUpdate({ target: workoutReports.activityId, set: values });
    return { ...report, ...values.narration };
  } catch (e) {
    console.warn('workout report: using computed wording', e instanceof Error ? e.name : 'error');
    return report;
  }
}

const pickWording = (r: WorkoutReport): ReportNarration => ({ headline: r.headline, evaluation: r.evaluation, next: r.next, progress: r.progress, body: r.body });

/** The newest activity a report can be built for, within two weeks. */
async function latestReportable(db: DB, athleteId: string, today: string): Promise<Activity | null> {
  const rows = await db
    .select()
    .from(activities)
    .where(
      and(
        eq(activities.athleteId, athleteId),
        eq(activities.streamsStatus, 'ok'),
        gte(activities.startTime, new Date(Date.parse(`${today}T00:00:00Z`) - 14 * DAY)),
      ),
    )
    .orderBy(desc(activities.startTime))
    .limit(5);
  return rows.find((a) => REPORT_SPORTS.has(a.sport) && ((a.streamMetrics as StreamMetrics | null)?.movingSeconds ?? 0) >= 8 * 60) ?? null;
}

/** The latest report for the portal. Never waits on the model, and never fails the page. */
export async function getLatestReport(db: DB, athleteId: string, today: string): Promise<LatestReport | null> {
  try {
    const act = await latestReportable(db, athleteId, today);
    const computed = act ? await computeWorkoutReport(db, athleteId, act) : null;
    if (!act || !computed) return null;
    const report = await narrateWorkoutReport(db, athleteId, act.id, computed, { write: false });
    const day = dayOf(act.startTime);
    return { activityId: act.id, sport: act.sport, name: act.name, day, daysAgo: Math.max(0, daysBetween(day, today)), report };
  } catch (e) {
    console.warn('workout report: latest unavailable', e instanceof Error ? e.name : 'error');
    return null;
  }
}

/**
 * Write the report for a newly arrived activity and tell the athlete once.
 * Older activities (a late sync or an edit) get no notification.
 */
export async function reportNewActivity(db: DB, athleteId: string, sourceRef: string): Promise<void> {
  const [act] = await db
    .select()
    .from(activities)
    .where(and(eq(activities.athleteId, athleteId), eq(activities.sourceRef, sourceRef)))
    .limit(1);
  if (!act || Date.now() - act.startTime.getTime() > 1.5 * DAY) return;
  const computed = await computeWorkoutReport(db, athleteId, act);
  if (!computed) return;
  const report = await narrateWorkoutReport(db, athleteId, act.id, computed);

  // Claim the notification first, so two webhook deliveries can't both send it.
  await db.insert(workoutReports).values({ activityId: act.id, athleteId }).onConflictDoNothing();
  const claimed = await db
    .update(workoutReports)
    .set({ notifiedAt: new Date() })
    .where(and(eq(workoutReports.activityId, act.id), isNull(workoutReports.notifiedAt)))
    .returning({ id: workoutReports.activityId });
  if (!claimed.length) return;
  await sendPushToAthlete(db, athleteId, {
    title: report.headline,
    body: `${firstSentence(report.progress)} Your full workout report is ready.`,
    url: `/me/${athleteId}/${act.sport === 'run' ? 'runs' : 'rides'}/${act.id}`,
    tag: `workout-${act.id}`,
  });
}

/** Up to the first sentence end that isn't a decimal point. */
function firstSentence(s: string): string {
  return /^.*?[.](?=\s|$)/.exec(s)?.[0] ?? s;
}
