import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
INDEX = (ROOT / "index.html").read_text(encoding="utf-8")
LAYOUT = (ROOT / "assets" / "sloom-layout-v2.js").read_text(encoding="utf-8")
THEME = (ROOT / "assets" / "sloom-black-gold.css").read_text(encoding="utf-8")
NEWS_PAGE = (ROOT / "assets" / "sloom-news-page.js").read_text(encoding="utf-8")


def function_body(source, start, end):
    first = source.index(start)
    last = source.index(end, first + len(start))
    return source[first:last]


class FrontendDataSafetyTests(unittest.TestCase):
    def test_live_match_ticker_excludes_partial_feeds(self):
        body = function_body(INDEX, "function renderSloomMatchTicker(){", "function renderLive(){")
        self.assertIn("!league.partial_update", body)

    def test_live_auto_rotation_excludes_partial_feeds(self):
        body = function_body(INDEX, "function getSloomLiveMatchQueue(){", "function sloomMatchIdentity")
        self.assertIn("!league.partial_update", body)

    def test_upcoming_board_excludes_partial_feeds(self):
        body = function_body(INDEX, "function renderUpcoming(){", "const clubModal=")
        self.assertIn("!league.partial_update", body)

    def test_partial_live_match_card_does_not_claim_verified_live_state(self):
        self.assertIn("league.stale||league.partial_update", INDEX)
        self.assertIn("تحديث بيانات المباراة غير مكتمل", INDEX)

    def test_unverified_final_scores_remain_hidden(self):
        self.assertIn("g.status==='post'&&g.result_verified!==true", INDEX)
        self.assertIn("finalScoreUnverified||staleLiveScore", INDEX)

    def test_match_events_merge_all_espn_event_sources_without_duplicate_rows(self):
        self.assertIn("function sloomMergeEspnEventLists(data)", INDEX)
        body = function_body(INDEX, "async function loadMatchEvents", "function renderSloomMatchTicker")
        self.assertIn("sloomMergeEspnEventLists(data)", body)
        self.assertIn("data.plays", INDEX)
        self.assertIn("data.keyEvents", INDEX)
        self.assertIn("data.commentary", INDEX)
        self.assertIn("data.header?.id", body)

    def test_news_freshness_uses_actual_generated_feed_timestamp(self):
        self.assertIn("Array.isArray(sportsData.news_sources)", INDEX)
        self.assertIn("now-newsFeedStamp<=12*60*60*1000", INDEX)
        self.assertNotIn("sportsData.news_fetch_status==='ok'", INDEX)

    def test_home_news_and_ticker_are_limited_to_twelve_hours(self):
        self.assertIn("now-t>=0&&now-t<=12*60*60*1000", INDEX)
        self.assertIn("Date.now()-t>=0&&Date.now()-t<=12*60*60*1000", INDEX)

    def test_news_page_uses_arabic_publisher_labels(self):
        self.assertIn("const sourceLabel=value=>", NEWS_PAGE)
        self.assertIn("مصادر رياضية عربية", NEWS_PAGE)
        self.assertNotIn("بالإنجليزية", NEWS_PAGE)

    def test_news_page_filters_non_arabic_headlines_and_descriptions(self):
        self.assertIn(".filter(isArabic)", NEWS_PAGE)
        self.assertIn("isArabic({headline:item.description})", NEWS_PAGE)

    def test_legacy_purple_mobile_stylesheet_is_not_loaded(self):
        self.assertNotIn('href="./assets/sloom-mobile-identity.css', INDEX)
        self.assertIn("--sloom-gold:#e5bf68", THEME)

    def test_video_screen_is_moved_above_ticker_and_match_list(self):
        self.assertIn("if(header&&screen)move(screen,header)", LAYOUT)
        self.assertIn("if(screen&&ticker)move(ticker,screen)", LAYOUT)
        self.assertIn("if(ticker&&matches)move(matches,ticker)", LAYOUT)


if __name__ == "__main__":
    unittest.main()
