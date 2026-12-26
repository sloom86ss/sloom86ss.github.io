from html.parser import HTMLParser
from pathlib import Path
import re
import json
import shutil
import subprocess
import tempfile

html = Path("index.html").read_text(encoding="utf-8")


class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.duplicate_ids = set()
        self.lang = None
        self.direction = None
        self.scripts = 0
        self.views = set()
        self.script_parts = []
        self.in_script = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.duplicate_ids.add(attrs["id"])
            self.ids.add(attrs["id"])
        if tag == "html":
            self.lang = attrs.get("lang")
            self.direction = attrs.get("dir")
        if tag == "script":
            self.scripts += 1
            self.in_script = True
        if "data-view" in attrs:
            self.views.add(attrs["data-view"])

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_script = False

    def handle_data(self, data):
        if self.in_script:
            self.script_parts.append(data)


parser = SiteParser()
parser.feed(html)

required_ids = {
    "langBtn", "refreshBtn", "mainPlayer", "newsText",
    "leagues", "dayControls", "sourceStatus", "matchesView",
    "matchCards", "standingsView", "scorersView", "highlightsView", "newsSection", "newsCards", "koooraLink", "playerSearchForm", "playerSearchInput", "playerResults", "matchDetailOverlay", "matchDetailBody", "goalToast", "closeMatchDetail",
}
missing = sorted(required_ids - parser.ids)
assert not missing, f"Missing required interface elements: {missing}"
assert parser.lang == "ar" and parser.direction == "rtl", "Arabic RTL must be the default"
assert parser.scripts >= 1, "Expected application script"
assert {"matches", "standings", "scorers", "highlights"} <= parser.views, "Missing navigation views"
assert "Asia/Muscat" in html, "Oman timezone configuration missing"
assert "sloom365-sport-api.sloom86ss.workers.dev/players" in html, "Player search must call the server-side provider endpoint"
assert "لا توجد صورة موثقة" in html and "player.photo" in html, "Missing player photos must not be replaced with unrelated images"
assert "sloom365-sport-api.sloom86ss.workers.dev/news" in html, "News feed endpoint must be connected"
assert "sloom365-sport-api.sloom86ss.workers.dev/highlights" in html, "All available highlights must use the ScoreBat server endpoint"
assert 'id="mainPlayer" class="screen-player"' in html and "16/9" in html, "Main screen must be a clean responsive 16:9 video player"
assert "display-head" not in html and "screenMessage" not in html and 'id="clock"' not in html, "The main video screen must not contain titles, clock, or match details"
assert "playScoreBat(video.url" in html and "renderHighlights" in html, "Selecting any available league highlight must load the approved player in the main screen"
assert "highlightFilters" not in html and "activeHighlightFilter" not in html, "League highlights must load automatically in one unified feed without separate league sections"
assert "ScoreBat free API token has not been connected" in html, "Missing ScoreBat secret must show a clear setup state"
assert "https://www.kooora.com/news" in html, "Kooora news link must be present"
assert "صحيفة عاجل" in html and "loadNews()" in html, "Licensed news feed UI must be connected"
assert not re.search(r"\b(?:3\s*[-:]\s*2|2\s*[-:]\s*1)\b", html), "Hard-coded sample score detected"
assert not parser.duplicate_ids, f"Duplicate HTML ids: {sorted(parser.duplicate_ids)}"
assert "API_FOOTBALL_KEY" not in html and "SCOREBAT_API_TOKEN" not in html, "Provider secrets must never be embedded in the public page"
assert "function renderStatus()" in html and "statusText" in html, "Dynamic status translations missing"
assert "leagueEmpty" in html, "Official league-logo empty state missing"
assert not re.search(r"\b(?:3\s*[-:]\s*2|2\s*[-:]\s*1)\b", html), "Hard-coded sample score detected"


