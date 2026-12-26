const ORIGIN = "https://sloom86ss.github.io";
const API_BASE = "https://v3.football.api-sports.io";

function json(data, status = 200, origin = ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store",
      "vary": "Origin"
    }
  });
}

function validDate(value) {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value || "")) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== ORIGIN) return json({ error: "origin_not_allowed" }, 403, ORIGIN);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ORIGIN,
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400",
        "vary": "Origin"
      }});
    }
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    if (url.pathname === "/health") {
      return json({ service: "sloom365-sport-api", status: "ready", provider_configured: Boolean(env.API_FOOTBALL_KEY) });
    }
    if (url.pathname !== "/fixtures") return json({ error: "not_found" }, 404);
    if (!env.API_FOOTBALL_KEY) return json({ error: "provider_not_configured", message: "Sports data provider is not configured yet." }, 503);

    const date = url.searchParams.get("date") || "";
    if (!validDate(date)) return json({ error: "invalid_date", expected: "YYYY-MM-DD" }, 400);
    const cacheKey = new Request(new URL("/fixtures?date=" + encodeURIComponent(date), url.origin), { method: "GET" });
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) return new Response(cached.body, { status: cached.status, headers: cached.headers });

    const upstream = new URL(API_BASE + "/fixtures");
    upstream.searchParams.set("date", date);
    upstream.searchParams.set("timezone", "Asia/Muscat");
    const response = await fetch(upstream, {
      headers: { "x-apisports-key": env.API_FOOTBALL_KEY },
      cf: { cacheTtl: 0, cacheEverything: false }
    });
    if (!response.ok) return json({ error: "provider_error", provider_status: response.status }, 502);
    const payload = await response.json();
    const result = json(payload);
    const headers = new Headers(result.headers);
    headers.set("cache-control", "public, max-age=60, s-maxage=60");
    const cacheable = new Response(JSON.stringify(payload), { status: 200, headers });
    ctx.waitUntil(cache.put(cacheKey, cacheable.clone()));
    return cacheable;
  }
};
