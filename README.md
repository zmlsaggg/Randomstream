# Randomstream

A random live-stream discovery website: the feeling of a random YouTube video button, but for live broadcasts.

## Hosting

- GitHub Pages project site: https://zmlsaggg.github.io/Randomstream/
- `.github/workflows/pages.yml` builds the Vite app and deploys the `dist/` artifact.
- `.github/workflows/refresh-streams.yml` refreshes the static catalogue every 30 minutes and commits it to `public/data/streams.json`. A successful refresh triggers a Pages redeploy.

In **Settings → Pages**, set the build and deployment source to **GitHub Actions** if it is not already configured.

## API setup

Add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Provider | Required |
|---|---|---|
| `TWITCH_CLIENT_ID` | Twitch Developer Console | Yes, for Twitch |
| `TWITCH_CLIENT_SECRET` | Twitch Developer Console | Yes, for Twitch |
| `KICK_CLIENT_ID` | Kick Developer portal | Yes, for Kick |
| `KICK_CLIENT_SECRET` | Kick Developer portal | Yes, for Kick |
| `YOUTUBE_API_KEY` | Google Cloud Console / YouTube Data API v3 | Yes, for YouTube Live |

Then run **Actions → Refresh stream catalogue → Run workflow** once. The scheduled job runs every 30 minutes afterwards. If a provider's secrets are absent, that provider is skipped and reported in the generated catalogue.

## Current integrations

- **Twitch Helix** — app access token, up to five pages of live streams per refresh.
- **Kick Public API v2** — app access token, cursor pagination, viewer counts, categories, language and mature-content flag.
- **YouTube Data API v3** — live video search. Viewer counts are not currently populated.

The Twitch API sorts streams by viewer count descending. Paging improves coverage but still cannot produce a uniform random sample of every live Twitch channel. YouTube's search API has strict quota limits, so the catalogue is refreshed on a schedule rather than for every visitor.

## Discovery modes

- Random stream
- Small streams (requires provider viewer counts)
- Category
- Separate 18+ mode for streams explicitly marked mature by the provider

Mature streams are excluded from the regular modes. The current age gate is a self-declaration prototype, not legal age verification. Do not treat it as sufficient for launching adult content in jurisdictions that require robust age assurance.

## Adult catalogue policy

Only provider-reported mature streams are currently classified as adult. Dedicated adult platforms are **not connected yet**. They need separate provider integrations, legal/terms review, and a real age-assurance solution before launch. The site does not scrape behind logins, bypass access controls, or expose explicit thumbnails in the regular catalogue.

## Run locally

```bash
npm install
npm run dev
npm run build
```

Provider credentials are read only by the scheduled GitHub Actions workflow. Never put client secrets in frontend code.
