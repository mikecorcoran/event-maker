import { randomUUID } from 'crypto';

type AccountInfo = {
  homeAccountId: string;
  name?: string | null;
  username?: string | null;
};

export interface SessionRecord {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  account?: AccountInfo;
  pkceVerifier?: string;
  state?: string;
}

export interface TokenStore {
  get(key: string): Promise<SessionRecord | undefined>;
  set(key: string, value: SessionRecord, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

class InMemoryTokenStore implements TokenStore {
  private readonly store = new Map<string, { value: SessionRecord; expires?: number }>();

  async get(key: string): Promise<SessionRecord | undefined> {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (entry.expires && entry.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  async set(key: string, value: SessionRecord, ttlSeconds?: number): Promise<void> {
    const expires = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.store.set(key, { value, expires });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }
}

let cachedStore: TokenStore | undefined;

export const getTokenStore = (): TokenStore => {
  if (cachedStore) {
    return cachedStore;
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { kvTokenStore } = require('./kvTokenStore') as typeof import('./kvTokenStore');
    cachedStore = kvTokenStore;
  } else {
    cachedStore = new InMemoryTokenStore();
  }
  return cachedStore;
};

export const createSessionId = (): string => randomUUID();
