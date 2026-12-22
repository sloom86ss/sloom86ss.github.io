#!/usr/bin/env python3
"""Refresh SLOOM360 football data from public ESPN endpoints and trusted RSS feeds.

The updater never fabricates a result. A failed league request preserves its previous
payload and marks that league stale so the website can hide it.
"""
import datetime as dt
import email.utils
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "data.json"
UTC = dt.timezone.utc
NOW = dt.datetime.now(UTC)
NOW_ISO = NOW.isoformat(timespec="seconds").replace("+00:00", "Z")
DATE_KEYS = [(NOW.date()+dt.timedelta(days=offset)).strftime("%Y%m%d") for offset in (-1, 0, 1, 2)]
BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
LEAGUES = {
    "soccer/eng.1": "eng.1", "soccer/esp.1": "esp.1", "soccer/ita.1": "ita.1",
    "soccer/ger.1": "ger.1", "soccer/fra.1": "fra.1", "soccer/ksa.1": "ksa.1",
    "soccer/ksa.kings.cup": "ksa.kings.cup", "soccer/afc.champions": "afc.champions",
    "soccer/afc.cup": "afc.cup", "soccer/caf.champions": "caf.champions",
    "soccer/caf.confed": "caf.confed", "soccer/caf.nations": "caf.nations",
    "soccer/por.1": "por.1", "soccer/ned.1": "ned.1", "soccer/uefa.champions": "uefa.champions",
    "soccer/uefa.europa": "uefa.europa", "soccer/arg.1": "arg.1", "soccer/bra.1": "bra.1",
    "soccer/fifa.world": "fifa.world", "soccer/usa.1": "usa.1",
    "soccer/tur.1": "tur.1",
    "soccer/sco.1": "sco.1", "soccer/jpn.1": "jpn.1", "soccer/mex.1": "mex.1",
    "soccer/fifa.wwc": "fifa.wwc",
    "soccer/fifa.world.u20": "fifa.world.u20",
    "soccer/fifa.world.u17": "fifa.world.u17",
    "soccer/fifa.wworld.u17": "fifa.wworld.u17",
    "soccer/fifa.cwc": "fifa.cwc",
    "soccer/fifa.friendly": "fifa.friendly",
    "soccer/fifa.friendly.w": "fifa.friendly.w",
    "soccer/fifa.worldq": "fifa.worldq",
    "soccer/fifa.worldq.uefa": "fifa.worldq.uefa",
    "soccer/fifa.worldq.caf": "fifa.worldq.caf",
    "soccer/fifa.worldq.afc": "fifa.worldq.afc",
    "soccer/fifa.worldq.concacaf": "fifa.worldq.concacaf",
    "soccer/fifa.worldq.conmebol": "fifa.worldq.conmebol",
    "soccer/uefa.champions_qual": "uefa.champions_qual",
    "soccer/uefa.europa_qual": "uefa.europa_qual",
    "soccer/uefa.europa.conf": "uefa.europa.conf",
    "soccer/uefa.europa.conf_qual": "uefa.europa.conf_qual",
    "soccer/uefa.super_cup": "uefa.super_cup",
    "soccer/uefa.wchampions": "uefa.wchampions",
    "soccer/uefa.euro": "uefa.euro",
    "soccer/uefa.euroq": "uefa.euroq",
    "soccer/uefa.weuro": "uefa.weuro",
    "soccer/uefa.euro_u21": "uefa.euro_u21",
    "soccer/uefa.euro.u19": "uefa.euro.u19",
    "soccer/uefa.nations": "uefa.nations",
    "soccer/uefa.w.nations": "uefa.w.nations",
    "soccer/eng.2": "eng.2",
    "soccer/eng.3": "eng.3",
    "soccer/eng.4": "eng.4",
    "soccer/eng.5": "eng.5",
    "soccer/eng.fa": "eng.fa",
    "soccer/eng.league_cup": "eng.league_cup",
    "soccer/eng.trophy": "eng.trophy",
    "soccer/eng.w.1": "eng.w.1",
    "soccer/esp.2": "esp.2",
    "soccer/esp.copa_del_rey": "esp.copa_del_rey",
    "soccer/esp.super_cup": "esp.super_cup",
    "soccer/esp.w.1": "esp.w.1",
    "soccer/ger.2": "ger.2",
    "soccer/ger.dfb_pokal": "ger.dfb_pokal",
    "soccer/ger.super_cup": "ger.super_cup",
    "soccer/ita.2": "ita.2",
    "soccer/ita.coppa_italia": "ita.coppa_italia",
    "soccer/ita.super_cup": "ita.super_cup",
    "soccer/fra.2": "fra.2",
    "soccer/fra.coupe_de_france": "fra.coupe_de_france",
    "soccer/fra.w.1": "fra.w.1",
    "soccer/ned.2": "ned.2",
    "soccer/ned.cup": "ned.cup",
    "soccer/bel.1": "bel.1",
    "soccer/aut.1": "aut.1",
    "soccer/gre.1": "gre.1",
    "soccer/den.1": "den.1",
    "soccer/nor.1": "nor.1",
    "soccer/swe.1": "swe.1",
    "soccer/irl.1": "irl.1",
    "soccer/rus.1": "rus.1",
    "soccer/usa.open": "usa.open",
    "soccer/usa.nwsl": "usa.nwsl",
    "soccer/usa.usl.1": "usa.usl.1",
    "soccer/concacaf.champions": "concacaf.champions",
    "soccer/concacaf.leagues.cup": "concacaf.leagues.cup",
    "soccer/concacaf.gold": "concacaf.gold",
    "soccer/concacaf.nations.league": "concacaf.nations.league",
    "soccer/mex.2": "mex.2",
    "soccer/conmebol.libertadores": "conmebol.libertadores",
    "soccer/conmebol.sudamericana": "conmebol.sudamericana",
    "soccer/conmebol.recopa": "conmebol.recopa",
    "soccer/conmebol.america": "conmebol.america",
    "soccer/arg.copa": "arg.copa",
    "soccer/bra.2": "bra.2",
    "soccer/bra.copa_do_brazil": "bra.copa_do_brazil",
    "soccer/chi.1": "chi.1",
    "soccer/col.1": "col.1",
    "soccer/par.1": "par.1",
    "soccer/per.1": "per.1",
    "soccer/uru.1": "uru.1",
    "soccer/ecu.1": "ecu.1",
    "soccer/rsa.1": "rsa.1",
    "soccer/nga.1": "nga.1",
    "soccer/gha.1": "gha.1",
    "soccer/afc.asian.cup": "afc.asian.cup",
    "soccer/chn.1": "chn.1",
    "soccer/ind.1": "ind.1",
    "soccer/tha.1": "tha.1",
    "soccer/mys.1": "mys.1",
    "soccer/idn.1": "idn.1",
    "soccer/sgp.1": "sgp.1",
    "soccer/aus.1": "aus.1",
    "soccer/club.friendly": "club.friendly",
    "soccer/fifa.friendly_u21": "fifa.friendly_u21",
    "soccer/fifa.u20.friendly": "fifa.u20.friendly",
    "soccer/fifa.shebelieves": "fifa.shebelieves",
    "soccer/fifa.w.champions_cup": "fifa.w.champions_cup",
    "soccer/fifa.intercontinental_cup": "fifa.intercontinental_cup",
    "soccer/fifa.olympics": "fifa.olympics",
    "soccer/fifa.w.olympics": "fifa.w.olympics",
    "soccer/fifa.worldq.ofc": "fifa.worldq.ofc",
    "soccer/fifa.wwcq.ply": "fifa.wwcq.ply",
    "soccer/fifa.wworldq.uefa": "fifa.wworldq.uefa",
    "soccer/uefa.euro_u21_qual": "uefa.euro_u21_qual",
    "soccer/eng.charity": "eng.charity",
    "soccer/eng.asia_trophy": "eng.asia_trophy",
    "soccer/eng.w.fa": "eng.w.fa",
    "soccer/eng.w.charity": "eng.w.charity",
    "soccer/esp.joan_gamper": "esp.joan_gamper",
    "soccer/esp.copa_de_la_reina": "esp.copa_de_la_reina",
    "soccer/ger.playoff.relegation": "ger.playoff.relegation",
    "soccer/ger.2.promotion.relegation": "ger.2.promotion.relegation",
    "soccer/ned.3": "ned.3",
    "soccer/ned.supercup": "ned.supercup",
    "soccer/ned.w.1": "ned.w.1",
    "soccer/ned.w.knvb_cup": "ned.w.knvb_cup",
    "soccer/sco.2": "sco.2",
    "soccer/sco.3": "sco.3",
    "soccer/sco.4": "sco.4",
    "soccer/sco.tennents": "sco.tennents",
    "soccer/sco.cis": "sco.cis",
    "soccer/sco.challenge": "sco.challenge",
    "soccer/por.taca.portugal": "por.taca.portugal",
    "soccer/cyp.1": "cyp.1",
    "soccer/usa.nwsl.cup": "usa.nwsl.cup",
    "soccer/usa.nwsl.summer.cup": "usa.nwsl.summer.cup",
    "soccer/usa.usl.l1": "usa.usl.l1",
    "soccer/usa.w.usl.1": "usa.w.usl.1",
    "soccer/usa.ncaa.m.1": "usa.ncaa.m.1",
    "soccer/usa.ncaa.w.1": "usa.ncaa.w.1",
    "soccer/concacaf.w.gold": "concacaf.w.gold",
    "soccer/concacaf.w.champions_cup": "concacaf.w.champions_cup",
    "soccer/campeones.cup": "campeones.cup",
    "soccer/can.w.nsl": "can.w.nsl",
    "soccer/mex.campeon": "mex.campeon",
    "soccer/mex.supercopa": "mex.supercopa",
    "soccer/conmebol.america_qual": "conmebol.america_qual",
    "soccer/conmebol.america.femenina": "conmebol.america.femenina",
    "soccer/global.finalissima": "global.finalissima",
    "soccer/bol.1": "bol.1",
    "soccer/ven.1": "ven.1",
    "soccer/caf.nations_qual": "caf.nations_qual",
    "soccer/aus.w.1": "aus.w.1",
    "soccer/nonfifa": "nonfifa",
    "soccer/friendly.emirates_cup": "friendly.emirates_cup",
    "soccer/global.champs_cup": "global.champs_cup",
    "soccer/generic.ussf": "generic.ussf",
}
LEAGUE_NAMES = {
    "fifa.wwc": "كأس العالم للسيدات",
    "fifa.world.u20": "كأس العالم تحت 20 سنة",
    "fifa.world.u17": "كأس العالم تحت 17 سنة",
    "fifa.wworld.u17": "كأس العالم للسيدات تحت 17 سنة",
    "fifa.cwc": "كأس العالم للأندية",
    "fifa.friendly": "مباريات دولية ودية",
    "fifa.friendly.w": "مباريات ودية للسيدات",
    "fifa.worldq": "تصفيات كأس العالم",
    "fifa.worldq.uefa": "تصفيات كأس العالم أوروبا",
    "fifa.worldq.caf": "تصفيات كأس العالم أفريقيا",
    "fifa.worldq.afc": "تصفيات كأس العالم آسيا",
    "fifa.worldq.concacaf": "تصفيات كأس العالم كونكاكاف",
    "fifa.worldq.conmebol": "تصفيات كأس العالم أمريكا الجنوبية",
    "uefa.champions_qual": "تصفيات دوري أبطال أوروبا",
    "uefa.europa_qual": "تصفيات الدوري الأوروبي",
    "uefa.europa.conf": "دوري المؤتمر الأوروبي",
    "uefa.europa.conf_qual": "تصفيات دوري المؤتمر الأوروبي",
    "uefa.super_cup": "السوبر الأوروبي",
    "uefa.wchampions": "دوري أبطال أوروبا للسيدات",
    "uefa.euro": "بطولة أمم أوروبا",
    "uefa.euroq": "تصفيات أمم أوروبا",
    "uefa.weuro": "بطولة أمم أوروبا للسيدات",
    "uefa.euro_u21": "أمم أوروبا تحت 21 سنة",
    "uefa.euro.u19": "أمم أوروبا تحت 19 سنة",
    "uefa.nations": "دوري الأمم الأوروبية",
    "uefa.w.nations": "دوري الأمم الأوروبية للسيدات",
    "eng.2": "التشامبيونشيب الإنجليزي",
    "eng.3": "الدوري الإنجليزي الدرجة الأولى",
    "eng.4": "الدوري الإنجليزي الدرجة الثانية",
    "eng.5": "الدوري الوطني الإنجليزي",
    "eng.fa": "كأس الاتحاد الإنجليزي",
    "eng.league_cup": "كأس الرابطة الإنجليزية",
    "eng.trophy": "كأس الرابطة للأندية الإنجليزية",
    "eng.w.1": "الدوري الإنجليزي للسيدات",
    "esp.2": "الدرجة الثانية الإسبانية",
    "esp.copa_del_rey": "كأس ملك إسبانيا",
    "esp.super_cup": "السوبر الإسباني",
    "esp.w.1": "الدوري الإسباني للسيدات",
    "ger.2": "الدوري الألماني الدرجة الثانية",
    "ger.dfb_pokal": "كأس ألمانيا",
    "ger.super_cup": "السوبر الألماني",
    "ita.2": "الدوري الإيطالي الدرجة الثانية",
    "ita.coppa_italia": "كأس إيطاليا",
    "ita.super_cup": "السوبر الإيطالي",
    "fra.2": "الدوري الفرنسي الدرجة الثانية",
    "fra.coupe_de_france": "كأس فرنسا",
    "fra.w.1": "الدوري الفرنسي للسيدات",
    "ned.2": "الدوري الهولندي الدرجة الثانية",
    "ned.cup": "كأس هولندا",
    "bel.1": "الدوري البلجيكي",
    "aut.1": "الدوري النمساوي",
    "gre.1": "الدوري اليوناني",
    "den.1": "الدوري الدنماركي",
    "nor.1": "الدوري النرويجي",
    "swe.1": "الدوري السويدي",
    "irl.1": "الدوري الأيرلندي",
    "rus.1": "الدوري الروسي",
    "usa.open": "كأس الولايات المتحدة",
    "usa.nwsl": "الدوري الأمريكي للسيدات",
    "usa.usl.1": "دوري USL الأمريكي",
    "concacaf.champions": "دوري أبطال كونكاكاف",
    "concacaf.leagues.cup": "كأس الدوريات",
    "concacaf.gold": "الكأس الذهبية",
    "concacaf.nations.league": "دوري أمم كونكاكاف",
    "mex.2": "الدوري المكسيكي الدرجة الثانية",
    "conmebol.libertadores": "كوبا ليبرتادوريس",
    "conmebol.sudamericana": "كوبا سود أمريكانا",
    "conmebol.recopa": "ريكوبا أمريكا الجنوبية",
    "conmebol.america": "كوبا أمريكا",
    "arg.copa": "كأس الأرجنتين",
    "bra.2": "الدوري البرازيلي الدرجة الثانية",
    "bra.copa_do_brazil": "كأس البرازيل",
    "chi.1": "الدوري التشيلي",
    "col.1": "الدوري الكولومبي",
    "par.1": "الدوري الباراغواياني",
    "per.1": "الدوري البيروفي",
    "uru.1": "الدوري الأوروغواياني",
    "ecu.1": "الدوري الإكوادوري",
    "rsa.1": "الدوري الجنوب أفريقي",
    "nga.1": "الدوري النيجيري",
    "gha.1": "الدوري الغاني",
    "afc.asian.cup": "كأس آسيا",
    "chn.1": "الدوري الصيني",
    "ind.1": "الدوري الهندي",
    "tha.1": "الدوري التايلاندي",
    "mys.1": "الدوري الماليزي",
    "idn.1": "الدوري الإندونيسي",
    "sgp.1": "الدوري السنغافوري",
    "aus.1": "الدوري الأسترالي",
    "club.friendly": "مباريات ودية للأندية",
    "fifa.friendly_u21": "مباريات دولية تحت 21 سنة",
    "fifa.u20.friendly": "مباريات دولية تحت 20 سنة",
    "fifa.shebelieves": "بطولة شي بيليفز للسيدات",
    "fifa.w.champions_cup": "كأس أبطال العالم للسيدات",
    "fifa.intercontinental_cup": "كأس القارات للأندية",
    "fifa.olympics": "كرة القدم الأولمبية",
    "fifa.w.olympics": "كرة القدم الأولمبية للسيدات",
    "fifa.worldq.ofc": "تصفيات كأس العالم أوقيانوسيا",
    "fifa.wwcq.ply": "ملحق تصفيات كأس العالم للسيدات",
    "fifa.wworldq.uefa": "تصفيات كأس العالم للسيدات أوروبا",
    "uefa.euro_u21_qual": "تصفيات أمم أوروبا تحت 21 سنة",
    "eng.charity": "درع الاتحاد الإنجليزي",
    "eng.asia_trophy": "كأس آسيا للدوري الإنجليزي",
    "eng.w.fa": "كأس الاتحاد الإنجليزي للسيدات",
    "eng.w.charity": "درع الاتحاد الإنجليزي للسيدات",
    "esp.joan_gamper": "كأس خوان جامبر",
    "esp.copa_de_la_reina": "كأس ملكة إسبانيا",
    "ger.playoff.relegation": "ملحق الصعود والهبوط الألماني",
    "ger.2.promotion.relegation": "ملحق الدرجة الثانية الألمانية",
    "ned.3": "الدوري الهولندي الدرجة الثالثة",
    "ned.supercup": "السوبر الهولندي",
    "ned.w.1": "الدوري الهولندي للسيدات",
    "ned.w.knvb_cup": "كأس هولندا للسيدات",
    "sco.2": "الدوري الاسكتلندي الدرجة الثانية",
    "sco.3": "الدوري الاسكتلندي الدرجة الثالثة",
    "sco.4": "الدوري الاسكتلندي الدرجة الرابعة",
    "sco.tennents": "كأس اسكتلندا",
    "sco.cis": "كأس الرابطة الاسكتلندية",
    "sco.challenge": "كأس التحدي الاسكتلندي",
    "por.taca.portugal": "كأس البرتغال",
    "cyp.1": "الدوري القبرصي",
    "usa.nwsl.cup": "كأس الدوري الأمريكي للسيدات",
    "usa.nwsl.summer.cup": "كأس الصيف الأمريكي المكسيكي للسيدات",
    "usa.usl.l1": "دوري USL الأمريكي الدرجة الأولى",
    "usa.w.usl.1": "الدوري الأمريكي للسيدات",
    "usa.ncaa.m.1": "دوري الجامعات الأمريكي للرجال",
    "usa.ncaa.w.1": "دوري الجامعات الأمريكي للسيدات",
    "concacaf.w.gold": "الكأس الذهبية للسيدات",
    "concacaf.w.champions_cup": "دوري أبطال كونكاكاف للسيدات",
    "campeones.cup": "كأس كامبيونيس",
    "can.w.nsl": "الدوري الكندي للسيدات",
    "mex.campeon": "كأس أبطال المكسيك",
    "mex.supercopa": "السوبر المكسيكي",
    "conmebol.america_qual": "تصفيات كوبا أمريكا",
    "conmebol.america.femenina": "كوبا أمريكا للسيدات",
    "global.finalissima": "فيناليسيما",
    "bol.1": "الدوري البوليفي",
    "ven.1": "الدوري الفنزويلي",
    "caf.nations_qual": "تصفيات كأس أمم أفريقيا",
    "aus.w.1": "الدوري الأسترالي للسيدات",
    "nonfifa": "مباريات المنتخبات غير الأعضاء في FIFA",
    "friendly.emirates_cup": "كأس الإمارات الودية",
    "global.champs_cup": "كأس الأبطال الدولية",
    "generic.ussf": "مباريات الاتحاد الأمريكي",
}

