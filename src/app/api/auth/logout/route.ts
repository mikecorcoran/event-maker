import { NextRequest, NextResponse } from 'next/server';
import { revokeSession } from '@/lib/auth/msal';
import { clearSession, readSessionId } from '@/lib/auth/session';

export async function POST(req: NextRequest): Promise<Response> {
  const sid = readSessionId(req);
  if (sid) {
    await revokeSession(sid);
  }
  const res = NextResponse.json({ success: true });
  clearSession(res);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
