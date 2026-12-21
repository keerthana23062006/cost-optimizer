# Architecture

```mermaid
flowchart LR
  User --> Form[React workload form]
  Form -->|manual or description| Browser
  Browser -->|POST /api/extract| Server
  Server -->|OpenAI-compatible request| Provider
  Provider --> Server
  Server --> Browser
  Browser --> Engine[Deterministic cost engine]
  Engine --> Dashboard
  Dashboard -->|POST /api/reports| Server
  Server --> SQLite[(SQLite)]
  Dashboard -->|POST /api/leads| Server
  Server -->|optional email| Resend
  Server -->|public report + OG image| Viewer
```

## Data flow

1. The user enters workload fields or a plain-English description.
2. AI extraction is optional and goes through `/api/extract`.
3. The server validates the response and returns it for review.
4. The client recalculates cost and recommendations using deterministic code.
5. A report is stored privately; the API returns an opaque public ID.
6. Lead details are stored separately and never included in public report JSON.

## Stack rationale

React and TypeScript support typed components and broad browser support. Vite reduces build complexity. Express provides a small API. SQLite gives a zero-service local persistence option. Zod validates external AI and API input.

## Cost and latency bounds

The AI endpoint has a 15-second timeout, 4,000-character input limit, 20 calls per IP per day, a maximum of 10 daily AI calls globally, and reserves $0.50 per call against a $5 daily budget. The reservation is deliberately not refunded when a provider call fails, since a failed response may still incur provider charges. This is a conservative application estimate, not a provider-enforced billing cap; deployment must use a low-cost model and verify its maximum possible per-request cost before claiming a guaranteed $5 cap. Credentials remain server-side. The frontend can always operate manually.

## Scaling to 10,000 reports per day

Move SQLite to hosted Postgres, add pricing/report caching, run the API behind serverless or managed containers, and store abuse counters in Redis. Add queue-based email delivery and signed public report IDs.
