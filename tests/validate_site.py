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
assert not re.search(r"\\b(?:3\\s*[-:]\\s*2|2\\s*[-:]\\s*1)\\b", html), "Hard-coded sample score detected"
assert not parser.duplicate_ids, f"Duplicate HTML ids: {sorted(parser.duplicate_ids)}"
assert "API_FOOTBALL_KEY" not in html and "SCOREBAT_API_TOKEN" not in html, "Provider secrets must never be embedded in the public page"
assert "function renderStatus()" in html and "statusText" in html, "Dynamic status translations missing"
assert "leagueEmpty" in html, "Official league-logo empty state missing"
assert not re.search(r'<div class="league">', html), "Do not show placeholder league tiles as official logos"

node = shutil.which("node")
assert node, "Node.js is required in CI to syntax-check browser JavaScript"
with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as js:
    js.write("\\n".join(parser.script_parts))
    js.flush()
    result = subprocess.run([node, "--check", js.name], capture_output=True, text=True)
    assert result.returncode == 0, f"Browser JavaScript syntax error: {result.stderr}"

print("SLOOM365SPORT HTML structure and browser JavaScript checks passed.")
