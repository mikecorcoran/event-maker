import { NextRequest, NextResponse } from 'next/server';
import { createCalendarEvent, createEventSchema } from '@/lib/graph/createEvent';
import { getAccessTokenForRequest } from '@/lib/auth/msal';

export async function POST(req: NextRequest): Promise<Response> {
  try {
    const { accessToken } = await getAccessTokenForRequest(req);
    const body = await req.json();
    const input = createEventSchema.parse(body);
    const event = await createCalendarEvent(accessToken, input);
    return NextResponse.json({ success: true, event });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    const status = message.includes('Session') ? 401 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
