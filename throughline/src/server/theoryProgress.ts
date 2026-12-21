/**
 * Theory test sync: DB access for the course's synced study progress, one JSON
 * document per user. The rules (origins, return URLs, payload checks) are in
 * src/lib/theory.ts.
 */
import { and, eq } from 'drizzle-orm';
import type { DB } from '@/db/client';
import { athletes, theoryProgress, users } from '@/db/schema';

export async function getTheoryProgress(db: DB, userId: string): Promise<{ data: unknown; updatedAt: Date } | null> {
  const [row] = await db
    .select({ data: theoryProgress.data, updatedAt: theoryProgress.updatedAt })
    .from(theoryProgress)
    .where(eq(theoryProgress.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function saveTheoryProgress(db: DB, userId: string, data: Record<string, unknown>): Promise<Date> {
  const now = new Date();
  await db
    .insert(theoryProgress)
    .values({ userId, data, updatedAt: now })
    .onConflictDoUpdate({ target: theoryProgress.userId, set: { data, updatedAt: now } });
  return now;
}

export async function deleteTheoryProgress(db: DB, userId: string): Promise<void> {
  await db.delete(theoryProgress).where(eq(theoryProgress.userId, userId));
}

/**
 * Deletes a theory-only learner's whole sign-in record: the users row, which
 * cascades to their accounts, sessions and synced progress. Refuses (returns
 * false) for anyone with an athlete record or a console role: those are
 * Throughline accounts, deleted through Throughline's own account settings.
 */
export async function deleteTheoryLearner(db: DB, userId: string): Promise<boolean> {
  const [athlete] = await db.select({ id: athletes.id }).from(athletes).where(eq(athletes.userId, userId)).limit(1);
  if (athlete) return false;
  const deleted = await db
    .delete(users)
    .where(and(eq(users.id, userId), eq(users.role, 'athlete')))
    .returning({ id: users.id });
  return deleted.length > 0;
}
