# Randomstream

A random live-stream discovery website. The catalogue is collected automatically by GitHub Actions; visitors do not need API keys, accounts or configuration.

## Hosting

- GitHub Pages: https://zmlsaggg.github.io/Randomstream/
- Pages deploy: .github/workflows/pages.yml
- Catalogue refresh: .github/workflows/refresh-streams.yml
- Refresh runs every 20 minutes and can also be started manually.

## No-key discovery

The refresh job uses public, unauthenticated discovery sources:

- **Kick** — public live directory endpoint, no developer app or OAuth credentials.
- **YouTube Live** — public search pages parsed with yt-dlp; no Google API key or account cookies.

No repository secrets are required. The job installs yt-dlp in its temporary GitHub Actions runner, normalizes live results, and commits public/data/streams.json. GitHub Pages redeploys after the catalogue update.

### Important limitations

- Public-page discovery is best-effort, sampled and can break when a provider changes its website. Viewer counts and age labels may be unavailable.
- YouTube results are drawn from a small rotating set of broad search queries, not a complete global index.
- Kick's public directory may be rate-limited or change without notice.
- **Twitch is not scraped.** Its developer terms restrict certain collection and use patterns; we will not bypass access controls or disguise automated traffic. A compliant Twitch integration needs an approved access path.
- **Trovo has been removed** because its live-stream availability is no longer dependable.
- Dedicated adult webcam platforms are not included yet. The current self-declaration screen is not legal age verification.

## Discovery modes

- Random stream
- Small streams (only entries with a known viewer count)
- Category
- Separate **18+ lives** mode

Mature content is kept out of regular discovery. Classification depends on provider metadata and may be incomplete; this is not a substitute for robust age assurance.

## Run locally

Install Node.js and Python 3.12+, then run:

    npm install
    python -m pip install yt-dlp
    npm run dev
    node scripts/refresh-streams.mjs
    npm run build

No API keys or secrets are needed.
