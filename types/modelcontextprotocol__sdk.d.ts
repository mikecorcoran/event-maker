declare module '@modelcontextprotocol/sdk/server' {
  export interface ToolSchema {
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
  }

  export interface ToolContext {
    request?: Request;
    req?: Request;
  }

  export type ToolResultContent =
    | { type: 'text'; text: string }
    | { type: 'json'; json: unknown };

  export interface ToolResult {
    content: ToolResultContent[];
  }

  export type ToolHandler = (args: unknown, context: ToolContext) => Promise<ToolResult>;

  export class McpServer {
    constructor(details: { name: string; version: string });
    tool(name: string, schema: ToolSchema, handler: ToolHandler): void;
  }
}