assert "const SPORT_API='https://sloom365-sport-api.sloom86ss.workers.dev'" in html, "Browser must target the dedicated sports Worker"
assert "fetch(SPORT_API+'/fixtures?date='+date" in html, "Match cards must load real fixtures from the server-side API"
assert "function loadFixtures()" in html and "loadFixtures();setInterval(loadFixtures,60000)" in html, "Fixtures must refresh automatically without placeholder results"
assert "originalDayHandler.forEach" in html and "selectedDay=Number(b.dataset.day)" in html, "Today/yesterday/tomorrow controls must reload the selected Oman-local date"
assert "$('#refreshBtn').addEventListener('click',()=>loadFixtures())" in html, "Refresh button must reload the real fixture endpoint"
assert "fetch(SPORT_API+'/match?id='+encodeURIComponent(id)" in html, "Goal notifications must retrieve verified match events from the Worker"
assert "fetch(NEWS_API+'?lang='+(english?'en':'ar')" in html, "News language toggle must request the matching Arabic or English feed"

node = shutil.which("node")
assert node, "Node.js is required in CI to syntax-check browser JavaScript"
with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as js:
    js.write("\n".join(parser.script_parts))
    js.flush()
    result = subprocess.run([node, "--check", js.name], capture_output=True, text=True)
    assert result.returncode == 0, f"Browser JavaScript syntax error: {result.stderr}"


worker = Path("workers/sport-api/worker.js").read_text(encoding="utf-8")
assert 'env.API_FOOTBALL_KEY' in worker, "Worker must read provider key from a server-side secret"
assert 'env.SPORT_API_ACCESS_TOKEN' not in worker, "Public fixtures route must not depend on a browser-inaccessible token"
assert 'X-Sport-Access-Token' not in worker, "Public fixtures route must not require a secret browser header"
assert 'url.pathname !== "/fixtures"' in worker, "Worker must reject unsupported routes"
assert 'url.pathname === "/news"' in worker and "parseNews(xml,lang)" in worker, "Worker must expose the RSS news proxy"
assert 'url.pathname === "/highlights"' in worker and 'env.SCOREBAT_API_TOKEN' in worker, "ScoreBat feed must be proxied with a server-side token"
assert 'https://www.scorebat.com/football-api/v1/video/free-feed/' in worker, "ScoreBat integration must use the free feed"
assert 'const competitions = [...new Set(matches.map(match => match.competition))]' in worker, "ScoreBat free feed must return all available competitions, not only one league"
assert 'safeScorebatPlayerUrl(video?.url)' in worker and 'www.scorebat.com' in worker, "Only verified ScoreBat player URLs may reach the browser"
assert 'freshness:"selected_archive_at_least_7_days_old"' in worker and 'coverage:"only_competitions_and_matches_returned_by_free_feed"' in worker, "Free ScoreBat archive limitations must be declared"
assert "https://ajel.sa/rss.xml" in worker and "https://english.ajel.sa/rss.xml" in worker, "Arabic and English licensed news feeds must be configured"
assert "NEWS_MAX_AGE_MS = 12 * 60 * 60 * 1000" in worker, "News must exclude items older than 12 hours"
assert "newsImage(block)" in worker and "safeHttps" in worker, "News image URLs must be extracted and restricted to HTTPS"
assert 'url.pathname === "/players"' in worker and 'API_BASE + "/players"' in worker, "Worker must provide real player lookup"
assert "media.api-sports.io" in worker and "photo_policy" in worker, "Player portraits must come only from the official provider image host"
assert "DAILY_PROVIDER_BUDGET" in worker and "PROVIDER_LIMITER.limit" in worker, "Player lookups must share provider quota and rate limits"
assert "verified_provider_photo_only" in worker, "Player response must declare verified-photo-only policy"
assert 'url.pathname === "/match"' in worker, "Worker must provide match detail endpoint"
assert '"/fixtures/events"' in worker and '"/fixtures/lineups"' in worker, "Match details must include events and lineups"
assert 'budget.reserve(muscatDate(), DAILY_PROVIDER_BUDGET, 3)' in worker, "Three match detail upstream requests must be reserved atomically"
assert "safeAmount" in worker and "limit - safeAmount" in worker, "Batched daily quota reservation must be atomic"
assert "DERBY_PAIRS" in html and "derby-hearts" in html, "Known rivalry matches must be marked with hearts"
assert "goalToast" in html and "showGoalToast" in html, "Score changes must support goal popups"
assert "assist?.name" in html and "ev.type==='Card'" in html, "Match details must show goal assists and cards"
assert "openMatchDetails" in html and "data.events" in html and "data.lineups" in html, "Match cards must open event and lineup details"
assert 'Asia/Muscat' in worker, "Worker must request Oman-local fixture times"
assert 'CACHE_SECONDS = 60' in worker, "Fixture response cache must remain enabled"
assert "v3.football.api-sports.io" in worker, "Unexpected upstream provider"
assert "SPORT_API_ACCESS_TOKEN =" not in worker, "Access secret must never be hard-coded"
assert "API_FOOTBALL_KEY =" not in worker, "Provider secret must never be hard-coded"

