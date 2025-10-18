import { NextRequest, NextResponse } from 'next/server';
import { createMcpServer } from '@/lib/mcp/server';

const server = createMcpServer();

const getHandlers = async () => {
  const module = await import('mcp-handler/next');
  return module.createMcpHandler({ server });
};

export async function POST(req: NextRequest): Promise<Response> {
  try {
    const { handleRequest } = await getHandlers();
    return await handleRequest(req);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown MCP error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
