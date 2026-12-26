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
    "langBtn", "refreshBtn", "clock", "screenMessage", "newsText",
    "leagues", "dayControls", "sourceStatus", "matchesView",
    "matchCards", "standingsView", "scorersView", "highlightsView",
}
missing = sorted(required_ids - parser.ids)
assert not missing, f"Missing required interface elements: {missing}"
assert parser.lang == "ar" and parser.direction == "rtl", "Arabic RTL must be the default"
assert parser.scripts >= 1, "Expected application script"
assert {"matches", "standings", "scorers", "highlights"} <= parser.views, "Missing navigation views"
assert "Asia/Muscat" in html, "Oman timezone configuration missing"
assert not re.search(r"\b(?:3\s*[-:]\s*2|2\s*[-:]\s*1)\b", html), "Hard-coded sample score detected"
assert not parser.duplicate_ids, f"Duplicate HTML ids: {sorted(parser.duplicate_ids)}"
assert "API_FOOTBALL_KEY" not in html and "SCOREBAT_API_TOKEN" not in html, "Provider secrets must never be embedded in the public page"
assert "function renderStatus()" in html and "statusText" in html, "Dynamic status translations missing"
assert "leagueEmpty" in html, "Official league-logo empty state missing"
assert not re.search(r"\b(?:3\s*[-:]\s*2|2\s*[-:]\s*1)\b", html), "Hard-coded sample score detected"

node = shutil.which("node")
assert node, "Node.js is required in CI to syntax-check browser JavaScript"
with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as js:
    js.write("\n".join(parser.script_parts))
    js.flush()
    result = subprocess.run([node, "--check", js.name], capture_output=True, text=True)
    assert result.returncode == 0, f"Browser JavaScript syntax error: {result.stderr}"


worker = Path("workers/sport-api/worker.js").read_text(encoding="utf-8")
assert 'env.API_FOOTBALL_KEY' in worker, "Worker must read provider key from a server-side secret"
assert 'env.SPORT_API_ACCESS_TOKEN' in worker, "Fixtures route must require the server-side access secret"
assert 'X-Sport-Access-Token' in worker, "Fixtures route must check the access-token header"
assert 'url.pathname !== "/fixtures"' in worker, "Worker must reject unsupported routes"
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
assert worker.index('suppliedToken !== env.SPORT_API_ACCESS_TOKEN') < worker.index('await fetch(upstream'), "Provider requests must occur only after access-token validation"
assert 'unexpected_provider_payload' in worker, "Malformed provider payloads must fail closed"
assert 'provider_unreachable' in worker, "Provider network errors must be handled safely"

assert "CLIENT_LIMITER" in worker and "PROVIDER_LIMITER" in worker, "Server-side rate-limit bindings are required"
assert "DAILY_PROVIDER_BUDGET = 60" in worker and "class DailyBudget" in worker, "A global daily provider budget is required"
assert "api-football-global-daily-budget" in worker, "Daily budget must use one global coordination object"
assert "daily_provider_budget_exhausted" in worker, "Daily provider budget must fail closed"
assert "CREATE TABLE IF NOT EXISTS provider_daily_usage" in worker, "Daily budget SQLite table must be initialized"
assert "ON CONFLICT(date) DO UPDATE SET used = used + 1 WHERE used < ?" in worker, "Daily budget reservation must use an atomic conditional UPSERT"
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
