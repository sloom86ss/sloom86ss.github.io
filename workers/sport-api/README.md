# SLOOM365SPORT sports API Worker

Dedicated Cloudflare Worker: `sloom365-sport-api`

Public health URL: https://sloom365-sport-api.sloom86ss.workers.dev/health

## Routes
- `GET /health` reports service status and boolean configuration flags only. It never returns secret values and does not call API-Football.
- `GET /fixtures?date=YYYY-MM-DD` is a public, read-only endpoint that proxies API-Football v3 fixtures for one valid date in `Asia/Muscat`.
- `OPTIONS` supports browser preflight requests.

## Required Worker secret
- `API_FOOTBALL_KEY` — server-side only. Never put its value in GitHub, browser JavaScript, chat messages, or public configuration.

The fixtures route is intentionally public and read-only; it does not require a browser-shipped access token.

## Current protections and remaining release gates
- The proxy exposes only the fixtures-by-date route; it does not accept arbitrary upstream URLs or paths.
- `/fixtures` is public by design so the static GitHub Pages site can call it. It accepts only a date parameter and never accepts arbitrary upstream URLs or write operations.
- Successful fixture responses are cached for 60 seconds.
- Fixture dates are limited to the previous 2 days through the next 7 days (Muscat calendar).
- Wrangler config defines a per-client limit of 2 cache-miss requests/minute and a provider guard of 6 cache-miss requests/minute per Cloudflare location. Cached responses bypass these provider-call guards.
- Browser CORS is restricted to `https://sloom86ss.github.io`. CORS is not authentication and does not stop direct HTTP clients; public access is controlled by request limits and the global daily cap, not by CORS.
- Rate-limit bindings are approximate and per Cloudflare location; they are not a strict global limit. The separate Durable Object provides the strict 60-call daily provider cap. Because the endpoint is public, clients can call it directly; the 60-call global provider cap is the hard upstream-cost/quota guard.
- A SQLite-backed Durable Object named `DailyBudget` reserves at most 60 provider calls per Muscat calendar day across all requests. A single conditional SQLite UPSERT performs each reservation atomically, preventing concurrent requests from overspending the configured cap.
- Reservations are consumed before the upstream request; provider timeouts or errors still count toward the daily cap. This is intentionally conservative to prevent retries from exceeding the quota.
- The Durable Object binding and `v1` SQLite migration are configured in `wrangler.jsonc`; this configuration is not yet deployed. Do not connect the public site until deployment and external verification.
- Do not use SofaScore scraping. Add highlights only from a source and feed that explicitly permit the intended use.

## Verification status
- Worker creation and deployment: confirmed through Cloudflare.
- `API_FOOTBALL_KEY` secret metadata: confirmed through Cloudflare. An old `SPORT_API_ACCESS_TOKEN` secret may remain unused; it is not required by this public endpoint.
- `/health` external HTTP response: not yet independently verified from this execution environment.
- No `/fixtures` request has been sent, so no API-Football quota was consumed.
- Per-location rate-limit bindings and a 60-call global daily Durable Object budget are committed in source, but none of these bindings or the migration have been deployed or externally tested. Public exposure must wait until the global cap is deployed.
- Browser integration, mobile QA, and live-data accuracy checks remain outstanding. The strict daily budget is implemented in source but still awaits deployment and external verification.

## Release gate
Keep PR #99 in draft and do not merge or publish until the deployed source and repository source are reconciled, rate limiting and a strict daily budget are implemented, health and fixture tests pass, and the full interface is checked on mobile and desktop.

## News integration
- `GET /news?lang=ar|en` proxies Ajel News' published RSS feeds, filters football-related headlines, and returns headline, short description, source link, publication time, and an image URL only when the RSS item provides one.
- News results older than 12 hours are excluded. Responses are cached for 10 minutes. The route does not consume API-Football's daily fixture budget.
- Attribution is shown as Ajel News with a direct link to each original article. Ajel's published syndication policy permits republishing subject to clear attribution and a direct backlink; review the current policy before any commercial use.
- Kooora is linked as an external news destination only. Its terms prohibit scraping, copying, framing, and republication without prior written consent; SLOOM365SPORT does not fetch or mirror Kooora articles or images.
- Images are conditional: the UI displays a photo only if the licensed RSS item actually supplies an HTTPS image. It does not manufacture or hotlink Kooora images.

## Verified player portraits
- `GET /players?search=<player-name>` searches API-Football from the Worker; the API key stays server-side.
- The route uses the same shared 60-call daily Durable Object budget and per-client/provider rate limits as fixtures, and caches successful search results for one hour.
- Only HTTPS portrait URLs on the exact `media.api-sports.io/football/players/<numeric-id>.png` path are returned. Missing portraits stay empty; the page shows a clear no-photo placeholder rather than a generated or unrelated face.
- The Scorers section currently provides player-name search. This is not a promise that every player in every league has a portrait in the upstream catalogue. Full match-lineup portrait display requires the fixture/lineup UI integration and a verified lineup response.
- No live player search was run while preparing this change; API quota was not intentionally consumed.

## Interactive match centre
- `GET /match?id=<fixture-id>` returns the fixture, match events, and both teams' lineups from API-Football.
- A detail request uses three provider endpoints (fixture, events, lineups). It reserves all three calls atomically from the same 60-call daily budget before making any upstream request, and applies the provider rate limiter three times.
- Successful details are cached for 30 seconds. Do not call this route repeatedly for every card; the browser requests it when a user opens a match and when a live score change is detected.
- The match card UI sorts live matches first, then matches starting within 30 minutes, then other scheduled and completed matches. Cards open a detail overlay with goal scorers, assists, yellow/red cards, substitutions, lineups, and substitutes when the provider has published them.
- Goal alerts appear for a score increase observed after the page's initial baseline. The alert stays visible for about 10 seconds and shows the scorer/assist if the provider's event feed contains them.
- Derby labels are based on a curated set of well-known rivalries, not an algorithmic guess based on club location. The list must be reviewed and extended against the actual supported competition list before claiming complete derby coverage.

## ScoreBat player and Spanish league highlights
- The main display is a clean, responsive 16:9 ScoreBat player surface only. It has no clock, match title, score, news ticker, or other text over the video.
- The news ticker is a separate strip immediately below the player.
- The Highlights section requests `GET /highlights?league=spain-la-liga`. Selecting a returned La Liga video loads its complete ScoreBat player URL in the main display. Player URLs are passed through unchanged and accepted only from the HTTPS `www.scorebat.com/embed/v/...` path.
- The Worker uses only ScoreBat's documented `free-feed/` endpoint and filters the returned competition label to Spain / La Liga. It never calls paid `competition/`, `league/`, or `featured-feed/` endpoints.
- Configure the free ScoreBat API token as the Cloudflare Worker secret `SCOREBAT_API_TOKEN`; never put it in GitHub Pages or browser JavaScript. Until this secret is configured, the endpoint returns `scorebat_token_not_configured`.
- ScoreBat documents the Free Feed as up to 50 selected matches at least seven days old, and not a complete archive. The filter therefore shows only La Liga matches actually present in that feed; it cannot guarantee every La Liga fixture or current/recent highlights. Do not substitute paid endpoints.
- The endpoint caches the filtered archive for six hours and does not consume API-Football's daily budget. No ScoreBat live request has been made as part of static validation.
