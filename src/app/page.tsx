import Link from 'next/link';
import { cookies } from 'next/headers';
import { decodeSessionCookieValue } from '@/lib/auth/session';
import { getTokenStore } from '@/lib/store/tokenStore';
import TestCreateForm from '@/components/TestCreateForm';

export const dynamic = 'force-dynamic';

type SessionState = {
  signedIn: boolean;
  accountName?: string | null;
  email?: string | null;
};

const getSessionState = async (): Promise<SessionState> => {
  try {
    const cookie = cookies().get('sid')?.value;
    const sid = decodeSessionCookieValue(cookie);
    if (!sid) {
      return { signedIn: false };
    }
    const store = getTokenStore();
    const record = await store.get(sid);
    if (!record || !record.accessToken) {
      return { signedIn: false };
    }
    return {
      signedIn: true,
      accountName: record.account?.name ?? record.account?.username ?? null,
      email: record.account?.username ?? null
    };
  } catch (error) {
    console.error('Failed to resolve session state', error);
    return { signedIn: false };
  }
};

const toLocalTimeString = (date: Date) => date.toISOString().slice(0, 19);

export default async function HomePage() {
  const session = await getSessionState();
  const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
  const startDefault = toLocalTimeString(new Date(Date.now() + 60 * 60 * 1000));
  const endDefault = toLocalTimeString(new Date(Date.now() + 2 * 60 * 60 * 1000));

  return (
    <main
      style={{
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        minHeight: '100vh',
        background: '#f4f6fb',
        padding: '2rem'
      }}
    >
      <div
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          background: '#fff',
          borderRadius: '16px',
          padding: '2.5rem',
          boxShadow: '0 12px 45px rgba(15, 23, 42, 0.12)'
        }}
      >
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Event Maker MCP</h1>
        <p style={{ marginBottom: '1.5rem', color: '#475569' }}>
          Authenticate with Microsoft 365 and expose a Model Context Protocol tool that creates Outlook
          calendar events using Microsoft Graph.
        </p>

        {!session.signedIn ? (
          <div style={{ marginBottom: '2rem' }}>
            <a
              href="/api/auth/login"
              style={{
                display: 'inline-block',
                background: '#2563eb',
                color: '#fff',
                padding: '0.75rem 1.5rem',
                borderRadius: '9999px',
                textDecoration: 'none',
                fontWeight: 600
              }}
            >
              Sign in with Microsoft
            </a>
          </div>
        ) : (
          <div style={{ marginBottom: '2rem' }}>
            <p style={{ marginBottom: '0.75rem', color: '#0f172a' }}>
              Signed in as <strong>{session.accountName ?? 'Microsoft account'}</strong>
              {session.email ? ` (${session.email})` : ''}.
            </p>
            <form method="post" action="/api/auth/logout">
              <button
                type="submit"
                style={{
                  background: '#e2e8f0',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.5rem 1rem',
                  cursor: 'pointer'
                }}
              >
                Sign out
              </button>
            </form>
          </div>
        )}

        <section style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.75rem' }}>Manual test</h2>
          {session.signedIn ? (
            <TestCreateForm defaultStart={startDefault} defaultEnd={endDefault} defaultTimeZone={defaultTimeZone} />
          ) : (
            <p style={{ color: '#475569' }}>Sign in to create a sample calendar event.</p>
          )}
        </section>

        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.75rem' }}>MCP endpoint</h2>
          <p style={{ color: '#475569', marginBottom: '0.5rem' }}>
            HTTP endpoint: <code>/api/mcp</code>
          </p>
          <p style={{ color: '#475569' }}>
            SSE endpoint: <code>/api/mcp/sse</code> (enable by setting <code>MCP_ALLOW_SSE=true</code>).
          </p>
          <p style={{ marginTop: '1rem', color: '#94a3b8', fontSize: '0.9rem' }}>
            Use your session cookie when calling the MCP endpoint so the tool can access Microsoft Graph on
            your behalf.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.75rem' }}>Useful links</h2>
          <ul style={{ listStyle: 'disc', marginLeft: '1.5rem', color: '#475569' }}>
            <li>
              <Link
                href="https://learn.microsoft.com/graph/api/user-post-events"
                target="_blank"
                rel="noreferrer"
              >
                Microsoft Graph create event API reference
              </Link>
            </li>
            <li>
              <Link href="https://modelcontextprotocol.io" target="_blank" rel="noreferrer">
                Model Context Protocol documentation
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
