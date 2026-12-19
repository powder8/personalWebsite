import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAthletePortal, type PortalSession } from '@/server/portal';
import { Card } from '@/components/ui';
import { CheckInForm } from '@/components/CheckInForm';
import { TrainingChat } from '@/components/TrainingChat';
import { chatConfigured } from '@/server/chat';
import { SyncButton } from '@/components/SyncButton';
import { GoalSetup } from '@/components/GoalSetup';
import { GoalEditor } from '@/components/GoalEditor';
import { getAthleteVdot } from '@/db/paceConfig';
import { TrainingCalendar } from '@/components/TrainingCalendar';
import { getTrainingCalendar } from '@/server/trainingCalendar';
import { NextStepBanner } from '@/components/NextStepBanner';
import { TodayStack } from '@/components/TodayStack';
import { getAdaptationState, easeBackDirectives } from '@/server/adaptation';
import { decideNextStep } from '@/server/nextStepLogic';
import { ConsistencyStrip } from '@/components/ConsistencyStrip';
import { getConsistency } from '@/server/consistency';
import { getRecordsSummary } from '@/server/records';
import { RecordsCard } from '@/components/RecordsCard';
import { RunFeedbackCard } from '@/components/RunFeedbackCard';
import { getLatestRunFeedback } from '@/server/runFeedback';
import { RunDebriefCard } from '@/components/RunDebriefCard';
import { SessionSummaryCard } from '@/components/SessionSummaryCard';
import { getLatestNonRunSession } from '@/server/latestSession';
import { Suspense } from 'react';
import { LatestReportCard } from '@/components/WorkoutReport';
import { getLatestReport } from '@/server/workoutReport';
import { getSessionDebrief } from '@/server/sessionDebrief';
import { getRunDebrief } from '@/server/runDebrief';
import { RecoveryCard } from '@/components/RecoveryCard';
import { refreshAthleteHealth } from '@/server/healthRefresh';
import { getRecoveryInsights } from '@/server/recovery';
import { BodyStatusCard } from '@/components/BodyStatusCard';
import { BodySignals } from '@/components/BodySignals';
import { EnableNotifications } from '@/components/EnableNotifications';
import { countSubscriptions, vapidPublicKey } from '@/server/push';
import { RecoveryAdjustment } from '@/components/RecoveryAdjustment';
import { listActiveDirectives } from '@/server/directives';
import { decideReadinessGate } from '@/server/readinessGate';
import { GoalTrackerHero } from '@/components/GoalTrackerHero';
import { TriGoalTrackerHero } from '@/components/TriGoalTrackerHero';
import { getTriGoalTracker } from '@/server/triGoalTracker';
import { BikeGoalTrackerHero } from '@/components/BikeGoalTrackerHero';
import { getBikeGoalTracker } from '@/server/bikeGoalTracker';
import { CoordinatedBudget } from '@/components/CoordinatedBudget';
import { getGoalProgress } from '@/server/goalProgress';
import { asUnits, fmtDistance, fmtPace, type Units } from '@/lib/units';
import { YourSports } from '@/components/YourSports';
import { getAthleteDisciplines } from '@/server/disciplines';
import { ConnectStrava } from '@/components/ConnectStrava';
import { getGoalTracker } from '@/server/goalTracker';
import { BottomNav } from '@/components/BottomNav';
import { PortalTabs, type PortalTab } from '@/components/PortalTabs';
import { TimezoneSync } from '@/components/TimezoneSync';
import { TAB_ICONS, type PortalTabId } from '@/components/portalTabIcons';
import { getRecentCrossTraining } from '@/server/weeklyVolume';
import { InjuryPanel } from '@/components/InjuryPanel';
import { getActiveInjury } from '@/server/injury';
import { getDb } from '@/db';
import { athleteToday } from '@/server/athleteToday';
import { ensureSeasonCoverage } from '@/server/seasonCoverage';
import { SESSION_TERRAIN } from '@/components/WeekStrip';

export const dynamic = 'force-dynamic';

function pace(sec: number | null, units: Units): string {
  return sec == null ? "" : fmtPace(sec, units);
}

/** A session is "rest" if it's typed rest or has zero volume in ITS OWN unit —
 * bike days carry duration (miles=0), swim/run carry distance. */
