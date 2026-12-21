/**
 * Node-side Auth.js: the edge-safe authConfig (providers + route gate) plus the
 * Drizzle adapter and DB-backed callbacks. Imported by the route handler and by
 * server components/pages via `auth()`. NOT imported by middleware (that uses
 * auth.config only, to stay edge-safe and DB-free).
 *
 * Session strategy is JWT so middleware can gate routes without a DB read; the
 * jwt callback enriches the token with role + linked athleteId at sign-in.
 */
import NextAuth from 'next-auth';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import type { Adapter } from 'next-auth/adapters';
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import * as schema from '@/db/schema';
import { users, accounts, sessions, verificationTokens, athletes } from '@/db/schema';
import { authConfig, authConfigured, isCoachEmail, isAdminEmail } from '@/auth.config';
import { THEORY_PURPOSE_COOKIE } from '@/lib/theory';

/**
 * True if this sign-in started from the theory test's sign-in page
 * (/theory/signin sets a short-lived cookie). The cookie is cleared here so it
 * can only affect the one sign-in it was set for.
 */
async function isTheorySignIn(): Promise<boolean> {
  try {
    const jar = await cookies();
    if (jar.get(THEORY_PURPOSE_COOKIE)?.value !== 'theory') return false;
    jar.delete(THEORY_PURPOSE_COOKIE);
    return true;
  } catch {
    return false; // not in a request scope
  }
}

function authDb() {
  return drizzle(neon(process.env.DATABASE_URL!), { schema });
}

/**
 * The Drizzle adapter, minus provider tokens. Google sign-in is identity only:
 * we never call Google APIs, so its access/refresh/id tokens are dropped
 * instead of stored (nothing to leak, nothing to encrypt).
 */
function tokenlessAdapter(database: ReturnType<typeof authDb>): Adapter {
  const base = DrizzleAdapter(database, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  });
  return {
    ...base,
    linkAccount: (account) =>
      base.linkAccount!({ ...account, access_token: undefined, refresh_token: undefined, id_token: undefined, expires_at: undefined }),
  };
}

// A dedicated synchronous Neon client for the adapter (the app's getDb() is
// async/memoized; the adapter needs a plain drizzle instance). Only built when
// auth is configured for this env.
const db = authConfigured() ? authDb() : undefined;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: db ? tokenlessAdapter(db) : undefined,
  callbacks: {
    ...authConfig.callbacks,
    /** At sign-in, enrich the token: grant coach role to known emails and link
     *  the athlete record (by email) so the token carries role + athleteId. */
    async jwt({ token, user }) {
      if (user?.email && db) {
        // Admin (site owner) wins over coach; both are console roles.
        const role = isAdminEmail(user.email) ? 'admin' : isCoachEmail(user.email) ? 'coach' : 'athlete';
        const privileged = role !== 'athlete';
        let [athlete] = await db
          .select({ id: athletes.id, userId: athletes.userId })
          .from(athletes)
          .where(eq(athletes.email, user.email))
          .limit(1);
        // First sign-in: bind this athlete record to the user account.
        if (athlete && !athlete.userId && user.id) {
          await db.update(athletes).set({ userId: user.id, updatedAt: new Date() }).where(eq(athletes.id, athlete.id));
        }
        // Theory test learners (signed in from badoo.net/theory-test only to sync
        // study progress) don't get an athlete record: they are not Throughline
        // users, and the route gate keeps them on the /theory pages. If they
        // later sign in from Throughline's own sign-in page, they get one then.
        const theoryOnly = !athlete && !privileged && (await isTheorySignIn());
        // Self-service: a non-console user with no athlete record yet gets one
        // created (autonomous — no human coach), so the front door is never
        // locked. The onboarding wizard then collects their fitness + goal.
        if (!athlete && !privileged && !theoryOnly && user.id) {
          const [created] = await db
            .insert(athletes)
            .values({
              fullName: user.name?.trim() || user.email.split('@')[0],
              email: user.email,
              userId: user.id,
              coachingMode: 'autonomous',
            })
            .returning({ id: athletes.id, userId: athletes.userId });
          athlete = created;
        }
        if (privileged && user.id) {
          await db.update(users).set({ role }).where(eq(users.id, user.id));
        }
        token.role = role;
        token.athleteId = athlete?.id ?? null;
        token.learner = theoryOnly;
      }
      return token;
    },
    // `session` + `authorized` callbacks come from authConfig (edge-safe).
  },
});
