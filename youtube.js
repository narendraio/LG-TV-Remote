// YouTube search for "pick a song on the phone, play it on the TV".
// With an API key (YOUTUBE_API_KEY or config.youtubeApiKey) it uses the official
// YouTube Data API. Without one it reads YouTube's own search results page,
// which needs no setup but can break if YouTube changes that page.

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const VIDEO_ID = /^[\w-]{11}$/;

async function getJSON(url, opts) {
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(8000) });
  const body = await r.text();
  if (!r.ok) {
    let msg = `YouTube returned ${r.status}`;
    try { msg = JSON.parse(body).error?.message || msg; } catch {}
    throw new Error(msg);
  }
  return body;
}

// "PT1H2M3S" -> "1:02:03"
function isoDuration(iso) {
  const m = String(iso || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [h, min, s] = [m[1], m[2], m[3]].map((x) => Number(x || 0));
  if (!h && !min && !s) return null; // live streams report P0D
  return h ? `${h}:${String(min).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${min}:${String(s).padStart(2, '0')}`;
}

async function searchWithKey(q, key, max) {
  const u = new URL('https://www.googleapis.com/youtube/v3/search');
  u.search = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: String(max), q, key }).toString();
  const items = JSON.parse(await getJSON(u)).items || [];
  const ids = items.map((i) => i.id?.videoId).filter(Boolean);
  let durations = {};
  if (ids.length) {
    const v = new URL('https://www.googleapis.com/youtube/v3/videos');
    v.search = new URLSearchParams({ part: 'contentDetails', id: ids.join(','), key }).toString();
    try { durations = Object.fromEntries((JSON.parse(await getJSON(v)).items || []).map((i) => [i.id, isoDuration(i.contentDetails?.duration)])); } catch {}
  }
  const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return items.filter((i) => VIDEO_ID.test(i.id?.videoId || '')).map((i) => ({
    id: i.id.videoId,
    title: decode(i.snippet?.title),
    channel: decode(i.snippet?.channelTitle),
    duration: durations[i.id.videoId] ?? null,
    live: i.snippet?.liveBroadcastContent === 'live',
    thumb: thumb(i.id.videoId),
  }));
}

// Collect every videoRenderer in YouTube's page data, in page order.
function findVideos(node, out, max) {
  if (!node || typeof node !== 'object' || out.length >= max) return;
  if (Array.isArray(node)) { for (const x of node) findVideos(x, out, max); return; }
  const v = node.videoRenderer;
  if (v && VIDEO_ID.test(v.videoId || '')) {
    const text = (t) => t?.simpleText ?? (t?.runs || []).map((r) => r.text).join('');
    const live = (v.badges || []).some((b) => /LIVE/.test(b.metadataBadgeRenderer?.style || '')) || !v.lengthText;
    out.push({ id: v.videoId, title: text(v.title), channel: text(v.ownerText || v.longBylineText), duration: text(v.lengthText) || null, live, thumb: thumb(v.videoId) });
    return;
  }
  for (const k in node) findVideos(node[k], out, max);
}

async function searchWithoutKey(q, max) {
  const u = new URL('https://www.youtube.com/results');
  u.search = new URLSearchParams({ search_query: q, hl: 'en' }).toString();
  const html = await getJSON(u, { headers: { 'user-agent': UA, 'accept-language': 'en', cookie: 'CONSENT=YES+1; SOCS=CAI' } });
  const m = html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s) || html.match(/ytInitialData"\]\s*=\s*(\{.+?\});\s*<\/script>/s);
  if (!m) throw new Error('Could not read YouTube search results (YouTube may have changed its page). Set YOUTUBE_API_KEY to use the official API.');
  const out = [];
  findVideos(JSON.parse(m[1]), out, max);
  return out;
}

export async function searchYouTube(q, { key, max = 20 } = {}) {
  q = String(q || '').trim().slice(0, 150);
  if (!q) throw new Error('Type something to search for');
  if (key) return { source: 'api', results: await searchWithKey(q, key, Math.min(max, 25)) };
  return { source: 'web', results: await searchWithoutKey(q, max) };
}

export const isVideoId = (id) => VIDEO_ID.test(String(id || ''));
