import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import refresh_data


def espn_event(state="post", home_score="2", away_score="1"):
    return {
        "id": "test-event-1",
        "date": "2026-12-24T16:00:00Z",
        "status": {"type": {"state": state, "name": "STATUS_FINAL", "shortDetail": "Final"}},
        "competitions": [{
            "competitors": [
                {"homeAway": "home", "score": home_score, "team": {"id": "10", "displayName": "Sevilla", "shortDisplayName": "SEV", "abbreviation": "SEV", "logos": [{"href": "https://example.com/sevilla.png"}]}},
                {"homeAway": "away", "score": away_score, "team": {"id": "20", "displayName": "Real Madrid", "shortDisplayName": "RMA", "abbreviation": "RMA", "logos": [{"href": "https://example.com/real.png"}]}}
            ]
        }]
    }


class ESPNProviderTests(unittest.TestCase):
    def test_espn_event_maps_home_away_and_score_without_swapping(self):
        match = refresh_data.event_match(espn_event(), "الدوري الإسباني")
        self.assertEqual(match["result_source"], "ESPN")
        self.assertEqual(match["home"]["name"], "Sevilla")
        self.assertEqual(match["away"]["name"], "Real Madrid")
        self.assertEqual((match["home"]["score"], match["away"]["score"]), ("2", "1"))
        self.assertIs(match["result_verified"], False)

    def test_live_event_is_not_marked_final(self):
        match = refresh_data.event_match(espn_event(state="in"), "الدوري الإسباني")
        self.assertEqual(match["status"], "in")
        self.assertEqual(match["result_source"], "ESPN")

    def test_fixture_window_uses_oman_calendar_yesterday_today_tomorrow(self):
        self.assertEqual(len(refresh_data.DATE_KEYS), 3)
        self.assertEqual(refresh_data.DATE_KEYS[1], refresh_data.MUSCAT_TODAY.strftime("%Y%m%d"))

    def test_news_refresh_continues_when_every_espn_league_fails(self):
        key = next(iter(refresh_data.LEAGUES))
        now = refresh_data.NOW.isoformat().replace("+00:00", "Z")
        old_data = {"leagues": {key: {"name": "اختبار", "matches": [{"id": "old", "status": "post"}], "stale": False}}}
        article = {"headline": "خبر كرة القدم اليوم", "description": "خبر رياضي عربي", "link": "https://kooora.com/test", "published": now, "source": "كووورة"}
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "data.json"
            target.write_text(json.dumps(old_data), encoding="utf-8")
            with patch.object(refresh_data, "DATA_FILE", target), \
                 patch.object(refresh_data, "fetch_json", side_effect=RuntimeError("ESPN unavailable")), \
                 patch.object(refresh_data, "parse_rss", return_value=[article]), \
                 patch.object(refresh_data, "is_association_football_news", return_value=True), \
                 patch.object(refresh_data, "extract_news_image", return_value=""), \
                 patch.object(refresh_data.time, "sleep", return_value=None):
                refresh_data.main()
            saved = json.loads(target.read_text(encoding="utf-8"))
        self.assertEqual(saved["news_sources"][0]["headline"], article["headline"])
        self.assertTrue(saved["leagues"][key]["stale"])
        self.assertEqual(saved["leagues"][key]["matches"][0]["id"], "old")
        self.assertEqual(saved["provider"], "ESPN public API + Arabic publisher RSS")


if __name__ == "__main__":
    unittest.main()
