'use client';

import React from 'react';

type Props = {
  defaultStart: string;
  defaultEnd: string;
  defaultTimeZone: string;
};

const inputStyle: React.CSSProperties = {
  padding: '0.5rem',
  borderRadius: '0.5rem',
  border: '1px solid #cbd5f5'
};

export const TestCreateForm: React.FC<Props> = ({ defaultStart, defaultEnd, defaultTimeZone }) => {
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {
      subject: String(formData.get('subject') ?? ''),
      start: String(formData.get('start') ?? ''),
      end: String(formData.get('end') ?? ''),
      timeZone: String(formData.get('timeZone') ?? '')
    };

    const attendees = String(formData.get('attendees') ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .map((email) => ({ email }));

    if (attendees.length > 0) {
      payload.attendees = attendees;
    }

    const bodyHtml = String(formData.get('bodyHtml') ?? '').trim();
    if (bodyHtml) {
      payload.bodyHtml = bodyHtml;
    }

    if (formData.get('isOnlineMeeting') === 'on') {
      payload.isOnlineMeeting = true;
    }

    const reminder = Number(formData.get('reminder'));
    if (!Number.isNaN(reminder) && reminder >= 0) {
      payload.reminderMinutesBeforeStart = reminder;
    }

    try {
      const response = await fetch('/api/test-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error ?? 'Failed to create event');
      }
      let message = `Created event ${data.event.subject ?? data.event.id}.`;
      if (data.event.webLink) {
        message += `\n${data.event.webLink}`;
      }
      setStatus(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Subject</span>
        <input name="subject" defaultValue="Sample MCP-created meeting" required style={inputStyle} />
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Start (YYYY-MM-DDTHH:MM:SS)</span>
        <input name="start" defaultValue={defaultStart} required style={inputStyle} />
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>End (YYYY-MM-DDTHH:MM:SS)</span>
        <input name="end" defaultValue={defaultEnd} required style={inputStyle} />
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Time zone</span>
        <input name="timeZone" defaultValue={defaultTimeZone} required style={inputStyle} />
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Attendees (comma-separated emails)</span>
        <input name="attendees" placeholder="alex@example.com, kim@example.com" style={inputStyle} />
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Body HTML</span>
        <textarea name="bodyHtml" rows={3} placeholder="&lt;b&gt;Agenda&lt;/b&gt;: Updates" style={inputStyle} />
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <input type="checkbox" name="isOnlineMeeting" /> Enable Teams meeting link
      </label>
      <label style={{ display: 'grid', gap: '0.25rem' }}>
        <span>Reminder minutes before start</span>
        <input name="reminder" type="number" min={0} max={1440} placeholder="15" style={inputStyle} />
      </label>
      <button
        type="submit"
        disabled={loading}
        style={{
          background: loading ? '#94a3b8' : '#16a34a',
          color: '#fff',
          padding: '0.75rem 1.25rem',
          borderRadius: '9999px',
          border: 'none',
          cursor: loading ? 'wait' : 'pointer',
          fontWeight: 600
        }}
      >
        {loading ? 'Creating…' : 'Create event via API'}
      </button>
      {status && (
        <pre
          style={{
            background: '#f1f5f9',
            padding: '0.75rem',
            borderRadius: '0.75rem',
            whiteSpace: 'pre-wrap',
            fontSize: '0.9rem'
          }}
        >
          {status}
        </pre>
      )}
      {error && <p style={{ color: '#dc2626' }}>Error: {error}</p>}
    </form>
  );
};

export default TestCreateForm;