function isRestSession(s: PortalSession | null): boolean {
  if (!s || s.sessionType === 'rest') return true;
  if (s.discipline === 'bike') return (s.durationSeconds ?? 0) <= 0;
  return (s.distanceMeters ?? 0) <= 0; // run + swim volume live in distanceMeters
}

/** Headline target label per discipline: run pace / bike watt band / (swim detail in segments). */
function sessionTargetLabel(s: PortalSession, units: Units): string | null {
  if (s.discipline === 'bike') {
    return s.targetPowerLoWatts != null && s.targetPowerHiWatts != null
      ? `${Math.round(s.targetPowerLoWatts)}-${Math.round(s.targetPowerHiWatts)} W`
      : null;
  }
  if (s.discipline === 'swim') return null; // per-100m pace lives in the segments
  return s.paceFastSecPerKm != null ? `${pace(s.paceFastSecPerKm, units)}-${pace(s.paceSlowSecPerKm, units)}` : null;
}

/** Build the discipline-aware "today" lite for the next-step decision. */
function todayLite(s: PortalSession, units: Units) {
  return {
    sessionType: s.sessionType,
    discipline: s.discipline,
    miles: s.distanceMeters != null ? s.distanceMeters / 1609.344 : 0,
    durationMinutes: s.durationSeconds != null ? Math.round(s.durationSeconds / 60) : undefined,
    meters: s.discipline === 'swim' ? s.distanceMeters ?? undefined : undefined,
    targetLabel: sessionTargetLabel(s, units),
    eased: s.adjustments.length > 0,
  };
}

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ import?: string; tab?: string }>;
}) {
  const { id } = await params;
  const { import: importFlag, tab: tabParam } = await searchParams;
  const autoImportStrava = importFlag === '1';

  const db = await getDb();
  try {
    await ensureSeasonCoverage(db, id, (await athleteToday(id)));
  } catch {
    /* coverage is best-effort */
  }

  // Bring body status up to date BEFORE reading the plan: a new illness or
  // fatigue episode rewrites the plan's adjustments, and this page must show
  // the plan as it now stands.
  let health: Awaited<ReturnType<typeof refreshAthleteHealth>> | null = null;
  try {
    health = await refreshAthleteHealth(db, id, await athleteToday(id));
  } catch (e) {
    console.error('[portal] health refresh', e instanceof Error ? e.message : e);
  }

  const portal = await getAthletePortal(id);
  if (!portal) notFound();

  const [hasAnchorRaw, adaptation, consistency, latestRun, calendar, crossTraining, latestOther, recoveryFallback, injury, disciplines, goalProgress, pushDevices, recordsSummary] = await Promise.all([
    getAthleteVdot(db, id),
    getAdaptationState(id, portal.today),
    getConsistency(id, portal.today),
    getLatestRunFeedback(id, portal.today),
    getTrainingCalendar(id, portal.today),
    getRecentCrossTraining(db, id, portal.today),
    getLatestNonRunSession(db, id, portal.today),
    health ? null : getRecoveryInsights(db, id, portal.today),
    getActiveInjury(db, id, portal.today),
    getAthleteDisciplines(db, id),
    getGoalProgress(id, portal.today),
    countSubscriptions(db, id).catch(() => 0),
    getRecordsSummary(db, id, portal.today).catch(() => null),
  ]);
  const recovery = health?.recovery ?? recoveryFallback!;
  const body = health?.body ?? null;
  // Body status is holding training back or managing a return: it owns the message.
  const bodyManaging = !!body && ['illness_suspected', 'ill', 'returning', 'overreaching', 'under_recovered', 'strained'].includes(body.status) && body.planNote != null;

  // Discipline-aware: a cyclist with an FTP anchor (or a swimmer with CSS) has a
  // fitness starting point even without a run VDOT — don't nag them to "set your
  // fitness." hasAnchorRaw (VDOT) still drives run-specific copy in GoalSetup.
  const hasAnchor = hasAnchorRaw != null || disciplines.count > 0;
  const latestDebrief = latestRun ? await getRunDebrief(id, latestRun.activityId, { narrate: false }) : null;
  // Multisport "how training is going": lead with whichever session is most
  // recent. A ride/swim is a PRIMARY session, not just a cross-training footnote.
  const otherIsNewer = !!latestOther && (!latestRun || latestOther.day > latestRun.day);

  const {
    athlete,
    today,
    todaySession: originalTodaySession,
    todaySessions,
    goalRace,
    checkedInToday,
    recentCheckIns,
    strava,
  } = portal;

  const firstName = athlete.fullName.split(' ')[0];
  const todayCheckIn = recentCheckIns.find((c) => c.day === today) ?? null;
  const units = asUnits(athlete.units);
  // The coach debriefs your LAST session, whatever the sport — a ride yesterday
  // gets the coach's take, not a stats card under a week-old run debrief.
  const sessionDebrief = otherIsNewer && latestOther ? await getSessionDebrief(db, id, latestOther, units) : null;
  const goalDone = !!goalRace.name && goalRace.daysAway != null && goalRace.daysAway < 0;
  const needsGoal = !goalRace.name || goalDone;
  // "Did today's session get done?" — discipline-aware: a completed bike / swim /
  // strength session counts too, not just a run. The calendar day already matches
  // the logged activity to the planned discipline, so a done day means done.
  const todayCalDay = calendar.weeks.find((w) => w.isCurrent)?.days.find((d) => d.day === today) ?? null;
  let ranToday = todayCalDay?.status === 'done' || latestRun?.day === today || adaptation?.layoffDays === 0;
  // The sports actually logged today (for the "done" headline — name what was
  // DONE, not what was planned). Union of the calendar's actuals with the latest
  // run/ride when they landed today, so a run still reads as a run even if it
  // didn't match a planned ride.
  const loggedSports = (() => {
    const s = new Set<string>();
    for (const a of todayCalDay?.actuals ?? []) s.add(a.sport);
    if (latestRun?.day === today) s.add('run');
    if (latestOther?.day === today) s.add(latestOther.sport);
    return [...s];
  })();

  const trainingSessionsToday = todaySessions.filter((s) => !isRestSession(s));
  const remainingSessions = trainingSessionsToday.filter((s) => !loggedSports.includes(s.discipline));
  if (trainingSessionsToday.length > 1) ranToday = remainingSessions.length === 0;
  const todaySession = remainingSessions[0] ?? originalTodaySession;
  const recoveryAdjustments = (await listActiveDirectives(db, id)).filter((d) =>
    d.source === 'athlete' && d.category === 'low_recovery' && d.from <= today && (!d.to || d.to >= today));

  // Goal tracker hook — the "where do I stand?" verdict. Only when there's a
  // live goal to track (a finished/absent goal is handled by the goal-setup CTA).
  const goalTracker = needsGoal ? null : await getGoalTracker(db, id, today, consistency, units);
  // Triathletes with a TIMED goal get the multi-sport tracker (per-leg verdict +
  // binding leg) instead of the single-sport one. Null for everyone else.
  const triGoalTracker = needsGoal ? null : await getTriGoalTracker(db, id, today);
  // Run and bike goals coexist (each scoped to its own discipline), so both
  // trackers can be live at once. A triathlete's combined tracker supersedes both.
  // Each read-model self-nulls when its discipline has no goal, so we just ask for
  // both: getGoalTracker → the run goal, getBikeGoalTracker → the bike goal.
  const bikeGoalTracker = needsGoal || triGoalTracker ? null : await getBikeGoalTracker(db, id, today);

  const nextStep = decideNextStep({
    firstName,
    hasAnchor,
    hasGoal: !!goalRace.name,
    goalDone,
    layoffDays: adaptation?.layoffDays ?? null,
    easeBackAvailable: !!adaptation?.easeBack && !bodyManaging,
    easeBackApplied: !!adaptation?.easeBackApplied,
    ranToday,
    loggedSports,
    today: todaySession ? todayLite(todaySession, units) : null,
    readinessBand: recovery.readiness?.band ?? null,
    coachingMode: athlete.coachingMode,
  });
  const easeDirectives = adaptation ? easeBackDirectives(adaptation, today) : [];

  // Autonomous mode: don't ease on wearable data alone — ask how they feel, then
  // recommend easing (they agree) or keeping the session (they feel good).
  const readinessGate = decideReadinessGate({
    coachingMode: athlete.coachingMode,
    band: recovery.readiness?.band ?? null,
    sessionType: todaySession?.sessionType ?? null,
    ranToday,
    isRestDay: isRestSession(todaySession),
    checkedInToday,
    energy: todayCheckIn?.energy ?? null,
    soreness: todayCheckIn?.soreness ?? null,
    lifeStress: todayCheckIn?.lifeStress ?? null,
    sleepQuality: todayCheckIn?.sleepQuality ?? null,
  });

  // The specific workout to render inline in the next-step card on a training
  // day (segments carry the reps/paces so "threshold" reads as a real session).
  const isRestToday = isRestSession(todaySession);
  const sessionDetail =
    todaySession && !ranToday && !isRestToday
      ? {
          paceLabel: sessionTargetLabel(todaySession, units),
          segments: todaySession.segments ?? [],
          description: todaySession.description ?? null,
          terrain: todaySession.adjustments.some((a) => a.startsWith('Recovery:')) ? 'Keep it gentle, flat and familiar.' : SESSION_TERRAIN[todaySession.sessionType] ?? null,
          adjustments: todaySession.adjustments,
        }
      : null;
  // Everything logged today, per sport (run + ride + swim + strength) — not just
  // the run. A multi-sport day shows them all: "🏃 2.0 mi · 🚴 12.4 mi".
  const loggedToday = (() => {
    if (!ranToday) return null;
    const acts = todayCalDay?.actuals ?? [];
    if (acts.length === 0) return null;
    const order = ['run', 'bike', 'swim', 'strength', 'cross_train', 'other'];
    const bySport = new Map<string, { miles: number; sec: number }>();
    for (const a of acts) {
      const cur = bySport.get(a.sport) ?? { miles: 0, sec: 0 };
      cur.miles += a.miles;
      cur.sec += a.durationSeconds ?? 0;
      bySport.set(a.sport, cur);
    }
    const rank = (s: string) => (order.indexOf(s) === -1 ? 99 : order.indexOf(s));
    const items = [...bySport.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]))
      .map(([sport, v]) => ({
        sport,
        label:
          (sport === 'run' || sport === 'bike') && v.miles > 0
            ? fmtDistance(v.miles * 1609.344, units)
            : v.sec > 0
              ? `${Math.round(v.sec / 60)} min`
              : 'done',
      }));
    return items.length ? { items } : null;
  })();

  // Multi-sport day: more than one real (non-rest) session to do today. A
  // triathlete gets the stacked view; a single-sport athlete keeps the focal
  // NextStepBanner untouched. Only stack on an actual training day — the
  // lifecycle states (done/rest/ease-back) stay with the banner.
  const showTodayStack =
    !ranToday && remainingSessions.length > 1 && (nextStep.kind === 'today' || nextStep.kind === 'eased_today');

  // ── SETUP STAGE — no live goal. One job: pick the goal (plus connect the
  // watch). Everything else stays out of the way until training starts.
  if (needsGoal) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-20 sm:pb-4">
        <TimezoneSync athleteId={athlete.id} stored={athlete.timezone} />
        <p className="px-1 pt-1 text-sm text-slate-400">Hi {firstName} 👋 · {today}</p>

        <div className="overflow-hidden rounded-3xl surface-hero p-6 text-white">
          {goalDone ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">You raced {goalRace.name}! 🎉</h1>
              <p className="mt-1 text-sm text-white/80">
                Big effort. Give yourself time to recover and reflect. Your next goal can wait until you feel ready.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">What are you chasing?</h1>
              <p className="mt-1 text-sm text-white/80">
                Pick a race or a goal and I&apos;ll build your week-by-week plan, every session specific, adjusted to how
                your body is responding.
              </p>
            </>
          )}
        </div>

        <section id="recovery" className="scroll-mt-6 space-y-3" aria-label="Recovery between goals">
          {body && body.status !== 'unknown' && <BodyStatusCard view={body} athleteId={athlete.id} />}
          <RecoveryCard snapshot={recovery.snapshot} readiness={recovery.readiness} pattern={recovery.pattern} focus={recovery.focus} history={recovery.history} today={today} />
          <Card title="Your daily check-in"><CheckInForm athleteId={id} day={today} initial={todayCheckIn} /></Card>
          {injury && <InjuryPanel athleteId={id} injury={injury} />}
        </section>
        <div id="progress" className="scroll-mt-4" />
        <div id="goal-setup" className="scroll-mt-4" />
        <Card title={goalDone ? "What's next?" : 'Set your goal'} className="border-lime-400/30 ring-1 ring-inset ring-lime-400/30">
          <GoalSetup athleteId={athlete.id} hasAnchor={hasAnchor} hasGoal={!!goalRace.name} startOpen units={units} />
        </Card>

        <YourSports athleteId={athlete.id} disciplines={disciplines} />

        {!strava.connected && (
          <Card title="Connect your watch">
            <p className="mb-3 text-xs text-slate-500">
              Your runs sync automatically, so the plan reacts to what you actually do.
            </p>
            <ConnectStrava athleteId={athlete.id} connected={strava.connected} configured={strava.configured} autoImport={autoImportStrava} />
          </Card>
        )}

        {/* Proof of value while they decide: the debrief of their latest run. */}
        {latestDebrief && (
          <Link href={`/me/${athlete.id}/runs/${latestRun!.activityId}`} className="block transition hover:opacity-95">
            <RunDebriefCard debrief={latestDebrief} daysAgo={latestRun!.daysAgo} dayMiles={latestRun!.dayMiles} crossTraining={null} units={units} />
          </Link>
        )}

        <BottomNav athleteId={athlete.id} />
      </div>
    );
  }

  // ── TRAINING STAGE — live goal. Tabs instead of one long scroll; each tab
  // answers one question. Today (default) is the daily visit: what to do now
  // and anything that changes it.
  const dateLabel = new Date(`${today}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // Shared by the Today and Progress cards; both stream, so neither holds up the page.
  const latestReport = getLatestReport(db, id, today);

  const todayPanel = (
    <>
      {/* The one thing to do now, with the specific workout. A triathlete with
          several sessions today gets the stacked multi-sport view. */}
      <div id="today" className="scroll-mt-20" />
      {/* When the body is the reason today looks different, say so first. */}
      {body && (body.tone === 'alert' || body.tone === 'caution') && <BodyStatusCard view={body} athleteId={athlete.id} compact restToday={isRestToday && !ranToday} />}
      {showTodayStack ? (
        <TodayStack sessions={remainingSessions} units={units} />
      ) : (
        <NextStepBanner
          step={nextStep}
          athleteId={athlete.id}
          easeDirectives={easeDirectives}
          latestActivityId={latestRun?.activityId ?? null}
          session={sessionDetail}
          loggedToday={loggedToday}
          units={units}
        />
      )}

      {readinessGate.kind !== 'none' && (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4">
          <h2 className="font-semibold text-amber-200">{readinessGate.title}</h2>
          <p className="mt-1 text-sm text-slate-700">{readinessGate.body}</p>
          <a href="#recovery" className="mt-2 inline-block py-2 text-sm font-semibold text-lime-200 underline">Review recovery &amp; adjust today</a>
        </div>
      )}

      {body && body.tone !== 'alert' && body.tone !== 'caution' && <BodyStatusCard view={body} athleteId={athlete.id} compact restToday={isRestToday && !ranToday} />}

      {/* An ACTIVE injury changes what today is, so it sits with the session. */}
      {injury && <InjuryPanel athleteId={athlete.id} injury={injury} />}

      {/* The daily check-in is a daily action, so it lives on Today: open until
          it's done, then a one-line "saved" that can be reopened. */}
      <div id="check-in" className="scroll-mt-20 rounded-3xl bg-card ring-1 ring-inset ring-white/[0.06] p-5">
        <details open={!checkedInToday}>
          <summary className="cursor-pointer py-1 text-base font-semibold text-white">
            {checkedInToday ? 'Today’s check-in · saved ✓' : 'How are you feeling today?'}
          </summary>
          <div className="mt-4"><CheckInForm athleteId={id} day={today} initial={todayCheckIn} /></div>
        </details>
        <RecoveryAdjustment athleteId={id} day={today} active={recoveryAdjustments} />
      </div>

      {/* A fresh workout report is the reason to open the app after training. */}
      <Suspense fallback={null}>
        <LatestReportCard athleteId={athlete.id} latest={latestReport} compact />
      </Suspense>

      {/* Where the goal stands, in one line; the full read is on Progress. */}
      {(triGoalTracker || goalTracker || bikeGoalTracker) && (
        <a
          href={`/me/${athlete.id}?tab=progress`}
          className="flex items-center justify-between gap-3 rounded-2xl bg-card ring-1 ring-inset ring-white/[0.06] px-4 py-3 text-sm transition hover:bg-white/[0.04]"
        >
          <span className="min-w-0 text-slate-400">
            <span className="font-semibold text-white">{goalRace.name}</span>
            {goalRace.daysAway != null && goalRace.daysAway >= 0 && <> · {goalRace.daysAway} days to go</>}
          </span>
          <span aria-hidden className="shrink-0 font-semibold text-lime-300">Progress →</span>
        </a>
      )}
    </>
  );

  const progressPanel = (
    <>
      <div id="progress" className="scroll-mt-20" />
      <Suspense fallback={null}>
        <LatestReportCard athleteId={athlete.id} latest={latestReport} />
      </Suspense>
      {/* A triathlete's combined tracker supersedes the rest. Otherwise run and
          bike goals coexist under one coordinating header. */}
      {triGoalTracker ? (
        <TriGoalTrackerHero tracker={triGoalTracker} progress={goalProgress} />
      ) : (
        <>
          {goalTracker && bikeGoalTracker && (
            <p className="px-1 text-[13px] font-medium text-slate-400">Two goals in play · run + bike</p>
          )}
          {goalTracker && <GoalTrackerHero tracker={goalTracker} athleteId={athlete.id} progress={goalProgress} units={units} />}
          {bikeGoalTracker && <BikeGoalTrackerHero tracker={bikeGoalTracker} athleteId={athlete.id} progress={goalProgress} units={units} />}
          {goalTracker && bikeGoalTracker && (
            <CoordinatedBudget athleteId={athlete.id} currentBudget={athlete.weeklyHoursBudget ?? null} />
          )}
        </>
      )}

      {recordsSummary && <RecordsCard athleteId={athlete.id} summary={recordsSummary} />}

      {consistency?.show && <ConsistencyStrip stats={consistency} multiSport={disciplines.count > 1} />}

      {/* Change goal / target time; the tracker's CTA lands here. A cyclist edits
          on bike-setup, a triathlete edits the whole plan. */}
      <div id="goal-setup" className="scroll-mt-20" />
      <GoalEditor
        athleteId={athlete.id}
        goalName={goalRace.name ?? ''}
        goalDate={goalRace.date ?? ''}
        hasAnchor={hasAnchor}
        units={units}
        isTriathlon={!!triGoalTracker || !!goalTracker?.triathlonHint}
        hasRunGoal={!triGoalTracker && !goalTracker?.triathlonHint && !!goalTracker}
        hasBikeGoal={!!bikeGoalTracker}
        addTargetTimeHint={goalRace.name !== 'Build fitness' && !!goalTracker?.cta}
      />

      <Link
        href={`/me/${athlete.id}/insights`}
        className="flex items-center justify-between gap-3 rounded-2xl bg-card ring-1 ring-inset ring-white/[0.06] px-4 py-3 text-sm transition hover:bg-white/[0.04]"
      >
        <span className="text-slate-400">What has driven your fitness, from your own history</span>
        <span aria-hidden className="shrink-0 font-semibold text-lime-300">Patterns →</span>
      </Link>
    </>
  );

  const trainingPanel = (
    <>
      <div id="training" className="scroll-mt-20" />
      <Card title="Planned vs actual" action={strava.connected ? <SyncButton athleteId={athlete.id} /> : undefined}>
        {calendar.weeks.length > 0 ? (
          <TrainingCalendar weeks={calendar.weeks} today={today} athleteId={athlete.id} units={units} planHasNoWork={calendar.planHasNoWork} restReason={calendar.restReason} />
        ) : (
          <p className="text-sm text-slate-500">No published plan yet. Set a goal and your calendar fills in.</p>
        )}
      </Card>

      {/* ONE coach's debrief, of the LATEST session across sports. */}
      <div id="latest" className="scroll-mt-20" />
      {otherIsNewer && latestOther && sessionDebrief ? (
        <Link href={`/me/${athlete.id}/rides/${latestOther.activityId}`} className="block transition hover:opacity-95">
          <RunDebriefCard
            debrief={sessionDebrief}
            daysAgo={latestOther.daysAgo}
            dayMiles={latestOther.sport === 'bike' && latestOther.distanceMeters ? latestOther.distanceMeters / 1609.344 : undefined}
            units={units}
            sport={latestOther.sport}
          />
        </Link>
      ) : latestDebrief ? (
        <Link href={`/me/${athlete.id}/runs/${latestRun!.activityId}`} className="block transition hover:opacity-95">
          <RunDebriefCard
            debrief={latestDebrief}
            daysAgo={latestRun!.daysAgo}
            dayMiles={latestRun!.dayMiles}
            crossTraining={crossTraining.sessions > 0 ? crossTraining : null}
            units={units}
          />
        </Link>
      ) : latestRun ? (
        <RunFeedbackCard feedback={latestRun.feedback} href={`/me/${athlete.id}/runs/${latestRun.activityId}`} />
      ) : latestOther ? (
        <SessionSummaryCard session={latestOther} units={units} athleteId={athlete.id} />
      ) : null}

      {/* Nothing logged at all → get the data flowing */}
      {!latestRun && !latestOther && crossTraining.sessions === 0 && !calendar.hasActuals && (
        <Card title="Connect your watch">
          <p className="mb-3 text-xs text-slate-500">
            Your runs, rides and swims show up here automatically, with a coach&apos;s debrief on every session.
          </p>
          <ConnectStrava athleteId={athlete.id} connected={strava.connected} configured={strava.configured} autoImport={autoImportStrava} />
        </Card>
      )}

      <div id="sports" className="scroll-mt-20" />
      <details className="rounded-2xl bg-card ring-1 ring-inset ring-white/[0.06] p-4">
        <summary className="cursor-pointer py-1 font-semibold text-white">Sports &amp; training setup</summary>
        <div className="mt-3"><YourSports athleteId={athlete.id} disciplines={disciplines} hasTriGoal={!!triGoalTracker} /></div>
      </details>
    </>
  );

  const bodyPanel = (
    <>
      <div id="recovery" className="scroll-mt-20" />
      {body && <BodyStatusCard view={body} athleteId={athlete.id} restToday={isRestToday && !ranToday} />}
      {body && <BodySignals view={body} />}
      {pushDevices === 0 && (
        <Card title="Hear about it early">
          <EnableNotifications athleteId={athlete.id} publicKey={vapidPublicKey()} />
        </Card>
      )}
      <RecoveryCard snapshot={recovery.snapshot} readiness={recovery.readiness} pattern={recovery.pattern} focus={recovery.focus} history={recovery.history} today={today} />
      <Link
        href={`/me/${athlete.id}/health`}
        className="flex items-center justify-between gap-3 rounded-2xl bg-card ring-1 ring-inset ring-white/[0.06] px-4 py-3 text-sm transition hover:bg-white/[0.04]"
      >
        <span className="text-slate-400">Resting HR, HRV, sleep, weight and steps over 12 weeks</span>
        <span aria-hidden className="shrink-0 font-semibold text-lime-300">Health →</span>
      </Link>
      {/* Not hurt: the quiet "report it" link. (An active injury shows on Today.) */}
      {!injury && <InjuryPanel athleteId={athlete.id} injury={injury} />}
    </>
  );

  const coachPanel = (
    <>
      <div id="chat" className="scroll-mt-20" />
      <Card title="Your coach, on demand">
        <TrainingChat athleteId={athlete.id} configured={chatConfigured()} />
      </Card>
    </>
  );

  const tabs: PortalTab[] = [
    { id: 'today', label: 'Today', icon: TAB_ICONS.today, panel: todayPanel },
    { id: 'progress', label: 'Progress', icon: TAB_ICONS.progress, panel: progressPanel },
    { id: 'training', label: 'Training', icon: TAB_ICONS.training, panel: trainingPanel },
    {
      id: 'body',
      label: 'Body',
      icon: TAB_ICONS.body,
      // Low readiness is worth a look even on a day you open Today first.
      attention: recovery.readiness?.band === 'easy' || body?.tone === 'alert' || body?.tone === 'caution',
      panel: bodyPanel,
    },
    { id: 'coach', label: 'Coach', icon: TAB_ICONS.coach, panel: coachPanel },
  ];
  const initialTab: PortalTabId = tabs.some((t) => t.id === tabParam) ? (tabParam as PortalTabId) : 'today';

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-24 sm:pb-4">
      {/* Gemini-style greeting: a big, quiet hello with the name in the brand gradient. */}
      <header className="px-1 pb-1 pt-2">
        <p className="text-sm text-slate-500">{dateLabel}</p>
        <h1 className="mt-1 text-[2rem] font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          Hi,{' '}
          <span className="bg-gradient-to-r from-lime-200 via-lime-300 to-emerald-300 bg-clip-text text-transparent">{firstName}</span>
        </h1>
      </header>
      <TimezoneSync athleteId={athlete.id} stored={athlete.timezone} />
      <PortalTabs tabs={tabs} initial={initialTab} />
    </div>
  );
}
