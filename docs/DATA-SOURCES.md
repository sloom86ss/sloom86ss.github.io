# SLOOM365SPORT — data integration status

This repository branch is a rebuild foundation, not a live-data release.

## Verified in the connected Cloudflare account

- The existing `sloom365-live` Worker has secrets named `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, and `TELEGRAM_BOT_TOKEN`.
- It does **not** have an `API_FOOTBALL_KEY` or `SCOREBAT_API_TOKEN` secret.
- The other inspected Workers do not expose either sports-provider secret.
- Secret values were not read or printed.
- Do not repurpose the AI/chat Worker as the football data service.

## Source constraints

- API-Football advertises a free tier of 100 requests/day and a 10 requests/minute limit. This is suitable only for a carefully cached, low-volume pilot; it is not a guarantee of full live coverage at scale.
- ScoreBat's free API access is limited to its free-feed endpoint, which intentionally contains selected older matches. Fresh featured/team/competition feeds require paid credits. The free feed is useful for testing the video player, not as a current-match highlights source.
- Sofascore states that it does not provide its data endpoints for general API use. Its terms restrict scraping and reuse of database content without permission. Do not build an unofficial scraper or present it as an approved data source.

## Safe integration order

1. Obtain/verify the user's existing API-Football key and store it only as a secret on a dedicated sports Worker.
2. Implement server-side caching and a strict request budget before connecting the public website.
3. Integrate ScoreBat free-feed only after a token is deliberately provisioned; label it as an archive feed.
4. Do not show invented scores, scorers, assists, lineups, or standings when a provider returns no data.
5. Keep the production Pages deployment unchanged until source connectivity, browser checks, mobile layout, and data accuracy tests pass.

## Current release gate

No provider key is configured in the inspected Cloudflare Workers. Consequently, no live scores, current highlights, or match events are claimed by this branch. PR #99 must remain draft until this gate is resolved and the complete integration is tested.
