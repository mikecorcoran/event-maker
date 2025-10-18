import { SessionRecord, TokenStore } from './tokenStore';

const baseUrl = process.env.KV_REST_API_URL!;
const token = process.env.KV_REST_API_TOKEN!;

const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json'
};

const buildUrl = (path: string) => `${baseUrl}${path}`;

const getKey = (key: string) => `mcp-session:${key}`;

const kvFetch = async (input: string, init: RequestInit) => {
  const res = await fetch(input, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KV request failed: ${res.status} ${res.statusText} - ${text}`);
  }
  return res;
};

export const kvTokenStore: TokenStore = {
  async get(key) {
    const res = await kvFetch(buildUrl(`/get/${getKey(key)}`), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      },
      cache: 'no-store'
    });
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) {
      return undefined;
    }
    return JSON.parse(data.result) as SessionRecord;
  },
  async set(key, value, ttlSeconds) {
    await kvFetch(buildUrl(`/set/${getKey(key)}`), {
      method: 'POST',
      headers,
      body: JSON.stringify({ value: JSON.stringify(value), expiration: ttlSeconds ?? undefined })
    });
  },
  async delete(key) {
    await kvFetch(buildUrl(`/del/${getKey(key)}`), {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }
};