def google_news_rss_url(query, country="OM"):
    """Build Google News RSS URLs with UTF-8 percent-encoded query parameters."""
    params = urllib.parse.urlencode({
        "q": query,
        "hl": "ar",
        "gl": country,
        "ceid": country + ":ar",
    })
    return "https://news.google.com/rss/search?" + params

TRUSTED_RSS = [
    # Arabic-language publishers with direct publisher-owned RSS feeds.
    ("كووورة", "https://feeds.footballco.com/kooora/feed/6p5bsxot7te8yick"),
    ("اليوم السابع - رياضة", "https://www.youm7.com/rss/SectionRss?SectionID=298"),
    ("هسبورت", "https://www.hesport.com/feed"),
    ("الشرق الأوسط - رياضة", "https://aawsat.com/feed/sport"),
    ("سكاي نيوز عربية - رياضة", "https://www.skynewsarabia.com/web/rss.xml"),
    ("الجزيرة نت - رياضة", "https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9"),
    ("اليوم - رياضة", "https://www.alyaum.com/rssFeed/1009"),
]
TRUSTED_NEWS_HOSTS = {
    "kooora.com", "youm7.com", "hesport.com", "aawsat.com", "filgoal.com", "btolat.com", "alwatan.com.sa", "alyaum.com", "skynewsarabia.com", "aljazeera.net",
}
HEADERS = {"User-Agent": "SLOOM360-Football-Data/1.0 (+https://sloom86ss.github.io/)"}

