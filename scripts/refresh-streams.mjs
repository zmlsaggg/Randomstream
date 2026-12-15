import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const OUT = 'public/data/streams.json';
const streams = [];
const sourceStatus = [];
const USER_AGENT = 'Mozilla/5.0 (compatible; Randomstream/1.0; +https://github.com/zmlsaggg/Randomstream)';

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + new URL(url).hostname);
  return response.json();
}

function isAdultCategory(value = '') {
  const normalized = String(value).toLowerCase();
  return normalized.includes('hot tub') || normalized.includes('pool');
}

function addSource(name, count, status = 'ok', message = '') {
  sourceStatus.push({ name, status, count, message });
}

function normalizeKick(item) {
  const channel = item.channel || item.broadcaster_user || item.user || {};
  const slug = channel.slug || channel.username || channel.user_login || item.slug;
  if (!slug) return null;
  const category = item.category?.name || item.category_name || 'Other';
  const mature = Boolean(item.has_mature_content ?? item.is_mature ?? channel.is_mature);
  const id = item.id || item.livestream_id || slug;
  return {
    id: 'kick:' + id, platform: 'Kick',
    channel: channel.username || channel.user_name || slug,
    title: item.title || '', category,
    viewers: Number.isFinite(Number(item.viewer_count)) ? Number(item.viewer_count) : null,
    language: item.language_code || item.language || 'unknown',
    tags: Array.isArray(item.tags) ? item.tags : [],
    url: 'https://kick.com/' + slug,
    thumbnail: item.thumbnail || item.thumbnail_url || '',
    mature, adult: mature || isAdultCategory(category),
    startedAt: item.started_at || null,
  };
}

async function fetchKick() {
  try {
    const url = new URL('https://kick.com/api/v2/livestreams');
    url.searchParams.set('limit', '100');
    url.searchParams.set('sort', 'viewer_count_desc');
    const data = await fetchJson(url);
    const items = Array.isArray(data) ? data : (data.data || data.livestreams || []);
    const normalized = items.map(normalizeKick).filter(Boolean);
    streams.push(...normalized);
    addSource('Kick', normalized.length, normalized.length ? 'ok' : 'empty',
      normalized.length ? 'Public live directory; no API credentials.' : 'The public directory returned no recognizable live streams.');
  } catch (error) {
    addSource('Kick', 0, 'error', error.message);
  }
}

async function fetchYouTube() {
  try {
    const queries = ['live now', 'Just Chatting live', 'gaming live', 'music live', 'IRL live'];
    const results = await Promise.all(queries.map(async (query) => {
      const target = 'ytsearch40:' + query;
      const result = await execFileAsync('python', [
        '-m', 'yt_dlp', '--dump-single-json', '--flat-playlist', '--no-warnings',
        '--ignore-errors', '--skip-download', target,
      ], { maxBuffer: 20 * 1024 * 1024, timeout: 90000 });
      return JSON.parse(result.stdout);
    }));
    const found = new Map();
    for (const result of results) {
      for (const item of result.entries || []) {
        if (!item.id || (item.live_status !== 'is_live' && item.is_live !== true)) continue;
        const id = 'youtube:' + item.id;
        found.set(id, {
          id, platform: 'YouTube Live',
          channel: item.channel || item.uploader || item.channel_id || 'YouTube creator',
          title: item.title || '',
          category: (item.categories || [])[0] || 'Live',
          viewers: Number.isFinite(Number(item.concurrent_view_count)) ? Number(item.concurrent_view_count) : null,
          language: item.language || 'unknown', tags: item.tags || [],
          url: 'https://www.youtube.com/watch?v=' + item.id,
          thumbnail: (item.thumbnails && item.thumbnails.length ? item.thumbnails[item.thumbnails.length - 1].url : '') || ('https://i.ytimg.com/vi/' + item.id + '/hqdefault.jpg'),
          mature: Number(item.age_limit || 0) >= 18,
          adult: Number(item.age_limit || 0) >= 18,
          startedAt: item.release_timestamp ? new Date(item.release_timestamp * 1000).toISOString() : null,
        });
      }
    }
    streams.push(...found.values());
    addSource('YouTube Live', found.size, found.size ? 'ok' : 'empty',
      found.size ? 'Public live search via yt-dlp; no API key.' : 'No live results were returned by public search.');
  } catch (error) {
    addSource('YouTube Live', 0, 'error', error.message);
  }
}

await Promise.all([fetchKick(), fetchYouTube()]);
const unique = [...new Map(streams.map((item) => [item.id, item])).values()];
for (let i = unique.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [unique[i], unique[j]] = [unique[j], unique[i]];
}
await mkdir('public/data', { recursive: true });
let previousUpdatedAt = null;
try {
  const previous = JSON.parse(await readFile(OUT, 'utf8'));
  previousUpdatedAt = previous.updatedAt ?? null;
} catch {}
const result = {
  schemaVersion: 2,
  updatedAt: new Date().toISOString(),
  previousUpdatedAt,
  streams: unique,
  sources: [
    { name: 'Twitch', status: 'not_available', count: 0, message: 'No keyless discovery integration is enabled. Twitch automated scraping is not used.' },
    ...sourceStatus,
    { name: 'Trovo', status: 'retired', count: 0, message: 'Removed from this catalogue; live-stream service availability is no longer dependable.' },
  ],
  notice: 'Keyless public discovery is best-effort, sampled and subject to provider page changes. No provider API secrets are required.',
};
await writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
console.log('Wrote ' + unique.length + ' streams from ' + sourceStatus.length + ' keyless providers.');
console.log(JSON.stringify(result.sources, null, 2));
