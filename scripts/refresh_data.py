#!/usr/bin/env python3
"""Refresh SLOOM360 football data from public ESPN endpoints and trusted RSS feeds.

The updater never fabricates a result. A failed league request preserves its previous
payload and marks that league stale so the website can hide it.
"""
import datetime as dt
import email.utils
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

TRUSTED_RSS = [
    ("BBC Sport", "https://feeds.bbci.co.uk/sport/football/rss.xml"),
    ("The Guardian", "https://www.theguardian.com/football/rss"),
    ("Sky Sports", "https://www.skysports.com/rss/11095"),
    # Arabic football publishers discovered through Google News RSS; article links open on the publisher site.
    ("Google News", "https://news.google.com/rss/search?q=site%3Akooora.com+%D9%83%D8%B1%D8%A9+%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=OM&ceid=OM:ar"),
    ("Google News", "https://news.google.com/rss/search?q=site%3Afilgoal.com+%D9%83%D8%B1%D8%A9+%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=EG&ceid=EG:ar"),
    ("Google News", "https://news.google.com/rss/search?q=site%3Aaljazeera.net%2Fsport+%D9%83%D8%B1%D8%A9+%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=OM&ceid=OM:ar"),
    ("Google News", "https://news.google.com/rss/search?q=site%3Ahesport.com+%D9%83%D8%B1%D8%A9+%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=MA&ceid=MA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=site%3Aalyaum.com+%D8%B1%D9%8A%D8%A7%D8%B6%D8%A9+%D9%83%D8%B1%D8%A9&hl=ar&gl=SA&ceid=SA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=site%3Askynewsarabia.com%2Fsport+%D9%83%D8%B1%D8%A9+%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=AE&ceid=AE:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D9%83%D8%B1%D8%A9%20%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=OM&ceid=OM:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%86%D8%AA%D9%82%D8%A7%D9%84%D8%A7%D8%AA%20%D9%83%D8%B1%D8%A9%20%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=SA&ceid=SA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%20%D9%83%D8%B1%D8%A9%20%D8%A7%D9%84%D9%82%D8%AF%D9%85&hl=ar&gl=SA&ceid=SA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D8%A5%D9%85%D8%A7%D8%B1%D8%A7%D8%AA%D9%8A&hl=ar&gl=AE&ceid=AE:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%AF%D9%88%D8%B1%D9%8A%20%D9%86%D8%AC%D9%88%D9%85%20%D9%82%D8%B7%D8%B1&hl=ar&gl=QA&ceid=QA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A&hl=ar&gl=EG&ceid=EG:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%AF%D9%88%D8%B1%D9%8A%20%D9%86%D8%AC%D9%88%D9%85%20%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82&hl=ar&gl=IQ&ceid=IQ:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D8%B9%D9%85%D8%A7%D9%86%D9%8A&hl=ar&gl=OM&ceid=OM:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A&hl=ar&gl=KW&ceid=KW:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%D9%8A&hl=ar&gl=MA&ceid=MA:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D8%AA%D9%88%D9%86%D8%B3%D9%8A&hl=ar&gl=TN&ceid=TN:ar"),
    ("Google News", "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A%20%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%D9%8A&hl=ar&gl=DZ&ceid=DZ:ar"),
]
HEADERS = {"User-Agent": "SLOOM360-Football-Data/1.0 (+https://sloom86ss.github.io/)"}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=18) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status}")
        return json.loads(response.read().decode("utf-8"))

def fetch_text(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=18) as response:
        return response.read()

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

def has_arabic(value):
    return bool(re.search(r"[\u0600-\u06FF]", str(value or "")))


def arabic_news_source(source, publisher=""):
    """Return an Arabic publisher label; never leak English-only source names into the Arabic feed."""
    publisher = clean(publisher)
    if publisher and has_arabic(publisher):
        return publisher + " عبر Google News"
    labels = {
        "BBC Sport": "بي بي سي سبورت",
        "The Guardian": "الغارديان",
        "Sky Sports": "سكاي سبورتس",
        "Google News": "مصادر رياضية عربية",
    }
    return labels.get(source, "مصادر رياضية عربية")


