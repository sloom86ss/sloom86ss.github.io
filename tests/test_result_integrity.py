import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import refresh_data


def api_fixture(home_name="Sevilla", away_name="Real Madrid", home_score=2, away_score=1, status="FT"):
    return {
        "fixture": {
            "id": 987654,
            "date": "2026-12-19T18:00:00+00:00",
            "status": {"short": status, "long": "Match Finished", "elapsed": 90},
            "venue": {"name": "Test Stadium"},
        },
        "teams": {
            "home": {"id": 1, "name": home_name, "logo": "https://example.com/home.png"},
            "away": {"id": 2, "name": away_name, "logo": "https://example.com/away.png"},
        },
        "goals": {"home": home_score, "away": away_score},
        "league": {"id": 140},
    }


class ResultIntegrityTests(unittest.TestCase):
    def test_api_football_final_score_is_verified_and_home_away_preserved(self):
        match = refresh_data.api_football_match(api_fixture(), "الدوري الإسباني")
        self.assertEqual(match["home"]["name"], "Sevilla")
        self.assertEqual(match["away"]["name"], "Real Madrid")
        self.assertEqual((match["home"]["score"], match["away"]["score"]), ("2", "1"))
        self.assertIs(match["result_verified"], True)
        self.assertEqual(match["result_verification"], "api_football_confirmed")

    def test_missing_or_negative_final_score_is_not_verified(self):
        for home_score, away_score in ((None, 1), (1, None), (-1, 0)):
            with self.subTest(home_score=home_score, away_score=away_score):
                match = refresh_data.api_football_match(
                    api_fixture(home_score=home_score, away_score=away_score), "الدوري الإسباني"
                )
                self.assertIs(match["result_verified"], False)

    def test_non_final_fixture_is_not_marked_as_verified(self):
        match = refresh_data.api_football_match(api_fixture(status="2H"), "الدوري الإسباني")
        self.assertEqual(match["status"], "in")
        self.assertIsNone(match["result_verified"])

    def test_espn_home_away_orientation_uses_provider_roles(self):
        event = {
            "id": "espn-1",
            "date": "2026-12-19T18:00:00Z",
            "status": {"type": {"state": "post", "name": "STATUS_FINAL", "shortDetail": "FT"}},
            "competitions": [{
                "competitors": [
                    {"homeAway": "away", "team": {"id": "2", "displayName": "Real Madrid"}, "score": "1"},
                    {"homeAway": "home", "team": {"id": "1", "displayName": "Sevilla"}, "score": "2"},
                ]
            }]
        }
        match = refresh_data.event_match(event, "الدوري الإسباني")
        self.assertEqual(match["home"]["name"], "Sevilla")
        self.assertEqual(match["away"]["name"], "Real Madrid")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "pending_independent_confirmation")

    def test_espn_final_without_both_scores_is_not_verified(self):
        event = {
            "id": "espn-2",
            "date": "2026-12-19T18:00:00Z",
            "status": {"type": {"state": "post", "name": "STATUS_FINAL", "shortDetail": "FT"}},
            "competitions": [{
                "competitors": [
                    {"homeAway": "home", "team": {"id": "1", "displayName": "Sevilla"}, "score": "2"},
                    {"homeAway": "away", "team": {"id": "2", "displayName": "Real Madrid"}, "score": None},
                ]
            }]
        }
        match = refresh_data.event_match(event, "الدوري الإسباني")
        self.assertIs(match["result_verified"], False)

    def test_cross_provider_fixture_identity_is_exact_and_time_scoped(self):
        espn = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla"},
            "away": {"name": "Real Madrid"},
        }
        api = {
            "date": "2026-12-19T18:00:25+00:00",
            "home": {"name": "Sevilla"},
            "away": {"name": "Real Madrid"},
        }
        reversed_teams = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Real Madrid"},
            "away": {"name": "Sevilla"},
        }
        different_fixture = {
            "date": "2026-12-19T19:00:00Z",
            "home": {"name": "Sevilla"},
            "away": {"name": "Real Madrid"},
        }
        self.assertEqual(refresh_data.fixture_identity(espn), refresh_data.fixture_identity(api))
        self.assertNotEqual(refresh_data.fixture_identity(espn), refresh_data.fixture_identity(reversed_teams))
        self.assertNotEqual(refresh_data.fixture_identity(espn), refresh_data.fixture_identity(different_fixture))

    def test_highlightly_confirms_only_exact_matching_finished_scores(self):
        espn_match = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        league_data = {"esp.1": {"matches": [espn_match]}}
        highlightly = [{
            "date": "2026-12-19T18:00:25+00:00",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(league_data, highlightly)
        self.assertEqual(result, {"confirmed": 1, "disagreements": 0})
        self.assertIs(espn_match["result_verified"], True)
        self.assertEqual(espn_match["result_verification"], "highlightly_confirmed")
        self.assertEqual(espn_match["result_source"], "ESPN+Highlightly")

    def test_highlightly_score_disagreement_never_verifies_result(self):
        espn_match = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        league_data = {"esp.1": {"matches": [espn_match]}}
        highlightly = [{
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "1"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(league_data, highlightly)
        self.assertEqual(result, {"confirmed": 0, "disagreements": 1})
        self.assertIs(espn_match["result_verified"], False)
        self.assertEqual(espn_match["result_verification"], "provider_score_disagreement")

    def test_highlightly_does_not_match_reversed_teams_or_different_kickoff(self):
        espn_match = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        league_data = {"esp.1": {"matches": [espn_match]}}
        highlightly = [
            {"date": "2026-12-19T18:00:00Z", "home": {"name": "Real Madrid", "score": "1"}, "away": {"name": "Sevilla", "score": "2"}, "status": "post"},
            {"date": "2026-12-19T19:00:00Z", "home": {"name": "Sevilla", "score": "2"}, "away": {"name": "Real Madrid", "score": "1"}, "status": "post"},
        ]
        result = refresh_data.verify_espn_finals_with_highlightly(league_data, highlightly)
        self.assertEqual(result, {"confirmed": 0, "disagreements": 0})
        self.assertIs(espn_match["result_verified"], False)

    def test_highlightly_does_not_override_api_football_verification(self):
        api_match = {
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "API-Football",
            "result_verified": True, "result_verification": "api_football_confirmed",
        }
        league_data = {"esp.1": {"matches": [api_match]}}
        highlightly = [{
            "date": "2026-12-19T18:00:00Z",
            "home": {"name": "Sevilla", "score": "3"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(league_data, highlightly)
        self.assertEqual(result, {"confirmed": 0, "disagreements": 0})
        self.assertIs(api_match["result_verified"], True)
        self.assertEqual(api_match["result_verification"], "api_football_confirmed")

    def test_publish_merge_gives_precedence_to_the_newer_snapshot(self):
        workflow = (ROOT / ".github/workflows/refresh-football-data.yml").read_text(encoding="utf-8")
        branch_start = workflow.index('if current_live_stamp and (not refreshed_stamp or current_live_stamp > refreshed_stamp):')
        branch_else = workflow.index('              else:', branch_start)
        branch_end = workflow.index('# Never let an old/unverified final score', branch_else)
        current_newer = workflow[branch_start:branch_else]
        refreshed_newer = workflow[branch_else:branch_end]
        self.assertIn('current_live_stamp and (not refreshed_stamp or current_live_stamp > refreshed_stamp)', workflow)
        self.assertIn('merge_matches(current_matches, incoming_matches)', current_newer)
        self.assertIn('merge_matches(incoming_matches, current_matches)', refreshed_newer)
        self.assertIn('previous.get("result_verified") is True and match.get("result_verified") is not True', workflow)
        self.assertIn('previous_score == incoming_score', workflow)
        self.assertIn('match["result_verified"] = True', workflow)

    def test_ui_hides_unverified_final_scores(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("g.status==='post'&&g.result_verified!==true", source)
        self.assertIn("النتيجة قيد التحقق", source)
        self.assertNotIn("espn_final_validated", source)
        self.assertNotIn("(/^\\\\d+$/.test", source)
        self.assertIn("unverifiedFinal=match.status==='post'&&match.result_verified!==true", source)
        self.assertIn("resultUnverified=g.status==='post'&&g.result_verified!==true", source)
        self.assertIn("🏁 نهاية المباراة'+(unverifiedFinal?' · النتيجة قيد التحقق'", source)


if __name__ == "__main__":
    unittest.main()
