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
  const channel = item.channel || {};
  const user = channel.user || item.user || {};
  const slug = channel.slug || user.username || item.slug;
  if (!slug) return null;
  const category = item.categories?.[0]?.name || item.category?.name || 'Other';
  const mature = Boolean(item.is_mature || item.has_mature_content || item.categories?.some((entry) => entry.is_mature));
  return {
    id: 'kick:' + (item.id || slug),
    platform: 'Kick',
    channel: user.username || channel.username || slug,
    title: item.session_title || item.title || '',
    category,
    viewers: Number.isFinite(Number(item.viewer_count ?? item.viewers)) ? Number(item.viewer_count ?? item.viewers) : null,
    language: item.language || item.language_code || 'unknown',
    tags: Array.isArray(item.tags) ? item.tags : [],
    url: 'https://kick.com/' + slug,
    thumbnail: item.thumbnail?.src || item.thumbnail_url || '',
    mature,
    adult: mature || isAdultCategory(category),
    startedAt: item.start_time || item.started_at || null,
  };
}

async function fetchKick() {
  try {
    const collected = new Map();
    let nextUrl = 'https://kick.com/stream/livestreams/en?page=1&per_page=25';
    for (let page = 0; page < 20 && nextUrl; page++) {
      const data = await fetchJson(nextUrl);
      const items = Array.isArray(data.data) ? data.data : [];
      for (const item of items) {
        if (!item.is_live) continue;
        const normalized = normalizeKick(item);
        if (normalized) collected.set(normalized.id, normalized);
      }
      nextUrl = data.next_page_url || '';
    }
    streams.push(...collected.values());
    addSource('Kick', collected.size, collected.size ? 'ok' : 'empty',
      collected.size ? 'Public Kick live directory; no API credentials.' : 'The public directory returned no live streams.');
  } catch (error) {
    addSource('Kick', 0, 'error', error.message);
  }
}

 
async function fetchChaturbate() {
  try {
    const collected = new Map();
    const pageSize = 90;
    for (let page = 0; page < 8; page++) {
      const url = new URL('https://chaturbate.com/api/ts/roomlist/room-list/');
      url.searchParams.set('limit', String(pageSize));
      url.searchParams.set('offset', String(page * pageSize));
      url.searchParams.set('require_fingerprint', 'true');
      const data = await fetchJson(url);
      const rooms = Array.isArray(data.results) ? data.results : (Array.isArray(data.rooms) ? data.rooms : []);
      if (!rooms.length) break;
      for (const room of rooms) {
        const username = room.username || room.room_username;
        if (!username) continue;
        const showType = String(room.current_show || room.show_type || room.room_status || '').toLowerCase();
        if (showType && !['public', 'free_chat', 'free chat'].includes(showType)) continue;
        const tags = Array.isArray(room.tags) ? room.tags.map((tag) => typeof tag === 'string' ? tag : tag.tag).filter(Boolean) : [];
        collected.set(username.toLowerCase(), {
          id: 'chaturbate:' + username.toLowerCase(),
          platform: 'Chaturbate',
          channel: username,
          title: room.room_subject || room.subject || room.room_title || 'Live now',
          category: tags[0] || 'Adult',
          viewers: Number.isFinite(Number(room.num_viewers ?? room.viewers)) ? Number(room.num_viewers ?? room.viewers) : null,
          language: room.spoken_language || room.language || 'unknown',
          tags,
          url: 'https://chaturbate.com/' + username + '/',
          thumbnail: room.image_url || room.img || room.profile_image || '',
          mature: true,
          adult: true,
          startedAt: room.start_time || null,
        });
      }
      if (rooms.length < pageSize || (typeof data.total_count === 'number' && (page + 1) * pageSize >= data.total_count)) break;
    }
    streams.push(...collected.values());
    addSource('Chaturbate', collected.size, collected.size ? 'ok' : 'empty',
      collected.size ? 'Public room directory; public-show rooms only.' : 'No public rooms were returned by the room directory.');
  } catch (error) {
    addSource('Chaturbate', 0, 'error', error.message);
  }
}

async function fetchTrovo() {
  const clientId = process.env.TROVO_CLIENT_ID;
  if (!clientId) {
    addSource('Trovo', 0, 'needs_client_id', 'Set the public TROVO_CLIENT_ID repository variable. No client secret is needed for top-channel discovery.');
    return;
  }
  try {
    const collected = new Map();
    let token = '';
    let cursor = 0;
    for (let page = 0; page < 5; page++) {
      const response = await fetch('https://open-api.trovo.live/openplatform/gettopchannels', {
        method: 'POST',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Client-ID': clientId,
        },
        body: JSON.stringify({ limit: 100, after: true, token, cursor, category_id: '' }),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' from Trovo Open Platform');
      const data = await response.json();
      const items = data.top_channels_lists || [];
      for (const item of items) {
        if (!item.is_live || !item.username) continue;
        const audience = String(item.audi_type || '').toLowerCase();
        const mature = audience.includes('adult') || audience.includes('mature');
        const id = 'trovo:' + (item.channel_id || item.username);
        collected.set(id, {
          id,
          platform: 'Trovo',
          channel: item.nickname || item.username,
          title: item.live_title || '',
          category: item.category_name || 'Live',
          viewers: Number.isFinite(Number(item.current_viewers)) ? Number(item.current_viewers) : null,
          language: item.language_code || 'unknown',
          tags: [],
          url: item.channel_url || 'https://trovo.live/' + item.username,
          thumbnail: item.thumbnail || item.profile_pic || '',
          mature,
          adult: mature,
          startedAt: item.started_at ? new Date(Number(item.started_at) * 1000).toISOString() : null,
        });
      }
      if (!items.length || !data.token || page + 1 >= Number(data.total_page || 1)) break;
      token = data.token;
      cursor = Number(data.cursor || cursor + 1);
    }
    streams.push(...collected.values());
    addSource('Trovo', collected.size, collected.size ? 'ok' : 'empty',
      collected.size ? 'Official public top-channel API; client ID only.' : 'Trovo returned no live channels.');
  } catch (error) {
    addSource('Trovo', 0, 'error', error.message);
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

await Promise.all([fetchKick(), fetchYouTube(), fetchChaturbate(), fetchTrovo()]);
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
    { name: 'Twitch', status: 'requires_official_app', count: 0, message: 'Twitch discovery is not available without an approved official app. Automated scraping is not used.' },
    ...sourceStatus,
  ],
  notice: 'Keyless public discovery is best-effort, sampled and subject to provider page changes. No provider API secrets are required.',
};
await writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
console.log('Wrote ' + unique.length + ' streams from ' + sourceStatus.length + ' providers.');
console.log(JSON.stringify(result.sources, null, 2));
