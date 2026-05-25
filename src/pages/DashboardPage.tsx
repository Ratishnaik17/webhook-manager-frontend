import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, type WebhookSubscription } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useEventSocket } from '../hooks/useEventSocket';

function statusBadge(status: string) {
  const cls =
    status === 'delivered'
      ? 'badge-delivered'
      : status === 'failed'
        ? 'badge-failed'
        : status === 'filtered'
          ? 'badge-filtered'
          : 'badge-processing';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export default function DashboardPage() {
  const { token } = useAuth();
  const { liveEvents, clearLive } = useEventSocket(token);
  const [subscriptions, setSubscriptions] = useState<WebhookSubscription[]>(
    [],
  );
  const [sourceUrl, setSourceUrl] = useState('https://api.example.com/source');
  const [callbackUrl, setCallbackUrl] = useState('https://webhook.site/test');
  const [eventTypes, setEventTypes] = useState('');
  const [secret, setSecret] = useState('');
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.listWebhooks();
      setSubscriptions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNewSecret(null);
    setLoading(true);
    try {
      const types = eventTypes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = (await api.subscribe({
        sourceUrl,
        callbackUrl,
        secret: secret || undefined,
        eventTypes: types.length ? types : undefined,
      })) as WebhookSubscription & { secret?: string };
      if (res.secret) setNewSecret(res.secret);
      setEventTypes('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscribe failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(id: string) {
    if (!confirm('Cancel this subscription?')) return;
    await api.cancelWebhook(id);
    await load();
  }

  const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid-2">
        <div className="card">
          <h2>Subscribe to webhook</h2>
          {error && <p className="error">{error}</p>}
          <form onSubmit={handleSubscribe}>
            <label>Source URL</label>
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              required
            />
            <label>Callback URL (where events are forwarded)</label>
            <input
              value={callbackUrl}
              onChange={(e) => setCallbackUrl(e.target.value)}
              required
            />
            <label>Event types filter (comma-separated, optional)</label>
            <input
              value={eventTypes}
              onChange={(e) => setEventTypes(e.target.value)}
              placeholder="payment.created, user.updated"
            />
            <label>Signing secret (optional — auto-generated if empty)</label>
            <input
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Subscribing…' : 'Subscribe'}
            </button>
          </form>
          {newSecret && (
            <p>
              <strong>Webhook secret (save this):</strong>{' '}
              <code>{newSecret}</code>
            </p>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h2>Live event log</h2>
            <button type="button" className="btn btn-secondary" onClick={clearLive}>
              Clear
            </button>
          </div>
          <div className="log-panel">
            {liveEvents.length === 0 && <p>No live events yet.</p>}
            {liveEvents.map((ev) => (
              <div key={`${ev.id}-${ev.status}`} className="log-entry">
                <div>
                  {statusBadge(ev.status)} {ev.eventType ?? 'unknown'}{' '}
                  <small>{new Date(ev.receivedAt).toLocaleTimeString()}</small>
                </div>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                  {JSON.stringify(ev.payload, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Your subscriptions</h2>
        {subscriptions.length === 0 && <p>No subscriptions yet.</p>}
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {subscriptions.map((sub) => (
            <li
              key={sub.id}
              style={{
                borderBottom: '1px solid #e2e8f0',
                padding: '0.75rem 0',
              }}
            >
              <div>
                <strong>{sub.active ? 'Active' : 'Cancelled'}</strong> —{' '}
                {sub.sourceUrl}
              </div>
              <div>
                <small>Callback: {sub.callbackUrl}</small>
              </div>
              {sub.eventTypes?.length ? (
                <div>
                  <small>Filter: {sub.eventTypes.join(', ')}</small>
                </div>
              ) : null}
              <div>
                <small>
                  Incoming endpoint:{' '}
                  <code>
                    POST {apiBase}/webhooks/incoming/{sub.id}
                  </code>
                </small>
              </div>
              {sub.active && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ marginTop: '0.5rem' }}
                  onClick={() => handleCancel(sub.id)}
                >
                  Cancel subscription
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
