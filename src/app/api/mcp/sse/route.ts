import { NextRequest, NextResponse } from 'next/server';
import { createMcpServer } from '@/lib/mcp/server';

const server = createMcpServer();

const getHandlers = async () => {
  const module = await import('mcp-handler/next');
  return module.createMcpHandler({ server });
};

export async function GET(req: NextRequest): Promise<Response> {
  if (process.env.MCP_ALLOW_SSE !== 'true') {
    return NextResponse.json({ error: 'SSE transport disabled' }, { status: 404 });
  }
  try {
    const { handleSse } = await getHandlers();
    return await handleSse(req);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown MCP error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
