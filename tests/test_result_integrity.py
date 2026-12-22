import sys
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT))
import refresh_data
import bot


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

    def test_highlightly_fixture_is_attached_to_exact_competition(self):
        leagues = {
            "soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []},
            "soccer/esp.1": {"name": "الدوري الإسباني", "matches": []},
        }
        fixture = {
            "id": "highlightly-1",
            "date": "2026-12-22T18:00:00Z",
            "league": "Premier League", "country": "England",
            "league_logo": "https://example.com/premier-league.png",
            "status": "in",
            "home": {"name": "Arsenal", "score": "1"},
            "away": {"name": "Chelsea", "score": "0"},
        }
        result = refresh_data.merge_highlightly_league_matches(leagues, [fixture])
        self.assertEqual(result["added"], 1)
        self.assertEqual(len(leagues["soccer/eng.1"]["matches"]), 1)
        self.assertEqual(len(leagues["soccer/esp.1"]["matches"]), 0)
        self.assertEqual(leagues["soccer/eng.1"]["matches"][0]["league_key"], "soccer/eng.1")
        self.assertEqual(leagues["soccer/eng.1"]["logo"], "https://example.com/premier-league.png")
        self.assertEqual(leagues["soccer/eng.1"]["logo_source"], "Highlightly (exact competition mapping)")

    def test_highlightly_does_not_overwrite_existing_score_or_verify_final(self):
        existing = {
            "id": "espn-1", "date": "2026-12-22T18:00:00Z",
            "home": {"name": "Arsenal", "score": "2"},
            "away": {"name": "Chelsea", "score": "0"},
            "status": "in", "result_verified": None,
        }
        incoming = {
            "id": "highlightly-1", "date": "2026-12-22T18:00:00Z",
            "league": "Premier League", "country": "England", "status": "post",
            "home": {"name": "Arsenal", "score": "1"},
            "away": {"name": "Chelsea", "score": "0"},
        }
        leagues = {"soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": [existing]}}
        result = refresh_data.merge_highlightly_league_matches(leagues, [incoming])
        self.assertEqual(result["added"], 0)
        self.assertEqual(len(leagues["soccer/eng.1"]["matches"]), 1)
        self.assertEqual(leagues["soccer/eng.1"]["matches"][0]["home"]["score"], "2")

    def test_highlightly_final_fixture_is_unverified_when_added(self):
        incoming = {
            "id": "highlightly-2", "date": "2026-12-22T19:00:00Z",
            "league": "Premier League", "country": "England", "status": "post",
            "home": {"name": "Liverpool", "score": "2"},
            "away": {"name": "Everton", "score": "1"},
        }
        leagues = {"soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []}}
        refresh_data.merge_highlightly_league_matches(leagues, [incoming])
        saved = leagues["soccer/eng.1"]["matches"][0]
        self.assertIs(saved["result_verified"], False)
        self.assertEqual(saved["result_verification"], "pending_independent_confirmation")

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

    def test_ui_shows_numeric_unverified_final_score_with_source_label(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("unverifiedFinal=match.status==='post'&&match.result_verified!==true", source)
        self.assertIn("hasUnverifiedScore=unverifiedFinal&&/", source)
        self.assertIn("match.result_source||'المصدر الحالي'", source)
        self.assertIn("resultUnverified=g.status==='post'&&g.result_verified!==true", source)
        self.assertIn("hasUnverifiedScore?esc(home.score)+' : '+esc(away.score)", source)
        self.assertIn("بانتظار التأكيد", source)
        self.assertIn("النتيجة قيد التحقق", source)
        self.assertNotIn("espn_final_validated", source)

    def test_unverified_final_score_never_implies_a_winner(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("g.status==='post'&&g.result_verified===true", source)
        self.assertIn("resultUnverified?'<span class=\"match-status\">انتهت · النتيجة قيد التحقق</span>'", source)


    def test_header_ai_is_only_available_from_the_menu(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("link.href='#sloomChatPanel'", source)
        self.assertIn("link.textContent!=='✦ SLOOM AI'", source)
        self.assertIn("#sloomChatLauncher{display:none!important", source)
        self.assertIn("#home>.sloom-header-top #sloom-header-actions{display:flex!important", source)
        self.assertIn("a.hasAttribute('data-sloom-menu-ai')", source)

    def test_live_refresh_failure_does_not_hide_existing_fixtures(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("setInterval(load,60000)", source)
        self.assertIn("},15000)", source)
        self.assertIn("if(league&&league.live_refresh_error!==reason)", source)
        self.assertNotIn("if(league&&!league.stale){league.stale=true;freshnessChanged=true;}", source)



    def test_browser_score_digit_validation_and_live_leader_labels(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn(r"const validScore=/^\d+$/.test", source)
        self.assertNotIn(r"const validScore=/^\\d+$/.test", source)
        self.assertIn("liveLeader=g.status==='in'", source)
        self.assertIn("finishedWinner=g.status==='post'&&g.result_verified===true", source)

    def test_lineup_navigation_is_visible_and_has_four_destinations(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('<a href="./lineup-builder/" data-sloom-lineup-nav="1"', source)
        self.assertNotIn('.sloom-gold-bottom-nav a[href*="lineup-builder"]', source)
        self.assertIn(".sloom-gold-bottom-nav{grid-template-columns:repeat(4,minmax(0,1fr))!important}", source)


    def test_arabic_competition_names_normalize_without_fuzzy_matching(self):
        self.assertEqual(refresh_data._league_match_key("الدَّوْري الإنجليزي الممتاز"), "الدوريالإنجليزيالممتاز")
        leagues = {
            "soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []},
            "soccer/esp.1": {"name": "الدوري الإسباني", "matches": []},
        }
        incoming = {
            "id": "highlightly-arabic-league",
            "date": "2026-12-23T18:00:00Z",
            "league": "الدوري الإنجليزي الممتاز",
            "status": "in",
            "home": {"name": "Arsenal", "score": "1"},
            "away": {"name": "Chelsea", "score": "0"},
        }
        result = refresh_data.merge_highlightly_league_matches(leagues, [incoming])
        self.assertEqual(result["added"], 1)
        self.assertEqual(len(leagues["soccer/eng.1"]["matches"]), 1)
        self.assertEqual(len(leagues["soccer/esp.1"]["matches"]), 0)

    def test_api_football_partial_date_failure_keeps_successful_fixtures(self):
        fixture = api_fixture()
        with patch.object(
            refresh_data,
            "fetch_api_football_fixtures",
            side_effect=[[fixture], RuntimeError("HTTP 429"), []],
        ):
            fixtures, successful, failed = refresh_data.fetch_api_football_window(
                ["2026-12-22", "2026-12-23", "2026-12-24"], "test-key"
            )
        self.assertEqual(fixtures, [fixture])
        self.assertEqual(successful, ["2026-12-22", "2026-12-24"])
        self.assertEqual(len(failed), 1)
        self.assertIn("HTTP 429", failed[0])

    def test_api_football_all_date_failures_raise_instead_of_claiming_connected(self):
        with patch.object(
            refresh_data,
            "fetch_api_football_fixtures",
            side_effect=RuntimeError("HTTP 403"),
        ):
            with self.assertRaisesRegex(RuntimeError, "all fixture-date requests failed"):
                refresh_data.fetch_api_football_window(["2026-12-23"], "test-key")

    def test_highlightly_confirms_only_exact_matching_espn_final(self):
        espn_match = {
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        leagues = {"soccer/esp.1": {"matches": [espn_match]}}
        highlightly = [{
            "league": "La Liga", "country": "Spain",
            "date": "2026-12-23T18:00:40+00:00",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(leagues, highlightly)
        self.assertEqual(result["confirmed"], 1)
        self.assertIs(espn_match["result_verified"], True)
        self.assertEqual(espn_match["result_source"], "ESPN+Highlightly")

    def test_highlightly_disagreement_and_reversed_teams_never_verify(self):
        espn_match = {
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        leagues = {"soccer/esp.1": {"matches": [espn_match]}}
        reversed_match = {
            "league": "La Liga", "country": "Spain",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Real Madrid", "score": "2"},
            "away": {"name": "Sevilla", "score": "1"},
            "status": "post",
        }
        result = refresh_data.verify_espn_finals_with_highlightly(leagues, [reversed_match])
        self.assertEqual(result["confirmed"], 0)
        self.assertIs(espn_match["result_verified"], False)

        disagreement = dict(reversed_match)
        disagreement["home"] = {"name": "Sevilla", "score": "1"}
        disagreement["away"] = {"name": "Real Madrid", "score": "1"}
        result = refresh_data.verify_espn_finals_with_highlightly(leagues, [disagreement])
        self.assertEqual(result["disagreements"], 1)
        self.assertEqual(espn_match["result_verification"], "provider_score_disagreement")

    def test_highlightly_does_not_override_api_football_verified_result(self):
        match = {
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Sevilla", "score": "2"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post", "result_source": "API-Football", "result_verified": True,
            "result_verification": "api_football_confirmed",
        }
        leagues = {"soccer/esp.1": {"matches": [match]}}
        conflicting = [{
            "league": "La Liga", "country": "Spain",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Sevilla", "score": "0"},
            "away": {"name": "Real Madrid", "score": "1"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(leagues, conflicting)
        self.assertEqual(result["confirmed"], 0)
        self.assertIs(match["result_verified"], True)
        self.assertEqual(match["result_verification"], "api_football_confirmed")



    def test_five_minute_espn_collector_preserves_exact_verified_final_result(self):
        previous = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "espn-verified-1", "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
            "result_verification": "highlightly_confirmed",
            "result_source": "ESPN+Highlightly",
        }]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "espn-verified-1", "date": "2026-12-23T18:00:20Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post",
        }]}}}
        bot.preserve_verified_match_fields(previous, current)
        match = current["leagues"]["soccer/eng.1"]["matches"][0]
        self.assertIs(match["result_verified"], True)
        self.assertEqual(match["result_verification"], "highlightly_confirmed")
        self.assertEqual(match["result_source"], "ESPN+Highlightly")

    def test_five_minute_espn_collector_drops_verification_when_score_or_fixture_changes(self):
        previous = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "espn-verified-2", "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
            "result_verification": "highlightly_confirmed",
            "result_source": "ESPN+Highlightly",
        }]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "espn-verified-2", "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "1"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post",
        }]}}}
        bot.preserve_verified_match_fields(previous, current)
        match = current["leagues"]["soccer/eng.1"]["matches"][0]
        self.assertNotIn("result_verified", match)
        self.assertNotIn("result_source", match)

    def test_five_minute_workflow_reconciles_latest_verified_snapshot_before_publish(self):
        workflow = (ROOT / ".github/workflows/bot.yml").read_text(encoding="utf-8")
        self.assertIn("bot.preserve_verified_match_fields(latest, generated)", workflow)
        self.assertIn("bot.preserve_recent_verified_final_matches(latest, generated)", workflow)
        self.assertIn("bot.preserve_secondary_provider_data(latest, generated)", workflow)
        self.assertIn("refresh_data.retain_recent_highlightly_matches", workflow)
        self.assertIn("refresh_data.merge_highlightly_league_matches", workflow)
        self.assertIn("cancel-in-progress: false", workflow)



    def test_secondary_provider_keeps_yesterdays_verified_api_football_final(self):
        yesterday_muscat = (datetime.now(timezone.utc) + timedelta(hours=4)).date() - timedelta(days=1)
        kickoff_utc = datetime.combine(yesterday_muscat, datetime.min.time(), tzinfo=timezone.utc) + timedelta(hours=10)
        kickoff = kickoff_utc.isoformat().replace("+00:00", "Z")
        api_match = {
            "id": "api-football-yesterday-1", "date": kickoff,
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
            "result_verification": "api_football_confirmed",
            "result_source": "API-Football",
        }
        previous = {"leagues": {"soccer/eng.1": {"matches": [api_match]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": []}}}
        bot.preserve_secondary_provider_data(previous, current)
        saved = current["leagues"]["soccer/eng.1"]["matches"]
        self.assertEqual(len(saved), 1)
        self.assertEqual(saved[0]["id"], "api-football-yesterday-1")
        self.assertIs(saved[0]["result_verified"], True)

    def test_secondary_provider_does_not_fuzzy_merge_similarly_named_teams(self):
        tomorrow_muscat = (datetime.now(timezone.utc) + timedelta(hours=4)).date()
        kickoff_utc = datetime.combine(tomorrow_muscat, datetime.min.time(), tzinfo=timezone.utc) + timedelta(hours=10)
        kickoff = kickoff_utc.isoformat().replace("+00:00", "Z")
        api_match = {
            "id": "api-football-united-1", "date": kickoff,
            "home": {"name": "Manchester United", "score": "1"},
            "away": {"name": "Chelsea", "score": "0"},
            "status": "in", "result_verified": None,
        }
        espn_match = {
            "id": "espn-united-1", "date": kickoff,
            "home": {"name": "United", "score": "0"},
            "away": {"name": "Chelsea", "score": "0"},
            "status": "in",
        }
        previous = {"leagues": {"soccer/eng.1": {"matches": [api_match]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": [espn_match]}}}
        bot.preserve_secondary_provider_data(previous, current)
        saved = current["leagues"]["soccer/eng.1"]["matches"]
        self.assertEqual({m["id"] for m in saved}, {"api-football-united-1", "espn-united-1"})



    def test_recent_previous_day_highlightly_final_remains_available_for_verification(self):
        previous_stamp = (refresh_data.NOW - timedelta(hours=6)).isoformat().replace("+00:00", "Z")
        previous_highlightly = [{
            "id": "highlightly-chelsea-villa",
            "league": "Premier League", "country": "England",
            "date": "2026-12-21T20:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post",
        }]
        retained = refresh_data.retain_recent_highlightly_finals(
            [], previous_highlightly, previous_stamp, max_age_hours=36
        )
        espn_match = {
            "date": "2026-12-21T20:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        result = refresh_data.verify_espn_finals_with_highlightly(
            {"soccer/eng.1": {"matches": [espn_match]}}, retained
        )
        self.assertEqual(result["confirmed"], 1)
        self.assertIs(espn_match["result_verified"], True)

    def test_old_highlightly_finals_expire_instead_of_verifying_from_stale_cache(self):
        old_stamp = (refresh_data.NOW - timedelta(hours=40)).isoformat().replace("+00:00", "Z")
        old_final = {
            "date": "2026-12-21T20:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post",
        }
        retained = refresh_data.retain_recent_highlightly_finals(
            [], [old_final], old_stamp, max_age_hours=36
        )
        self.assertEqual(retained, [])



    def test_home_highlight_player_is_scorebat_only_and_rejects_youtube_embeds(self):
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        archive = (ROOT / "assets" / "scorebat-archive.js").read_text(encoding="utf-8")
        self.assertIn("scorebat-archive.js", home)
        self.assertNotIn("highlightly-archive.js", home)
        self.assertNotIn("youtube-highlights.json", home)
        self.assertIn("allowedScoreBat=['scorebat.com','www.scorebat.com']", archive)
        self.assertIn("YouTube is intentionally disabled in the archive", archive)
        self.assertIn("return null", archive)



    def test_highlightly_same_teams_and_kickoff_in_wrong_competition_do_not_verify(self):
        espn_match = {
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_source": "ESPN", "result_verified": False,
        }
        leagues = {"soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": [espn_match]}}
        wrong_competition = [{
            "league": "La Liga", "country": "Spain",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post",
        }]
        result = refresh_data.verify_espn_finals_with_highlightly(leagues, wrong_competition)
        self.assertEqual(result["confirmed"], 0)
        self.assertIs(espn_match["result_verified"], False)



    def test_hourly_refresh_workflow_does_not_cancel_active_collection(self):
        workflow = (ROOT / ".github/workflows/refresh-football-data.yml").read_text(encoding="utf-8")
        self.assertIn("cancel-in-progress: false", workflow)



    def test_generic_premier_league_is_resolved_by_country_not_name_alone(self):
        leagues = {"soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []}}
        jamaica_fixture = {
            "id": "highlightly-jamaica-1", "league": "Premier League", "country": "Jamaica",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chapelton", "score": "2"},
            "away": {"name": "Montego Bay United", "score": "1"},
            "status": "post",
        }
        result = refresh_data.merge_highlightly_league_matches(leagues, [jamaica_fixture])
        self.assertEqual(result["added"], 0)
        self.assertEqual(result["unmatched"], 1)
        self.assertEqual(leagues["soccer/eng.1"]["matches"], [])

        england_fixture = dict(jamaica_fixture)
        england_fixture.update({
            "id": "highlightly-england-1", "country": "England",
            "home": {"name": "Chelsea", "score": "1"},
            "away": {"name": "Arsenal", "score": "0"},
        })
        result = refresh_data.merge_highlightly_league_matches(leagues, [england_fixture])
        self.assertEqual(result["added"], 1)
        self.assertEqual(leagues["soccer/eng.1"]["matches"][0]["home"]["name"], "Chelsea")

    def test_ligue1_from_tunisia_is_not_misfiled_under_france(self):
        leagues = {"soccer/fra.1": {"name": "الدوري الفرنسي", "matches": []}}
        fixture = {
            "id": "highlightly-tunisia-1", "league": "Ligue 1", "country": "Tunisia",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "ES Tunis", "score": "3"},
            "away": {"name": "ES Zarzis", "score": "0"},
            "status": "post",
        }
        result = refresh_data.merge_highlightly_league_matches(leagues, [fixture])
        self.assertEqual(result["added"], 0)
        self.assertEqual(result["unmatched"], 1)
        self.assertEqual(leagues["soccer/fra.1"]["matches"], [])

    def test_supported_country_specific_highlightly_competition_maps_exactly(self):
        leagues = {"soccer/idn.1": {"name": "الدوري الإندونيسي", "matches": []}}
        fixture = {
            "id": "highlightly-indonesia-1", "league": "Liga 1", "country": "Indonesia",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Persebaya Surabaya", "score": "0"},
            "away": {"name": "Persik Kediri", "score": "2"},
            "status": "post",
        }
        result = refresh_data.merge_highlightly_league_matches(leagues, [fixture])
        self.assertEqual(result["added"], 1)
        self.assertEqual(leagues["soccer/idn.1"]["matches"][0]["league_key"], "soccer/idn.1")

    def test_old_highlightly_fixtures_misfiled_by_generic_league_names_are_removed(self):
        misplaced = {
            "id": "highlightly-uganda-1", "league": "Premier League", "country": "Uganda",
            "date": "2026-12-22T13:00:00Z",
            "home": {"name": "Police", "score": "0"},
            "away": {"name": "URA", "score": "1"},
            "status": "post", "result_source": "Highlightly",
        }
        leagues = {
            "soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": [misplaced]},
            "soccer/fra.1": {"name": "الدوري الفرنسي", "matches": [{
                "id": "highlightly-tunisia-2", "league": "Ligue 1", "country": "Tunisia",
                "date": "2026-12-22T13:00:00Z",
                "home": {"name": "ES Tunis", "score": "3"},
                "away": {"name": "ES Zarzis", "score": "0"},
                "status": "post", "result_source": "Highlightly",
            }]},
        }
        removed = refresh_data.remove_misplaced_highlightly_matches(leagues)
        self.assertEqual(removed, 2)
        self.assertEqual(leagues["soccer/eng.1"]["matches"], [])
        self.assertEqual(leagues["soccer/fra.1"]["matches"], [])



    def test_five_minute_collector_preserves_recent_country_matched_highlightly_fixtures(self):
        leagues = {
            "soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []},
            "soccer/esp.1": {"name": "الدوري الإسباني", "matches": []},
        }
        previous = [
            {
                "id": "highlightly-england-recent",
                "league": "Premier League", "country": "England",
                "date": "2026-12-23T18:00:00Z",
                "home": {"name": "Chelsea", "score": "1"},
                "away": {"name": "Arsenal", "score": "0"},
                "status": "post", "fetched_at": refresh_data.NOW_ISO,
            },
            {
                "id": "highlightly-uganda-recent",
                "league": "Premier League", "country": "Uganda",
                "date": "2026-12-23T18:00:00Z",
                "home": {"name": "Police", "score": "0"},
                "away": {"name": "URA", "score": "1"},
                "status": "post", "fetched_at": refresh_data.NOW_ISO,
            },
        ]
        recent = refresh_data.retain_recent_highlightly_matches(
            previous, refresh_data.NOW_ISO, leagues
        )
        result = refresh_data.merge_highlightly_league_matches(leagues, recent)
        self.assertEqual(result["added"], 1)
        self.assertEqual(len(leagues["soccer/eng.1"]["matches"]), 1)
        self.assertEqual(leagues["soccer/eng.1"]["matches"][0]["home"]["name"], "Chelsea")
        self.assertEqual(leagues["soccer/esp.1"]["matches"], [])

    def test_five_minute_collector_does_not_preserve_stale_live_highlightly_fixture(self):
        leagues = {"soccer/eng.1": {"name": "الدوري الإنجليزي الممتاز", "matches": []}}
        stale_stamp = (refresh_data.NOW - timedelta(minutes=20)).isoformat().replace("+00:00", "Z")
        previous = [{
            "id": "highlightly-live-stale",
            "league": "Premier League", "country": "England",
            "date": "2026-12-23T18:00:00Z",
            "home": {"name": "Chelsea", "score": "1"},
            "away": {"name": "Arsenal", "score": "0"},
            "status": "in", "fetched_at": stale_stamp,
        }]
        recent = refresh_data.retain_recent_highlightly_matches(
            previous, stale_stamp, leagues
        )
        self.assertEqual(recent, [])



    def test_approved_match_card_is_one_integrated_component(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "assets/sloom-premium-match-cards.css").read_text(encoding="utf-8")
        self.assertIn("sloom-match-competition", html)
        self.assertIn("sloom-match-league-logo", html)
        self.assertIn("sloom-match-details", html)
        self.assertIn("sloom-match-status", html)
        self.assertIn("sloom-match-card", html)
        self.assertIn("cardCenterValue", html)
        self.assertIn("sloom-team-logo-fallback", html)
        self.assertIn("#leagues .league .match.sloom-match-card", css)
        self.assertIn("#leagues .sloom-match-competition", css)
        self.assertIn("#leagues .sloom-match-footer", css)
        self.assertIn("#leagues .sloom-match-details", css)
        self.assertIn(".sloom-team-logo-fallback", css)

    def test_league_logo_strip_uses_curated_competition_order(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        expected = "['soccer/esp.1','soccer/eng.1','soccer/ita.1','soccer/ger.1','soccer/fra.1','soccer/ksa.1','soccer/uefa.champions','soccer/uefa.europa','soccer/uefa.europa.conf']"
        self.assertIn(expected, html)
        self.assertIn("const leagueItems=featuredOrder.map", html)



    def test_news_filter_excludes_american_football_and_rugby_but_keeps_soccer(self):
        self.assertFalse(refresh_data.is_association_football_news({
            "headline": "\"كان\" كرة القدم الأمريكية في المغرب",
            "description": "اختيار المغرب لاحتضان كأس إفريقيا لكرة القدم الأمريكية.",
        }))
        self.assertFalse(refresh_data.is_association_football_news({
            "headline": "NFL announces new season schedule",
            "description": "American football league update.",
        }))
        self.assertTrue(refresh_data.is_association_football_news({
            "headline": "ريال مدريد يفوز في الدوري الإسباني",
            "description": "كرة القدم الإسبانية.",
        }))

    def test_all_news_surfaces_limit_articles_to_twelve_hours(self):
        editorial = (ROOT / "assets" / "sloom-editorial-feed.js").read_text(encoding="utf-8")
        news_page = (ROOT / "news.html").read_text(encoding="utf-8")
        sloom360 = (ROOT / "sloom360.html").read_text(encoding="utf-8")
        ai_page = (ROOT / "ai.html").read_text(encoding="utf-8")
        self.assertIn("12*3600000", editorial)
        self.assertNotIn("7*86400000", editorial)
        self.assertIn("recent(n.published,12)", sloom360)
        self.assertNotIn("recent(n.published,168)", sloom360)
        self.assertIn("fresh(a.published,12)", ai_page)
        self.assertNotIn("fresh(a.published,168)", ai_page)
        self.assertIn("cutoff=Date.now()-12*3600000", news_page)

    def test_news_publish_workflows_exclude_non_soccer_articles(self):
        bot_workflow = (ROOT / ".github/workflows/bot.yml").read_text(encoding="utf-8")
        refresh_workflow = (ROOT / ".github/workflows/refresh-football-data.yml").read_text(encoding="utf-8")
        self.assertIn("refresh_data.is_association_football_news(item)", bot_workflow)
        self.assertIn("refresh_data.is_association_football_news(item)", refresh_workflow)



    def test_fast_collector_keeps_recent_verified_final_when_espn_omits_it(self):
        kickoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat().replace("+00:00", "Z")
        previous = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "verified-omitted-1", "date": kickoff,
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
            "result_verification": "highlightly_confirmed",
            "result_source": "ESPN+Highlightly",
        }]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": []}}}
        preserved = bot.preserve_recent_verified_final_matches(previous, current)
        self.assertEqual(preserved, 1)
        match = current["leagues"]["soccer/eng.1"]["matches"][0]
        self.assertIs(match["result_verified"], True)
        self.assertEqual(match["result_source"], "ESPN+Highlightly")

    def test_fast_collector_does_not_keep_verified_finals_older_than_48_hours(self):
        kickoff = (datetime.now(timezone.utc) - timedelta(hours=49)).isoformat().replace("+00:00", "Z")
        previous = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "verified-stale-1", "date": kickoff,
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
        }]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": []}}}
        preserved = bot.preserve_recent_verified_final_matches(previous, current)
        self.assertEqual(preserved, 0)
        self.assertEqual(current["leagues"]["soccer/eng.1"]["matches"], [])

    def test_fast_collector_does_not_restore_old_score_over_a_changed_fixture_score(self):
        kickoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat().replace("+00:00", "Z")
        previous = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "verified-changed-1", "date": kickoff,
            "home": {"name": "Chelsea", "score": "0"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": True,
        }]}}}
        current = {"leagues": {"soccer/eng.1": {"matches": [{
            "id": "espn-new-id", "date": kickoff,
            "home": {"name": "Chelsea", "score": "1"},
            "away": {"name": "Aston Villa", "score": "2"},
            "status": "post", "result_verified": False,
        }]}}}
        preserved = bot.preserve_recent_verified_final_matches(previous, current)
        self.assertEqual(preserved, 0)
        self.assertEqual(len(current["leagues"]["soccer/eng.1"]["matches"]), 1)
        self.assertIs(current["leagues"]["soccer/eng.1"]["matches"][0]["result_verified"], False)


    def test_match_card_keeps_team_names_horizontal_and_removes_source_noise(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "assets" / "sloom-premium-match-cards.css").read_text(encoding="utf-8")
        self.assertIn("sloom-team-name", html)
        self.assertIn("ar-OM-u-nu-arab", html)
        self.assertIn("westernDigits(home.score)", html)
        self.assertNotIn("scoreSourceNote", html)
        self.assertNotIn("بانتظار تأكيد النتيجة", html)
        self.assertNotIn("بانتظار تحديث المصدر", html)
        self.assertIn("overflow-wrap:normal!important", css)
        self.assertIn("word-break:normal!important", css)

    def test_scorebat_archive_falls_back_to_available_matches_when_barcelona_is_absent(self):
        script = (ROOT / "assets" / "scorebat-archive.js").read_text(encoding="utf-8")
        self.assertIn("option value=\\"all\\"", script)
        self.assertIn("const showAll=clubSelect.value==='all'||!hasBarcelonaMatches", script)
        self.assertIn("لا تتوفر ملخصات برشلونة في موجز ScoreBat الحالي", script)
        self.assertIn("لا توجد ملخصات متاحة حالياً", script)



if __name__ == "__main__":
    unittest.main()
