# Webhook Manager — Frontend

React dashboard for the **Spenza Webhook Code Test**: sign up, manage webhook subscriptions, view event history, and watch a **real-time** log of processed webhooks.

## Tech stack

| Layer | Choice |
|--------|--------|
| UI | React 19 |
| Build | Vite 6 |
| Routing | React Router 7 |
| Auth | JWT in `localStorage` |
| Real-time | `socket.io-client` → backend `/events` |

## Prerequisites

- **Node.js** 20+
- **Backend API** running at http://localhost:3000 (see [webhook-manager-backend](https://github.com))

## Environment setup

```bash
cp .env.example .env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3000` | REST API base URL |
| `VITE_WS_URL` | `http://localhost:3000` | Socket.io server URL |

For Vite dev proxy instead of direct API:

```env
VITE_API_URL=/api
```

(`vite.config.ts` proxies `/api` → `http://localhost:3000`)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173

Production build:

```bash
npm run build
npm run preview
```

## Features

| Screen | Purpose |
|--------|---------|
| **Sign up / Log in** | JWT auth against backend |
| **Dashboard** | Subscribe (source + callback URL, filters, secret), list/cancel subscriptions, **live event log** |
| **Events** | Historical events and delivery attempt details |

After subscribing, the dashboard shows the incoming endpoint:

`POST {API_URL}/webhooks/incoming/{subscriptionId}`

## Architecture

```mermaid
flowchart LR
  subgraph browser [Browser]
    PAGES[Pages: Login, Dashboard, Events]
    CTX[AuthContext]
    API[api/client.ts]
    SOCK[useEventSocket]
  end

  subgraph backend [Backend :3000]
    REST[REST + JWT]
    WS[Socket.io /events]
  end

  PAGES --> CTX
  PAGES --> API
  PAGES --> SOCK
  API -->|fetch + Bearer| REST
  SOCK -->|auth.token| WS
```

### Client design

- **`api/client.ts`**: Single `request()` helper — attaches JWT, parses validation errors, surfaces “backend not running” clearly.
- **`AuthContext`**: Persists `token` + `user` in `localStorage`; guards private routes.
- **`useEventSocket`**: Subscribes to `webhook-event` emissions for the live log panel (last 50 events).
- **No global state library**: Assignment scope fits React context + local state.

## Design decisions

- **Vite over CRA**: Faster dev server and simpler config for reviewers.
- **Direct API URL in `.env`**: Works without proxy; proxy documented for CORS-free alternative.
- **Live log on dashboard**: Meets “real-time log” requirement without a separate monitoring tool.
- **Incoming URL displayed per subscription**: Reduces confusion between callback URL (outbound) and ingest URL (inbound).

## Related repository

Backend API: **[webhook-manager-backend](https://github.com/Ratishnaik17/webhook-manager-backend)** (update if your GitHub username differs).

## Testing with simulator

1. Subscribe in the UI and copy subscription ID + secret.
2. From backend/simulator repo: `node simulate.js <id> <secret>`
3. Watch the live log and Events page update.

## License

UNLICENSED — submission project.
