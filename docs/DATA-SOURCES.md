# SLOOM365SPORT — data integration status

This branch is a rebuild foundation, not a live-data release.

## Dedicated sports Worker — verified state

- A separate Cloudflare Worker named `sloom365-sport-api` has been created and deployed.
- Its workers.dev URL is https://sloom365-sport-api.sloom86ss.workers.dev
- The workers.dev subdomain is enabled.
- Cloudflare secret metadata confirms both `API_FOOTBALL_KEY` and `SPORT_API_ACCESS_TOKEN` are configured on this dedicated Worker. Secret values were not read or printed.
- The older `sloom365-live` Worker is separate and must not be repurposed.
- The deployed Worker exposes a `/health` route intended to reveal configuration booleans only. The external HTTP response could not be independently verified from the available inspection environment.
- No `/fixtures` call has been made during setup, so no API-Football fixture request has been intentionally consumed by this workflow.

## Source constraints

- API-Football free access has a limited daily request allowance. Treat the quota as a hard budget, not as unlimited live coverage; confirm the account's current plan limits before production use.
- ScoreBat free access is a selected archive feed, not guaranteed current-match highlights. Use only the permitted free feed and label it accurately.
- Do not scrape SofaScore or imply that an unofficial endpoint is an approved data source.

## Safe integration order

1. Keep provider credentials only as Cloudflare Worker secrets.
2. The GitHub branch contains a hardened Worker source revision with strict ISO date validation, access-token verification before upstream fetch, provider error handling, and response-shape validation. This source revision has not yet been deployed to Cloudflare.
3. The Worker source now requires two Cloudflare Rate Limiting bindings before serving fixtures: a per-client cache-miss guard (2/minute) and a provider guard (6/minute) per Cloudflare location. Fixture dates are restricted to the prior 2 days through the next 7 days in Muscat time.
4. These rate-limit counters are approximate and per location, not a strict account-wide daily budget. The `wrangler.jsonc` binding configuration is committed but has not yet been deployed. The `/fixtures` route still requires `SPORT_API_ACCESS_TOKEN`; do not embed it in the public site. A public browser integration remains blocked until a safe public-access design and strict daily budget are available.
5. The 60-second fixture cache reduces repeated requests for the same date; cache hits do not reserve from the daily provider budget.
6. Integrate ScoreBat's free archive feed only if its current terms and token access permit it.
7. Never show invented scores, scorers, assists, lineups, or standings when a provider returns no data.
8. Keep GitHub Pages production unchanged until source connectivity, endpoint tests, browser checks, mobile layout, and data accuracy pass.

## Current release gate

PR #99 remains draft. The branch has new Worker authorization/date/payload checks, but the latest CI run on the earlier validator fix passed; the rate-limit additions are newer and await CI. The deployed Worker has not passed external health verification or live fixture testing. A strict 60-call global daily budget and approximate per-location rate guards are configured in source but not deployed, the public website is not connected to live fixtures, and no visual/mobile or match-accuracy QA has passed. Do not merge or deploy until these release gates pass.
