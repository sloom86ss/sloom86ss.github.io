# SLOOM365SPORT — data integration status

This branch is a rebuild foundation, not a live-data release.

## Dedicated sports Worker — verified state

- A separate Cloudflare Worker named `sloom365-sport-api` has been created and deployed.
- Its workers.dev URL is https://sloom365-sport-api.sloom86ss.workers.dev
- The workers.dev subdomain is enabled.
- Cloudflare secret metadata confirms both `API_FOOTBALL_KEY` and `SPORT_API_ACCESS_TOKEN` are configured on this dedicated Worker. Secret values were not read or printed.
- The older `sloom365-live` Worker is separate and must not be repurposed as the sports backend.
- The `/health` route is designed to return configuration booleans only. An external HTTP health response has not yet been independently verified.
- No `/fixtures` call has been made during setup, so the API-Football request quota has not been consumed.

## Source constraints

- API-Football free access has a limited daily request allowance. Treat the quota as a hard budget, not as unlimited live coverage; confirm the account's current plan limits before production use.
- ScoreBat free access is a selected archive feed, not guaranteed current-match highlights. Use only the permitted free feed and label it accurately.
- Do not scrape SofaScore or imply that an unofficial endpoint is an approved data source.

## Safe integration order

1. Keep provider credentials only as Cloudflare Worker secrets.
2. Implement real server-side rate limiting and a strict daily request budget before any public browser integration. A frontend-held static token is not safe.
3. Keep caching and validate dates and provider responses.
4. Integrate ScoreBat's free archive feed only if its current terms and token access permit it.
5. Never show invented scores, scorers, assists, lineups, or standings when a provider returns no data.
6. Keep GitHub Pages production unchanged until source connectivity, endpoint tests, browser checks, mobile layout, and data accuracy pass.

## Current release gate

The dedicated Worker and both secret names are configured, but the service has not yet passed external health verification or live fixture testing. Rate limiting and daily budget controls are not yet implemented, and the public website is not connected. PR #99 must remain draft until all gates pass.
