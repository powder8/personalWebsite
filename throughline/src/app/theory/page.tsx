import Link from 'next/link';
import { auth, signOut } from '@/auth';
import { authConfigured } from '@/auth.config';
import { safeTheoryReturn } from '@/lib/theory';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Theory test sync. Throughline' };

/**
 * Account page for theory test sync. The course links here to sign out, and
 * learners who signed in only for the theory test land here if they open any
 * other Throughline page (see the route gate in auth.config.ts).
 */
export default async function TheoryPage({ searchParams }: { searchParams: Promise<{ return?: string }> }) {
  const { return: rawReturn } = await searchParams;
  const back = safeTheoryReturn(rawReturn);
  const session = authConfigured() ? await auth() : null;
  const user = session?.user;

  return (
    <div className="mx-auto max-w-sm py-12 sm:py-20">
      <div className="rounded-[2rem] bg-card p-7 ring-1 ring-inset ring-white/[0.06] sm:p-9">
        <h1 className="text-center text-[1.6rem] font-semibold tracking-tight text-white">Theory test sync</h1>
        {user ? (
          <>
            <p className="mt-3 text-center text-[15px] leading-relaxed text-slate-400">
              You are signed in as <b className="text-white">{user.email ?? user.name}</b>. Your progress on the driving theory
              test course syncs across the devices where you sign in.
            </p>
            {user.learner && (
              <p className="mt-3 text-center text-sm text-slate-500">
                This sign-in is only for the theory test. It is not a Throughline coaching account.
              </p>
            )}
            <div className="mt-8 space-y-3">
              <a
                href={back}
                className="flex h-12 w-full items-center justify-center rounded-full bg-white px-4 text-[15px] font-semibold text-[#0a0a0b] transition hover:bg-slate-200"
              >
                Back to the course
              </a>
              <form
                action={async () => {
                  'use server';
                  await signOut({ redirectTo: `/theory/done?r=${encodeURIComponent(back)}` });
                }}
              >
                <button
                  type="submit"
                  className="h-12 w-full rounded-full bg-white/[0.08] px-4 text-[15px] font-semibold text-white transition hover:bg-white/[0.12]"
                >
                  Sign out
                </button>
              </form>
              {!user.learner && (
                <p className="pt-2 text-center text-sm">
                  <Link href="/" className="text-slate-400 underline hover:text-white">
                    Go to Throughline
                  </Link>
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 text-center text-[15px] leading-relaxed text-slate-400">You are signed out.</p>
            <div className="mt-8">
              <a
                href={back}
                className="flex h-12 w-full items-center justify-center rounded-full bg-white px-4 text-[15px] font-semibold text-[#0a0a0b] transition hover:bg-slate-200"
              >
                Back to the course
              </a>
            </div>
          </>
        )}
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        <a href="/privacy#theory-test" className="underline hover:text-white">
          Privacy policy
        </a>
      </p>
    </div>
  );
}
