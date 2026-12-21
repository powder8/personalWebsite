/**
 * Theory test sync persistence against real Postgres (PGlite, in-process):
 * save/read/overwrite/delete of a progress document, deletion of a theory-only
 * learner, and refusal to delete a Throughline account through that path.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq } from 'drizzle-orm';

import * as schema from '@/db/schema';
import type { DB } from '@/db/client';
import { deleteTheoryLearner, deleteTheoryProgress, getTheoryProgress, saveTheoryProgress } from '../theoryProgress';

let client: PGlite;
let db: DB;

const learnerId = 'learner-1';
const athleteUserId = 'athlete-user-1';
const coachId = 'coach-1';

before(async () => {
  client = new PGlite();
  db = drizzle(client, { schema }) as unknown as DB;
  const sql = readdirSync(join(process.cwd(), 'drizzle'))
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(process.cwd(), 'drizzle', f), 'utf8'))
    .join('\n--> statement-breakpoint\n');
  for (const stmt of sql.split('--> statement-breakpoint')) {
    const trimmed = stmt.trim();
    if (trimmed) await client.exec(trimmed);
  }
  await db.insert(schema.users).values([
    { id: learnerId, email: 'learner@example.com', name: 'Learner' },
    { id: athleteUserId, email: 'athlete@example.com', name: 'Athlete' },
    { id: coachId, email: 'coach@example.com', name: 'Coach', role: 'coach' },
  ]);
  await db.insert(schema.athletes).values({ fullName: 'Athlete', email: 'athlete@example.com', userId: athleteUserId });
});

after(async () => {
  await client.close();
});

const doc = (n: number) => ({ v: 1, cards: { 'alertness-01': { box: n } }, log: [{ id: 'alertness-01', ok: 1 }] });

test('no progress before the first save', async () => {
  assert.equal(await getTheoryProgress(db, learnerId), null);
});

test('save then read returns the document; a second save overwrites it', async () => {
  await saveTheoryProgress(db, learnerId, doc(1));
  assert.deepEqual((await getTheoryProgress(db, learnerId))?.data, doc(1));
  const at = await saveTheoryProgress(db, learnerId, doc(3));
  const row = await getTheoryProgress(db, learnerId);
  assert.deepEqual(row?.data, doc(3));
  assert.equal(row?.updatedAt.getTime(), at.getTime());
});

test('deleting progress keeps the user', async () => {
  await deleteTheoryProgress(db, learnerId);
  assert.equal(await getTheoryProgress(db, learnerId), null);
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, learnerId));
  assert.ok(u);
});

test('a Throughline athlete or coach cannot be deleted through theory sync', async () => {
  await saveTheoryProgress(db, athleteUserId, doc(2));
  assert.equal(await deleteTheoryLearner(db, athleteUserId), false);
  assert.ok(await getTheoryProgress(db, athleteUserId));
  assert.equal(await deleteTheoryLearner(db, coachId), false);
  const [c] = await db.select().from(schema.users).where(eq(schema.users.id, coachId));
  assert.ok(c);
});

test('deleting a theory-only learner removes the user and cascades to their progress', async () => {
  await saveTheoryProgress(db, learnerId, doc(4));
  assert.equal(await deleteTheoryLearner(db, learnerId), true);
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, learnerId));
  assert.equal(u, undefined);
  const rows = await db.select().from(schema.theoryProgress).where(eq(schema.theoryProgress.userId, learnerId));
  assert.equal(rows.length, 0);
});
