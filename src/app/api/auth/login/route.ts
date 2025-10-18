import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { buildAuthUrl, createPkcePair } from '@/lib/auth/msal';
import { commitSession } from '@/lib/auth/session';
import { createSessionId, getTokenStore } from '@/lib/store/tokenStore';

export async function GET(_req: NextRequest): Promise<Response> {
  const { verifier, challenge } = createPkcePair();
  const state = randomUUID();
  const sid = createSessionId();
  const store = getTokenStore();
  await store.set(sid, { pkceVerifier: verifier, state }, 300);
  const authUrl = await buildAuthUrl(state, challenge);
  const res = NextResponse.redirect(authUrl);
  commitSession(res, sid);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