# API-Football is used as a live-score source for competitions with verified IDs.
# Other competitions continue using the ESPN fallback below.
API_FOOTBALL_LEAGUES = {
    "soccer/eng.1": 39,       # Premier League
    "soccer/esp.1": 140,      # La Liga
    "soccer/ita.1": 135,      # Serie A
    "soccer/ger.1": 78,       # Bundesliga
    "soccer/fra.1": 61,       # Ligue 1
    "soccer/ksa.1": 307,      # Saudi Pro League
}
API_FOOTBALL_URL = "https://v3.football.api-sports.io/fixtures"

def fetch_api_football_fixtures(day, api_key):
    query = urllib.parse.urlencode({"date": day, "timezone": "Asia/Muscat"})
    request = urllib.request.Request(
        API_FOOTBALL_URL + "?" + query,
        headers={"x-apisports-key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        if response.status != 200:
            raise RuntimeError(f"API-Football HTTP {response.status}")
        payload = json.loads(response.read().decode("utf-8"))
    errors = payload.get("errors")
    if errors:
        # Never include request headers or credentials in diagnostics.
        raise RuntimeError("API-Football returned an API error: " + clean(errors))
    if not isinstance(payload.get("response"), list):
        raise RuntimeError("API-Football response has an unexpected format")
    return payload["response"]

def fetch_api_football_league_logo(league_id, api_key):
    """Fetch one competition badge independently of whether it has fixtures today."""
    query = urllib.parse.urlencode({"id": league_id})
    request = urllib.request.Request(
        "https://v3.football.api-sports.io/leagues?" + query,
        headers={"x-apisports-key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if payload.get("errors"):
        raise RuntimeError("API-Football league lookup returned an API error")
    rows = payload.get("response") or []
    if not rows:
        return ""
    logo = clean((rows[0].get("league") or {}).get("logo"))
    return logo if logo.startswith("https://") else ""

def api_football_match(item, league_name):
    fixture = item.get("fixture") or {}
    teams = item.get("teams") or {}
    home = teams.get("home") or {}
    away = teams.get("away") or {}
    if not fixture.get("id") or not home.get("name") or not away.get("name"):
        return None
    status_obj = fixture.get("status") or {}
    short = clean(status_obj.get("short")).upper()
    live_codes = {"1H", "2H", "HT", "ET", "BT", "P", "INT", "LIVE"}
    final_codes = {"FT", "AET", "PEN", "AWD", "WO", "ABD", "CANC"}
    state = "in" if short in live_codes else "post" if short in final_codes else "pre"
    elapsed = status_obj.get("elapsed")
    extra = status_obj.get("extra")
    clock = None
    if elapsed is not None:
        clock = str(elapsed) + (f"+{extra}" if extra else "") + "'"
    goals = item.get("goals") or {}
    def club(team, score):
        return {
            "id": str(team.get("id") or ""),
            "name": clean(team.get("name")),
            "short_name": clean(team.get("name")),
            "logo": clean(team.get("logo")),
            "score": str(score) if score is not None else None,
            "abbreviation": "",
        }
    venue = fixture.get("venue") or {}
    home_score, away_score = goals.get("home"), goals.get("away")
    valid_final_score = (
        short in {"FT", "AET", "PEN"}
        and isinstance(home_score, int) and not isinstance(home_score, bool) and home_score >= 0
        and isinstance(away_score, int) and not isinstance(away_score, bool) and away_score >= 0
    )
    return {
        "id": "api-football-" + str(fixture["id"]),
        "date": iso(fixture.get("date")),
        "time": iso(fixture.get("date")),
        "home": club(home, home_score),
        "away": club(away, away_score),
        "result_verified": bool(valid_final_score) if state == "post" else None,
        "result_verification": "api_football_confirmed" if valid_final_score else ("pending_confirmation" if state == "post" else "not_final"),
        "result_source": "API-Football",
        "status": state,
        "detail": clean(status_obj.get("long") or short),
        "status_detail": clean(status_obj.get("long") or short),
        "status_short": short,
        "period": 1 if short == "1H" else 2 if short in {"2H", "HT"} else None,
        "clock": clock,
        "venue": clean(venue.get("name")),
        "broadcast": None,
        "league": league_name,
    }


def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=18) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status}")
        return json.loads(response.read().decode("utf-8"))

def fetch_text(url):
    # Encode Arabic and other non-ASCII query characters before urllib creates the request.
    safe_url = urllib.parse.quote(str(url), safe="/:?&=%#[]@!$()*+,;~-._")
    req = urllib.request.Request(safe_url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=18) as response:
        return response.read()

def extract_news_image(article_url):
    """Read the publisher's own Open Graph image for a trusted football article."""
    try:
        parsed = urllib.parse.urlparse(str(article_url or ""))
        host = (parsed.hostname or "").lower()
        trusted_hosts = TRUSTED_NEWS_HOSTS
        if parsed.scheme != "https" or not any(host == domain or host.endswith("." + domain) for domain in trusted_hosts):
            return ""
        request = urllib.request.Request(article_url, headers=HEADERS)
        with urllib.request.urlopen(request, timeout=7) as response:
            page = response.read(512 * 1024).decode("utf-8", errors="replace")
        for tag in re.findall(r"<meta\b[^>]*>", page, flags=re.IGNORECASE):
            if not re.search(r"""(?:property|name)\s*=\s*["'](?:og:image|twitter:image)["']""", tag, flags=re.IGNORECASE):
                continue
            match = re.search(r"""content\s*=\s*["']([^"']+)["']""", tag, flags=re.IGNORECASE)
            if not match:
                continue
            image_url = urllib.parse.urljoin(article_url, html.unescape(match.group(1).strip()))
            image = urllib.parse.urlparse(image_url)
            if image.scheme == "https" and image.hostname:
                return image_url
    except Exception:
        return ""
    return ""

def iso(value):
    if not value:
        return None
    try:
        parsed = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=UTC)
        return parsed.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
    except Exception:
        try:
            parsed = email.utils.parsedate_to_datetime(str(value))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=UTC)
            return parsed.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
        except Exception:
            return None

