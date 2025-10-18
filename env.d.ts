/// <reference types="node" />

declare namespace NodeJS {
  interface ProcessEnv {
    AZURE_CLIENT_ID: string;
    AZURE_TENANT_ID?: string;
    AZURE_CLIENT_SECRET?: string;
    AUTH_REDIRECT_URI: string;
    SESSION_SECRET: string;
    KV_REST_API_URL?: string;
    KV_REST_API_TOKEN?: string;
    MCP_ALLOW_SSE?: string;
  }
}
