#!/usr/bin/env python3
"""Refresh SLOOM365 football data from API-Football and trusted Arabic news feeds.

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
# No ESPN, OpenLigaDB, Highlightly, or other match-data fallback is used.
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
    # Keep API request usage bounded; no fallback provider is queried.
    api_football_key = os.environ.get("API_FOOTBALL_KEY", "").strip()
    api_football_by_league = {}
    api_football_league_logos = {}
    api_football_ok = False
    muscat_today = (NOW + dt.timedelta(hours=4)).date()
    muscat_day_key = muscat_today.isoformat()
    suspended_until = str(old.get("api_football_suspended_until") or "")
    if api_football_key and suspended_until == muscat_day_key:
        errors.append("API-Football account previously reported suspended; skipped retries for Muscat day.")
        print("API-Football suspended for today; no alternative provider will be queried.")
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
            errors.append("API-Football unavailable; previous dataset retained: " + diagnostic)
            print("API-Football unavailable; no fallback provider will be used. Diagnostic: " + diagnostic)
    else:
        errors.append("API_FOOTBALL_KEY is not configured; previous dataset retained.")
        print("API_FOOTBALL_KEY=MISSING; no fallback provider will be used.")

    # API-Football is the only live fixture and score provider.
    # Competitions outside its explicitly mapped coverage remain listed but have no stale fixtures.
    for key, slug in LEAGUES.items():
        previous = dict(leagues.get(key) or {})
        league_name = previous.get("name") or LEAGUE_NAMES.get(slug, key)
        previous["name"] = league_name
        previous["category"] = "football"
        previous["matches"] = []
        previous["standings"] = []
        previous["stale"] = True
        previous.pop("live_checked_at", None)
        previous.pop("live_refresh_error", None)
        if key in API_FOOTBALL_LEAGUES and api_football_ok:
            previous["matches"] = sorted(api_football_by_league.get(key, []), key=lambda x: x.get("date") or "")
            previous["updated_at"] = NOW_ISO
            previous["stale"] = False
            previous["score_source"] = "API-Football"
            successful += 1
        else:
            previous.pop("score_source", None)
        leagues[key] = previous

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
        raise SystemExit("API-Football did not provide a usable refresh; keeping the previous data.json unchanged.")
    # Keep the dedicated Arabic publisher feed as the only source for the news section.
    for league in leagues.values():
        league["news"] = []

    updated["provider"] = "API-Football + Arabic publisher RSS"
    updated["artwork_provider"] = "API-Football competition and club logos; existing static badges retained where available"
    updated["timezone"] = "Asia/Muscat"
    updated["generated_at"] = NOW_ISO
    updated["leagues"] = leagues
    updated["news_sources"] = fresh_news
    updated["news_sources_updated_at"] = NOW_ISO if fresh_news else old.get("news_sources_updated_at")
    updated["news_errors"] = errors[:30]
    DATA_FILE.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {successful}/{len(API_FOOTBALL_LEAGUES)} API-Football mapped leagues; {len(fresh_news)} recent news items; {len(errors)} warnings.")

if __name__ == "__main__":
    main()
