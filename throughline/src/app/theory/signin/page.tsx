import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { signIn, auth } from '@/auth';
import { authConfigured } from '@/auth.config';
import { safeTheoryReturn, THEORY_PURPOSE_COOKIE, THEORY_RETURN_COOKIE } from '@/lib/theory';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in to sync. Theory test' };

/**
 * Sign-in for the badoo.net theory test course. Google only. The form marks the
 * sign-in as a theory one (so auth.ts doesn't create a Throughline athlete for a
 * new user) and remembers which course page to go back to; /theory/done then
 * sends the learner there.
 */
export default async function TheorySignInPage({ searchParams }: { searchParams: Promise<{ return?: string }> }) {
  const { return: rawReturn } = await searchParams;
  const back = safeTheoryReturn(rawReturn);

  // Already signed in (as a learner or a Throughline user): nothing to do.
  const session = authConfigured() ? await auth() : null;
  if (session?.user) redirect(back);

  const googleEnabled = authConfigured() && !!process.env.AUTH_GOOGLE_ID;

  return (
    <div className="mx-auto max-w-sm py-12 sm:py-20">
      <div className="rounded-[2rem] bg-card p-7 ring-1 ring-inset ring-white/[0.06] sm:p-9">
        <h1 className="text-center text-[1.6rem] font-semibold tracking-tight text-white">Sync your theory test progress</h1>
        <p className="mt-3 text-center text-[15px] leading-relaxed text-slate-400">
          Sign in to keep your progress on the badoo.net driving theory test course in step across your devices.
        </p>
        <ul className="mt-5 list-disc space-y-1.5 pl-5 text-sm text-slate-400">
          <li>We store your name, email address and study progress. Nothing else.</li>
          <li>Sign-in is handled by Throughline, the coaching app on this site. It does not give you a Throughline account.</li>
          <li>You can delete your synced progress at any time from the course.</li>
        </ul>

        <div className="mt-8">
          {googleEnabled ? (
            <form
              action={async () => {
                'use server';
                const jar = await cookies();
                const opts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 600 };
                jar.set(THEORY_PURPOSE_COOKIE, 'theory', opts);
                jar.set(THEORY_RETURN_COOKIE, back, opts);
                await signIn('google', { redirectTo: '/theory/done' });
              }}
            >
              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-white px-4 text-[15px] font-semibold text-[#0a0a0b] transition hover:bg-slate-200"
              >
                <GoogleMark /> Continue with Google
              </button>
            </form>
          ) : (
            <p className="rounded-2xl bg-white/[0.04] px-4 py-3 text-center text-sm text-slate-400">Sign-in isn&rsquo;t set up here yet.</p>
          )}
          <p className="mt-5 text-center text-sm">
            <a href={back} className="text-slate-400 underline hover:text-white">
              Back to the course without signing in
            </a>
          </p>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        See the{' '}
        <a href="/privacy#theory-test" className="underline hover:text-white">
          privacy policy
        </a>{' '}
        for how we handle your data.
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 2.9 14.7 2 12 2 6.9 2 2.8 6.1 2.8 12S6.9 22 12 22c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z" />
    </svg>
  );
}
