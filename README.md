# Randomstream

A random live-stream discovery website: the feeling of a random YouTube video button, but for live broadcasts.

## Current status

The first UI prototype is in place. It includes discovery modes, category/viewer filters, a recently-seen exclusion list, and an isolated 18+ entry confirmation.

**The stream list is demo data. No live platform APIs are connected yet.** The current 18+ confirmation is a prototype and is not legal age verification.

## Planned architecture

- Frontend: Vite + React.
- Provider adapters: one adapter per platform, normalized to a shared stream model.
- Backend aggregator: fetches live streams from permitted official APIs/public catalogues, handles rate limits and caching, and selects candidates fairly.
- Discovery: random stream, small streams, category, and a separate adult-only mode.
- Safety: adult results and previews stay isolated behind an appropriate age-assurance flow; platform terms, regional law, and provider restrictions must be respected.

## Run locally

```bash
npm install
npm run dev
```

## Provider integration principles

Do not put provider client secrets in browser code. Keep credentials server-side. Do not claim global coverage where a provider API does not expose it, and do not bypass authentication, access controls, or platform restrictions.
