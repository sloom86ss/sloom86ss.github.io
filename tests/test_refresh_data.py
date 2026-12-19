import unittest

from scripts.refresh_data import api_football_team_key, arabic_news_source, event_match, verify_finished_match


class MatchVerificationTests(unittest.TestCase):
    MATCH_DATE = "2026-12-18T19:00:00Z"

    def make_match(self, home="Arsenal", away="Chelsea", home_score="2", away_score="1"):
        return {
            "id": "espn-1",
            "date": self.MATCH_DATE,
            "status": "post",
            "home": {"name": home, "score": home_score},
            "away": {"name": away, "score": away_score},
        }

    def make_fixture(self, home="Arsenal", away="Chelsea", home_score=2, away_score=1, fixture_id=77):
        return {
            "fixture_id": fixture_id,
            "date": self.MATCH_DATE,
            "status": "FT",
            "home_key": api_football_team_key(home),
            "away_key": api_football_team_key(away),
            "home_score": home_score,
            "away_score": away_score,
        }

    def test_exact_fixture_and_score_are_verified(self):
        match = self.make_match()
        verify_finished_match(match, [self.make_fixture()], "ok")
        self.assertIs(match["result_verified"], True)
        self.assertEqual(match["result_verification"], "verified")

    def test_reversed_home_away_is_not_swapped_or_verified(self):
        match = self.make_match()
        fixture = self.make_fixture(home="Chelsea", away="Arsenal", home_score=1, away_score=2)
        verify_finished_match(match, [fixture], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "orientation_conflict")
        self.assertEqual(match["home"]["name"], "Arsenal")
        self.assertEqual(match["away"]["name"], "Chelsea")

    def test_score_disagreement_is_flagged(self):
        match = self.make_match()
        verify_finished_match(match, [self.make_fixture(home_score=1, away_score=2)], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "conflict")

    def test_duplicate_fixture_candidates_are_ambiguous(self):
        match = self.make_match()
        verify_finished_match(match, [self.make_fixture(fixture_id=77), self.make_fixture(fixture_id=78)], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "ambiguous_match")

    def test_unavailable_provider_never_verifies_result(self):
        match = self.make_match()
        verify_finished_match(match, [self.make_fixture()], "account_suspended")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "api_source_unavailable")

    def test_negative_espn_score_is_rejected(self):
        match = self.make_match(home_score="-1")
        verify_finished_match(match, [self.make_fixture()], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "invalid_score")

    def test_missing_score_is_rejected(self):
        match = self.make_match(home_score=None)
        verify_finished_match(match, [self.make_fixture()], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "missing_score")

    def test_wrong_fixture_date_is_not_matched(self):
        match = self.make_match()
        fixture = self.make_fixture()
        fixture["date"] = "2026-12-19T01:01:00Z"
        verify_finished_match(match, [fixture], "ok")
        self.assertIs(match["result_verified"], False)
        self.assertEqual(match["result_verification"], "unmatched")

    def test_event_home_and_away_are_resolved_by_provider_role(self):
        event = {
            "id": "event-1",
            "date": self.MATCH_DATE,
            "status": {"type": {"state": "in", "name": "STATUS_IN_PROGRESS"}},
            "competitions": [{
                "competitors": [
                    {"homeAway": "away", "team": {"id": "20", "displayName": "Chelsea"}, "score": "0"},
                    {"homeAway": "home", "team": {"id": "10", "displayName": "Arsenal"}, "score": "1"},
                ]
            }],
        }
        match = event_match(event, "Test League")
        self.assertEqual(match["home"]["id"], "10")
        self.assertEqual(match["away"]["id"], "20")
        self.assertEqual(match["home"]["score"], "1")
        self.assertEqual(match["away"]["score"], "0")

class ArabicNewsPresentationTests(unittest.TestCase):
    def test_english_source_names_are_displayed_in_arabic(self):
        self.assertEqual(arabic_news_source("BBC Sport"), "بي بي سي سبورت")
        self.assertEqual(arabic_news_source("The Guardian"), "الغارديان")
        self.assertEqual(arabic_news_source("Sky Sports"), "سكاي سبورتس")

    def test_english_google_news_publisher_uses_arabic_fallback(self):
        self.assertEqual(arabic_news_source("Google News", "ESPN"), "مصادر رياضية عربية")

    def test_arabic_google_news_publisher_is_preserved(self):
        self.assertEqual(arabic_news_source("Google News", "الجزيرة"), "الجزيرة عبر Google News")


class RssNewsImageTests(unittest.TestCase):
    def test_prefers_largest_media_thumbnail(self):
        import xml.etree.ElementTree as ET
        from scripts.refresh_data import rss_image_url
        item = ET.fromstring("""<item xmlns:media="http://search.yahoo.com/mrss/">
          <media:thumbnail url="https://cdn.example/small.jpg" width="120" height="80"/>
          <media:content url="https://cdn.example/large.jpg" width="1200" height="800"/>
        </item>""")
        self.assertEqual(rss_image_url(item), "https://cdn.example/large.jpg")

    def test_extracts_lazy_image_from_content_encoded(self):
        import xml.etree.ElementTree as ET
        from scripts.refresh_data import rss_image_url
        item = ET.fromstring("""<item xmlns:content="http://purl.org/rss/1.0/modules/content/">
          <content:encoded><![CDATA[<div><img data-src="https://cdn.example/story.webp" alt="story"></div>]]></content:encoded>
        </item>""")
        self.assertEqual(rss_image_url(item), "https://cdn.example/story.webp")

    def test_ignores_insecure_images_and_audio_enclosures(self):
        import xml.etree.ElementTree as ET
        from scripts.refresh_data import rss_image_url
        item = ET.fromstring("""<item>
          <enclosure url="https://cdn.example/podcast.mp3" type="audio/mpeg"/>
          <description><![CDATA[<img src="http://cdn.example/insecure.jpg">]]></description>
        </item>""")
        self.assertEqual(rss_image_url(item), "")

    def test_selects_largest_srcset_image(self):
        import xml.etree.ElementTree as ET
        from scripts.refresh_data import rss_image_url
        item = ET.fromstring("""<item><description><![CDATA[
          <img srcset="https://cdn.example/640.jpg 640w, https://cdn.example/1280.jpg 1280w">
        ]]></description></item>""")
        self.assertEqual(rss_image_url(item), "https://cdn.example/1280.jpg")

    def test_rejects_video_media_content(self):
        import xml.etree.ElementTree as ET
        from scripts.refresh_data import rss_image_url
        item = ET.fromstring("""<item xmlns:media="http://search.yahoo.com/mrss/">
          <media:content url="https://cdn.example/clip.mp4" type="video/mp4" width="1920" height="1080"/>
        </item>""")
        self.assertEqual(rss_image_url(item), "")

    def test_extracts_explicit_espn_article_image(self):
        from scripts.refresh_data import espn_article_image
        article = {"images": [
            {"url": "https://a.espncdn.com/small.jpg", "width": 320, "height": 180},
            {"url": "https://a.espncdn.com/large.jpg", "width": 1280, "height": 720}
        ]}
        self.assertEqual(espn_article_image(article), "https://a.espncdn.com/large.jpg")

    def test_rejects_non_https_espn_image(self):
        from scripts.refresh_data import espn_article_image
        self.assertEqual(espn_article_image({"images": [{"url": "http://example.com/x.jpg"}]}), "")


if __name__ == "__main__":
    unittest.main()
