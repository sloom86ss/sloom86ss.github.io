import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import refresh_data


def fixture(status="FT", home_score=2, away_score=1):
    return {
        "fixture": {
            "id": 987654,
            "date": "2026-12-19T18:00:00+00:00",
            "status": {"short": status, "long": "Match Finished", "elapsed": 90},
            "venue": {"name": "Test Stadium"},
        },
        "teams": {
            "home": {"id": 1, "name": "Sevilla", "logo": "https://example.com/home.png"},
            "away": {"id": 2, "name": "Real Madrid", "logo": "https://example.com/away.png"},
        },
        "goals": {"home": home_score, "away": away_score},
        "league": {"id": 140},
    }


class ApiFootballOnlyTests(unittest.TestCase):
    def test_final_score_comes_from_api_football(self):
        match = refresh_data.api_football_match(fixture(), "الدوري الإسباني")
        self.assertEqual(match["id"], "api-football-987654")
        self.assertEqual(match["result_source"], "API-Football")
        self.assertEqual(match["home"]["name"], "Sevilla")
        self.assertEqual(match["away"]["name"], "Real Madrid")
        self.assertEqual((match["home"]["score"], match["away"]["score"]), ("2", "1"))
        self.assertIs(match["result_verified"], True)

    def test_non_final_fixture_is_not_marked_as_verified(self):
        match = refresh_data.api_football_match(fixture(status="1H"), "الدوري الإسباني")
        self.assertEqual(match["status"], "in")
        self.assertIsNone(match["result_verified"])
        self.assertEqual(match["result_source"], "API-Football")

    def test_invalid_final_score_is_not_verified(self):
        match = refresh_data.api_football_match(fixture(home_score=None), "الدوري الإسباني")
        self.assertIs(match["result_verified"], False)

    def test_only_explicitly_mapped_competitions_receive_live_data(self):
        self.assertEqual(
            refresh_data.API_FOOTBALL_LEAGUES,
            {
                "soccer/eng.1": 39,
                "soccer/esp.1": 140,
                "soccer/ita.1": 135,
                "soccer/ger.1": 78,
                "soccer/fra.1": 61,
                "soccer/ksa.1": 307,
                "soccer/ksa.kings.cup": 604,
                "soccer/ksa.super_cup": 536,
            },
        )

    def test_unmapped_api_football_competitions_are_not_dropped(self):
        self.assertEqual(refresh_data.api_football_competition_key(536), "soccer/ksa.super_cup")
        self.assertEqual(refresh_data.api_football_competition_key(99999), "soccer/api-99999")
        self.assertIsNone(refresh_data.api_football_competition_key(None))

    def test_provider_outage_marks_cached_league_stale_without_erasing_it(self):
        cached = {
            "matches": [{"id": "api-football-123", "home": {"score": "3"}, "away": {"score": "2"}}],
            "standings": [{"name": "Cached Club", "points": "41"}],
            "score_source": "API-Football",
            "updated_at": "2026-12-23T10:00:00Z",
            "stale": False,
        }
        result = refresh_data.mark_league_stale(cached, "API-Football account suspended")
        self.assertEqual(result["matches"], cached["matches"])
        self.assertEqual(result["standings"], cached["standings"])
        self.assertEqual(result["score_source"], "API-Football")
        self.assertEqual(result["updated_at"], cached["updated_at"])
        self.assertIs(result["stale"], True)
        self.assertIn("suspended", result["live_refresh_error"])

    def test_scorebat_archive_remains_enabled(self):
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        archive = ROOT / "assets" / "scorebat-archive.js"
        self.assertIn("scorebat-archive.js", home)
        self.assertTrue(archive.is_file())


if __name__ == "__main__":
    unittest.main()
