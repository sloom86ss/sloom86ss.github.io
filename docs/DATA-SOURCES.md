# SLOOM365SPORT — data integration status

This branch is a rebuild foundation, not a live-data release.

## Dedicated sports Worker — verified state

- A separate Cloudflare Worker named `sloom365-sport-api` has been created and deployed.
- Its workers.dev URL is https://sloom365-sport-api.sloom86ss.workers.dev
- The workers.dev subdomain is enabled.
- Cloudflare secret metadata confirms `API_FOOTBALL_KEY` is configured on this dedicated Worker. An older `SPORT_API_ACCESS_TOKEN` secret may remain but is not used by the planned public fixtures route. Secret values were not read or printed.
- The older `sloom365-live` Worker is separate and must not be repurposed.
- The deployed Worker exposes a `/health` route intended to reveal configuration booleans only. The external HTTP response could not be independently verified from the available inspection environment.
- No `/fixtures` call has been made during setup, so no API-Football fixture request has been intentionally consumed by this workflow.

## Source constraints

- API-Football free access has a limited daily request allowance. Treat the quota as a hard budget, not as unlimited live coverage; confirm the account's current plan limits before production use.
- ScoreBat free access is a selected archive feed, not guaranteed current-match highlights. Use only the permitted free feed and label it accurately.
- Do not scrape SofaScore or imply that an unofficial endpoint is an approved data source.

## Safe integration order

1. Keep provider credentials only as Cloudflare Worker secrets.
2. The GitHub branch contains a hardened Worker source revision with strict ISO date validation, public read-only fixtures access, provider error handling, and response-shape validation. This source revision has not yet been deployed to Cloudflare.
3. The Worker source requires two Cloudflare Rate Limiting bindings before serving fixtures: a per-client cache-miss guard (2/minute) and a provider guard (6/minute) per Cloudflare location. Fixture dates are restricted to the prior 2 days through the next 7 days in Muscat time.
4. The per-location rate-limit counters are approximate and are not a strict global limit. A separate SQLite-backed Durable Object enforces a strict global cap of 60 provider reservations per Muscat calendar day using one atomic conditional UPSERT. The `wrangler.jsonc` bindings and migration are committed but have not yet been deployed. Provider failures after reservation still consume one daily slot, intentionally. The user approved a public, read-only `/fixtures` route for the static site. This makes direct calls possible, so do not expose the route until the global daily cap is deployed and verified. CORS is a browser policy, not authentication.
5. The 60-second fixture cache reduces repeated requests for the same date; cache hits do not reserve from the daily provider budget.
6. Integrate ScoreBat's free archive feed only if its current terms and token access permit it.
7. Never show invented scores, scorers, assists, lineups, or standings when a provider returns no data.
8. Keep GitHub Pages production unchanged until source connectivity, endpoint tests, browser checks, mobile layout, and data accuracy pass.

## Current release gate

PR #99 remains draft. The CI run for commit `0b901be` passed, including the site and Worker syntax/structure validator. Subsequent changes make the Durable Object's daily reservation atomic with a conditional SQLite UPSERT and extend the validator to check that behavior; CI for those newest commits is pending. The deployed Worker has not passed external health verification or live fixture testing. The public read-only fixtures route is implemented in source but not deployed; the 60-call global daily budget and approximate per-location rate guards are configured in source but not deployed, the public website is not connected to live fixtures, and no visual/mobile or match-accuracy QA has passed. Do not merge or deploy until these release gates pass.

## News and editorial sources
- The website includes a direct external link to Kooora's football news page: https://www.kooora.com/news. This is link-out only; the site does not scrape or republish Kooora text or images because its published terms restrict automated scraping and republication without permission.
- The dedicated Worker adds `GET /news?lang=ar|en` for Ajel News RSS. Its published syndication policy allows news aggregation/republishing with clear Ajel attribution and a direct link to the original article. The page labels the source and every card links to the original article.
- The news proxy filters football-related items, excludes items older than 12 hours, caches for 10 minutes, and returns an image only when an HTTPS image is present in the RSS item. A feed item without a permitted image remains text-only.
- News RSS fetching is separate from API-Football and does not spend the football fixtures daily budget. It is not yet deployed or externally verified.

## Real player portrait policy
- The Scorers view now includes a player-name search backed by the server-side API-Football `/players?search=...` endpoint.
- Portraits are displayed only when the provider returns an HTTPS image from `media.api-sports.io/football/players/<player-id>.png`. Missing images are represented by a neutral text placeholder, never a generated face or another player's photo.
- Player searches consume the same shared 60-request daily API budget and rate-limit bindings as fixture requests; successful lookups are cached for one hour.
- This is a verified-source policy, not a guarantee that API-Football has a photo for every player. Full team lineup cards still require a separate lineup integration and QA.
- No live player query has been issued during implementation.

## Match cards, derbies and goal alerts
- Match cards use live-first ordering, then matches starting within 30 minutes, then other fixtures. Selecting a card requests the server-side `/match?id=...` route and opens the event/lineup detail view.
- The detail view displays goal scorers, assists, yellow and red cards, substitutions, starting XIs, and substitutes when the upstream feed supplies them.
- A score increase detected after the initial page load triggers a temporary goal alert. Scorer and assist details are shown only when confirmed by the API-Football event feed.
- Derby hearts currently use an explicit curated rivalry-pair list. Coverage is not claimed to include every derby until the list is reconciled with all competitions actually displayed by the site.
- A detail request reserves three provider calls atomically (fixture, events, lineups) from the same daily budget and uses a 30-second cache. It is not safe to poll match details continuously.

## Main video display and Spanish league highlights
- The main SLOOM365SPORT display is reserved for the already-approved ScoreBat player. The screen is an empty black 16:9 player surface until a highlight is selected; it contains no match details, title, clock, score, or ticker overlay.
- The news ticker is separate immediately below the player.
- The Highlights view is titled "ملخصات الدوري الإسباني" and fetches `/highlights?league=spain-la-liga`. Selecting a highlight loads its complete returned ScoreBat player URL in the main screen. Only HTTPS player URLs on `www.scorebat.com/embed/v/...` are accepted.
- The Worker uses only the official ScoreBat `free-feed/` endpoint and filters competition labels to Spain / La Liga. It requires the server-side Cloudflare secret `SCOREBAT_API_TOKEN`; the token must never appear in browser code or repository files.
- The integration is free-feed only. ScoreBat documents this feed as up to 50 selected matches at least seven days old, not a complete archive. Thus La Liga coverage depends on whether the selected free feed contains a match; recent/current match highlights and guaranteed full coverage are not available from this free endpoint. Paid competition/league/featured feeds are expressly excluded.
- The filtered result is cached for six hours and does not spend API-Football quota.
- Static implementation is not proof of live playback: do not claim ScoreBat is connected until the secret is configured, the Worker is deployed, and the feed/player are externally tested.
