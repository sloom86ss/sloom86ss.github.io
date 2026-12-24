from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class FrontendProviderIsolationTests(unittest.TestCase):
    def test_espn_is_the_only_match_detail_provider(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("site.api.espn.com/apis/site/v2/sports/soccer/", html)
        for retired in ("API-Football", "api-football", "/api/match?event="):
            with self.subTest(retired=retired):
                self.assertNotIn(retired, html)

    def test_refresh_script_has_no_retired_match_providers(self):
        script = (ROOT / "scripts" / "refresh_data.py").read_text(encoding="utf-8").lower()
        for retired in ("api_football", "api-sports", "highlightly", "thesportsdb"):
            with self.subTest(retired=retired):
                self.assertNotIn(retired, script)

    def test_refresh_workflow_has_no_api_football_secret_or_provider(self):
        workflow = (ROOT / ".github" / "workflows" / "refresh-football-data.yml").read_text(encoding="utf-8")
        self.assertIn("ESPN", workflow)
        self.assertNotIn("API_FOOTBALL_KEY", workflow)
        self.assertNotIn("API-Football", workflow)

    def test_scorebat_archive_never_injects_video_links_into_news_ticker(self):
        archive = (ROOT / "assets" / "scorebat-archive.js").read_text(encoding="utf-8")
        self.assertIn("News ticker is reserved for editorial football news", archive)
        self.assertIn("node.remove()", archive)
        self.assertNotIn("track.appendChild", archive)
        self.assertNotIn("track.innerHTML", archive)

    def test_retired_match_proxy_and_registry_are_removed(self):
        self.assertFalse((ROOT / "api" / "match.js").exists())
        registry = (ROOT / "data" / "competitions-registry.json").read_text(encoding="utf-8")
        self.assertNotIn("API-Football", registry)
        self.assertIn('"primary_source": "ESPN"', registry)
        for path in ("ai.html", "stadium.html", "leagues/laliga/index.html", "eye-of-pitch-365/index.html"):
            with self.subTest(path=path):
                self.assertNotIn("API-Football", (ROOT / path).read_text(encoding="utf-8"))

    def test_empty_match_state_explains_the_selected_day_and_espn_source(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        for day in ("live", "soon", "today", "yesterday", "tomorrow"):
            with self.subTest(day=day):
                self.assertIn(f"{day}:", html)
        self.assertIn("لم يعرض ESPN مباريات للأمس", html)
        self.assertIn("لم يعرض ESPN مباريات للغد", html)
        self.assertIn('class="empty sloom-day-empty" role="status"', html)

    def test_approved_match_card_markup_and_styles_are_connected(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "assets" / "sloom-premium-match-cards.css").read_text(encoding="utf-8")
        self.assertIn("m.className='match sloom-match-card'", html)
        self.assertIn("#home #leagues .league .match.sloom-match-card", css)
        self.assertIn('class="sloom-match-competition"', html)
        self.assertIn('class="sloom-match-footer"', html)


if __name__ == "__main__":
    unittest.main()
