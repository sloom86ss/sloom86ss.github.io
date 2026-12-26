import { DurableObject } from "cloudflare:workers";

const DAILY_PROVIDER_BUDGET = 60;
const ORIGIN = "https://sloom86ss.github.io";
const API_BASE = "https://v3.football.api-sports.io";
const CACHE_SECONDS = 60;
const MAX_PAST_DAYS = 2;
const MAX_FUTURE_DAYS = 7;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store",
      "vary": "Origin",
      "x-content-type-options": "nosniff",
      ...extraHeaders
    }
  });
}

function validDate(value) {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value || "")) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function muscatDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Muscat", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = type => parts.find(item => item.type === type)?.value;
  return part("year") + "-" + part("month") + "-" + part("day");
}

function withinFixtureWindow(value) {
  const target = Date.parse(value + "T00:00:00Z");
  const today = Date.parse(muscatDate() + "T00:00:00Z");
  const deltaDays = (target - today) / 86400000;
  return deltaDays >= -MAX_PAST_DAYS && deltaDays <= MAX_FUTURE_DAYS;
}


function safeScorebatPlayerUrl(value) {
  try {
    const u = new URL(value || "");
    return u.protocol === "https:" && u.hostname === "www.scorebat.com" && /^\\/embed\\/v\\/[^/]+\\/?$/.test(u.pathname) ? u.href : "";
  } catch { return ""; }
}
function safeScorebatThumbnail(value) {
  try {
    const u = new URL(value || "");
    return u.protocol === "https:" && ["www.scorebat.com", "scorebat.com", "d37kf7rs4g1hyv.cloudfront.net"].includes(u.hostname) ? u.href : "";
  } catch { return ""; }
}

