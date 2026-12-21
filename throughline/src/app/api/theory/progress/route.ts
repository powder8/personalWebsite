/**
 * /api/theory/progress — the theory test course's synced study progress.
 *
 *   GET     → { user: { name, email }, data, updatedAt }  (data null if none yet)
 *   PUT     { data } → { ok, updatedAt }
 *   DELETE  → { ok }  (removes the synced copy; the browser copy stays)
 *   DELETE ?scope=account → { ok }  (theory-only learners: also deletes their
 *           sign-in record; refused with 409 for Throughline accounts)
 *
 * Called cross-origin from https://badoo.net/theory-test/ with credentials, so
 * every response carries CORS headers for allowed origins only. A request from
 * any other origin is refused before the session is read. Signed-out callers
 * get 401 JSON (the route is public in the middleware gate so that it can
 * answer that, and the CORS preflight, itself).
 */
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { auth } from '@/auth';
import { getDb } from '@/db';
import { deleteTheoryLearner, deleteTheoryProgress, getTheoryProgress, saveTheoryProgress } from '@/server/theoryProgress';
import { checkProgress, isAllowedTheoryOrigin, MAX_PROGRESS_BYTES, theoryCorsHeaders } from '@/lib/theory';
import { publicErrorMessage } from '@/lib/publicError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(req: Request, body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { ...theoryCorsHeaders(req.headers.get('origin')), 'Cache-Control': 'no-store' },
  });
}

/**
 * The signed-in user's id, or a response to send instead. Browsers always send
 * Origin on cross-origin fetches and on PUT/DELETE, so a missing Origin is only
 * accepted for GET (e.g. opening the URL directly).
 */
async function guard(
  req: Request,
): Promise<{ userId: string; name: string | null; email: string | null; learner: boolean } | Response> {
  const origin = req.headers.get('origin');
  if (origin ? !isAllowedTheoryOrigin(origin) : req.method !== 'GET') {
    return json(req, { error: 'Origin not allowed.' }, 403);
  }
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return json(req, { error: 'Not signed in.' }, 401);
  return { userId: id, name: session.user.name ?? null, email: session.user.email ?? null, learner: !!session.user.learner };
}

export function OPTIONS(req: Request) {
  const origin = req.headers.get('origin');
  return new Response(null, { status: isAllowedTheoryOrigin(origin) ? 204 : 403, headers: theoryCorsHeaders(origin) });
}

export async function GET(req: Request) {
  const who = await guard(req);
  if (who instanceof Response) return who;
  try {
    const row = await getTheoryProgress(await getDb(), who.userId);
    return json(req, {
      user: { name: who.name, email: who.email, learner: who.learner },
      data: row?.data ?? null,
      updatedAt: row?.updatedAt?.toISOString() ?? null,
    });
  } catch (e) {
    return json(req, { error: publicErrorMessage(e, 'Could not load progress.') }, 500);
  }
}

export async function PUT(req: Request) {
  const who = await guard(req);
  if (who instanceof Response) return who;
  if (Number(req.headers.get('content-length')) > MAX_PROGRESS_BYTES) return json(req, { error: 'Progress is too large to sync.' }, 413);
  const raw = await req.text();
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(req, { error: 'Invalid JSON body.' }, 400);
  }
  const checked = checkProgress(body, Buffer.byteLength(raw));
  if (!checked.ok) return json(req, { error: checked.error }, 422);
  try {
    const updatedAt = await saveTheoryProgress(await getDb(), who.userId, checked.data);
    return json(req, { ok: true, updatedAt: updatedAt.toISOString() });
  } catch (e) {
    return json(req, { error: publicErrorMessage(e, 'Could not save progress.') }, 500);
  }
}

export async function DELETE(req: Request) {
  const who = await guard(req);
  if (who instanceof Response) return who;
  try {
    const db = await getDb();
    if (new URL(req.url).searchParams.get('scope') === 'account') {
      if (!(await deleteTheoryLearner(db, who.userId))) {
        return json(req, { error: 'This is a Throughline account. Delete it from Throughline settings.' }, 409);
      }
      // Sessions are JWTs, so deleting the user doesn't end the session: clear
      // the session cookie (Auth.js may split it into numbered chunks).
      const jar = await cookies();
      for (const c of jar.getAll()) {
        if (/^(__Secure-)?authjs\.session-token(\.\d+)?$/.test(c.name)) {
          // Expire it with the same attributes it was set with; a __Secure-
          // cookie can only be overwritten by a Secure Set-Cookie.
          jar.set(c.name, '', { maxAge: 0, path: '/', httpOnly: true, sameSite: 'lax', secure: c.name.startsWith('__Secure-') });
        }
      }
      return json(req, { ok: true });
    }
    await deleteTheoryProgress(db, who.userId);
    return json(req, { ok: true });
  } catch (e) {
    return json(req, { error: publicErrorMessage(e, 'Could not delete progress.') }, 500);
  }
}
