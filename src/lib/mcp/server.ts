import { McpServer } from '@modelcontextprotocol/sdk/server';
import { createCalendarEvent, createEventSchema } from '@/lib/graph/createEvent';
import { getAccessTokenFromCookieHeader } from '@/lib/auth/msal';

const inputSchema = {
  type: 'object',
  properties: {
    subject: { type: 'string', description: 'Event subject line' },
    start: {
      type: 'string',
      description: 'Event start time in ISO8601 without timezone suffix (e.g. 2025-10-18T15:00:00)'
    },
    end: {
      type: 'string',
      description: 'Event end time in ISO8601 without timezone suffix'
    },
    timeZone: { type: 'string', description: 'IANA timezone name (e.g. America/Vancouver)' },
    attendees: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email' },
          type: { type: 'string', enum: ['required', 'optional'] }
        },
        required: ['email'],
        additionalProperties: false
      }
    },
    bodyHtml: { type: 'string', description: 'Optional HTML body content' },
    location: { type: 'string', description: 'Optional location display name' },
    isOnlineMeeting: { type: 'boolean' },
    reminderMinutesBeforeStart: {
      type: 'integer',
      minimum: 0,
      maximum: 1440
    }
  },
  required: ['subject', 'start', 'end', 'timeZone'],
  additionalProperties: false
};

export const createMcpServer = () => {
  const server = new McpServer({
    name: 'event-maker',
    version: '0.1.0'
  });

  server.tool(
    'create_event',
    {
      title: 'Outlook: Create calendar event',
      description:
        'Creates a Microsoft 365 calendar event for the authenticated user via Microsoft Graph.',
      inputSchema
    },
    async (args, context) => {
      try {
        const cookieHeader =
          context.request?.headers.get('cookie') ??
          (context.req instanceof Request ? context.req.headers.get('cookie') : undefined);

        const { accessToken } = await getAccessTokenFromCookieHeader(cookieHeader);
        const payload = createEventSchema.parse(args);
        const event = await createCalendarEvent(accessToken, payload);
        const summary = `Created event ${event.subject ?? event.id}`;
        return {
          content: [
            { type: 'text', text: summary },
            { type: 'json', json: { id: event.id, webLink: event.webLink, subject: event.subject } }
          ]
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error while creating event';
        return {
          content: [{ type: 'text', text: `Failed to create event: ${message}` }]
        };
      }
    }
  );

  return server;
};
