# SLOOM365SPORT sports API Worker

Dedicated Cloudflare Worker: `sloom365-sport-api`

Public health URL: https://sloom365-sport-api.sloom86ss.workers.dev/health

## Routes
- `GET /health` reports service status and boolean configuration flags only. It never returns secret values and does not call API-Football.
- `GET /fixtures?date=YYYY-MM-DD` proxies API-Football v3 fixtures for one valid date in `Asia/Muscat`.
- `OPTIONS` supports browser preflight requests.

## Required Worker secrets
The following secret names were verified as present on the dedicated Worker:
- `API_FOOTBALL_KEY`
- `SPORT_API_ACCESS_TOKEN`

Never put either value in GitHub, browser JavaScript, chat messages, or public configuration. Secret values are intentionally not read or printed.

## Current protections and remaining release gates
- The proxy exposes only the fixtures-by-date route; it does not accept arbitrary upstream URLs or paths.
- `/fixtures` requires the `X-Sport-Access-Token` header and rejects requests without the matching server-side secret.
- Successful fixture responses are cached for 60 seconds.
- Fixture dates are limited to the previous 2 days through the next 7 days (Muscat calendar).
- Wrangler config defines a per-client limit of 2 cache-miss requests/minute and a provider guard of 6 cache-miss requests/minute per Cloudflare location. Cached responses bypass these provider-call guards.
- Browser CORS is restricted to `https://sloom86ss.github.io`. CORS is not authentication and does not stop direct HTTP clients.
- Rate-limit bindings are approximate and per Cloudflare location; they are not a strict global limit. The separate Durable Object provides the strict 60-call daily provider cap. The static access token is still required, so it must never be embedded in frontend code.
- A SQLite-backed Durable Object named `DailyBudget` reserves at most 60 provider calls per Muscat calendar day across all requests. A single conditional SQLite UPSERT performs each reservation atomically, preventing concurrent requests from overspending the configured cap.
- Reservations are consumed before the upstream request; provider timeouts or errors still count toward the daily cap. This is intentionally conservative to prevent retries from exceeding the quota.
- The Durable Object binding and `v1` SQLite migration are configured in `wrangler.jsonc`; this configuration is not yet deployed. Keep the route closed to public browser integration until deployment and external verification.
- Do not use SofaScore scraping. Add highlights only from a source and feed that explicitly permit the intended use.

## Verification status
- Worker creation and deployment: confirmed through Cloudflare.
- Both secret names: confirmed through Cloudflare metadata.
- `/health` external HTTP response: not yet independently verified from this execution environment.
- No `/fixtures` request has been sent, so no API-Football quota was consumed.
- Per-location rate-limit bindings and a 60-call global daily Durable Object budget are committed in source, but none of these bindings or the migration have been deployed or externally tested.
- Browser integration, mobile QA, and live-data accuracy checks remain outstanding. The strict daily budget is implemented in source but still awaits deployment and external verification.

## Release gate
Keep PR #99 in draft and do not merge or publish until the deployed source and repository source are reconciled, rate limiting and a strict daily budget are implemented, health and fixture tests pass, and the full interface is checked on mobile and desktop.