def clean(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()


NON_ASSOCIATION_FOOTBALL_PATTERN = re.compile(
    r"(?:كرة\s+القدم\s+(?:الأمريكية|الامريكية)|كرة\s+قدم\s+أمريكية|الكرة\s+الأمريكية|american\s+football|flag\s+football|\bNFL\b|rugby(?:\s+(?:league|union))?)",
    re.IGNORECASE,
)


def is_association_football_news(item):
    """Reject American football/rugby stories from the association-football news feed."""
    if not isinstance(item, dict):
        return False
    text = clean(f"{item.get('headline') or ''} {item.get('description') or ''}")
    return bool(text) and not NON_ASSOCIATION_FOOTBALL_PATTERN.search(text)

def translate_news_to_arabic(value):
    """Translate an English news field to Arabic; preserve source text on failure."""
    value = clean(value)
    if not value or re.search(r"[\u0600-\u06FF]", value):
        return value
    try:
        query = urllib.parse.urlencode({"client": "gtx", "sl": "auto", "tl": "ar", "dt": "t", "q": value[:1200]})
        request = urllib.request.Request("https://translate.googleapis.com/translate_a/single?" + query, headers=HEADERS)
        with urllib.request.urlopen(request, timeout=7) as response:
            payload = json.loads(response.read().decode("utf-8"))
        translated = "".join(part[0] for part in (payload[0] or []) if part and part[0])
        return translated if re.search(r"[\u0600-\u06FF]", translated) else value
    except Exception:
        return value

def logo_for(team):
    logos = team.get("logos") or []
    if logos:
        return logos[0].get("href") or ""
    return ""

# TheSportsDB is a secondary artwork source only. ESPN/API-Football remain
# responsible for fixtures and scores; never replace a valid provider logo.
THESPORTSDB_BASE = "https://www.thesportsdb.com/api/v1/json/123"

def _team_key(value):
    return re.sub(r"[^a-z0-9]+", "", clean(value).lower())

def thesportsdb_team_logo(team_name):
    query = urllib.parse.urlencode({"t": team_name})
    payload = fetch_json(f"{THESPORTSDB_BASE}/searchteams.php?{query}")
    records = payload.get("teams") or []
    wanted = _team_key(team_name)
    for record in records:
        if _team_key(record.get("strTeam")) != wanted:
            continue
        logo = clean(record.get("strTeamBadge") or record.get("strTeamLogo"))
        if logo.startswith("https://"):
            return logo
    return ""

def thesportsdb_league_logo(league_name):
    query = urllib.parse.urlencode({"l": league_name})
    payload = fetch_json(f"{THESPORTSDB_BASE}/search_all_leagues.php?{query}")
    records = payload.get("countries") or payload.get("leagues") or []
    wanted = _team_key(league_name)
    for record in records:
        if _team_key(record.get("strLeague")) != wanted:
            continue
        logo = clean(record.get("strBadge") or record.get("strLogo"))
        if logo.startswith("https://"):
            return logo
    return ""

def enrich_highlightly_match_logos(matches, max_requests=18):
    # Prioritize missing competition badges, then missing team badges.
    # Exact-name matching avoids assigning artwork to a similarly named club.
    league_targets = {}
    team_targets = {}
    for match in matches:
        league_name = clean(match.get("league"))
        if league_name and not clean(match.get("league_logo")):
            league_targets.setdefault(_team_key(league_name), (league_name, []))[1].append(match)
        for side in ("home", "away"):
            team = match.get(side) or {}
            name = clean(team.get("name"))
            if name and not clean(team.get("logo")):
                team_targets.setdefault(_team_key(name), (name, []))[1].append(team)

    requests_made = 0
    league_added = 0
    team_added = 0
    for key, (name, targets) in league_targets.items():
        if requests_made >= max_requests:
            break
        try:
            logo = thesportsdb_league_logo(name)
        except Exception:
            logo = ""
        requests_made += 1
        if logo:
            for target in targets:
                target["league_logo"] = logo
                target["league_logo_source"] = "TheSportsDB"
            league_added += 1

    for key, (name, targets) in team_targets.items():
        if requests_made >= max_requests:
            break
        try:
            logo = thesportsdb_team_logo(name)
        except Exception:
            logo = ""
        requests_made += 1
        if logo:
            for target in targets:
                target["logo"] = logo
                target["logo_source"] = "TheSportsDB"
            team_added += len(targets)

    print(f"Highlightly artwork fallback: {league_added} league badges and {team_added} team badges added; {requests_made} lookups.")
    return league_added, team_added

def _league_match_key(value):
    """Unicode-safe exact competition-name key; never fuzzy-match a different league."""
    value = clean(value).casefold()
    value = re.sub(r"[\u064b-\u065f\u0670]", "", value)
    return re.sub(r"[^\w]+", "", value, flags=re.UNICODE)


HIGHLIGHTLY_LEAGUE_ALIASES = {
    # Explicit, competition-specific names only. Generic "Premier League",
    # "Ligue 1", "Serie A", and "Bundesliga" are intentionally not global aliases.
    "englishpremierleague": "soccer/eng.1",
    "laliga": "soccer/esp.1",
    "saudiproleague": "soccer/ksa.1",
    "saudipremierleague": "soccer/ksa.1",
    "uefachampionsleague": "soccer/uefa.champions",
    "uefaeuropaleague": "soccer/uefa.europa",
    "uefaeuropaconferenceleague": "soccer/uefa.europa.conf",
    "facup": "soccer/eng.fa",
    "copadelrey": "soccer/esp.copa_del_rey",
    "coppaitalia": "soccer/ita.coppa_italia",
    "dfbpokal": "soccer/ger.dfb_pokal",
    "coupedefrance": "soccer/fra.coupe_de_france",
}

HIGHLIGHTLY_COUNTRY_LEAGUE_ALIASES = {
    ("england", "premierleague"): "soccer/eng.1",
    ("spain", "laliga"): "soccer/esp.1",
    ("italy", "seriea"): "soccer/ita.1",
    ("germany", "bundesliga"): "soccer/ger.1",
    ("france", "ligue1"): "soccer/fra.1",
    ("saudiarabia", "saudiproleague"): "soccer/ksa.1",
    ("saudiarabia", "saudipremierleague"): "soccer/ksa.1",
    ("indonesia", "liga1"): "soccer/idn.1",
    ("southafrica", "premiersoccerleague"): "soccer/rsa.1",
    ("southafrica", "premierleague"): "soccer/rsa.1",
    ("portugal", "primeiraliga"): "soccer/por.1",
    ("portugal", "ligaportugal"): "soccer/por.1",
    ("scotland", "premiership"): "soccer/sco.1",
    ("turkey", "superlig"): "soccer/tur.1",
    ("japan", "j1league"): "soccer/jpn.1",
    ("brazil", "seriea"): "soccer/bra.1",
    ("brazil", "brasileiraoseriea"): "soccer/bra.1",
    ("argentina", "ligaprofesional"): "soccer/arg.1",
    ("unitedstates", "majorleaguesoccer"): "soccer/usa.1",
}

HIGHLIGHTLY_ALIAS_COUNTRIES = {
    "englishpremierleague": "england",
    "laliga": "spain",
    "saudiproleague": "saudiarabia",
    "saudipremierleague": "saudiarabia",
    "uefachampionsleague": "europe",
    "uefaeuropaleague": "europe",
    "uefaeuropaconferenceleague": "europe",
    "facup": "england",
    "copadelrey": "spain",
    "coppaitalia": "italy",
    "dfbpokal": "germany",
    "coupedefrance": "france",
}


def _highlightly_country_key(value):
    key = re.sub(r"[^a-z0-9]+", "", clean(value).casefold())
    aliases = {
        "uk": "england",
        "unitedkingdom": "england",
        "usa": "unitedstates",
        "us": "unitedstates",
        "ksa": "saudiarabia",
        "uae": "unitedarabemirates",
        "turkiye": "turkey",
    }
    return aliases.get(key, key)


def _highlightly_competition_key(incoming, leagues):
    """Resolve a provider competition only when country and league identify one supported league."""
    raw_name = clean(incoming.get("league")) if isinstance(incoming, dict) else clean(incoming)
    country = _highlightly_country_key(incoming.get("country")) if isinstance(incoming, dict) else ""
    alias_key = re.sub(r"[^a-z0-9]+", "", raw_name.casefold())
    target = HIGHLIGHTLY_COUNTRY_LEAGUE_ALIASES.get((country, alias_key))
    if target in (leagues or {}):
        return target

    target = HIGHLIGHTLY_LEAGUE_ALIASES.get(alias_key)
    expected_country = HIGHLIGHTLY_ALIAS_COUNTRIES.get(alias_key)
    if target in (leagues or {}) and (not country or not expected_country or country == expected_country):
        return target
    if target and country and expected_country and country != expected_country:
        return None

    name_key = _league_match_key(raw_name)
    if not name_key:
        return None
    candidates = [
        key for key, league in (leagues or {}).items()
        if isinstance(league, dict) and _league_match_key(league.get("name")) == name_key
    ]
    return candidates[0] if len(candidates) == 1 else None



def retain_recent_highlightly_matches(previous_matches, previous_updated_at, leagues):
    """Keep only recent, country-resolved Highlightly fixtures through the five-minute ESPN refresh."""
    retained = []
    seen = set()
    for item in previous_matches or []:
        if not isinstance(item, dict):
            continue
        status = str(item.get("status") or "").lower()
        if status not in {"pre", "in", "post"}:
            continue
        fetched_value = item.get("fetched_at") or previous_updated_at
        fetched_stamp = iso(fetched_value)
        if not fetched_stamp:
            continue
        try:
            fetched_at = dt.datetime.fromisoformat(fetched_stamp.replace("Z", "+00:00")).astimezone(UTC)
        except (TypeError, ValueError):
            continue
        age = NOW - fetched_at
        if age < -dt.timedelta(minutes=5):
            continue
        max_age = (
            dt.timedelta(hours=36) if status == "post"
            else dt.timedelta(minutes=15) if status == "in"
            else dt.timedelta(hours=6)
        )
        if age > max_age:
            continue
        if not _highlightly_competition_key(item, leagues):
            continue
        identity = fixture_identity(item)
        if not identity or identity in seen:
            continue
        seen.add(identity)
        record = dict(item)
        record["fetched_at"] = fetched_stamp
        retained.append(record)
    return retained

def remove_misplaced_highlightly_matches(leagues):
    """Remove old Highlightly fixtures whose country/competition no longer resolves to their league."""
    removed = 0
    for league_key, league in (leagues or {}).items():
        if not isinstance(league, dict):
            continue
        kept = []
        for match in league.get("matches") or []:
            if isinstance(match, dict) and match.get("result_source") == "Highlightly":
                resolved = _highlightly_competition_key(match, leagues)
                if resolved != league_key:
                    removed += 1
                    continue
            kept.append(match)
        league["matches"] = kept
    if removed:
        print(f"Removed {removed} Highlightly fixtures with unsupported or mismatched competition identity.")
    return removed


def merge_highlightly_league_matches(leagues, matches):
    """Add only country-verified competition fixtures; never overwrite an existing score."""
    remove_misplaced_highlightly_matches(leagues)
    added = 0
    ambiguous = 0
    unmatched = 0
    for incoming in matches or []:
        league_key = _highlightly_competition_key(incoming, leagues)
        if not league_key:
            unmatched += 1
            continue
        league = leagues[league_key]
        if not clean(league.get("logo")) and clean(incoming.get("league_logo")):
            league["logo"] = incoming["league_logo"]
            league["logo_source"] = "Highlightly (exact competition mapping)"
        identity = fixture_identity(incoming)
        if not identity:
            continue
        existing = {fixture_identity(item) for item in (league.get("matches") or [])}
        if identity in existing:
            # Preserve the existing provider's score/status. Fill artwork only when absent.
            for current in league.get("matches") or []:
                if fixture_identity(current) == identity:
                    if not current.get("league_logo") and incoming.get("league_logo"):
                        current["league_logo"] = incoming["league_logo"]
                        current["league_logo_source"] = "Highlightly"
                    for side in ("home", "away"):
                        current_team = current.get(side) or {}
                        incoming_team = incoming.get(side) or {}
                        if not current_team.get("logo") and incoming_team.get("logo"):
                            current_team["logo"] = incoming_team["logo"]
                            current_team["logo_source"] = "Highlightly"
                    break
            continue
        record = dict(incoming)
        record["league_key"] = league_key
        record["result_source"] = "Highlightly"
        # A provider's final state/score is not independently verified here.
        if record.get("status") == "post":
            record["result_verified"] = False
            record["result_verification"] = "pending_independent_confirmation"
        league.setdefault("matches", []).append(record)
        league["matches"].sort(key=lambda item: item.get("date") or item.get("time") or "")
        league["updated_at"] = NOW_ISO
        league["stale"] = False
        added += 1

    print(f"Highlightly league mapping: {added} new fixtures added; {unmatched} unmatched and {ambiguous} ambiguous competitions skipped.")
    return {"added": added, "unmatched": unmatched, "ambiguous": ambiguous}


def enrich_missing_team_logos(leagues, max_requests=18):
    # Free TheSportsDB search is limited to one result per team query.
    # Exact normalized-name matching prevents assigning a rival's badge.
    cache = {}
    requests_made = 0
    enriched = 0
    targets = []
    for league in leagues.values():
        for match in league.get("matches") or []:
            for side in ("home", "away"):
                club = match.get(side) or {}
                if not club.get("logo") and club.get("name"):
                    targets.append(club)
        for team in league.get("teams") or []:
            if not team.get("logo") and team.get("name"):
                targets.append(team)
        for row in league.get("standings") or []:
            if not row.get("logo") and row.get("name"):
                targets.append(row)
    for target in targets:
        name = clean(target.get("name"))
        key = _team_key(name)
        if not key:
            continue
        if key not in cache:
            if requests_made >= max_requests:
                break
            try:
                cache[key] = thesportsdb_team_logo(name)
            except Exception:
                cache[key] = ""
            requests_made += 1
            time.sleep(0.12)
        if cache[key]:
            target["logo"] = cache[key]
            target["logo_source"] = "TheSportsDB"
            enriched += 1
    print(f"TheSportsDB artwork fallback: {enriched} missing team logos filled; {requests_made} lookups.")
    return enriched

def event_match(event, league_name):
    competitions = event.get("competitions") or []
    if not competitions:
        return None
    comp = competitions[0]
    competitors = comp.get("competitors") or []
    home = next((x for x in competitors if x.get("homeAway") == "home"), None)
    away = next((x for x in competitors if x.get("homeAway") == "away"), None)
    if not home or not away:
        return None
    status = (event.get("status") or {}).get("type") or {}
    state = status.get("state")
    status_name = (status.get("name") or "").lower()
    if state not in ("pre", "in", "post"):
        state = "pre" if "sched" in status_name else "post" if "final" in status_name else "pre"
    def club(c):
        t = c.get("team") or {}
        score = c.get("score")
        return {
            "id": str(t.get("id") or ""),
            "name": clean(t.get("displayName") or t.get("name")),
            "short_name": clean(t.get("shortDisplayName") or t.get("abbreviation") or t.get("name")),
            "logo": logo_for(t),
            "score": str(score) if score is not None else None,
            "abbreviation": clean(t.get("abbreviation")),
        }
    broadcasts = []
    for item in comp.get("broadcasts") or []:
        names = item.get("names") or []
        broadcasts.extend(clean(x) for x in names if clean(x))
    detail = clean(status.get("shortDetail") or status.get("detail") or status.get("description"))
    home_record, away_record = club(home), club(away)
    # ESPN supplies the fallback score, but a numeric score alone is not
    # independent confirmation. Keep completed ESPN-only fixtures pending.
    espn_final_valid = False
    return {
        "id": str(event.get("id") or ""),
        "date": iso(event.get("date")),
        "time": iso(event.get("date")),
        "home": home_record,
        "away": away_record,
        "result_verified": bool(espn_final_valid) if state == "post" else None,
        "result_verification": "espn_final_validated" if espn_final_valid else ("pending_independent_confirmation" if state == "post" else "not_final"),
        "result_source": "ESPN",
        "status": state,
        "detail": detail,
        "status_detail": clean(status.get("detail") or status.get("description")),
        "status_short": clean(status.get("shortDetail") or status.get("name")),
        "period": (event.get("status") or {}).get("period"),
        "clock": (event.get("status") or {}).get("displayClock"),
        "venue": clean((comp.get("venue") or {}).get("fullName")),
        "broadcast": "، ".join(dict.fromkeys(broadcasts)) or None,
        "league": league_name,
    }

def parse_teams(payload):
    result = []
    sports = payload.get("sports") or []
    for sport in sports:
        for league in sport.get("leagues") or []:
            for item in league.get("teams") or []:
                t = item.get("team") or item
                name = clean(t.get("displayName") or t.get("name"))
                if name:
                    result.append({"id": str(t.get("id") or ""), "name": name,
                                   "short_name": clean(t.get("shortDisplayName") or t.get("abbreviation") or name),
                                   "logo": logo_for(t), "abbreviation": clean(t.get("abbreviation"))})
    return result

def parse_standings(payload):
    entries = []
    def walk(node):
        if isinstance(node, dict):
            for item in node.get("entries") or []:
                team = item.get("team") or {}
                stats = {x.get("name"): x.get("displayValue", x.get("value")) for x in item.get("stats") or []}
                name = clean(team.get("displayName") or team.get("name"))
                if name:
                    entries.append({
                        "name": name, "logo": logo_for(team),
                        "rank": str(stats.get("rank") or stats.get("playoffSeed") or len(entries)+1),
                        "played": str(stats.get("gamesPlayed") or stats.get("played") or "—"),
                        "points": str(stats.get("points") or "—"),
                        "wins": str(stats.get("wins") or "—"),
                        "draws": str(stats.get("ties") or stats.get("draws") or "—"),
                        "losses": str(stats.get("losses") or "—"),
                        "goal_difference": str(stats.get("pointDifferential") or "—"),
                    })
            for value in node.values():
                if isinstance(value, (dict, list)):
                    walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)
    walk(payload)
    unique = {}
    for row in entries:
        unique[row["name"]] = row
    return sorted(unique.values(), key=lambda x: int(x["rank"]) if x["rank"].isdigit() else 999)