const NEWS_CACHE_SECONDS = 600;
const NEWS_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const AJEL_FEEDS = { ar: "https://ajel.sa/rss.xml", en: "https://english.ajel.sa/rss.xml" };
function decodeXml(value) {
  return String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function xmlTag(block, names) {
  for (const name of names) {
    const re = new RegExp("<" + name + "(?:\\s+[^>]*)?>([\\s\\S]*?)</" + name + "\\s*>", "i");
    const match = block.match(re);
    if (match) return decodeXml(match[1]).trim();
  }
  return "";
}
function cleanNewsText(value) {
  return decodeXml(value).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 360);
}
function safeHttps(value) {
  try { const u = new URL(value); return u.protocol === "https:" ? u.href : ""; } catch { return ""; }
}
function newsImage(block) {
  const patterns = [/<(?:media:content|media:thumbnail)[^>]*url=["']([^"']+)["'][^>]*>/i, /<enclosure[^>]*url=["']([^"']+)["'][^>]*>/i, /<img[^>]*src=["']([^"']+)["'][^>]*>/i];
  for (const pattern of patterns) { const m = block.match(pattern); if (m) { const url = safeHttps(m[1]); if (url) return url; } }
  return "";
}
function parseNews(xml, lang) {
  const items = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) || [];
  const now = Date.now();
  const keywords = lang === "en" ? /\b(football|soccer|premier league|champions league|world cup|club|match|coach|transfer|player)\b/i : /(كرة القدم|الدوري|المباراة|مباراة|نادي|المنتخب|مدرب|لاعب|انتقال|كأس العالم|دوري أبطال)/;
  return items.map(block => {
    const title = cleanNewsText(xmlTag(block, ["title"]));
    const link = safeHttps(xmlTag(block, ["link"]));
    const description = cleanNewsText(xmlTag(block, ["description", "content:encoded"]));
    const timestamp = Date.parse(xmlTag(block, ["pubDate", "dc:date"]));
    return { title, description, url: link, image: newsImage(block), published_at: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null, timestamp };
  }).filter(item => item.title && item.url && keywords.test(item.title + " " + item.description) && Number.isFinite(item.timestamp) && now - item.timestamp >= 0 && now - item.timestamp <= NEWS_MAX_AGE_MS)
    .sort((a,b)=>b.timestamp-a.timestamp).slice(0,12).map(({timestamp,...item})=>item);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== ORIGIN) return json({ error: "origin_not_allowed" }, 403);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": ORIGIN,
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
          "vary": "Origin"
        }
      });
    }
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);

    if (url.pathname === "/health") {
      return json({
        service: "sloom365-sport-api",
        status: "ok",
        provider_configured: Boolean(env.API_FOOTBALL_KEY),
        daily_budget_configured: Boolean(env.DAILY_BUDGET)
      });
    }

    if (url.pathname === "/highlights") {
      if (!env.SCOREBAT_API_TOKEN) return json({ error: "scorebat_token_not_configured", source: "ScoreBat" }, 503);
      if (!env.CLIENT_LIMITER) return json({ error: "rate_limiter_not_configured" }, 503);
      const cacheKey = new Request(new URL("/highlights?league=spain-la-liga", url.origin), { method: "GET" });
      const cachedHighlights = await caches.default.match(cacheKey);
      if (cachedHighlights) return new Response(cachedHighlights.body, { status: cachedHighlights.status, headers: cachedHighlights.headers });
      const clientKey = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const clientLimit = await env.CLIENT_LIMITER.limit({ key: "scorebat:" + clientKey });
      if (!clientLimit.success) return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, { "retry-after": "60" });
      const feedUrl = new URL("https://www.scorebat.com/football-api/v1/video/free-feed/");
      feedUrl.searchParams.set("token", env.SCOREBAT_API_TOKEN);
      let upstream;
      try { upstream = await fetch(feedUrl, { headers: { "accept": "application/json" } }); }
      catch { return json({ error: "scorebat_unreachable", source: "ScoreBat" }, 502); }
      if (!upstream.ok) return json({ error: "scorebat_feed_error", source: "ScoreBat", provider_status: upstream.status }, 502);
      let payload;
      try { payload = await upstream.json(); }
      catch { return json({ error: "invalid_scorebat_json", source: "ScoreBat" }, 502); }
      if (!payload || !Array.isArray(payload.response)) return json({ error: "unexpected_scorebat_payload", source: "ScoreBat" }, 502);
      const laLigaPattern = /(?:\\bSPAIN\\b.*\\b(?:LA LIGA|LALIGA|PRIMERA DIVISION)\\b|\\b(?:LA LIGA|LALIGA|PRIMERA DIVISION)\\b.*\\bSPAIN\\b)/i;
      const matches = payload.response.filter(match => typeof match?.competition === "string" && laLigaPattern.test(match.competition))
        .map(match => ({
          title: String(match.title || [match.homeTeam?.name, match.awayTeam?.name].filter(Boolean).join(" - ")).slice(0, 180),
          competition: String(match.competition || "SPAIN: La Liga").slice(0, 100),
          date: typeof match.date === "string" ? match.date : null,
          thumbnail: safeScorebatThumbnail(match.thumbnail),
          videos: (Array.isArray(match.videos) ? match.videos : []).map(video => ({
            title: String(video?.title || "Highlights").slice(0, 100),
            url: safeScorebatPlayerUrl(video?.url)
          })).filter(video => video.url)
        })).filter(match => match.title && match.videos.length).slice(0, 30);
      const headers = new Headers({ "content-type":"application/json; charset=utf-8", "access-control-allow-origin":ORIGIN, "access-control-allow-methods":"GET, OPTIONS", "access-control-allow-headers":"content-type", "cache-control":"public, max-age=21600, s-maxage=21600", "vary":"Origin", "x-content-type-options":"nosniff" });
      const response = new Response(JSON.stringify({ source:"ScoreBat", competition:"Spain: La Liga", feed:"free-feed", freshness:"selected_archive_at_least_7_days_old", items:matches }), { status:200, headers });
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
      return response;
    }

    if (url.pathname === "/news") {
      const lang = url.searchParams.get("lang") === "en" ? "en" : "ar";
      const key = new Request(new URL("/news?lang=" + lang, url.origin), { method: "GET" });
      const cachedNews = await caches.default.match(key);
      if (cachedNews) return new Response(cachedNews.body, { status: cachedNews.status, headers: cachedNews.headers });
      let feedResponse;
      try {
        feedResponse = await fetch(AJEL_FEEDS[lang], { headers: { "accept": "application/rss+xml, application/xml, text/xml" }, cf: { cacheTtl: NEWS_CACHE_SECONDS, cacheEverything: true } });
      } catch { return json({ error: "news_feed_unreachable", source: "Ajel News" }, 502); }
      if (!feedResponse.ok) return json({ error: "news_feed_error", source: "Ajel News" }, 502);
      const xml = await feedResponse.text();
      if (!/<rss|<feed/i.test(xml)) return json({ error: "invalid_news_feed", source: "Ajel News" }, 502);
      const headers = new Headers({ "content-type":"application/json; charset=utf-8", "access-control-allow-origin":ORIGIN, "access-control-allow-methods":"GET, OPTIONS", "access-control-allow-headers":"content-type", "cache-control":"public, max-age=600, s-maxage=600", "vary":"Origin", "x-content-type-options":"nosniff" });
      const response = new Response(JSON.stringify({ source:"Ajel News", attribution:"Ajel News", items:parseNews(xml,lang) }), { status:200, headers });
      ctx.waitUntil(caches.default.put(key,response.clone()));
      return response;
    }

    if (url.pathname === "/match") {
      const fixtureId = (url.searchParams.get("id") || "").trim();
      if (!/^[0-9]{1,12}$/.test(fixtureId)) return json({ error: "invalid_fixture_id" }, 400);
      if (!env.API_FOOTBALL_KEY || !env.PROVIDER_LIMITER || !env.CLIENT_LIMITER || !env.DAILY_BUDGET) {
        return json({ error: "service_not_configured" }, 503);
      }
      const cacheKey = new Request(new URL("/match?id=" + fixtureId, url.origin), { method: "GET" });
      const cached = await caches.default.match(cacheKey);
      if (cached) return new Response(cached.body, { status: cached.status, headers: cached.headers });
      const clientKey = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const clientLimit = await env.CLIENT_LIMITER.limit({ key: clientKey });
      if (!clientLimit.success) return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, { "retry-after": "60" });
      for (let i = 0; i < 3; i++) {
        const providerLimit = await env.PROVIDER_LIMITER.limit({ key: "api-football-match-details" });
        if (!providerLimit.success) return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, { "retry-after": "60" });
      }
      const budget = env.DAILY_BUDGET.get(env.DAILY_BUDGET.idFromName("api-football-global-daily-budget"));
      const reservation = await budget.reserve(muscatDate(), DAILY_PROVIDER_BUDGET, 3);
      if (!reservation.allowed) {
        return json({ error: "daily_provider_budget_exhausted", daily_limit: DAILY_PROVIDER_BUDGET, used: reservation.used, resets_on: reservation.date }, 429, { "retry-after": "3600" });
      }
      const endpoints = ["/fixtures", "/fixtures/events", "/fixtures/lineups"];
      const urls = endpoints.map(path => {
        const u = new URL(API_BASE + path);
        u.searchParams.set("fixture", fixtureId);
        if (path === "/fixtures") u.searchParams.set("timezone", "Asia/Muscat");
        return u;
      });
      let responses;
      try {
        responses = await Promise.all(urls.map(u => fetch(u, { headers: { "x-apisports-key": env.API_FOOTBALL_KEY } })));
      } catch { return json({ error: "provider_unreachable" }, 502); }
      if (responses.some(response => !response.ok)) return json({ error: "provider_error", provider_status: responses.find(response => !response.ok).status }, 502);
      let payloads;
      try { payloads = await Promise.all(responses.map(response => response.json())); }
      catch { return json({ error: "invalid_provider_response" }, 502); }
      if (payloads.some(payload => !payload || !Array.isArray(payload.response))) return json({ error: "unexpected_provider_payload" }, 502);
      if (!payloads[0].response.length) return json({ error: "fixture_not_found" }, 404);
      const result = {
        source: "API-Football",
        fixture: payloads[0].response[0],
        events: payloads[1].response,
        lineups: payloads[2].response
      };
      const headers = new Headers({ "content-type":"application/json; charset=utf-8", "access-control-allow-origin":ORIGIN, "access-control-allow-methods":"GET, OPTIONS", "access-control-allow-headers":"content-type", "cache-control":"public, max-age=30, s-maxage=30", "vary":"Origin", "x-content-type-options":"nosniff" });
      const response = new Response(JSON.stringify(result), { status:200, headers });
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
      return response;
    }

    if (url.pathname === "/players") {
      const search = (url.searchParams.get("search") || "").trim();
      if (search.length < 2 || search.length > 60 || /[<>]/.test(search)) {
        return json({ error: "invalid_player_search", expected: "2-60 characters" }, 400);
      }
      if (!env.API_FOOTBALL_KEY || !env.PROVIDER_LIMITER || !env.CLIENT_LIMITER || !env.DAILY_BUDGET) {
        return json({ error: "service_not_configured" }, 503);
      }
      const cacheKey = new Request(new URL("/players?search=" + encodeURIComponent(search.toLowerCase()), url.origin), { method: "GET" });
      const cached = await caches.default.match(cacheKey);
      if (cached) return new Response(cached.body, { status: cached.status, headers: cached.headers });
      const clientKey = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const [clientLimit, providerLimit] = await Promise.all([
        env.CLIENT_LIMITER.limit({ key: clientKey }),
        env.PROVIDER_LIMITER.limit({ key: "api-football-player-search" })
      ]);
      if (!clientLimit.success || !providerLimit.success) {
        return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, { "retry-after": "60" });
      }
      const budget = env.DAILY_BUDGET.get(env.DAILY_BUDGET.idFromName("api-football-global-daily-budget"));
      const reservation = await budget.reserve(muscatDate(), DAILY_PROVIDER_BUDGET);
      if (!reservation.allowed) {
        return json({ error: "daily_provider_budget_exhausted", daily_limit: DAILY_PROVIDER_BUDGET, used: reservation.used, resets_on: reservation.date }, 429, { "retry-after": "3600" });
      }
      const upstream = new URL(API_BASE + "/players");
      upstream.searchParams.set("search", search);
      upstream.searchParams.set("season", String(new Date().getUTCFullYear()));
      let upstreamResponse;
      try {
        upstreamResponse = await fetch(upstream, { headers: { "x-apisports-key": env.API_FOOTBALL_KEY } });
      } catch { return json({ error: "provider_unreachable" }, 502); }
      if (!upstreamResponse.ok) return json({ error: "provider_error", provider_status: upstreamResponse.status }, 502);
      let payload;
      try { payload = await upstreamResponse.json(); } catch { return json({ error: "invalid_provider_response" }, 502); }
      if (!payload || !Array.isArray(payload.response)) return json({ error: "unexpected_provider_payload" }, 502);
      const players = payload.response.slice(0, 20).map(entry => {
        const p = entry.player || {};
        let photo = "";
        try {
          const u = new URL(p.photo || "");
          if (u.protocol === "https:" && u.hostname === "media.api-sports.io" && /^\/football\/players\/[0-9]+\.png$/.test(u.pathname)) photo = u.href;
        } catch {}
        return { id: Number.isInteger(p.id) ? p.id : null, name: String(p.name || "").slice(0, 100), photo, age: Number.isInteger(p.age) ? p.age : null, nationality: String(p.nationality || "").slice(0, 60), team: String(entry.statistics?.[0]?.team?.name || "").slice(0, 100), position: String(entry.statistics?.[0]?.games?.position || "").slice(0, 40) };
      }).filter(p => p.id && p.name);
      const headers = new Headers({ "content-type":"application/json; charset=utf-8", "access-control-allow-origin":ORIGIN, "access-control-allow-methods":"GET, OPTIONS", "access-control-allow-headers":"content-type", "cache-control":"public, max-age=3600, s-maxage=3600", "vary":"Origin", "x-content-type-options":"nosniff" });
      const response = new Response(JSON.stringify({ source:"API-Football", photo_policy:"verified_provider_photo_only", players }), { status:200, headers });
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
      return response;
    }

    if (url.pathname !== "/fixtures") return json({ error: "not_found" }, 404);
    if (!env.API_FOOTBALL_KEY || !env.PROVIDER_LIMITER || !env.CLIENT_LIMITER || !env.DAILY_BUDGET) {
      return json({ error: "service_not_configured" }, 503);
    }

    const date = url.searchParams.get("date") || "";
    if (!validDate(date)) return json({ error: "invalid_date", expected: "YYYY-MM-DD" }, 400);
    if (!withinFixtureWindow(date)) return json({ error: "date_out_of_range", allowed_past_days: MAX_PAST_DAYS, allowed_future_days: MAX_FUTURE_DAYS }, 400);

    const cacheKey = new Request(
      new URL("/fixtures?date=" + encodeURIComponent(date), url.origin),
      { method: "GET" }
    );
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      return new Response(cached.body, { status: cached.status, headers: cached.headers });
    }

    // Cache hits do not consume provider quota or rate-limit allowance.
    // Cloudflare Rate Limiting bindings are approximate and scoped per location;
    // this is abuse resistance, not a strict account-wide daily quota.
    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown-client";
    const [clientLimit, providerLimit] = await Promise.all([
      env.CLIENT_LIMITER.limit({ key: clientKey }),
      env.PROVIDER_LIMITER.limit({ key: "api-football-fixtures" })
    ]);
    if (!clientLimit.success || !providerLimit.success) {
      return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, { "retry-after": "60" });
    }

    // One Durable Object coordinates a strict daily cap for all provider calls.
    // Reserve before fetching so concurrent requests cannot overspend the budget.
    const budgetId = env.DAILY_BUDGET.idFromName("api-football-global-daily-budget");
    const budget = env.DAILY_BUDGET.get(budgetId);
    const reservation = await budget.reserve(muscatDate(), DAILY_PROVIDER_BUDGET);
    if (!reservation.allowed) {
      return json({ error: "daily_provider_budget_exhausted", daily_limit: DAILY_PROVIDER_BUDGET, used: reservation.used, resets_on: reservation.date }, 429, { "retry-after": "3600" });
    }

    const upstream = new URL(API_BASE + "/fixtures");
    upstream.searchParams.set("date", date);
    upstream.searchParams.set("timezone", "Asia/Muscat");

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(upstream, {
        headers: { "x-apisports-key": env.API_FOOTBALL_KEY },
        cf: { cacheTtl: 0, cacheEverything: false }
      });
    } catch {
      return json({ error: "provider_unreachable" }, 502);
    }
    if (!upstreamResponse.ok) {
      return json({ error: "provider_error", provider_status: upstreamResponse.status }, 502);
    }

    let payload;
    try {
      payload = await upstreamResponse.json();
    } catch {
      return json({ error: "invalid_provider_response" }, 502);
    }
    if (!payload || !Array.isArray(payload.response)) {
      return json({ error: "unexpected_provider_payload" }, 502);
    }

    const headers = new Headers({
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}`,
      "vary": "Origin",
      "x-content-type-options": "nosniff"
    });
    const response = new Response(JSON.stringify(payload), { status: 200, headers });
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    return response;
  }
};

export class DailyBudget extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // SQLite-backed Durable Object: create the counter table synchronously.
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS provider_daily_usage (date TEXT PRIMARY KEY, used INTEGER NOT NULL CHECK (used >= 0))"
    );
  }

  async reserve(date, limit, amount = 1) {
    // A single conditional UPSERT makes single or batched reservations atomic,
    // including when multiple requests arrive concurrently.
    const safeAmount = Number.isInteger(amount) && amount > 0 && amount <= limit ? amount : 1;
    const reserved = this.ctx.storage.sql.exec(
      "INSERT INTO provider_daily_usage (date, used) VALUES (?, ?) " +
      "ON CONFLICT(date) DO UPDATE SET used = used + ? WHERE used <= ? " +
      "RETURNING used",
      date,
      safeAmount,
      safeAmount,
      limit - safeAmount
    ).toArray();

    if (reserved.length > 0) {
      return { allowed: true, used: reserved[0].used, date };
    }

    const current = this.ctx.storage.sql.exec(
      "SELECT used FROM provider_daily_usage WHERE date = ?",
      date
    ).one().used;
    return { allowed: false, used: current, date };
  }
}
