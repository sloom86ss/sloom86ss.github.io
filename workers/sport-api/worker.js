const ORIGIN = "https://sloom86ss.github.io";
const API_BASE = "https://v3.football.api-sports.io";
const CACHE_SECONDS = 60;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type, x-sport-access-token",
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
          "access-control-allow-headers": "content-type, x-sport-access-token",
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
        access_guard_configured: Boolean(env.SPORT_API_ACCESS_TOKEN)
      });
    }

    if (url.pathname !== "/fixtures") return json({ error: "not_found" }, 404);
    if (!env.API_FOOTBALL_KEY || !env.SPORT_API_ACCESS_TOKEN) {
      return json({ error: "service_not_configured" }, 503);
    }

    const suppliedToken = request.headers.get("X-Sport-Access-Token") || "";
    if (suppliedToken !== env.SPORT_API_ACCESS_TOKEN) {
      return json({ error: "unauthorized" }, 401);
    }

    const date = url.searchParams.get("date") || "";
    if (!validDate(date)) return json({ error: "invalid_date", expected: "YYYY-MM-DD" }, 400);

    const cacheKey = new Request(
      new URL("/fixtures?date=" + encodeURIComponent(date), url.origin),
      { method: "GET" }
    );
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      return new Response(cached.body, { status: cached.status, headers: cached.headers });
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
      "access-control-allow-headers": "content-type, x-sport-access-token",
      "cache-control": `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}`,
      "vary": "Origin",
      "x-content-type-options": "nosniff"
    });
    const response = new Response(JSON.stringify(payload), { status: 200, headers });
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    return response;
  }
};