# GNews free-tier guard: at most 10 Arabic sports articles per hourly run (24 calls/day).
def fetch_gnews_news(api_key):
    """Fetch up to 10 Arabic sports headlines from the GNews free tier."""
    query = urllib.parse.urlencode({"category": "sports", "lang": "ar", "max": 10})
    request = urllib.request.Request(
        "https://gnews.io/api/v4/top-headlines?" + query,
        headers={"X-Api-Key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    with urllib.request.urlopen(request, timeout=18) as response:
        payload = json.loads(response.read().decode("utf-8"))
    articles = []
    for item in payload.get("articles") or []:
        headline = clean(item.get("title"))
        link = clean(item.get("url"))
        published = iso(item.get("publishedAt"))
        source = clean((item.get("source") or {}).get("name")) or "GNews"
        description = clean(item.get("description"))
        if not headline or not link.startswith("https://") or not published:
            continue
        image_url = clean(item.get("image"))
        articles.append({
            "headline": headline, "description": description[:450], "link": link,
            "image": image_url if image_url.startswith("https://") else "",
            "published": published, "fetched_at": NOW_ISO,
            "source": source + " عبر GNews", "discovery_source": "GNews",
            "category": "news",
        })
    return articles

# Highlightly clips are fetched server-side through the scheduled updater.
def fetch_highlightly_highlights(api_key):
    """Fetch one Muscat-day highlights page; never expose the API key."""
    day = (NOW + dt.timedelta(hours=4)).date().isoformat()
    query = urllib.parse.urlencode({"date": day, "timezone": "Asia/Muscat", "limit": 40, "offset": 0})
    request = urllib.request.Request(
        "https://soccer.highlightly.net/highlights?" + query,
        headers={"x-rapidapi-key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    with urllib.request.urlopen(request, timeout=18) as response:
        if response.status != 200:
            raise RuntimeError(f"Highlightly HTTP {response.status}")
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        raise RuntimeError("Highlightly returned an unexpected highlights format")
    clips = []
    for item in payload.get("data") or []:
        if not isinstance(item, dict):
            continue
        url = clean(item.get("url"))
        if not url.startswith("https://"):
            continue
        match = item.get("match") if isinstance(item.get("match"), dict) else {}
        home = match.get("homeTeam") if isinstance(match.get("homeTeam"), dict) else {}
        away = match.get("awayTeam") if isinstance(match.get("awayTeam"), dict) else {}
        league = match.get("league") if isinstance(match.get("league"), dict) else {}
        clips.append({
            "id": str(item.get("id") or ""),
            "type": clean(item.get("type")) or "UNVERIFIED",
            "title": clean(item.get("title")),
            "description": clean(item.get("description"))[:500],
            "url": url,
            "embedUrl": clean(item.get("embedUrl")) if clean(item.get("embedUrl")).startswith("https://") else "",
            "imgUrl": clean(item.get("imgUrl")) if clean(item.get("imgUrl")).startswith("https://") else "",
            "channel": clean(item.get("channel")),
            "source": clean(item.get("source")),
            "match": {
                "id": str(match.get("id") or ""),
                "date": iso(match.get("date")),
                "homeTeam": {"name": clean(home.get("name")), "logo": clean(home.get("logo")) if clean(home.get("logo")).startswith("https://") else ""},
                "awayTeam": {"name": clean(away.get("name")), "logo": clean(away.get("logo")) if clean(away.get("logo")).startswith("https://") else ""},
                "league": {"name": clean(league.get("name")), "logo": clean(league.get("logo")) if clean(league.get("logo")).startswith("https://") else ""},
            },
            "fetched_at": NOW_ISO,
            "provider": "Highlightly",
        })
    return clips

def fetch_highlightly_matches(api_key):
    """Fetch today's fixtures and live scores in Muscat time; keep the API key server-side."""
    day = (NOW + dt.timedelta(hours=4)).date().isoformat()
    query = urllib.parse.urlencode({"date": day, "timezone": "Asia/Muscat", "limit": 100, "offset": 0})
    request = urllib.request.Request(
        "https://soccer.highlightly.net/matches?" + query,
        headers={"x-rapidapi-key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    with urllib.request.urlopen(request, timeout=18) as response:
        if response.status != 200:
            raise RuntimeError(f"Highlightly matches HTTP {response.status}")
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        raise RuntimeError("Highlightly returned an unexpected matches format")

    matches = []
    for item in payload.get("data") or []:
        if not isinstance(item, dict):
            continue
        home = item.get("homeTeam") if isinstance(item.get("homeTeam"), dict) else {}
        away = item.get("awayTeam") if isinstance(item.get("awayTeam"), dict) else {}
        league = item.get("league") if isinstance(item.get("league"), dict) else {}
        state = item.get("state") if isinstance(item.get("state"), dict) else {}
        score = state.get("score") if isinstance(state.get("score"), dict) else {}
        description = clean(state.get("description"))
        status_lower = description.lower()
        if status_lower in ("first half", "half time", "halftime", "second half", "extra time", "penalties", "in progress", "break"):
            status = "in"
        elif status_lower in ("finished", "finished after penalties", "finished after extra time", "awarded"):
            status = "post"
        else:
            status = "pre"
        current_score = clean(score.get("current"))
        home_score, away_score = (None, None)
        score_parts = re.split(r"\s*[-–:]\s*", current_score, maxsplit=1) if current_score else []
        if len(score_parts) == 2:
            home_score, away_score = score_parts
        def team_record(team, team_score):
            logo = clean(team.get("logo"))
            return {
                "id": str(team.get("id") or ""),
                "name": clean(team.get("name")),
                "short_name": clean(team.get("name")),
                "logo": logo if logo.startswith("https://") else "",
                "score": team_score,
                "abbreviation": "",
            }
        match_date = iso(item.get("date"))
        if not match_date or not home.get("name") or not away.get("name"):
            continue
        league_logo = clean(league.get("logo"))
        matches.append({
            "id": "highlightly-" + str(item.get("id") or ""),
            "provider_id": str(item.get("id") or ""),
            "date": match_date,
            "time": match_date,
            "home": team_record(home, home_score),
            "away": team_record(away, away_score),
            "status": status,
            "detail": description,
            "status_detail": description,
            "status_short": description,
            "period": None,
            "clock": str(state.get("clock")) if state.get("clock") is not None else "",
            "venue": "",
            "broadcast": None,
            "league": clean(league.get("name")),
            "league_id": str(league.get("id") or ""),
            "league_logo": league_logo if league_logo.startswith("https://") else "",
            "country": clean((item.get("country") or {}).get("name")) if isinstance(item.get("country"), dict) else "",
            "provider": "Highlightly",
            "fetched_at": NOW_ISO,
        })
    return matches

def parse_rss(source, url):
    raw = fetch_text(url)
    root = ET.fromstring(raw)
    items = []
    image_attempts = 0
    for item in root.findall(".//item")[:25]:
        headline = clean(item.findtext("title"))
        link = clean(item.findtext("link"))
        published = iso(item.findtext("pubDate"))
        raw_description = item.findtext("description") or ""
        description = clean(re.sub(r"<[^>]+>", " ", raw_description))
        if not headline or not link.startswith("https://") or not published:
            continue
        article_host = (urllib.parse.urlparse(link).hostname or "").lower()
        if not any(article_host == domain or article_host.endswith("." + domain) for domain in TRUSTED_NEWS_HOSTS):
            continue
        if not re.search(r"[\u0600-\u06FF]", headline):
            continue
        article_path = urllib.parse.urlparse(link).path.lower()
        if source in ("سكاي نيوز عربية - رياضة", "الجزيرة نت - رياضة") and "/sport" not in article_path:
            continue
        category_text = (headline + " " + description).lower()
        category = "transfers" if any(k in category_text for k in ("transfer", "signing", "deal agreed", "loan move", "joins", "signs for", "انتقال", "صفقة", "تعاقد")) else "news"
        publisher_node = item.find("source")
        publisher = clean(publisher_node.text) if source == "Google News" and publisher_node is not None else ""
        display_source = (publisher + " عبر Google News") if publisher else source
        image_url = ""
        # Prefer publisher-supplied RSS artwork (Media RSS, Atom enclosure, or an image in the feed description).
        for child in item.iter():
            if child is item:
                continue
            tag_name = child.tag.lower()
            if tag_name.endswith(("thumbnail", "content", "enclosure")):
                candidate = clean(child.attrib.get("url") or child.attrib.get("href"))
                media_type = clean(child.attrib.get("type")).lower()
                is_image = media_type.startswith("image/") or tag_name.endswith("thumbnail") or bool(re.search(r"\.(?:jpe?g|png|webp|avif)(?:[?#]|$)", candidate, re.I))
                if candidate.startswith("https://") and is_image:
                    image_url = candidate
                    break
        if not image_url:
            image_match = re.search(r"""<img\b[^>]*?(?:src|data-src)\s*=\s*["']([^"']+)["']""", raw_description, re.I)
            if image_match:
                candidate = urllib.parse.urljoin(link, html.unescape(image_match.group(1).strip()))
                if candidate.startswith("https://"):
                    image_url = candidate
        if not image_url and image_attempts < 3:
            image_attempts += 1
            image_url = extract_news_image(link)
        items.append({"headline": headline, "description": description[:900], "link": link,
                      "image": image_url, "published": published, "fetched_at": NOW_ISO, "source": display_source,
                      "discovery_source": source, "category": category})
    return items

def fixture_identity(match):
    """Strict cross-provider fixture key; no fuzzy team-name matching."""
    home = str((match.get("home") or {}).get("name") or "").strip().casefold()
    away = str((match.get("away") or {}).get("name") or "").strip().casefold()
    stamp = iso(match.get("date") or match.get("time") or "")
    if not home or not away or not stamp:
        return None
    try:
        kickoff = dt.datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(UTC)
    except (TypeError, ValueError):
        return None
    return (home, away, kickoff.replace(second=0, microsecond=0).isoformat())




def retain_recent_highlightly_finals(current_matches, previous_matches, previous_updated_at, max_age_hours=36):
    """Retain only recently fetched prior-day finals so yesterday can still be independently verified."""
    cutoff = NOW - dt.timedelta(hours=max_age_hours)
    merged = []
    seen = set()

    for item in current_matches or []:
        if not isinstance(item, dict):
            continue
        record = dict(item)
        record.setdefault("fetched_at", NOW_ISO)
        identity = fixture_identity(record)
        if identity:
            seen.add(identity)
        merged.append(record)

    for item in previous_matches or []:
        if not isinstance(item, dict) or str(item.get("status") or "").lower() != "post":
            continue
        fetched_value = item.get("fetched_at") or previous_updated_at
        fetched_stamp = iso(fetched_value)
        if not fetched_stamp:
            continue
        try:
            fetched_at = dt.datetime.fromisoformat(fetched_stamp.replace("Z", "+00:00")).astimezone(UTC)
        except (TypeError, ValueError):
            continue
        if fetched_at < cutoff or fetched_at > NOW + dt.timedelta(minutes=5):
            continue
        record = dict(item)
        record["fetched_at"] = fetched_stamp
        identity = fixture_identity(record)
        if not identity or identity in seen:
            continue
        seen.add(identity)
        merged.append(record)

    return merged

def fetch_api_football_window(api_days, api_key):
    """Fetch each date independently; preserve successful days if another date fails."""
    fixtures = []
    successful_days = []
    failed_days = []
    for api_day in api_days:
        try:
            day_fixtures = fetch_api_football_fixtures(api_day, api_key)
        except Exception as day_error:
            failed_days.append(f"{api_day}: {type(day_error).__name__}: {day_error}")
            continue
        successful_days.append(api_day)
        fixtures.extend(day_fixtures or [])
    if not successful_days:
        raise RuntimeError("all fixture-date requests failed: " + " | ".join(failed_days))
    return fixtures, successful_days, failed_days


def _verified_score_pair(match):
    """Return a safe non-negative score pair, or None for missing/invalid values."""
    scores = []
    for side in ("home", "away"):
        raw = (match.get(side) or {}).get("score")
        if isinstance(raw, bool):
            return None
        value = str(raw).strip() if raw is not None else ""
        if not re.fullmatch(r"\d+", value):
            return None
        number = int(value)
        if number > 9007199254740991:
            return None
        scores.append(number)
    return tuple(scores)


def verify_espn_finals_with_highlightly(leagues, highlightly_matches):
    """Verify ESPN finals only when exact competition, fixture, kickoff, and score all agree."""
    candidates = {}
    for item in highlightly_matches or []:
        if not isinstance(item, dict) or str(item.get("status") or "").lower() != "post":
            continue
        league_key = _highlightly_competition_key(item, leagues)
        identity = fixture_identity(item)
        scores = _verified_score_pair(item)
        if league_key and identity and scores is not None:
            candidates.setdefault((league_key, identity), set()).add(scores)

    confirmed = 0
    disagreements = 0
    ambiguous = 0
    for league_key, league in (leagues or {}).items():
        if not isinstance(league, dict):
            continue
        for match in league.get("matches") or []:
            if not isinstance(match, dict) or match.get("status") != "post":
                continue
            if match.get("result_verified") is True or match.get("result_source") != "ESPN":
                continue
            identity = fixture_identity(match)
            options = candidates.get((league_key, identity)) if identity else None
            if not options:
                continue
            if len(options) != 1:
                ambiguous += 1
                continue
            espn_scores = _verified_score_pair(match)
            if espn_scores is None:
                continue
            highlightly_scores = next(iter(options))
            if espn_scores == highlightly_scores:
                match["result_verified"] = True
                match["result_verification"] = "highlightly_confirmed"
                match["result_source"] = "ESPN+Highlightly"
                confirmed += 1
            else:
                match["result_verified"] = False
                match["result_verification"] = "provider_score_disagreement"
                disagreements += 1
    return {"confirmed": confirmed, "disagreements": disagreements, "ambiguous": ambiguous}

def main():
    if not DATA_FILE.exists():
        raise SystemExit("data.json is missing; refusing to create an incomplete dataset.")
    old = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    leagues = old.get("leagues") or {}
    updated = dict(old)
    successful = 0
    errors = []

    # Fetch today's and tomorrow's fixtures in two API calls per run. This keeps
    # request usage modest on limited API-Football plans while ESPN remains the
    # fallback for other dates and competitions.
    api_football_key = os.environ.get("API_FOOTBALL_KEY", "").strip()
    api_football_by_league = {}
    api_football_league_logos = {}
    api_football_ok = False
    muscat_today = (NOW + dt.timedelta(hours=4)).date()
    muscat_day_key = muscat_today.isoformat()
    suspended_until = str(old.get("api_football_suspended_until") or "")
    if api_football_key and suspended_until == muscat_day_key:
        errors.append("API-Football account previously reported suspended; skipped retries for Muscat day.")
        print("API-Football suspended for today; ESPN fallback retained without another API request.")
    elif api_football_key:
        try:
            api_days = [(muscat_today - dt.timedelta(days=1)).strftime("%Y-%m-%d"),
                        muscat_today.strftime("%Y-%m-%d"),
                        (muscat_today + dt.timedelta(days=1)).strftime("%Y-%m-%d")]
            # Use stable public badge URLs; do not spend six extra API calls on league artwork.
            api_fixture_items, successful_api_days, failed_api_days = fetch_api_football_window(api_days, api_football_key)
            for fixture_item in api_fixture_items:
                league_info = fixture_item.get("league") or {}
                league_id = league_info.get("id")
                slug = next((k for k, value in API_FOOTBALL_LEAGUES.items()
                             if value == league_id), None)
                if not slug:
                    continue
                old_league = leagues.get(slug) or {}
                league_logo = clean(league_info.get("logo"))
                if league_logo.startswith("https://"):
                    api_football_league_logos[slug] = league_logo
                arabic_league_name = old_league.get("name") or LEAGUE_NAMES.get(slug.split("/")[-1], slug)
                match = api_football_match(fixture_item, arabic_league_name)
                if match:
                    api_football_by_league.setdefault(slug, []).append(match)
            api_football_ok = True
            updated.pop("api_football_suspended_until", None)
            print(
                "API-Football connected: "
                f"{len(successful_api_days)}/{len(api_days)} date requests succeeded; "
                f"{sum(len(items) for items in api_football_by_league.values())} fixtures "
                f"across {len(api_football_by_league)} mapped competitions."
            )
            if failed_api_days:
                print("API-Football partial-date warnings: " + " | ".join(failed_api_days))
        except Exception as api_error:
            diagnostic = f"{type(api_error).__name__}: {api_error}"
            if any(token in diagnostic.lower() for token in ("suspend", "account suspended", "http 401", "http 403")):
                updated["api_football_suspended_until"] = muscat_day_key
            errors.append("API-Football unavailable; ESPN fallback retained: " + diagnostic)
            print("API-Football unavailable; retaining ESPN data. Diagnostic: " + diagnostic)
    else:
        errors.append("API_FOOTBALL_KEY is not configured; ESPN fallback retained.")
        print("API_FOOTBALL_KEY=MISSING; ESPN fallback retained.")

    for key, slug in LEAGUES.items():
        previous = dict(leagues.get(key) or {})
        league_name = previous.get("name") or LEAGUE_NAMES.get(slug, key)
        base_url = f"{BASE}/{urllib.parse.quote(slug, safe='.')}"
        try:
            # Query one calendar day at a time. ESPN rejects some multi-day
            # date ranges for selected competitions (notably UEFA Conference League).
            day_events = {}
            successful_days = []
            failed_days = []
            date_fallback_used = False
            for day in DATE_KEYS:
                try:
                    scoreboard = fetch_json(base_url + "/scoreboard?" + urllib.parse.urlencode({"dates": day, "limit": 100}))
                except urllib.error.HTTPError as day_error:
                    if day_error.code == 400 and not date_fallback_used:
                        date_fallback_used = True
                        try:
                            # Retry once without the optional date filter for feeds that reject it.
                            scoreboard = fetch_json(base_url + "/scoreboard?" + urllib.parse.urlencode({"limit": 100}))
                            successful_days.append(day + " (provider default fallback)")
                        except Exception as fallback_error:
                            failed_days.append((day, "HTTP 400; default scoreboard fallback failed: " + str(fallback_error)))
                            continue
                    else:
                        failed_days.append((day, str(day_error)))
                        continue
                except Exception as day_error:
                    failed_days.append((day, str(day_error)))
                    continue
                else:
                    successful_days.append(day)
                # Competition artwork is metadata on the scoreboard response;
                # capture it independently of whether any fixtures exist today.
                # Discard ESPN's generic placeholder badge; it is not a competition crest.
                if "default-team-logo" in clean(previous.get("logo")).lower():
                    previous.pop("logo", None)
                    previous.pop("logo_source", None)
                for competition_meta in scoreboard.get("leagues") or []:
                    logo_candidates = competition_meta.get("logos") or []
                    logo_url = next((clean(item.get("href") or item.get("url"))
                                     for item in logo_candidates
                                     if isinstance(item, dict)
                                     and clean(item.get("href") or item.get("url")).startswith("https://")
                                     and "default-team-logo" not in clean(item.get("href") or item.get("url")).lower()), "")
                    if logo_url:
                        previous["logo"] = logo_url
                        previous["logo_source"] = "ESPN"
                        break
                for event in scoreboard.get("events") or []:
                    if isinstance(event, dict) and event.get("id"):
                        day_events[str(event["id"])] = event
            if not successful_days:
                details = "; ".join(f"scoreboard[{day}]: {message}" for day, message in failed_days)
                raise RuntimeError(f"all {len(DATE_KEYS)} date requests failed: {details}")
            events = list(day_events.values())
            matches = [m for m in (event_match(e, league_name) for e in events) if m]
            if failed_days:
                errors.append(f"{key} scoreboard partial: {len(successful_days)}/{len(DATE_KEYS)} date requests succeeded")
            previous["matches"] = sorted(matches, key=lambda x: x.get("date") or "")
            # Keep the site's Arabic competition label; ESPN's provider label is often English.
            previous["name"] = league_name
            previous["category"] = "football"
            previous["updated_at"] = NOW_ISO
            previous["stale"] = False
            successful += 1
            try:
                teams = parse_teams(fetch_json(base_url + "/teams?limit=100")) if previous.get("teams") else []
                if teams:
                    previous["teams"] = teams
            except Exception as exc:
                errors.append(f"{key} teams: {exc}")
            try:
                # ESPN soccer standings are served from /apis/v2/, not /apis/site/v2/ used by scoreboard/teams.
                standings_url = f"https://site.api.espn.com/apis/v2/sports/soccer/{urllib.parse.quote(slug, safe='.')}/standings"
                table = parse_standings(fetch_json(standings_url)) if previous.get("standings") else []
                if table:
                    previous["standings"] = table
            except Exception as exc:
                errors.append(f"{key} standings: {exc}")
            leagues[key] = previous
        except Exception as exc:
            previous["stale"] = True
            leagues[key] = previous
            errors.append(f"{key} scoreboard: {exc}")
        time.sleep(0.15)

    # Prefer API-Football for the supported leagues on today/tomorrow, while
    # retaining ESPN matches outside those dates and as a full fallback.
    if api_football_ok:
        api_window = {
            ((NOW + dt.timedelta(hours=4)).date() - dt.timedelta(days=1)).isoformat(),
            (NOW + dt.timedelta(hours=4)).date().isoformat(),
            ((NOW + dt.timedelta(hours=4)).date() + dt.timedelta(days=1)).isoformat(),
        }
        for league_key, api_league_id in API_FOOTBALL_LEAGUES.items():
            previous = dict(leagues.get(league_key) or {})
            if not previous:
                continue
            # API-Sports publishes competition artwork by its stable league ID.
            # Never substitute a club badge or another competition's crest.
            verified_badge = api_football_league_logos.get(league_key) or (
                f"https://media.api-sports.io/football/leagues/{api_league_id}.png"
            )
            if verified_badge.startswith("https://"):
                previous["logo"] = verified_badge
                previous["logo_source"] = "API-Football"
            api_matches = api_football_by_league.get(league_key, [])
            api_keys = {fixture_identity(match) for match in api_matches}
            retained = []
            for match in previous.get("matches") or []:
                match_date = iso(match.get("date") or match.get("time"))
                if not match_date:
                    retained.append(match)
                    continue
                match_day = (dt.datetime.fromisoformat(match_date.replace("Z", "+00:00")) +
                             dt.timedelta(hours=4)).date().isoformat()
                # Keep ESPN fixtures outside the API window and any fixture in the
                # window that API-Football did not return. Exact identity only.
                if match_day not in api_window or fixture_identity(match) not in api_keys:
                    retained.append(match)
            merged = retained + api_matches
            unique = {}
            for match in merged:
                identity = fixture_identity(match)
                key = identity or ("id", str(match.get("id") or ""))
                if key[0] == "id" and not key[1]:
                    key = ("anonymous", str(len(unique)))
                unique[key] = match
            previous["matches"] = sorted(unique.values(), key=lambda x: x.get("date") or "")
            previous["updated_at"] = NOW_ISO
            previous["stale"] = False
            leagues[league_key] = previous

    # Publish verified league badges independently from the live-fixture API call.
    # A temporary fixtures endpoint failure must never suppress competition artwork.
    for league_key, api_league_id in API_FOOTBALL_LEAGUES.items():
        league_record = dict(leagues.get(league_key) or {})
        if not league_record:
            continue
        badge_url = api_football_league_logos.get(league_key) or (
            f"https://media.api-sports.io/football/leagues/{api_league_id}.png"
        )
        if badge_url.startswith("https://"):
            league_record["logo"] = badge_url
            league_record["logo_source"] = "API-Football"
            leagues[league_key] = league_record

    # Fill only missing club badges from TheSportsDB; scores and fixtures are untouched.
    thesportsdb_logos_added = enrich_missing_team_logos(leagues)

    # Highlightly: one matches request and one highlights request per hourly refresh.
    # Both use the server-side secret; never publish the key in data.json or browser code.
    highlightly_key = os.environ.get("HIGHLIGHTLY_API_KEY", "").strip()
    if highlightly_key:
        try:
            fresh_highlightly_matches = fetch_highlightly_matches(highlightly_key)
            highlightly_matches = retain_recent_highlightly_finals(
                fresh_highlightly_matches,
                old.get("highlightly_matches") or [],
                old.get("highlightly_matches_updated_at"),
                max_age_hours=36,
            )
            enrich_highlightly_match_logos(highlightly_matches, max_requests=18)
            merge_highlightly_league_matches(leagues, highlightly_matches)
            updated["highlightly_matches"] = highlightly_matches
            updated["highlightly_matches_updated_at"] = NOW_ISO
            updated["highlightly_matches_provider"] = "Highlightly"
            verification = verify_espn_finals_with_highlightly(leagues, highlightly_matches)
            print(
                "Highlightly independent final-score check: "
                f"{verification['confirmed']} confirmed, "
                f"{verification['disagreements']} disagreements, "
                f"{verification['ambiguous']} ambiguous."
            )
            print(f"Highlightly matches connected: {len(highlightly_matches)} fixtures received.")
        except Exception as exc:
            errors.append("Highlightly matches: " + str(exc))
            print("Highlightly matches request failed; retaining previously published matches.")
        try:
            clips = fetch_highlightly_highlights(highlightly_key)
            updated["highlights"] = clips
            updated["highlights_updated_at"] = NOW_ISO
            updated["highlights_provider"] = "Highlightly"
            print(f"Highlightly connected: {len(clips)} clips received.")
        except Exception as exc:
            errors.append("Highlightly highlights: " + str(exc))
            print("Highlightly highlights request failed; retaining previously published clips.")
    else:
        print("HIGHLIGHTLY_API_KEY=MISSING; Highlightly matches and highlights skipped.")

    news = []
    # GNews is called once per scheduled hourly refresh (10 results maximum).
    # Keep only Arabic football stories whose final publisher domain is trusted.
    gnews_key = os.environ.get("GNEWS_API_KEY", "").strip()
    if gnews_key:
        try:
            gnews_items = fetch_gnews_news(gnews_key)
            publisher_names = {
                "kooora.com": "كووورة",
                "youm7.com": "اليوم السابع",
                "hesport.com": "هسبورت",
                "aawsat.com": "الشرق الأوسط",
                "filgoal.com": "FilGoal",
                "btolat.com": "بطولات",
                "alwatan.com.sa": "الوطن",
                "alyaum.com": "اليوم",
                "skynewsarabia.com": "سكاي نيوز عربية",
                "aljazeera.net": "الجزيرة نت",
            }
            football_terms = re.compile(
                r"(كرة القدم|الدوري|دوري|كأس|كاس|نادي|الهلال|النصر|الاتحاد|الأهلي|الاهلي|"
                r"ريال مدريد|برشلونة|ليفربول|مانشستر|رونالدو|ميسي|صلاح|انتقال|صفقة|مدرب|لاعب|"
                r"football|soccer|champions league|premier league|transfer|goal|goals)",
                re.I,
            )
            accepted = 0
            for item in gnews_items:
                host = (urllib.parse.urlparse(clean(item.get("link"))).hostname or "").lower()
                domain = next((d for d in TRUSTED_NEWS_HOSTS if host == d or host.endswith("." + d)), "")
                if not domain or not football_terms.search((item.get("headline") or "") + " " + (item.get("description") or "")):
                    continue
                item["source"] = publisher_names.get(domain, domain)
                news.append(item)
                accepted += 1
            print(f"GNews: {len(gnews_items)} Arabic sports candidates; {accepted} trusted Arabic football stories accepted.")
        except Exception as exc:
            errors.append("GNews Arabic sports: " + str(exc))
            print("GNews request failed; continuing with publisher RSS feeds.")
    else:
        print("GNEWS_API_KEY=MISSING; continuing with publisher RSS feeds.")

    # Direct RSS feeds from Arabic publishers remain the primary editorial source.
    for source, url in TRUSTED_RSS:
        try:
            news.extend(parse_rss(source, url))
        except Exception as exc:
            errors.append(f"{source} RSS: {exc}")

    dedup = {}
    cutoff = NOW - dt.timedelta(hours=12)
    for item in news:
        published = iso(item.get("published"))
        if not published:
            continue
        when = dt.datetime.fromisoformat(published.replace("Z", "+00:00"))
        if when > NOW + dt.timedelta(hours=1) or when < cutoff:
            continue
        dedup[item["link"]] = item
    fresh_news = sorted(dedup.values(), key=lambda x: x["published"], reverse=True)[:100]
    # Do not retain cached foreign articles or translate English publishers into Arabic.
    fresh_news = [
        item for item in fresh_news
        if re.search(r"[\u0600-\u06FF]", clean(item.get("headline")))
        and is_association_football_news(item)
        and (lambda host: any(host == domain or host.endswith("." + domain) for domain in TRUSTED_NEWS_HOSTS))(
            (urllib.parse.urlparse(clean(item.get("link"))).hostname or "").lower()
        )
    ]

    # Enrich the first 24 visible stories with the publisher's own Open Graph image.
    # Keep lookups bounded and sequential; no paid image API or third-party hotlink catalog is used.
    image_lookups = 0
    for item in fresh_news[:24]:
        image_url = clean(item.get("image"))
        if image_url.startswith("https://"):
            continue
        extracted = extract_news_image(item.get("link"))
        image_lookups += 1
        if extracted:
            item["image"] = extracted
        if image_lookups >= 16:
            break
    print(f"News image enrichment: {sum(1 for item in fresh_news[:24] if clean(item.get('image')).startswith('https://'))}/24 top stories have publisher/RSS images; {image_lookups} bounded page lookups.")

    if successful == 0:
        raise SystemExit("All scoreboard sources failed; keeping the previous data.json unchanged.")
    # League-level ESPN editorial headlines are English-language legacy content.
    # Keep the dedicated Arabic publisher feed as the only source for the Arabic news section.
    for league in leagues.values():
        league["news"] = []

    score_provider = "API-Football (supported leagues) + ESPN fallback" if api_football_ok else "ESPN public API"
    updated["provider"] = score_provider + " + Highlightly highlights + TheSportsDB artwork fallback + Arabic publisher RSS"
    updated["artwork_provider"] = "TheSportsDB (missing club logos only; exact team-name match)" if thesportsdb_logos_added else "ESPN/API-Football logos; TheSportsDB fallback enabled"
    updated["timezone"] = "Asia/Muscat"
    updated["generated_at"] = NOW_ISO
    updated["leagues"] = leagues
    updated["news_sources"] = fresh_news
    updated["news_sources_updated_at"] = NOW_ISO if fresh_news else old.get("news_sources_updated_at")
    updated["news_errors"] = errors[:30]
    DATA_FILE.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {successful}/{len(LEAGUES)} leagues; {len(fresh_news)} recent news items; {len(errors)} warnings.")

if __name__ == "__main__":
    main()
