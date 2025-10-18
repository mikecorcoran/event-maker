import {
  AuthorizationCodeRequest,
  ConfidentialClientApplication,
  Configuration,
  PublicClientApplication,
  RefreshTokenRequest
} from '@azure/msal-node';
import { randomBytes, createHash } from 'crypto';
import { NextRequest } from 'next/server';
import { getTokenStore, SessionRecord } from '../store/tokenStore';
import { readSessionId, readSessionIdFromHeader } from './session';

const SCOPES = ['openid', 'profile', 'offline_access', 'User.Read', 'Calendars.ReadWrite'];

const authority = `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID ?? 'common'}`;

const baseConfig: Configuration = {
  auth: {
    clientId: process.env.AZURE_CLIENT_ID!,
    authority,
    clientSecret: process.env.AZURE_CLIENT_SECRET,
    knownAuthorities: undefined
  },
  system: {
    loggerOptions: {
      loggerCallback() {
        // no-op to avoid noisy logs
      },
      piiLoggingEnabled: false
    }
  }
};

type Client = ConfidentialClientApplication | PublicClientApplication;

let clientInstance: Client | undefined;

const getClient = (): Client => {
  if (clientInstance) {
    return clientInstance;
  }
  if (process.env.AZURE_CLIENT_SECRET) {
    clientInstance = new ConfidentialClientApplication(baseConfig);
  } else {
    const { clientSecret, ...publicConfig } = baseConfig;
    clientInstance = new PublicClientApplication(publicConfig);
  }
  return clientInstance;
};

export const createPkcePair = () => {
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge }; // challenge already base64url encoded
};

export const buildAuthUrl = async (state: string, codeChallenge: string): Promise<string> => {
  const client = getClient();
  return client.getAuthCodeUrl({
    scopes: SCOPES,
    state,
    redirectUri: process.env.AUTH_REDIRECT_URI,
    codeChallenge,
    codeChallengeMethod: 'S256'
  });
};

export const exchangeCodeForTokens = async (
  code: string,
  codeVerifier: string
): Promise<SessionRecord> => {
  const client = getClient();
  const request: AuthorizationCodeRequest = {
    scopes: SCOPES,
    code,
    redirectUri: process.env.AUTH_REDIRECT_URI,
    codeVerifier
  };
  const response = await client.acquireTokenByCode(request);
  if (!response) {
    throw new Error('Failed to exchange authorization code');
  }
  const expiresAt = Date.now() + (response.expiresIn ?? 0) * 1000;
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken ?? undefined,
    expiresAt,
    account: response.account
      ? {
          homeAccountId: response.account.homeAccountId,
          name: response.account.name,
          username: response.account.username
        }
      : undefined
  };
};

const refreshTokens = async (refreshToken: string): Promise<SessionRecord> => {
  const client = getClient();
  const request: RefreshTokenRequest = {
    refreshToken,
    scopes: SCOPES
  };
  const response = await client.acquireTokenByRefreshToken(request);
  if (!response) {
    throw new Error('Failed to refresh token');
  }
  const expiresAt = Date.now() + (response.expiresIn ?? 0) * 1000;
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken ?? refreshToken,
    expiresAt,
    account: response.account
      ? {
          homeAccountId: response.account.homeAccountId,
          name: response.account.name,
          username: response.account.username
        }
      : undefined
  };
};

export const requireSessionId = (req: NextRequest): string => {
  const sid = readSessionId(req);
  if (!sid) {
    throw new Error('Missing or invalid session cookie');
  }
  return sid;
};

export const getAccessTokenForRequest = async (req: NextRequest): Promise<SessionRecord> => {
  const sid = requireSessionId(req);
  const store = getTokenStore();
  const record = await store.get(sid);
  if (!record || !record.accessToken || !record.expiresAt) {
    throw new Error('Session not found or missing token');
  }
  if (record.expiresAt - Date.now() < 60 * 1000) {
    if (!record.refreshToken) {
      throw new Error('Session expired');
    }
    const refreshed = await refreshTokens(record.refreshToken);
    await store.set(sid, { ...record, ...refreshed });
    return { ...record, ...refreshed };
  }
  return record;
};

export const revokeSession = async (sid: string): Promise<void> => {
  const store = getTokenStore();
  await store.delete(sid);
};

export const getAccessTokenFromCookieHeader = async (
  cookieHeader: string | null | undefined
): Promise<SessionRecord> => {
  const sid = readSessionIdFromHeader(cookieHeader);
  if (!sid) {
    throw new Error('Missing or invalid session cookie');
  }
  const store = getTokenStore();
  const record = await store.get(sid);
  if (!record) {
    throw new Error('Session not found');
  }
  if (!record.accessToken || !record.expiresAt) {
    throw new Error('Session missing access token');
  }
  if (record.expiresAt - Date.now() < 60 * 1000) {
    if (!record.refreshToken) {
      throw new Error('Session expired');
    }
    const refreshed = await refreshTokens(record.refreshToken);
    await store.set(sid, { ...record, ...refreshed });
    return { ...record, ...refreshed };
  }
  return record;
};
