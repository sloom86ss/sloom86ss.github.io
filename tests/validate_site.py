from html.parser import HTMLParser
from pathlib import Path
import re

html = Path("index.html").read_text(encoding="utf-8")

class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.lang = None
        self.direction = None
        self.scripts = 0
        self.views = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "html":
            self.lang, self.direction = a.get("lang"), a.get("dir")
        if tag == "script":
            self.scripts += 1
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
