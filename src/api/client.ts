const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      'Cannot reach API. Start the backend: cd backend && npm run start:dev',
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    const raw = data.message;
    const message = Array.isArray(raw)
      ? raw.join(', ')
      : raw ?? res.statusText;
    throw new Error(String(message));
  }
  return data as T;
}

export const api = {
  signup: (email: string, password: string) =>
    request<{ accessToken: string; user: { id: string; email: string } }>(
      '/auth/signup',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    ),
  login: (email: string, password: string) =>
    request<{ accessToken: string; user: { id: string; email: string } }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    ),
  subscribe: (body: {
    sourceUrl: string;
    callbackUrl: string;
    secret?: string;
    eventTypes?: string[];
  }) =>
    request('/webhooks/subscribe', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listWebhooks: () => request<WebhookSubscription[]>('/webhooks'),
  cancelWebhook: (id: string) =>
    request(`/webhooks/${id}`, { method: 'DELETE' }),
  listEvents: (subscriptionId?: string) =>
    request<WebhookEvent[]>(
      `/events${subscriptionId ? `?subscriptionId=${subscriptionId}` : ''}`,
    ),
  getEvent: (id: string) => request<WebhookEventDetail>(`/events/${id}`),
};

export interface WebhookSubscription {
  id: string;
  sourceUrl: string;
  callbackUrl: string;
  eventTypes: string[] | null;
  active: boolean;
  createdAt: string;
}

export interface WebhookEvent {
  id: string;
  subscriptionId: string;
  eventType: string | null;
  payload: Record<string, unknown>;
  status: string;
  receivedAt: string;
}

export interface WebhookEventDetail extends WebhookEvent {
  deliveries?: {
    id: string;
    attempt: number;
    status: string;
    errorMessage: string | null;
    responseStatus: number | null;
    createdAt: string;
  }[];
}