def clean(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()

def logo_for(team):
    """Return an HTTPS team crest across ESPN's alternate response shapes."""
    logos = team.get("logos") or []
    if isinstance(logos, dict):
        logos = [logos]
    for item in logos:
        if isinstance(item, dict):
            href = item.get("href") or item.get("url") or ""
            if href.startswith("https://"):
                return href
    direct = team.get("logo") or team.get("crest") or ""
    if isinstance(direct, dict):
        direct = direct.get("href") or direct.get("url") or ""
    if isinstance(direct, str) and direct.startswith("https://"):
        return direct
    return ""

def league_logo_for(scoreboard):
    """Extract the competition badge supplied by the ESPN scoreboard payload."""
    for item in scoreboard.get("leagues") or []:
        if not isinstance(item, dict):
            continue
        logos = item.get("logos") or []
        if isinstance(logos, dict):
            logos = [logos]
        for logo in logos:
            if isinstance(logo, dict):
                href = logo.get("href") or logo.get("url") or ""
                if href.startswith("https://"):
                    return href
        direct = item.get("logo") or ""
        if isinstance(direct, dict):
            direct = direct.get("href") or direct.get("url") or ""
        if isinstance(direct, str) and direct.startswith("https://"):
            return direct
    return ""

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
    return {
        "id": str(event.get("id") or ""),
        "date": iso(event.get("date")),
        "time": iso(event.get("date")),
        "home": club(home),
        "away": club(away),
        "status": state,
        # A completed ESPN score is not independently verified until the
        # same fixture and score are confirmed by API-Football below.
        "result_verified": False,
        "result_verification": "pending_api_football",
        "detail": detail,
        "status_detail": clean(status.get("detail") or status.get("description")),
        "status_short": clean(status.get("shortDetail") or status.get("name")),
        "period": (event.get("status") or {}).get("period"),
        "clock": (event.get("status") or {}).get("displayClock"),
        "venue": clean((comp.get("venue") or {}).get("fullName")),
        "broadcast": "، ".join(dict.fromkeys(broadcasts)) or None,
        "league": league_name,
    }

def api_football_team_key(value):
    """Conservative name key: normalize accents/punctuation, but do not fuzzy-match."""
    import unicodedata
    value = unicodedata.normalize("NFKD", clean(value)).encode("ascii", "ignore").decode("ascii").lower()
    tokens = re.findall(r"[a-z0-9]+", value)
    ignored = {"fc", "cf", "sc", "afc", "ac", "club", "football"}
    return " ".join(token for token in tokens if token not in ignored)


def fetch_api_football_verification(old, errors):
    """Fetch one global date window per Muscat day, then reuse its cached fixtures."""
    api_key = os.environ.get("API_FOOTBALL_KEY", "").strip()
    local_today = NOW.astimezone(dt.timezone(dt.timedelta(hours=4))).date().isoformat()
    cached = old.get("api_football_verification") or {}
    if not api_key:
        errors.append("API-Football verification skipped: API_FOOTBALL_KEY is not available to this workflow.")
        return cached.get("fixtures") or [], cached

    if cached.get("checked_on") == local_today:
        # A successful response or a confirmed suspended account is not retried
        # every five minutes. A suspension needs account-owner action, not polling.
        if cached.get("status") in {"ok", "account_suspended"}:
            return cached.get("fixtures") or [], cached
        if cached.get("status") == "error":
            try:
                last_attempt = dt.datetime.fromisoformat(
                    str(cached.get("checked_at", "")).replace("Z", "+00:00")
                )
                age_seconds = (NOW - last_attempt).total_seconds()
                if 0 <= age_seconds < 30 * 60:
                    return cached.get("fixtures") or [], cached
            except (TypeError, ValueError):
                pass

    local_yesterday = (dt.date.fromisoformat(local_today) - dt.timedelta(days=1)).isoformat()
    params = urllib.parse.urlencode({
        "from": local_yesterday,
        "to": local_today,
        "timezone": "Asia/Muscat",
    })
    request = urllib.request.Request(
        "https://v3.football.api-sports.io/fixtures?" + params,
        headers={"x-apisports-key": api_key, "User-Agent": HEADERS["User-Agent"]},
    )
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            payload = json.loads(response.read().decode("utf-8"))
        api_errors = payload.get("errors")
        if api_errors:
            raise RuntimeError(clean(api_errors)[:300])
        normalized = []
        for item in payload.get("response") or []:
            if not isinstance(item, dict):
                continue
            fixture = item.get("fixture") or {}
            teams = item.get("teams") or {}
            goals = item.get("goals") or {}
            status = (fixture.get("status") or {}).get("short") or ""
            home = teams.get("home") or {}
            away = teams.get("away") or {}
            date_value = iso(fixture.get("date"))
            try:
                home_goals = int(goals.get("home"))
                away_goals = int(goals.get("away"))
            except (TypeError, ValueError):
                home_goals = away_goals = None
            if not date_value or not home.get("name") or not away.get("name"):
                continue
            normalized.append({
                "fixture_id": fixture.get("id"),
                "date": date_value,
                "status": status,
                "home": clean(home.get("name")),
                "away": clean(away.get("name")),
                "home_key": api_football_team_key(home.get("name")),
                "away_key": api_football_team_key(away.get("name")),
                "home_score": home_goals,
                "away_score": away_goals,
            })
        cached = {
            "checked_on": local_today,
            "checked_at": NOW_ISO,
            "status": "ok",
            "fixtures": normalized,
            "fixture_count": len(normalized),
        }
        print(f"API-Football daily verification cache refreshed: {len(normalized)} fixtures.")
        return normalized, cached
    except Exception as exc:
        # Record the failed attempt for this local day so a 5-minute ESPN refresh
        # schedule cannot burn the free API quota by retrying the same failure.
        error_text = clean(exc)[:300]
        suspended = "suspended" in error_text.lower() or "account is suspended" in error_text.lower()
        failed = {
            "checked_on": local_today,
            "checked_at": NOW_ISO,
            "status": "account_suspended" if suspended else "error",
            "error": error_text,
            "fixtures": cached.get("fixtures") or [],
            "fixture_count": len(cached.get("fixtures") or []),
        }
        errors.append("API-Football verification request failed: " + error_text[:250])
        return failed["fixtures"], failed


def verify_finished_match(match, api_fixtures, api_source_status="ok"):
    """Verify only an exact home/away name pair, close kickoff, and finished status."""
    if match.get("status") != "post":
        return
    if api_source_status != "ok":
        # Distinguish an unavailable verification provider from a genuine
        # no-match result; never label an API outage as an unmatched fixture.
        match["result_verified"] = False
        match["result_verification"] = "api_source_unavailable"
        return
    try:
        espn_home = int(match.get("home", {}).get("score"))
        espn_away = int(match.get("away", {}).get("score"))
    except (TypeError, ValueError):
        match["result_verified"] = False
        match["result_verification"] = "missing_score"
        return
    if espn_home < 0 or espn_away < 0:
        match["result_verified"] = False
        match["result_verification"] = "invalid_score"
        return

    home_key = api_football_team_key(match.get("home", {}).get("name"))
    away_key = api_football_team_key(match.get("away", {}).get("name"))
    match_date = iso(match.get("date"))
    if not home_key or not away_key or not match_date:
        match["result_verified"] = False
        match["result_verification"] = "insufficient_match_identity"
        return

    try:
        match_time = dt.datetime.fromisoformat(match_date.replace("Z", "+00:00"))
    except ValueError:
        match["result_verified"] = False
        match["result_verification"] = "invalid_match_date"
        return

    candidates = []
    reversed_candidates = []
    for fixture in api_fixtures:
        if fixture.get("status") not in {"FT", "AET", "PEN"}:
            continue
        direct_order = fixture.get("home_key") == home_key and fixture.get("away_key") == away_key
        reversed_order = fixture.get("home_key") == away_key and fixture.get("away_key") == home_key
        if not direct_order and not reversed_order:
            continue
        try:
            fixture_time = dt.datetime.fromisoformat(fixture["date"].replace("Z", "+00:00"))
        except (KeyError, ValueError):
            continue
        if abs((fixture_time - match_time).total_seconds()) > 4 * 60 * 60:
            continue
        (candidates if direct_order else reversed_candidates).append(fixture)

    if not candidates and len(reversed_candidates) == 1:
        # A reversed home/away pair is evidence of a fixture identity conflict,
        # never permission to swap scores or infer a winner.
        match["result_verified"] = False
        match["result_verification"] = "orientation_conflict"
        match["api_football_fixture_id"] = reversed_candidates[0].get("fixture_id")
        return
    if len(candidates) != 1:
        match["result_verified"] = False
        match["result_verification"] = "unmatched" if not candidates else "ambiguous_match"
        return

    fixture = candidates[0]
    api_home = fixture.get("home_score")
    api_away = fixture.get("away_score")
    match["api_football_fixture_id"] = fixture.get("fixture_id")
    match["api_football_score"] = {"home": api_home, "away": api_away}
    if api_home is None or api_away is None:
        match["result_verified"] = False
        match["result_verification"] = "api_score_missing"
    elif api_home < 0 or api_away < 0:
        match["result_verified"] = False
        match["result_verification"] = "api_score_invalid"
    elif (espn_home, espn_away) == (api_home, api_away):
        match["result_verified"] = True
        match["result_verification"] = "verified"
        match["result_verified_by"] = "API-Football"
    else:
        # Keep ESPN's original score visible, but flag the discrepancy for review.
        match["result_verified"] = False
        match["result_verification"] = "conflict"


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

def rss_image_url(item, raw_description=""):
    """Choose the best publisher-supplied HTTPS image from RSS media and HTML."""
    candidates = []
    for node in item.iter():
        local_name = str(node.tag).rsplit("}", 1)[-1].lower()
        attrs = node.attrib
        candidate = attrs.get("url") or attrs.get("href")
        if local_name in ("thumbnail", "content", "enclosure", "image") and candidate:
            mime = str(attrs.get("type") or "").lower()
            extension = urllib.parse.urlsplit(candidate).path.lower()
            if local_name == "enclosure" and not (mime.startswith("image/") or re.search(r"\.(?:jpe?g|png|webp|gif|avif)$", extension, re.I)):
                continue
            if mime and local_name in ("content", "image") and not mime.startswith("image/"):
                continue
            if re.search(r"\.(?:mp4|webm|mp3|m4a|aac)$", extension, re.I):
                continue
            width = int(attrs.get("width") or 0) if str(attrs.get("width") or "").isdigit() else 0
            height = int(attrs.get("height") or 0) if str(attrs.get("height") or "").isdigit() else 0
            candidates.append((width * height, clean(candidate)))
        if local_name in ("description", "encoded", "content") and node.text:
            raw_description += " " + node.text

    # Parse publisher HTML image attributes and choose the largest srcset variant.
    for match in re.finditer(
        r"""(?:src|data-src|data-original|data-lazy-src|data-image)\s*=\s*["']([^"'\s]+)|(?:srcset|data-srcset)\s*=\s*["']([^"']+)""",
        raw_description, re.I
    ):
        if match.group(1):
            values = [(0, clean(match.group(1)))]
        else:
            values = []
            for entry in (match.group(2) or "").split(","):
                parts = entry.strip().split()
                if not parts:
                    continue
                descriptor = parts[1] if len(parts) > 1 else "1x"
                score_match = re.match(r"([0-9.]+)(w|x)?$", descriptor)
                score = float(score_match.group(1)) if score_match else 1.0
                values.append((score, clean(parts[0])))
        for score, value in values:
            if urllib.parse.urlsplit(value).scheme == "https":
                candidates.append((int(score * 1000000), value))

    valid = [(area, url) for area, url in candidates
             if urllib.parse.urlsplit(url).scheme == "https"
             and urllib.parse.urlsplit(url).hostname]
    if not valid:
        return ""
    return max(enumerate(valid), key=lambda pair: (pair[1][0], -pair[0]))[1][1]


def espn_article_image(article):
    """Return an HTTPS image explicitly attached to an ESPN article, never a guessed image."""
    candidates = article.get("images") or []
    if isinstance(candidates, dict):
        candidates = [candidates]
    if isinstance(article.get("image"), str):
        candidates = [{"url": article["image"]}] + candidates
    usable = []
    for entry in candidates:
        if not isinstance(entry, dict):
            continue
        url = clean(entry.get("url") or entry.get("href"))
        parsed = urllib.parse.urlsplit(url)
        if parsed.scheme != "https" or not parsed.hostname:
            continue
        width = int(entry.get("width") or 0) if str(entry.get("width") or "").isdigit() else 0
        height = int(entry.get("height") or 0) if str(entry.get("height") or "").isdigit() else 0
        usable.append((width * height, url))
    return max(usable, default=(0, ""))[1]


def parse_rss(source, url):
    raw = fetch_text(url)
    root = ET.fromstring(raw)
    items = []
    for item in root.findall(".//item")[:25]:
        headline = clean(item.findtext("title"))
        link = clean(item.findtext("link"))
        published = iso(item.findtext("pubDate"))
        raw_description = item.findtext("description") or ""
        image_url = rss_image_url(item, raw_description)
        description = clean(re.sub(r"<[^>]+>", " ", raw_description))
        # The public news feed is Arabic-only; never publish untranslated English headlines.
        if not headline or not has_arabic(headline) or not link.startswith("https://") or not published:
            continue
        category_text = (headline + " " + description).lower()
        category = "transfers" if any(k in category_text for k in ("transfer", "signing", "deal agreed", "loan move", "joins", "signs for", "انتقال", "صفقة", "تعاقد")) else "news"
        publisher_node = item.find("source")
        publisher = clean(publisher_node.text) if source == "Google News" and publisher_node is not None else ""
        display_source = arabic_news_source(source, publisher)
        if not has_arabic(description):
            description = ""
        items.append({"headline": headline, "description": description[:900], "link": link,
                      "image": image_url, "published": published, "fetched_at": NOW_ISO, "source": display_source,
                      "discovery_source": source, "category": category})
    return items

LEADER_COMPETITIONS = {
    "eng.1", "esp.1", "ita.1", "ger.1", "fra.1",
    "ned.1", "por.1", "usa.1", "uefa.champions",
    "uefa.europa", "uefa.europa.conf",
}

def parse_leaders(payload, slug):
    """Normalize ESPN leader rows across flat and nested athlete response shapes."""
    categories = payload.get("categories") or []
    result = {"competition": slug, "season": payload.get("season") or {}, "updated_at": NOW_ISO}
    for category in categories:
        if not isinstance(category, dict):
            continue
        category_name = clean(category.get("name") or category.get("display_name")).lower()
        display_name = clean(category.get("display_name") or category.get("name")).lower()
        if "goal" in category_name or "goal" in display_name:
            key = "goals"
        elif "assist" in category_name or "assist" in display_name:
            key = "assists"
        else:
            continue
        rows = []
        for item in category.get("leaders") or []:
            if not isinstance(item, dict):
                continue
            athlete = item.get("athlete") or item.get("player") or item
            if not isinstance(athlete, dict):
                continue
            name = clean(athlete.get("fullName") or athlete.get("displayName") or athlete.get("name") or item.get("name"))
            if not name:
                continue
            team = item.get("team") or athlete.get("team") or {}
            if not isinstance(team, dict):
                team = {}
            stats = item.get("statistics") or {}
            raw_value = item.get("value", item.get("displayValue"))
            if raw_value is None and isinstance(stats, dict):
                raw_value = stats.get(key) or stats.get("total")
            try:
                value = float(str(raw_value).replace(",", "").strip())
            except (TypeError, ValueError):
                continue
            headshot = athlete.get("headshot") or {}
            photos = athlete.get("photos") or []
            photo_url = headshot.get("href") if isinstance(headshot, dict) else ""
            if not photo_url and photos and isinstance(photos[0], dict):
                photo_url = photos[0].get("href") or photos[0].get("url")
            team_logos = team.get("logos") or []
            team_logo = team_logos[0].get("href") if team_logos and isinstance(team_logos[0], dict) else ""
            appearances = item.get("matches") or item.get("appearances")
            if appearances is None and isinstance(stats, dict):
                appearances = stats.get("appearances") or stats.get("gamesPlayed")
            rows.append({
                "rank": item.get("rank") or item.get("ranking"),
                "athlete_id": str(athlete.get("id") or item.get("athlete_id") or ""),
                "name": name,
                "photo": photo_url if isinstance(photo_url, str) and photo_url.startswith("https://") else "",
                "team": clean(team.get("displayName") or team.get("name")),
                "team_id": str(team.get("id") or team.get("team_id") or ""),
                "team_logo": team_logo if isinstance(team_logo, str) and team_logo.startswith("https://") else "",
                "matches": appearances,
                "value": value,
                "display_value": clean(item.get("displayValue") or raw_value),
            })
        result[key] = rows
    return result if result.get("goals") or result.get("assists") else None

def main():
    if not DATA_FILE.exists():
        raise SystemExit("data.json is missing; refusing to create an incomplete dataset.")
    old = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    leagues = old.get("leagues") or {}
    updated = dict(old)
    successful = 0
    errors = []
    api_fixtures, api_cache = fetch_api_football_verification(old, errors)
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
            league_logo = previous.get("logo") or ""
            for day in DATE_KEYS:
                try:
                    scoreboard = fetch_json(base_url + "/scoreboard?" + urllib.parse.urlencode({"dates": day, "limit": 100}))
                    league_logo = league_logo or league_logo_for(scoreboard)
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
                for event in scoreboard.get("events") or []:
                    if isinstance(event, dict) and event.get("id"):
                        day_events[str(event["id"])] = event
            if not successful_days:
                details = "; ".join(f"scoreboard[{day}]: {message}" for day, message in failed_days)
                raise RuntimeError(f"all {len(DATE_KEYS)} date requests failed: {details}")
            events = list(day_events.values())
            matches = [m for m in (event_match(e, league_name) for e in events) if m]
            for match in matches:
                verify_finished_match(match, api_fixtures, api_cache.get("status", "unavailable"))
            if failed_days:
                # Keep prior fixtures for dates ESPN failed to return; a partial
                # response must never erase valid games from those calendar days.
                failed_date_keys = {day for day, _message in failed_days}
                known_ids = {str(match.get("id") or "") for match in matches}
                for old_match in previous.get("matches") or []:
                    old_date = iso(old_match.get("date") or old_match.get("time"))
                    old_day_key = old_date[:10].replace("-", "") if old_date else ""
                    old_id = str(old_match.get("id") or "")
                    if old_day_key in failed_date_keys and old_id and old_id not in known_ids:
                        matches.append(old_match)
                        known_ids.add(old_id)
                errors.append(f"{key} scoreboard partial: {len(successful_days)}/{len(DATE_KEYS)} date requests succeeded; preserved fixtures for failed dates")
            previous["matches"] = sorted(matches, key=lambda x: x.get("date") or "")
            if league_logo:
                previous["logo"] = league_logo
            # Keep the site's Arabic competition label; ESPN's provider label is often English.
            previous["name"] = league_name
            previous["category"] = "football"
            previous["updated_at"] = NOW_ISO
            previous["stale"] = False
            previous["partial_update"] = bool(failed_days)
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

    # Season leaders are a separate ESPN feed. Preserve the last good table
    # for a competition if the provider temporarily omits or rejects it.
    previous_leaders = old.get("leaders") or {}
    leaders = dict(previous_leaders)
    for slug in sorted(LEADER_COMPETITIONS):
        try:
            url = f"https://site.web.api.espn.com/apis/site/v2/sports/soccer/{urllib.parse.quote(slug, safe='.')}/statistics?limit=20"
            payload = fetch_json(url)
            parsed = parse_leaders(payload, slug)
            if parsed:
                leaders[slug] = parsed
            else:
                errors.append(f"{slug} leaders: ESPN returned no ranked goals/assists categories")
        except Exception as exc:
            errors.append(f"{slug} leaders: {exc}")
        time.sleep(0.1)

    news = []
    for source, url in TRUSTED_RSS:
        try:
            news.extend(parse_rss(source, url))
        except Exception as exc:
            errors.append(f"{source} RSS: {exc}")
    try:
        espn = fetch_json(BASE + "/eng.1/news?limit=25")
        for item in espn.get("articles") or []:
            headline = clean(item.get("headline") or item.get("title"))
            link = clean(item.get("links", {}).get("web", {}).get("href"))
            published = iso(item.get("published") or item.get("lastModified"))
            if headline and link.startswith("https://") and published:
                if has_arabic(headline):
                    news.append({"headline": headline, "description": clean(item.get("description"))[:900] if has_arabic(item.get("description")) else "",
                                 "link": link, "image": espn_article_image(item), "published": published, "fetched_at": NOW_ISO,
                                 "source": "مصادر رياضية", "category": "transfers" if "انتقال" in headline or "صفقة" in headline else "news"})
    except Exception as exc:
        errors.append(f"ESPN news: {exc}")

    dedup = {}
    cutoff = NOW - dt.timedelta(days=7)
    for item in news:
        published = iso(item.get("published"))
        if not published or not has_arabic(item.get("headline")):
            continue
        if not has_arabic(item.get("description")):
            item["description"] = ""
        if item.get("discovery_source") == "Google News":
            item["source"] = "مصادر رياضية عربية"
        when = dt.datetime.fromisoformat(published.replace("Z", "+00:00"))
        if when > NOW + dt.timedelta(hours=1) or when < cutoff:
            continue
        dedup[item["link"]] = item
    fresh_news = sorted(dedup.values(), key=lambda x: x["published"], reverse=True)[:100]
    if not fresh_news:
        for item in old.get("news_sources") or []:
            published = iso(item.get("published"))
            if published and has_arabic(item.get("headline")) and dt.datetime.fromisoformat(published.replace("Z", "+00:00")) >= cutoff:
                if not has_arabic(item.get("description")):
                    item["description"] = ""
                fresh_news.append(item)
        fresh_news = sorted(fresh_news, key=lambda x: x.get("published", ""), reverse=True)[:100]

    if successful == 0:
        raise SystemExit("All scoreboard sources failed; keeping the previous data.json unchanged.")
    # Prune legacy league-level ESPN headlines so old articles are never retained as current news.
    for league in leagues.values():
        recent = []
        for article in league.get("news") or []:
            published = iso(article.get("published"))
            link = clean(article.get("link"))
            host = urllib.parse.urlparse(link).hostname or ""
            if not published or not link.startswith("https://"):
                continue
            when = dt.datetime.fromisoformat(published.replace("Z", "+00:00"))
            if cutoff <= when <= NOW + dt.timedelta(hours=1) and (host == "espn.com" or host.endswith(".espn.com") or host == "espn.co.uk" or host.endswith(".espn.co.uk")):
                article["published"] = published
                recent.append(article)
        league["news"] = sorted(recent, key=lambda x: x.get("published", ""), reverse=True)[:10]

    updated["provider"] = "ESPN public API + BBC Sport + Sky Sports + The Guardian + Google News RSS"
    updated["timezone"] = "Asia/Muscat"
    updated["generated_at"] = NOW_ISO
    updated["leagues"] = leagues
    updated["leaders"] = leaders
    updated["news_sources"] = fresh_news
    updated["news_sources_updated_at"] = NOW_ISO if fresh_news else old.get("news_sources_updated_at")
    updated["news_errors"] = errors[:30]
    updated["api_football_verification"] = api_cache
    DATA_FILE.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {successful}/{len(LEAGUES)} leagues; {len(fresh_news)} recent news items; {len(errors)} warnings.")

if __name__ == "__main__":
    main()
