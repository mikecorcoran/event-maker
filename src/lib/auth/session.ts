import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const COOKIE_NAME = 'sid';

const getSecret = (): string => {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET is not defined');
  }
  return secret;
};

const sign = (value: string): string => {
  const hmac = createHmac('sha256', getSecret());
  hmac.update(value);
  return hmac.digest('base64url');
};

const serialize = (id: string): string => `${id}.${sign(id)}`;

const parseSigned = (signedId: string | undefined): string | undefined => {
  if (!signedId) {
    return undefined;
  }
  const [id, signature] = signedId.split('.');
  if (!id || !signature) {
    return undefined;
  }
  const expected = sign(id);
  if (signature.length !== expected.length) {
    return undefined;
  }
  const valid = timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  return valid ? id : undefined;
};

export const readSessionId = (req: NextRequest): string | undefined => {
  const cookie = req.cookies.get(COOKIE_NAME)?.value;
  return parseSigned(cookie);
};

export const decodeSessionCookieValue = (value: string | undefined): string | undefined =>
  parseSigned(value);

export const readSessionIdFromHeader = (cookieHeader: string | null | undefined): string | undefined => {
  if (!cookieHeader) {
    return undefined;
  }
  const cookies = cookieHeader.split(';').map((part) => part.trim());
  for (const cookie of cookies) {
    if (cookie.startsWith(`${COOKIE_NAME}=`)) {
      const value = cookie.substring(COOKIE_NAME.length + 1);
      return parseSigned(value);
    }
  }
  return undefined;
};

export const commitSession = (res: NextResponse, id: string): void => {
  res.cookies.set({
    name: COOKIE_NAME,
    value: serialize(id),
    httpOnly: true,
    sameSite: 'lax',
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
};

export const clearSession = (res: NextResponse): void => {
  res.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: true,
    path: '/',
    maxAge: 0
  });
};

export const getCookieStore = () => cookies();

export { COOKIE_NAME };
