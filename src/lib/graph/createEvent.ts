import { z } from 'zod';

const attendeeSchema = z.object({
  email: z.string().email(),
  type: z.enum(['required', 'optional']).optional()
});

export const createEventSchema = z
  .object({
    subject: z.string().min(1),
    start: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$/),
    end: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$/),
    timeZone: z.string().min(1),
    attendees: z.array(attendeeSchema).optional(),
    bodyHtml: z.string().max(10000).optional(),
    location: z.string().max(200).optional(),
    isOnlineMeeting: z.boolean().optional(),
    reminderMinutesBeforeStart: z.number().int().min(0).max(1440).optional()
  })
  .refine((value) => {
    const start = new Date(`${value.start}Z`);
    const end = new Date(`${value.end}Z`);
    if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf())) {
      return false;
    }
    const durationMs = end.getTime() - start.getTime();
    return durationMs > 0 && durationMs <= 24 * 60 * 60 * 1000;
  }, 'Invalid date range: ensure end is after start and duration is ≤ 24h');

export type CreateEventInput = z.infer<typeof createEventSchema>;

const sanitizeHtml = (html: string): string => {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/on[a-z]+="[^"]*"/gi, '')
    .replace(/on[a-z]+='[^']*'/gi, '');
};

interface GraphEventResponse {
  id: string;
  webLink?: string;
  subject?: string;
}

export interface CreateEventResult {
  id: string;
  webLink?: string;
  subject?: string;
}

export const createCalendarEvent = async (
  accessToken: string,
  input: CreateEventInput
): Promise<CreateEventResult> => {
  const payload: Record<string, unknown> = {
    subject: input.subject,
    start: {
      dateTime: input.start,
      timeZone: input.timeZone
    },
    end: {
      dateTime: input.end,
      timeZone: input.timeZone
    }
  };

  if (input.bodyHtml) {
    payload.body = {
      contentType: 'HTML',
      content: sanitizeHtml(input.bodyHtml)
    };
  }

  if (input.attendees && input.attendees.length > 0) {
    payload.attendees = input.attendees.map((attendee) => ({
      emailAddress: { address: attendee.email },
      type: attendee.type ?? 'required'
    }));
  }

  if (input.location) {
    payload.location = { displayName: input.location };
  }

  if (typeof input.reminderMinutesBeforeStart === 'number') {
    payload.reminderMinutesBeforeStart = input.reminderMinutesBeforeStart;
  }

  if (input.isOnlineMeeting) {
    payload.isOnlineMeeting = true;
    payload.onlineMeetingProvider = 'teamsForBusiness';
  }

  const response = await fetch('https://graph.microsoft.com/v1.0/me/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Microsoft Graph error ${response.status}: ${errorBody}`);
  }

  const data = (await response.json()) as GraphEventResponse;
  return {
    id: data.id,
    webLink: data.webLink,
    subject: data.subject
  };
};
