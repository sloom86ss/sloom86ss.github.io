from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class EditorialNewsTickerTests(unittest.TestCase):
    def test_independent_ticker_is_loaded_on_home_page(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('assets/sloom-editorial-ticker.js?v=2', html)

    def test_ticker_reads_published_news_and_never_uses_video_highlights(self):
        script = (ROOT / "assets" / "sloom-editorial-ticker.js").read_text(encoding="utf-8")
        self.assertIn("data.news_sources", script)
        self.assertIn("ticker-story-link", script)
        self.assertIn("ملخصات?", script)
        self.assertIn("12*60*60*1000", script)
        self.assertIn("kooora.com", script)
        self.assertIn("skynewsarabia.com", script)
        self.assertNotIn("scorebat", script.lower())
        self.assertNotIn("weather", script.lower())


    def test_ticker_uses_real_whitespace_and_arabic_unicode_regexes(self):
        script = (ROOT / "assets" / "sloom-editorial-ticker.js").read_text(encoding="utf-8")
        self.assertIn(r"replace(/\s+/g", script)
        self.assertIn(r"/[\u0600-\u06FF]/", script)
        self.assertNotIn(r"/[\\u0600-\\u06FF]/", script)

    def test_scorebat_highlights_require_valid_matching_dates(self):
        script = (ROOT / "assets" / "sloom-scorebat-match-cards.js").read_text(encoding="utf-8")
        self.assertIn("Number.isFinite(target)&&Number.isFinite(d)", script)
        self.assertIn("Math.abs(target-d)<36*60*60*1000", script)
        self.assertIn("Never attach an old or undated highlight", script)


if __name__ == "__main__":
    unittest.main()
