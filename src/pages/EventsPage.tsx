import { useEffect, useState } from 'react';
import { api, type WebhookEvent, type WebhookEventDetail } from '../api/client';

export default function EventsPage() {
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [selected, setSelected] = useState<WebhookEventDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listEvents()
      .then(setEvents)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, []);

  async function openDetail(id: string) {
    try {
      const detail = await api.getEvent(id);
      setSelected(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load event');
    }
  }

  return (
    <>
      <h1>Webhook events</h1>
      {error && <p className="error">{error}</p>}
      <div className="grid-2">
        <div className="card">
          <h2>History</h2>
          {events.length === 0 && <p>No events yet.</p>}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {events.map((ev) => (
              <li
                key={ev.id}
                style={{
                  borderBottom: '1px solid #e2e8f0',
                  padding: '0.5rem 0',
                  cursor: 'pointer',
                }}
                onClick={() => openDetail(ev.id)}
              >
                <strong>{ev.eventType ?? 'unknown'}</strong> — {ev.status}
                <br />
                <small>{new Date(ev.receivedAt).toLocaleString()}</small>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2>Event details</h2>
          {!selected && <p>Select an event to view details.</p>}
          {selected && (
            <>
              <p>
                <strong>Status:</strong> {selected.status}
              </p>
              <p>
                <strong>Type:</strong> {selected.eventType ?? '—'}
              </p>
              <pre
                style={{
                  background: '#f8fafc',
                  padding: '1rem',
                  borderRadius: 8,
                  overflow: 'auto',
                }}
              >
                {JSON.stringify(selected.payload, null, 2)}
              </pre>
              {selected.deliveries && selected.deliveries.length > 0 && (
                <>
                  <h3>Delivery attempts</h3>
                  <ul>
                    {selected.deliveries.map((d) => (
                      <li key={d.id}>
                        Attempt {d.attempt}: {d.status}
                        {d.responseStatus != null && ` (HTTP ${d.responseStatus})`}
                        {d.errorMessage && ` — ${d.errorMessage}`}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
