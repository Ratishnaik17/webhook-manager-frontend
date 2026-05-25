import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { WebhookEvent } from '../api/client';

const WS_URL = import.meta.env.VITE_WS_URL ?? 'http://localhost:3000';

export function useEventSocket(token: string | null) {
  const [liveEvents, setLiveEvents] = useState<WebhookEvent[]>([]);

  useEffect(() => {
    if (!token) return;

    let socket: Socket;

    socket = io(`${WS_URL}/events`, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('webhook-event', (event: WebhookEvent) => {
      setLiveEvents((prev) => [event, ...prev].slice(0, 50));
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return { liveEvents, clearLive: () => setLiveEvents([]) };
}
