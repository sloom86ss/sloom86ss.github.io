from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class FrontendProviderIsolationTests(unittest.TestCase):
    def test_match_center_does_not_call_secondary_score_providers(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        for forbidden in (
            "site.api.espn.com",
            "fetchEspnJson",
            "refreshLiveScores",
            "highlightly_matches",
            "highlightlyLive",
        ):
            with self.subTest(forbidden=forbidden):
                self.assertNotIn(forbidden, html)

    def test_refresh_script_has_no_retired_match_providers(self):
        script = (ROOT / "scripts" / "refresh_data.py").read_text(encoding="utf-8").lower()
        for retired in ("espn", "highlightly", "thesportsdb", "openligadb"):
            with self.subTest(retired=retired):
                self.assertNotIn(retired, script)

    def test_news_ticker_excludes_video_summary_headlines(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("!/ملخصات/i.test(n.headline||'')", html)
        self.assertIn("tickerItems", html)

    def test_match_details_use_api_football_proxy_only(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("/api/match?event=", html)
        self.assertIn("API-Football", html)

    def test_approved_match_card_markup_and_styles_are_connected(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "assets/sloom-premium-match-cards.css").read_text(encoding="utf-8")
        self.assertIn("m.className='match sloom-match-card'", html)
        self.assertIn("#home #leagues .league .match.sloom-match-card", css)
        self.assertIn('class="sloom-match-competition"', html)
        self.assertIn('class="sloom-match-footer"', html)


if __name__ == "__main__":
    unittest.main()
