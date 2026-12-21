/**
 * GET /theory/done — the end of a theory test sign-in or sign-out. Sends the
 * learner back to the course page they came from (from ?r= or the cookie that
 * /theory/signin set), after checking it is a badoo.net/theory-test URL, and
 * clears the theory sign-in cookies.
 */
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { safeTheoryReturn, THEORY_PURPOSE_COOKIE, THEORY_RETURN_COOKIE } from '@/lib/theory';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const jar = await cookies();
  const raw = new URL(req.url).searchParams.get('r') ?? jar.get(THEORY_RETURN_COOKIE)?.value;
  jar.delete(THEORY_RETURN_COOKIE);
  jar.delete(THEORY_PURPOSE_COOKIE);
  return NextResponse.redirect(safeTheoryReturn(raw), 303);
}
