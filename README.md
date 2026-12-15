# Randomstream

A random live-stream discovery website. GitHub Actions refreshes the catalogue every 20 minutes. Most sources need no credentials.

## Hosting

- GitHub Pages: https://zmlsaggg.github.io/Randomstream/
- Pages deploy: .github/workflows/pages.yml
- Catalogue refresh: .github/workflows/refresh-streams.yml

## Integrated providers

- **Kick** — public live directory, no API credentials.
- **YouTube Live** — public search through yt-dlp, no Google API key.
- **Chaturbate** — public room-list endpoint; public-show rooms are isolated in the 18+ lives section.
- **Trovo** — official Open Platform top-channel endpoint. Requires a public Client ID, but no client secret or OAuth user login.
- **Twitch** — not enabled. Twitch discovery requires a registered official application; automated scraping/data-mining is prohibited by Twitch Terms of Service. No undocumented endpoint or bypass is used.

## Optional Trovo setup

Trovo's official API requires a Client ID even for public top-channel discovery. It is not a secret.

1. Register an application in the [Trovo Developer Portal](https://developer.trovo.live/).
2. In GitHub open **Settings → Secrets and variables → Actions → Variables**.
3. Add repository variable:
   - Name: `TROVO_CLIENT_ID`
   - Value: your Trovo Client ID
4. Run **Actions → Refresh stream catalogue → Run workflow**.

No Trovo Client Secret is used for the public top-channel endpoint.

## Catalogue behavior and limitations

- Refresh runs every 20 minutes and can be started manually.
- Chaturbate entries are marked adult and only public-show rooms are included. Region blocks and platform changes may affect results.
- The Chaturbate public room-list endpoint is undocumented for general third-party use and may change or require additional browser-side checks; failures are reported in the source status rather than silently treated as success.
- Trovo's official top-channel API is popularity ordered and sampled, not a complete list of all live channels.
- YouTube results are drawn from broad public search queries, not a complete global index.
- Twitch is not scraped. Twitch Terms prohibit data-mining, robots and similar extraction from the site; use the official API only with an approved developer application.
- Adult classification depends on provider metadata. The self-declaration prompt is not legal age verification.

## Discovery modes

- Random stream
- Small streams (known viewer count only)
- By category
- **18+ lives** (adult entries separated from regular discovery)

## Run locally

Install Node.js and Python 3.12+, then:

    npm install
    python -m pip install yt-dlp
    npm run dev
    node scripts/refresh-streams.mjs
    npm run build

For Trovo locally, set `TROVO_CLIENT_ID` in the environment. No other secrets are needed.
