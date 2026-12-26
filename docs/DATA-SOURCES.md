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
3. The current Worker still requires a browser-supplied static access token for `/fixtures`. Do not embed `SPORT_API_ACCESS_TOKEN` in the public site. A public browser integration is blocked until a server-side rate limiter and strict daily request budget are deployed and verified.
4. The 60-second fixture cache reduces repeated requests for the same date, but is not a global daily quota control.
5. Integrate ScoreBat's free archive feed only if its current terms and token access permit it.
6. Never show invented scores, scorers, assists, lineups, or standings when a provider returns no data.
7. Keep GitHub Pages production unchanged until source connectivity, endpoint tests, browser checks, mobile layout, and data accuracy pass.

## Current release gate

PR #99 remains draft. The branch has new Worker authorization/date/payload checks, but the latest commit has no associated CI run yet. The deployed Worker has not passed external health verification or live fixture testing. A global daily budget/rate limiter is not implemented, the public website is not connected to live fixtures, and no visual/mobile or match-accuracy QA has passed. Do not merge or deploy until these release gates pass.
