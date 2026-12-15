# Randomstream

A random live-stream discovery website. GitHub Actions refreshes the catalogue every 20 minutes.

## Hosting

- GitHub Pages: https://zmlsaggg.github.io/Randomstream/
- Pages deploy: .github/workflows/pages.yml
- Catalogue refresh: .github/workflows/refresh-streams.yml

## Integrated providers

- **Kick** — public live directory, no credentials.
- **YouTube Live** — public search through yt-dlp, no Google API key.
- **Chaturbate** — official affiliate online-rooms feed; public-show rooms appear in the 18+ lives section.
- **Trovo** — official Open Platform top-channel endpoint; needs a public Client ID, no client secret or OAuth user login.
- **Twitch** — not enabled. Twitch discovery requires an official registered app; automated scraping/data-mining is prohibited by Twitch Terms of Service. No undocumented endpoint or bypass is used.

## Optional provider identifiers

These are public identifiers, not passwords or API secrets. Add them under GitHub **Settings → Secrets and variables → Actions → Variables**:

### Trovo

1. Register an app at the [Trovo Developer Portal](https://developer.trovo.live/).
2. Add repository variable `TROVO_CLIENT_ID` with its Client ID.
3. No Client Secret is used for public top-channel discovery.

### Chaturbate

1. Join the [Chaturbate affiliate program](https://chaturbate.com/affiliates/).
2. Copy your affiliate/white-label ID (WM).
3. Add repository variable `CHATURBATE_WM` with that ID.
4. The catalogue uses the official affiliate online-rooms feed across regions. It includes public shows only; private and group shows are not indexed.

After adding either variable, run **Actions → Refresh stream catalogue → Run workflow**.

## Catalogue behavior and limitations

- Refresh runs every 20 minutes and can be started manually.
- Chaturbate requires an affiliate ID; its public affiliate feed can be region-filtered and may omit blocked rooms.
- Trovo's official top-channel API is popularity ordered and sampled, not a complete list of all live channels.
- YouTube results are drawn from broad public search queries, not a complete global index.
- Twitch is not scraped. Twitch Terms prohibit data-mining, robots and similar extraction from the site; a compliant discovery integration needs an official developer app.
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

For Trovo locally, set `TROVO_CLIENT_ID`; for Chaturbate, set `CHATURBATE_WM`. Neither is a secret.
