# Event Maker MCP

A production-oriented Next.js 14 application that doubles as a Model Context Protocol (MCP) server. It authenticates Microsoft 365 users with OAuth 2.0 + PKCE, stores tokens in Vercel KV (or an in-memory fallback locally), and exposes a single MCP tool that creates Outlook calendar events with Microsoft Graph.

## Features

- **Microsoft Entra ID sign-in** using `@azure/msal-node` with Authorization Code + PKCE.
- **Token persistence** via a pluggable store (Vercel KV in production, in-memory in local dev).
- **MCP server endpoints** (`POST /api/mcp`, optional `GET /api/mcp/sse`) powered by `@modelcontextprotocol/sdk` and Vercel's `mcp-handler` adapter.
- **Graph integration** with a strongly-validated `create_event` tool that posts to `POST /me/events`.
- **Minimal dashboard** to log in, trigger a sample event via REST, and view endpoint details.

## Prerequisites

1. **Azure App Registration** (multi-tenant by default)
   - Redirect URI: `https://<your-domain>/api/auth/callback` (add `http://localhost:3000/api/auth/callback` for local dev).
   - Authentication → enable “Allow public client flows” if you do not supply a client secret.
   - API permissions (delegated): `openid`, `profile`, `offline_access`, `User.Read`, `Calendars.ReadWrite` (grant admin consent if required).
   - Record the **Application (client) ID**, optional **Client secret**, and (optionally) **Directory (tenant) ID** if you want to restrict sign-in to a single tenant.

2. **Environment variables** (add to `.env.local` for development and Vercel dashboard for production):

   ```bash
   AZURE_CLIENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   AZURE_TENANT_ID=common               # optional (defaults to common)
   AZURE_CLIENT_SECRET=super-secret     # optional if public client flows enabled
   AUTH_REDIRECT_URI=https://your-app.vercel.app/api/auth/callback
   SESSION_SECRET=generate-a-long-random-string
   KV_REST_API_URL=https://<vercel-kv-endpoint>   # optional in dev
   KV_REST_API_TOKEN=vercel-kv-token             # optional in dev
   MCP_ALLOW_SSE=true # optional; enable SSE transport when needed
   ```

3. **Local testing helpers**

   ```bash
   export VERCEL_URL=http://localhost:3000
   export AUTH_REDIRECT_URI=http://localhost:3000/api/auth/callback
   npm install
   npm run dev
   ```

   Visit `http://localhost:3000`, sign in with Microsoft, then use the demo form to create a calendar event.

## Project structure

```
src/
  app/
    api/
      auth/
        login/route.ts      # Starts the OAuth flow
        callback/route.ts   # Completes OAuth, stores tokens, rotates session cookie
        logout/route.ts     # Clears session + token store
      mcp/route.ts          # HTTP MCP endpoint (stateless JSON-RPC over HTTP)
      mcp/sse/route.ts      # Optional SSE MCP transport
      test-create/route.ts  # Dev helper to hit the same code path as the MCP tool
    layout.tsx
    page.tsx
  lib/
    auth/                  # MSAL helpers + cookie utilities
    graph/                 # Microsoft Graph helpers
    mcp/                   # MCP server + schema wiring
    store/                 # Token store abstraction (memory + Vercel KV)
```

## MCP usage

After authenticating (so the session cookie is present), you can call the MCP HTTP endpoint directly.

### JSON-RPC request (HTTP)

```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -H "Cookie: sid=<your-session-cookie>" \
  -d '{
    "jsonrpc": "2.0",
    "id": "1",
    "method": "tools/call",
    "params": {
      "name": "create_event",
      "arguments": {
        "subject": "Team Sync",
        "start": "2025-10-18T15:00:00",
        "end": "2025-10-18T16:00:00",
        "timeZone": "America/Vancouver",
        "isOnlineMeeting": true,
        "bodyHtml": "<b>Agenda</b>: Weekly updates"
      }
    }
  }'
```

If SSE support is required by your client, deploy with `MCP_ALLOW_SSE=true` and point the client to `GET /api/mcp/sse`.

### Fetch example (Node/Edge runtime)

```ts
const response = await fetch('https://your-app.vercel.app/api/mcp', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Cookie: `sid=${sessionCookie}`
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 'demo',
    method: 'tools/call',
    params: {
      name: 'create_event',
      arguments: {
        subject: 'Edge-runtime meeting',
        start: '2025-11-01T09:00:00',
        end: '2025-11-01T09:30:00',
        timeZone: 'America/Los_Angeles'
      }
    }
  })
});

const toolResult = await response.json();
console.log(toolResult);
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Create a new Vercel project, selecting the repo.
3. Set the environment variables in Vercel (see above). Use production values for the redirect URI and KV connection.
4. Deploy. Vercel will build the Next.js app in the default serverless runtime.
5. In the Azure portal, add the production callback URL (`https://<your-app>.vercel.app/api/auth/callback`) and grant admin consent if necessary.

## Integrating with an LLM client

For OpenAI Hosted MCP Tools (or any compatible MCP client), configure an HTTP tool with the base URL of your deployment:

- **Server URL**: `https://<your-app>.vercel.app/api/mcp`
- **Optional SSE URL**: `https://<your-app>.vercel.app/api/mcp/sse`
- **Authentication**: Provide the `sid=<value>` cookie obtained after logging in through the web UI (or programmatically via the OAuth flow).

The single tool exposed is named `create_event` with the input schema documented above.

## Troubleshooting

- **`401 Session expired`**: re-run the login flow; refresh tokens are rotated automatically, but if KV entries are removed your session may be invalidated.
- **Graph 403/429 errors**: ensure the account has the `Calendars.ReadWrite` delegated permission and that admin consent is granted. Rate limits from Graph will surface as detailed error messages in the MCP response.
- **SSE disabled**: set `MCP_ALLOW_SSE=true` in the environment to expose `/api/mcp/sse`.
- **Local KV-less dev**: without Vercel KV environment variables the app falls back to an in-memory token store (suitable only for single-instance local development).

## License

MIT
