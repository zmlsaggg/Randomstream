import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT = 'public/data/streams.json';
const streams = [];
const sourceStatus = [];

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
  return response.json();
}

function addSource(name, count, status = 'ok', message = '') {
  sourceStatus.push({ name, status, count, message });
}

async function fetchTwitch() {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    addSource('Twitch', 0, 'not_configured', 'Add TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET repository secrets.');
    return;
  }
  try {
    const token = await fetchJson('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' }),
    });
    let cursor = '';
    const collected = new Map();
    // Helix orders streams by viewer count (highest first). Multiple pages broaden
    // discovery, but cannot provide a mathematically uniform sample of all live channels.
    for (let page = 0; page < 5; page++) {
      const url = new URL('https://api.twitch.tv/helix/streams');
      url.searchParams.set('first', '100');
      if (cursor) url.searchParams.set('after', cursor);
      const data = await fetchJson(url, {
        headers: { 'Client-Id': clientId, Authorization: `Bearer ${token.access_token}` },
      });
      for (const item of data.data ?? []) {
        collected.set(item.id, {
          id: `twitch:${item.id}`,
          platform: 'Twitch',
          channel: item.user_name,
          title: item.title,
          category: item.game_name || 'Other',
          viewers: item.viewer_count ?? 0,
          language: item.language || 'unknown',
          tags: item.tags ?? [],
          url: `https://www.twitch.tv/${item.user_login}`,
          thumbnail: (item.thumbnail_url || '').replace('{width}', '640').replace('{height}', '360'),
          mature: Boolean(item.is_mature),
          adult: false,
          startedAt: item.started_at,
        });
      }
      cursor = data.pagination?.cursor || '';
      if (!cursor || (data.data ?? []).length === 0) break;
    }
    streams.push(...collected.values());
    addSource('Twitch', collected.size);
  } catch (error) {
    addSource('Twitch', 0, 'error', error.message);
  }
}

async function fetchYouTube() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    addSource('YouTube Live', 0, 'not_configured', 'Add YOUTUBE_API_KEY repository secret.');
    return;
  }
  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      eventType: 'live',
      maxResults: '50',
      q: 'live',
      key: apiKey,
    }).toString();
    const data = await fetchJson(url);
    const items = (data.items ?? []).map((item) => ({
      id: `youtube:${item.id.videoId}`,
      platform: 'YouTube Live',
      channel: item.snippet.channelTitle,
      title: item.snippet.title,
      category: 'Live',
      viewers: null,
      language: item.snippet.defaultAudioLanguage || item.snippet.defaultLanguage || 'unknown',
      tags: [],
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || '',
      mature: false,
      adult: false,
      startedAt: item.snippet.publishedAt,
    }));
    streams.push(...items);
    addSource('YouTube Live', items.length);
  } catch (error) {
    addSource('YouTube Live', 0, 'error', error.message);
  }
}

await Promise.all([fetchTwitch(), fetchYouTube()]);
const unique = [...new Map(streams.map((item) => [item.id, item])).values()];
unique.sort(() => Math.random() - 0.5);
await mkdir('public/data', { recursive: true });
let previousUpdatedAt = null;
try {
  const previous = JSON.parse(await readFile(OUT, 'utf8'));
  previousUpdatedAt = previous.updatedAt ?? null;
} catch {}
const result = {
  schemaVersion: 1,
  updatedAt: new Date().toISOString(),
  previousUpdatedAt,
  streams: unique,
  sources: sourceStatus,
  notice: 'This catalogue is a sampled index of streams exposed by configured provider APIs, not a complete list of all live broadcasts.',
};
await writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
console.log(`Wrote ${unique.length} streams from ${sourceStatus.length} providers.`);
console.log(JSON.stringify(sourceStatus, null, 2));
