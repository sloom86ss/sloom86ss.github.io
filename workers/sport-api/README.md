# SLOOM365SPORT sports API Worker

This is an isolated Worker source skeleton. It is not deployed and is not connected to the public website.

## Routes
- `GET /health` reports whether the provider secret is configured.
- `GET /fixtures?date=YYYY-MM-DD` proxies API-Football v3 fixtures for that date in `Asia/Muscat`.
- `OPTIONS` supports browser preflight requests.

## Required secret
Configure `API_FOOTBALL_KEY` as a Cloudflare Worker secret on a dedicated Worker named `sloom365-sport-api`. Never put the key in GitHub, browser JavaScript, chat messages, or public configuration.

## Safety and quota notes
- The proxy only exposes the fixtures-by-date route; it does not accept arbitrary upstream URLs or paths.
- Successful fixture responses are cached for 60 seconds to reduce provider requests.
- The browser origin is restricted to `https://sloom86ss.github.io`; this is a CORS boundary, not authentication or abuse protection.
- Add Cloudflare rate limiting or another server-side request budget before public deployment. Caching alone does not guarantee the provider's daily quota.
- Do not use SofaScore scraping. Add highlights only from a source and feed that explicitly permit the intended use.

## Release gate
Do not deploy or connect this Worker until the secret is deliberately configured, quota controls are added, endpoint tests pass, and live-data accuracy is checked. The current site remains a static shell until then.
