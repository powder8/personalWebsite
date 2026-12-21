/**
 * Theory test sync rules, edge-safe (no DB imports, so the middleware gate can
 * use them). The GB driving theory test course is a static page on
 * badoo.net/theory-test (GitHub Pages). Learners can sign in with Throughline's
 * Google login to sync their study progress across devices. This module says
 * which origins may call the API, where sign-in may send people back to, and
 * what a progress document may look like. DB access is in
 * src/server/theoryProgress.ts.
 *
 * badoo.net and throughline.badoo.net are the same site, so the session cookie
 * (SameSite=Lax) is sent on the theory test's credentialed fetches.
 */

/** Where the course is served in production. */
export const THEORY_HOME = 'https://badoo.net/theory-test/';

/** Cookie set while a theory test sign-in is in flight (see auth.ts). */
export const THEORY_PURPOSE_COOKIE = 'tl_purpose';
/** Cookie holding the course URL to return to after sign-in. */
export const THEORY_RETURN_COOKIE = 'tl_theory_return';

/** Largest progress document we store, in bytes of JSON. The course trims its
 *  answer log before syncing, so a heavy user's document is around 100 KB. */
export const MAX_PROGRESS_BYTES = 512 * 1024;

function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

/**
 * True if `origin` may call the theory API with credentials. Production allows
 * only https://badoo.net; development also allows localhost on any port, so
 * the course can be served locally against `npm run dev`.
 */
export function isAllowedTheoryOrigin(origin: string | null | undefined, production = process.env.NODE_ENV === 'production'): boolean {
  if (!origin) return false;
  let u: URL;
  try {
    u = new URL(origin);
  } catch {
    return false;
  }
  if (u.origin !== origin) return false; // reject paths, credentials, trailing junk
  if (u.protocol === 'https:' && u.hostname === 'badoo.net' && !u.port) return true;
  return !production && u.protocol === 'http:' && isLocalHost(u.hostname);
}

/**
 * The URL to send a learner back to after sign-in or sign-out: the course page
 * they came from, if it is on an allowed origin and under /theory-test/.
 * Anything else falls back to the course home, so this can never be used as an
 * open redirect.
 */
export function safeTheoryReturn(raw: string | null | undefined, production = process.env.NODE_ENV === 'production'): string {
  if (!raw) return THEORY_HOME;
  try {
    const u = new URL(raw);
    if (isAllowedTheoryOrigin(u.origin, production) && u.pathname.startsWith('/theory-test/')) return u.toString();
  } catch {
    /* not a URL */
  }
  return THEORY_HOME;
}

/** CORS headers for a response to `origin`, or none if it isn't allowed. */
export function theoryCorsHeaders(origin: string | null): Record<string, string> {
  if (!isAllowedTheoryOrigin(origin)) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin!,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export type ProgressCheck = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/**
 * Checks a progress document before storing it. It must be a plain object of
 * the course's shape (cards, log, ...) and not too large. The contents are the
 * learner's own study data; we store them as given and never interpret them.
 */
export function checkProgress(body: unknown, rawLength: number): ProgressCheck {
  if (rawLength > MAX_PROGRESS_BYTES) return { ok: false, error: 'Progress is too large to sync.' };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Expected a JSON object.' };
  const data = (body as { data?: unknown }).data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'Expected { data: {...} }.' };
  const d = data as Record<string, unknown>;
  if (typeof d.cards !== 'object' || d.cards === null || Array.isArray(d.cards)) return { ok: false, error: 'Progress has no cards.' };
  if (!Array.isArray(d.log)) return { ok: false, error: 'Progress has no answer log.' };
  return { ok: true, data: d };
}

/**
 * Route gate for theory-only learners: someone who signed in only for the
 * theory test has no athlete record, so the Throughline app has nothing to show
 * them. They may reach public paths and the theory pages; everything else sends
 * them to /theory, which explains what their sign-in is for.
 */
export function learnerMayVisit(pathname: string): boolean {
  return pathname === '/theory' || pathname.startsWith('/theory/') || pathname.startsWith('/api/theory/');
}