with tempfile.NamedTemporaryFile("w", suffix=".mjs", encoding="utf-8") as worker_js:
    worker_js.write(worker)
    worker_js.flush()
    worker_result = subprocess.run([node, "--check", worker_js.name], capture_output=True, text=True)
    assert worker_result.returncode == 0, f"Sports Worker JavaScript syntax error: {worker_result.stderr}"


assert 'function validDate(value)' in worker, "Strict fixture date validation is required"
assert '[0-9]{4}-[0-9]{2}-[0-9]{2}' in worker, "Fixture date validation must match numeric ISO dates"
assert 'if (origin && origin !== ORIGIN)' in worker, "Browser origins outside the official site must be rejected"
assert 'unexpected_provider_payload' in worker, "Malformed provider payloads must fail closed"
assert 'provider_unreachable' in worker, "Provider network errors must be handled safely"

assert "CLIENT_LIMITER" in worker and "PROVIDER_LIMITER" in worker, "Server-side rate-limit bindings are required"
assert "DAILY_PROVIDER_BUDGET = 60" in worker and "class DailyBudget" in worker, "A global daily provider budget is required"
assert "api-football-global-daily-budget" in worker, "Daily budget must use one global coordination object"
assert "daily_provider_budget_exhausted" in worker, "Daily provider budget must fail closed"
assert "CREATE TABLE IF NOT EXISTS provider_daily_usage" in worker, "Daily budget SQLite table must be initialized"
assert "ON CONFLICT(date) DO UPDATE SET used = used + ?" in worker and "WHERE used <= ?" in worker, "Daily budget reservation must use an atomic conditional UPSERT"
assert "ctx.storage.sql.exec" in worker, "Daily budget must use SQLite-backed Durable Object storage"
assert "await this.ctx.storage.get" not in worker and "await this.ctx.storage.put" not in worker, "Daily budget must not use a split asynchronous read/write counter"
assert worker.index("budget.reserve") < worker.index("await fetch(upstream"), "Daily budget reservation must happen before provider fetch"
assert "DAILY_BUDGET" in worker, "Durable Object daily budget binding is required"
assert "date_out_of_range" in worker and "withinFixtureWindow" in worker, "Fixture dates must be bounded"
assert worker.index("caches.default.match") < worker.index("PROVIDER_LIMITER.limit"), "Cache hits must not consume provider rate-limit allowance"
assert worker.index("PROVIDER_LIMITER.limit") < worker.index("await fetch(upstream"), "Rate limiting must happen before provider fetch"

config = Path("workers/sport-api/wrangler.jsonc").read_text(encoding="utf-8")
config_data = json.loads(config)
assert config_data["name"] == "sloom365-sport-api", "Worker deployment config targets the wrong Worker"
assert config_data["compatibility_date"] == "2026-12-27", "Unexpected Worker compatibility date"
assert config_data["durable_objects"]["bindings"][0]["class_name"] == "DailyBudget", "Daily budget binding mismatch"
assert config_data["migrations"][0]["new_sqlite_classes"] == ["DailyBudget"], "Daily budget migration mismatch"
assert '"name": "CLIENT_LIMITER"' in config and '"name": "PROVIDER_LIMITER"' in config, "Rate-limit bindings must be configured"
assert '"name": "DAILY_BUDGET", "class_name": "DailyBudget"' in config, "Daily budget Durable Object binding missing"
assert '"new_sqlite_classes": ["DailyBudget"]' in config, "Daily budget SQLite migration missing"
assert '"limit": 2, "period": 60' in config and '"limit": 6, "period": 60' in config, "Expected conservative per-location limits"

print("SLOOM365SPORT site and sports Worker checks passed.")
