from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

html = Path("index.html").read_text(encoding="utf-8")

class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.duplicate_ids = set()
        self.script_parts = []
        self.in_script = False
        self.lang = None
        self.direction = None
        self.scripts = 0
        self.views = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            if a["id"] in self.ids:
                self.duplicate_ids.add(a["id"])
            self.ids.add(a["id"])
        if tag == "html":
            self.lang, self.direction = a.get("lang"), a.get("dir")
        if tag == "script":
            self.scripts += 1
            self.in_script = True
    def handle_endtag(self, tag):
        if tag == "script":
            self.in_script = False
    def handle_data(self, data):
        if self.in_script:
            self.script_parts.append(data)
        if "data-view" in a:
            self.views.add(a["data-view"])

p = SiteParser()
p.feed(html)
required_ids = {
    "langBtn", "refreshBtn", "clock", "screenMessage", "newsText",
    "leagues", "dayControls", "sourceStatus", "matchesView",
    "matchCards", "standingsView", "scorersView", "highlightsView",
}
missing = sorted(required_ids - p.ids)
assert not missing, f"Missing required interface elements: {missing}"
assert p.lang == "ar" and p.direction == "rtl", "Arabic RTL must be the default"
assert p.scripts >= 1, "Expected application script"
assert {"matches", "standings", "scorers", "highlights"} <= p.views, "Missing navigation views"
assert "Asia/Muscat" in html, "Oman timezone configuration missing"
assert not re.search(r"\b(?:3\s*[-:]\s*2|2\s*[-:]\s*1)\b", html), "Hard-coded sample score detected"
print("SLOOM365SPORT static checks passed.")

assert "function renderStatus()" in html, "Dynamic status must follow the selected language"
assert "statusText" in html, "Dynamic status translations missing"
assert "leagueEmpty" in html, "Official league-logo empty state missing"
assert not re.search(r'<div class="league">', html), "Do not show placeholder league tiles as official logos"

assert not p.duplicate_ids, f"Duplicate HTML ids: {sorted(p.duplicate_ids)}"
assert "API_FOOTBALL_KEY" not in html and "SCOREBAT_API_TOKEN" not in html, "Provider secrets must never be embedded in the public page"
assert "https://" not in html or "http-equiv" not in html, "Review external references before release"
node = shutil.which("node")
assert node, "Node.js is required in CI to syntax-check the browser JavaScript"
with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as js:
    js.write("\\n".join(p.script_parts))
    js.flush()
    result = subprocess.run([node, "--check", js.name], capture_output=True, text=True)
    assert result.returncode == 0, f"Browser JavaScript syntax error: {result.stderr}"
print("SLOOM365SPORT HTML structure and browser JavaScript checks passed.")
