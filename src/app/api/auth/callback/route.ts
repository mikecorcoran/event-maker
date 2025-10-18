import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens } from '@/lib/auth/msal';
import { commitSession, clearSession, readSessionId } from '@/lib/auth/session';
import { createSessionId, getTokenStore } from '@/lib/store/tokenStore';

export async function GET(req: NextRequest): Promise<Response> {
  const url = req.nextUrl;
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) {
    return NextResponse.json({ error: 'Missing authorization code or state' }, { status: 400 });
  }

  const currentSid = readSessionId(req);
  if (!currentSid) {
    return NextResponse.json({ error: 'Session cookie not found' }, { status: 400 });
  }

  const store = getTokenStore();
  const pending = await store.get(currentSid);
  if (!pending || !pending.pkceVerifier) {
    await store.delete(currentSid);
    const res = NextResponse.json({ error: 'Login session expired' }, { status: 400 });
    clearSession(res);
    return res;
  }

  if (pending.state !== state) {
    await store.delete(currentSid);
    const res = NextResponse.json({ error: 'State mismatch' }, { status: 400 });
    clearSession(res);
    return res;
  }

  try {
    const record = await exchangeCodeForTokens(code, pending.pkceVerifier!);
    const newSid = createSessionId();
    await store.set(newSid, { ...record }, 60 * 60 * 24 * 30);
    await store.delete(currentSid);
    const res = NextResponse.redirect(new URL('/', req.url));
    commitSession(res, newSid);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (error) {
    await store.delete(currentSid);
    const res = NextResponse.json(
      { error: 'Failed to authenticate with Microsoft', detail: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
    clearSession(res);
    return res;
  }
}
