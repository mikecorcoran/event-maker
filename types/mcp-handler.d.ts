declare module 'mcp-handler/next' {
  import type { McpServer } from '@modelcontextprotocol/sdk/server';
  import type { NextRequest } from 'next/server';

  export interface NextMcpHandlerOptions {
    server: McpServer;
  }

  export interface NextMcpHandlers {
    handleRequest(req: NextRequest): Promise<Response>;
    handleSse(req: NextRequest): Promise<Response>;
  }

  export function createMcpHandler(options: NextMcpHandlerOptions): NextMcpHandlers;
}
