/**
 * POST /api/athletes/[id]/streams — fetch per-second data for the next batch
 * of older Strava workouts. The progress page calls it in a loop until
 * `remaining` is 0 or Strava rate-limits (then the daily job carries on).
 */
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { guardAthleteWrite } from '@/server/apiAccess';
import { backfillStreams } from '@/server/activityStreams';
import { publicErrorMessage } from '@/lib/publicError';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const denied = await guardAthleteWrite(id);
  if (denied) return denied;
  try {
    const result = await backfillStreams(await getDb(), id, 15);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: publicErrorMessage(e, 'Could not load workout data.') }, { status: 500 });
  }
}
