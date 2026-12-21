# LLM Cost Optimizer

LLM Cost Optimizer helps engineers and founders estimate API spend, compare eligible models, and identify monthly and annual savings. It combines a React workload dashboard with deterministic cost calculations and a server-side AI intake fallback.

The app supports manual workloads, plain-English extraction of multiple workload lines, field-level inferred-value indicators, caching and batch estimates, model routing assumptions, lead capture, and public shareable reports.

The model catalog includes OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq hosted open-weight models.

## Screenshots

Screenshots and the demo video are pending. They must show the workload form, optimization dashboard, public report, and lead capture flow.

## Quick start

```bash
npm install
cp .env.example .env
npm run dev
npm run build
npm test
npm run lint
```

Production is built with `npm run build`, then started with `npm start`. A Render deployment blueprint is provided in the repository root as `render.yaml`; create the service from that blueprint and set the private LLM/Resend secrets in its dashboard. Environment variables are documented in `.env.example`. LLM credentials belong only in server-side variables. Do not commit real credentials.

## Decisions

1. React and TypeScript provide an accessible, typed single-page workflow.
2. Vite provides fast local iteration and a small static production build.
3. AI is used only for intake; pricing and recommendations remain deterministic.
4. SQLite keeps local reporting and lead capture dependency-free; hosted Postgres is the next production step.
5. Public reports expose only model, volume, and savings data.

## Live deployment

Not deployed yet. The local running URL is `http://localhost:4174`. The live URL, screenshots, and demo video must be added after deploying and capturing them.
