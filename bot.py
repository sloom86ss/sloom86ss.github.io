#!/usr/bin/env python3
"""SLOOM TV data collector. ESPN public endpoints; failed feeds never erase good data."""
import json, os, time, re, html, urllib.parse, urllib.request, urllib.error, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

BASE = "https://site.api.espn.com/apis/site/v2/sports"
STANDINGS_BASE = "https://site.api.espn.com/apis/v2/sports"
FEEDS = {
    "soccer/eng.1": ("الدوري الإنجليزي الممتاز", "football"),
    "soccer/esp.1": ("الدوري الإسباني", "football"),
    "soccer/ita.1": ("الدوري الإيطالي", "football"),
    "soccer/ger.1": ("الدوري الألماني", "football"),
    "soccer/fra.1": ("الدوري الفرنسي", "football"),
    "soccer/ksa.1": ("دوري روشن السعودي", "football"),
    "soccer/ksa.kings.cup": ("كأس خادم الحرمين الشريفين", "football"),
    "soccer/afc.champions": ("دوري أبطال آسيا للنخبة", "football"),
    "soccer/afc.cup": ("دوري أبطال آسيا 2", "football"),
    "soccer/caf.champions": ("دوري أبطال أفريقيا", "football"),
    "soccer/caf.confed": ("كأس الكونفدرالية الأفريقية", "football"),
    "soccer/caf.nations": ("كأس أمم أفريقيا", "football"),
    "soccer/por.1": ("الدوري البرتغالي", "football"),
    "soccer/ned.1": ("الدوري الهولندي", "football"),
    "soccer/bra.1": ("الدوري البرازيلي", "football"),
    "soccer/arg.1": ("الدوري الأرجنتيني", "football"),
    "soccer/uefa.champions": ("دوري أبطال أوروبا", "football"),
    "soccer/uefa.europa": ("الدوري الأوروبي", "football"),
    "soccer/fifa.world": ("كأس العالم", "football"),
    "soccer/usa.1": ("الدوري الأمريكي", "football"),
    "soccer/uefa.europa.conf": ("دوري المؤتمر الأوروبي", "football"),
    "soccer/tur.1": ("الدوري التركي", "football"),
    "soccer/sco.1": ("الدوري الاسكتلندي", "football"),
    "soccer/jpn.1": ("الدوري الياباني", "football"),
    "soccer/mex.1": ("الدوري المكسيكي", "football"),
    "soccer/fifa.wwc": ("كأس العالم للسيدات", "football"),
    "soccer/fifa.world.u20": ("كأس العالم تحت 20 سنة", "football"),
    "soccer/fifa.world.u17": ("كأس العالم تحت 17 سنة", "football"),
    "soccer/fifa.wworld.u17": ("كأس العالم للسيدات تحت 17 سنة", "football"),
    "soccer/fifa.cwc": ("كأس العالم للأندية", "football"),
    "soccer/fifa.friendly": ("مباريات دولية ودية", "football"),
    "soccer/fifa.friendly.w": ("مباريات ودية للسيدات", "football"),
    "soccer/fifa.worldq": ("تصفيات كأس العالم", "football"),
    "soccer/fifa.worldq.uefa": ("تصفيات كأس العالم أوروبا", "football"),
    "soccer/fifa.worldq.caf": ("تصفيات كأس العالم أفريقيا", "football"),
    "soccer/fifa.worldq.afc": ("تصفيات كأس العالم آسيا", "football"),
    "soccer/fifa.worldq.concacaf": ("تصفيات كأس العالم كونكاكاف", "football"),
    "soccer/fifa.worldq.conmebol": ("تصفيات كأس العالم أمريكا الجنوبية", "football"),
    "soccer/fifa.worldq.ofc": ("تصفيات كأس العالم أوقيانوسيا", "football"),
    "soccer/uefa.champions_qual": ("تصفيات دوري أبطال أوروبا", "football"),
    "soccer/uefa.europa_qual": ("تصفيات الدوري الأوروبي", "football"),
    "soccer/uefa.europa.conf_qual": ("تصفيات دوري المؤتمر الأوروبي", "football"),
    "soccer/uefa.super_cup": ("السوبر الأوروبي", "football"),
    "soccer/uefa.wchampions": ("دوري أبطال أوروبا للسيدات", "football"),
    "soccer/uefa.euro": ("بطولة أمم أوروبا", "football"),
    "soccer/uefa.euroq": ("تصفيات أمم أوروبا", "football"),
    "soccer/uefa.weuro": ("بطولة أمم أوروبا للسيدات", "football"),
    "soccer/uefa.euro_u21": ("أمم أوروبا تحت 21 سنة", "football"),
    "soccer/uefa.euro.u19": ("أمم أوروبا تحت 19 سنة", "football"),
    "soccer/uefa.nations": ("دوري الأمم الأوروبية", "football"),
    "soccer/uefa.w.nations": ("دوري الأمم الأوروبية للسيدات", "football"),
    "soccer/eng.2": ("التشامبيونشيب الإنجليزي", "football"),
    "soccer/eng.3": ("الدوري الإنجليزي الدرجة الأولى", "football"),
    "soccer/eng.4": ("الدوري الإنجليزي الدرجة الثانية", "football"),
    "soccer/eng.5": ("الدوري الوطني الإنجليزي", "football"),
    "soccer/eng.fa": ("كأس الاتحاد الإنجليزي", "football"),
    "soccer/eng.league_cup": ("كأس الرابطة الإنجليزية", "football"),
    "soccer/eng.trophy": ("كأس الرابطة للأندية الإنجليزية", "football"),
    "soccer/eng.w.1": ("الدوري الإنجليزي للسيدات", "football"),
    "soccer/esp.2": ("الدرجة الثانية الإسبانية", "football"),
    "soccer/esp.copa_del_rey": ("كأس ملك إسبانيا", "football"),
    "soccer/esp.super_cup": ("السوبر الإسباني", "football"),
    "soccer/esp.w.1": ("الدوري الإسباني للسيدات", "football"),
    "soccer/ger.2": ("الدوري الألماني الدرجة الثانية", "football"),
    "soccer/ger.dfb_pokal": ("كأس ألمانيا", "football"),
    "soccer/ger.super_cup": ("السوبر الألماني", "football"),
    "soccer/ita.2": ("الدوري الإيطالي الدرجة الثانية", "football"),
    "soccer/ita.coppa_italia": ("كأس إيطاليا", "football"),
    "soccer/ita.super_cup": ("السوبر الإيطالي", "football"),
    "soccer/fra.2": ("الدوري الفرنسي الدرجة الثانية", "football"),
    "soccer/fra.coupe_de_france": ("كأس فرنسا", "football"),
    "soccer/fra.w.1": ("الدوري الفرنسي للسيدات", "football"),
    "soccer/ned.2": ("الدوري الهولندي الدرجة الثانية", "football"),
    "soccer/ned.cup": ("كأس هولندا", "football"),
    "soccer/bel.1": ("الدوري البلجيكي", "football"),
    "soccer/aut.1": ("الدوري النمساوي", "football"),
    "soccer/gre.1": ("الدوري اليوناني", "football"),
    "soccer/den.1": ("الدوري الدنماركي", "football"),
    "soccer/nor.1": ("الدوري النرويجي", "football"),
    "soccer/swe.1": ("الدوري السويدي", "football"),
    "soccer/irl.1": ("الدوري الأيرلندي", "football"),
    "soccer/rus.1": ("الدوري الروسي", "football"),
    "soccer/usa.open": ("كأس الولايات المتحدة", "football"),
    "soccer/usa.nwsl": ("الدوري الأمريكي للسيدات", "football"),
    "soccer/usa.usl.1": ("دوري USL الأمريكي", "football"),
    "soccer/concacaf.champions": ("دوري أبطال كونكاكاف", "football"),
    "soccer/concacaf.leagues.cup": ("كأس الدوريات", "football"),
    "soccer/concacaf.gold": ("الكأس الذهبية", "football"),
    "soccer/concacaf.nations.league": ("دوري أمم كونكاكاف", "football"),
    "soccer/mex.2": ("الدوري المكسيكي الدرجة الثانية", "football"),
    "soccer/conmebol.libertadores": ("كوبا ليبرتادوريس", "football"),
    "soccer/conmebol.sudamericana": ("كوبا سود أمريكانا", "football"),
    "soccer/conmebol.recopa": ("ريكوبا أمريكا الجنوبية", "football"),
    "soccer/conmebol.america": ("كوبا أمريكا", "football"),
    "soccer/arg.copa": ("كأس الأرجنتين", "football"),
    "soccer/bra.2": ("الدوري البرازيلي الدرجة الثانية", "football"),
    "soccer/bra.copa_do_brazil": ("كأس البرازيل", "football"),
    "soccer/chi.1": ("الدوري التشيلي", "football"),
    "soccer/col.1": ("الدوري الكولومبي", "football"),
    "soccer/par.1": ("الدوري الباراغواياني", "football"),
    "soccer/per.1": ("الدوري البيروفي", "football"),
    "soccer/uru.1": ("الدوري الأوروغواياني", "football"),
    "soccer/ecu.1": ("الدوري الإكوادوري", "football"),
    "soccer/rsa.1": ("الدوري الجنوب أفريقي", "football"),
    "soccer/nga.1": ("الدوري النيجيري", "football"),
    "soccer/gha.1": ("الدوري الغاني", "football"),
    "soccer/afc.asian.cup": ("كأس آسيا", "football"),
    "soccer/chn.1": ("الدوري الصيني", "football"),
    "soccer/ind.1": ("الدوري الهندي", "football"),
    "soccer/tha.1": ("الدوري التايلاندي", "football"),
    "soccer/mys.1": ("الدوري الماليزي", "football"),
    "soccer/idn.1": ("الدوري الإندونيسي", "football"),
    "soccer/sgp.1": ("الدوري السنغافوري", "football"),
    "soccer/aus.1": ("الدوري الأسترالي", "football"),
    "soccer/club.friendly": ("مباريات ودية للأندية", "football"),
    "soccer/fifa.friendly_u21": ("مباريات دولية تحت 21 سنة", "football"),
    "soccer/fifa.u20.friendly": ("مباريات دولية تحت 20 سنة", "football"),
    "soccer/fifa.shebelieves": ("بطولة شي بيليفز للسيدات", "football"),
    "soccer/fifa.w.champions_cup": ("كأس أبطال العالم للسيدات", "football"),
    "soccer/fifa.intercontinental_cup": ("كأس القارات للأندية", "football"),
    "soccer/fifa.olympics": ("كرة القدم الأولمبية", "football"),
    "soccer/fifa.w.olympics": ("كرة القدم الأولمبية للسيدات", "football"),
    "soccer/fifa.wwcq.ply": ("ملحق تصفيات كأس العالم للسيدات", "football"),
    "soccer/fifa.wworldq.uefa": ("تصفيات كأس العالم للسيدات أوروبا", "football"),
    "soccer/uefa.euro_u21_qual": ("تصفيات أمم أوروبا تحت 21 سنة", "football"),
    "soccer/eng.charity": ("درع الاتحاد الإنجليزي", "football"),
    "soccer/eng.asia_trophy": ("كأس آسيا للدوري الإنجليزي", "football"),
    "soccer/eng.w.fa": ("كأس الاتحاد الإنجليزي للسيدات", "football"),
    "soccer/eng.w.charity": ("درع الاتحاد الإنجليزي للسيدات", "football"),
    "soccer/esp.joan_gamper": ("كأس خوان جامبر", "football"),
    "soccer/esp.copa_de_la_reina": ("كأس ملكة إسبانيا", "football"),
    "soccer/ger.playoff.relegation": ("ملحق الصعود والهبوط الألماني", "football"),
    "soccer/ger.2.promotion.relegation": ("ملحق الدرجة الثانية الألمانية", "football"),
    "soccer/ned.3": ("الدوري الهولندي الدرجة الثالثة", "football"),
    "soccer/ned.supercup": ("السوبر الهولندي", "football"),
    "soccer/ned.w.1": ("الدوري الهولندي للسيدات", "football"),
    "soccer/ned.w.knvb_cup": ("كأس هولندا للسيدات", "football"),
    "soccer/sco.2": ("الدوري الاسكتلندي الدرجة الثانية", "football"),
    "soccer/sco.3": ("الدوري الاسكتلندي الدرجة الثالثة", "football"),
    "soccer/sco.4": ("الدوري الاسكتلندي الدرجة الرابعة", "football"),
    "soccer/sco.tennents": ("كأس اسكتلندا", "football"),
    "soccer/sco.cis": ("كأس الرابطة الاسكتلندية", "football"),
    "soccer/sco.challenge": ("كأس التحدي الاسكتلندي", "football"),
    "soccer/por.taca.portugal": ("كأس البرتغال", "football"),
    "soccer/cyp.1": ("الدوري القبرصي", "football"),
    "soccer/usa.nwsl.cup": ("كأس الدوري الأمريكي للسيدات", "football"),
    "soccer/usa.nwsl.summer.cup": ("كأس الصيف الأمريكي المكسيكي للسيدات", "football"),
    "soccer/usa.usl.l1": ("دوري USL الأمريكي الدرجة الأولى", "football"),
    "soccer/usa.w.usl.1": ("الدوري الأمريكي للسيدات", "football"),
    "soccer/usa.ncaa.m.1": ("دوري الجامعات الأمريكي للرجال", "football"),
    "soccer/usa.ncaa.w.1": ("دوري الجامعات الأمريكي للسيدات", "football"),
    "soccer/concacaf.w.gold": ("الكأس الذهبية للسيدات", "football"),
    "soccer/concacaf.w.champions_cup": ("دوري أبطال كونكاكاف للسيدات", "football"),
    "soccer/campeones.cup": ("كأس كامبيونيس", "football"),
    "soccer/can.w.nsl": ("الدوري الكندي للسيدات", "football"),
    "soccer/mex.campeon": ("كأس أبطال المكسيك", "football"),
    "soccer/mex.supercopa": ("السوبر المكسيكي", "football"),
    "soccer/conmebol.america_qual": ("تصفيات كوبا أمريكا", "football"),
    "soccer/conmebol.america.femenina": ("كوبا أمريكا للسيدات", "football"),
    "soccer/global.finalissima": ("فيناليسيما", "football"),
    "soccer/bol.1": ("الدوري البوليفي", "football"),
    "soccer/ven.1": ("الدوري الفنزويلي", "football"),
    "soccer/caf.nations_qual": ("تصفيات كأس أمم أفريقيا", "football"),
    "soccer/aus.w.1": ("الدوري الأسترالي للسيدات", "football"),
    "soccer/nonfifa": ("مباريات المنتخبات غير الأعضاء في FIFA", "football"),
    "soccer/friendly.emirates_cup": ("كأس الإمارات الودية", "football"),
    "soccer/global.champs_cup": ("كأس الأبطال الدولية", "football"),
    "soccer/generic.ussf": ("مباريات الاتحاد الأمريكي", "football"),
}

# Keep richer enrichment on established core competitions; all global feeds still poll scoreboards.
DETAILED_FEEDS = {
    "soccer/eng.1",
    "soccer/esp.1",
    "soccer/ita.1",
    "soccer/ger.1",
    "soccer/fra.1",
    "soccer/ksa.1",
    "soccer/ksa.kings.cup",
    "soccer/afc.champions",
    "soccer/afc.cup",
    "soccer/caf.champions",
    "soccer/caf.confed",
    "soccer/caf.nations",
    "soccer/por.1",
    "soccer/ned.1",
    "soccer/bra.1",
    "soccer/arg.1",
    "soccer/uefa.champions",
    "soccer/uefa.europa",
    "soccer/fifa.world",
    "soccer/usa.1",
    "soccer/uefa.europa.conf",
    "soccer/tur.1",
    "soccer/sco.1",
    "soccer/jpn.1",
    "soccer/mex.1",
}
NOW = lambda: datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

RSS_FEEDS = [
    # Direct Arabic-language publishers only; never use translated foreign headlines.
    ("كووورة", "https://feeds.footballco.com/kooora/feed/6p5bsxot7te8yick"),
    ("اليوم السابع - رياضة", "https://www.youm7.com/rss/SectionRss?SectionID=298"),
    ("هسبورت", "https://www.hesport.com/feed"),
    ("الشرق الأوسط - رياضة", "https://aawsat.com/feed/sport"),
    ("سكاي نيوز عربية - رياضة", "https://www.skynewsarabia.com/web/rss.xml"),
    ("الجزيرة نت - رياضة", "https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9"),
    ("اليوم - رياضة", "https://www.alyaum.com/rssFeed/1009"),
]
TRUSTED_NEWS_HOSTS = {"kooora.com", "youm7.com", "hesport.com", "aawsat.com", "filgoal.com", "btolat.com", "alwatan.com.sa", "alyaum.com", "skynewsarabia.com", "aljazeera.net"}

def parse_published(value):
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    except Exception:
        try:
            dt = parsedate_to_datetime(str(value))
        except Exception:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)

def fetch_article_og_image(article_url):
    """Use the trusted publisher article's original Open Graph image when RSS omits artwork."""
    try:
        parsed = urlparse(str(article_url or ""))
        host = (parsed.hostname or "").lower()
        trusted = any(host == domain or host.endswith("." + domain) for domain in TRUSTED_NEWS_HOSTS)
        if parsed.scheme != "https" or not trusted:
            return ""
        req = urllib.request.Request(article_url, headers={
            "User-Agent": "Mozilla/5.0 (compatible; SLOOM-TV/2.0; image metadata)",
            "Accept": "text/html"
        })
        with urllib.request.urlopen(req, timeout=6) as response:
            page = response.read(512 * 1024).decode("utf-8", errors="replace")
        for tag in re.findall(r"<meta\b[^>]*>", page, flags=re.IGNORECASE):
            if not re.search(r"""(?:property|name)\s*=\s*["'](?:og:image|twitter:image)["']""", tag, flags=re.IGNORECASE):
                continue
            match = re.search(r"""content\s*=\s*["']([^"']+)["']""", tag, flags=re.IGNORECASE)
            if match:
                image_url = urllib.parse.urljoin(article_url, html.unescape(match.group(1).strip()))
                image = urlparse(image_url)
                if image.scheme == "https" and image.hostname:
                    return image_url
    except Exception:
        return ""
    return ""


def fetch_one_rss(source, url):
    """Fetch and validate one publisher feed; safe to run concurrently."""
    items = []
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (compatible; SLOOM-TV/2.0; RSS reader)",
            "Accept": "application/rss+xml, application/xml, text/xml"
        })
        with urllib.request.urlopen(req, timeout=15) as response:
            root = ET.fromstring(response.read())
        nodes = root.findall(".//item")
        if not nodes:
            nodes = root.findall(".//{*}entry")
        image_attempts = 0
        for node in nodes[:18]:
            def val(name):
                found = node.find(name)
                if found is None:
                    found = node.find("{*}" + name)
                return (found.text or "").strip() if found is not None else ""
            title = val("title")
            link = val("link")
            if not link:
                link_node = node.find("{*}link")
                if link_node is not None:
                    link = link_node.attrib.get("href", "")
            raw_description = val("description") or val("summary")
            description = html.unescape(re.sub(r"<[^>]+>", " ", raw_description))
            description = re.sub(r"\s+", " ", description).strip()
            image_url = ""
            for child in node.iter():
                local_name = str(child.tag).rsplit("}", 1)[-1].lower()
                candidate = (child.attrib.get("url") or child.attrib.get("href") or "").strip()
                media_type = str(child.attrib.get("type") or "").lower()
                medium = str(child.attrib.get("medium") or "").lower()
                is_image = (local_name == "thumbnail" or media_type.startswith("image/") or medium == "image"
                            or bool(re.search(r"\.(?:jpe?g|png|webp|avif)(?:[?#]|$)", candidate, re.I)))
                if candidate.startswith("https://") and is_image:
                    image_url = candidate
                    break
            if not image_url and raw_description:
                image_match = re.search(r"""<img\b[^>]*?(?:src|data-src)\s*=\s*["']([^"']+)["']""", raw_description, re.I)
                if image_match:
                    candidate = html.unescape(image_match.group(1).strip())
                    if candidate.startswith("https://"):
                        image_url = candidate
            if not image_url and image_attempts < 3:
                image_attempts += 1
                image_url = fetch_article_og_image(link)
            published = val("pubDate") or val("published") or val("updated")
            published_dt = parse_published(published)
            age = (datetime.now(timezone.utc) - published_dt).total_seconds() if published_dt else None
            host = (urlparse(link).hostname or "").lower()
            valid_link = any(host == domain or host.endswith("." + domain) for domain in TRUSTED_NEWS_HOSTS)
            sports_section = source not in ("سكاي نيوز عربية - رياضة", "الجزيرة نت - رياضة") or "/sport" in urlparse(link).path.lower()
            is_arabic = bool(re.search(r"[\u0600-\u06FF]", title))
            if title and is_arabic and sports_section and link.startswith("https://") and valid_link and published_dt and 0 <= age <= 7 * 86400:
                items.append({
                    "headline": title,
                    "description": description[:500] if re.search(r"[\u0600-\u06FF]", description) else "",
                    "link": link,
                    "image": image_url,
                    "published": published_dt.isoformat(timespec="seconds").replace("+00:00", "Z"),
                    "fetched_at": NOW(),
                    "source": source,
                    "discovery_source": source,
                    "category": "transfers" if re.search(r"انتقال|صفقة|ضم|تعاقد|إعارة|يرحل|ينتقل", title) else "news"
                })
        return items, None
    except Exception as exc:
        return [], source + ": " + str(exc)[:120]


def fetch_rss_news():
    """Collect independent publisher RSS feeds concurrently to avoid blocking scores."""
    items, errors = [], []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(fetch_one_rss, source, url) for source, url in RSS_FEEDS]
        for future in as_completed(futures):
            try:
                feed_items, error = future.result()
                items.extend(feed_items)
                if error:
                    errors.append(error)
            except Exception as exc:
                errors.append("RSS worker: " + str(exc)[:120])
    unique = {}
    for item in items:
        unique[item["link"]] = item
    return sorted(unique.values(), key=lambda item: item["published"], reverse=True)[:100], errors

def get_json(url, attempts=3):
    """Fetch ESPN JSON with bounded retries and respectful backoff for rate limits."""
    last = None
    for n in range(attempts):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": "Mozilla/5.0 (compatible; SLOOM-TV/2.0; sports data)",
                "Accept": "application/json"
            })
            with urllib.request.urlopen(req, timeout=18) as response:
                if response.status != 200:
                    raise RuntimeError("HTTP " + str(response.status))
                return json.loads(response.read().decode("utf-8"))
        except Exception as exc:
            last = exc
            if n + 1 < attempts:
                retry_after = None
                if isinstance(exc, urllib.error.HTTPError):
                    try:
                        retry_after = float(exc.headers.get("Retry-After", ""))
                    except (TypeError, ValueError):
                        retry_after = None
                delay = retry_after if retry_after is not None else min(6.0, 1.2 * (2 ** n))
                time.sleep(max(0.5, min(delay, 10.0)))
    raise last

def team_rows(payload):
    rows = []
    for sport in payload.get("sports", []):
        for league in sport.get("leagues", []):
            for item in league.get("teams", []):
                team = item.get("team", item)
                if team.get("displayName"):
                    rows.append({
                        "id": str(team.get("id", "")),
                        "name": team.get("displayName", ""),
                        "short_name": team.get("shortDisplayName", ""),
                        "logo": team.get("logo") or ((team.get("logos") or [{}])[0].get("href", "")),
                        "abbreviation": team.get("abbreviation", "")
                    })
    return rows

def standings_rows(payload):
    rows = []
    for child in payload.get("children", []):
        rows.extend(standings_rows(child))
    for group in payload.get("standings", {}).get("entries", []):
        stats = {x.get("name"): x.get("displayValue") for x in group.get("stats", [])}
        team = group.get("team", {})
        rows.append({
            "name": team.get("displayName", team.get("name", "")),
            "logo": team.get("logos", [{}])[0].get("href", "") if team.get("logos") else "",
            "rank": stats.get("rank", ""),
            "points": stats.get("points", ""),
            "played": stats.get("gamesPlayed", ""),
            "wins": stats.get("wins", ""),
            "draws": stats.get("ties", ""),
            "losses": stats.get("losses", ""),
            "goal_difference": stats.get("pointDifferential", "")
        })
    return rows

def fetch_feed(item):
    key, (name, category) = item
    result = {"name": name, "category": category, "matches": [], "news": [],
              "teams": [], "standings": [], "updated_at": None, "stale": False}
    errors = []
    try:
        # ESPN no longer accepts date ranges on the Site scoreboard endpoint.
        # Poll today's fixtures for every competition. Keep the wider adjacent-day
        # window for the 25 core competitions only, limiting load on the undocumented API.
        local_today = datetime.now(ZoneInfo("Asia/Muscat")).date()
        events_by_id = {}
        successful_days = 0
        day_offsets = (-1, 0, 1) if key in DETAILED_FEEDS else (0,)
        date_fallback_used = False
        for offset in day_offsets:
            day = (local_today + timedelta(days=offset)).strftime("%Y%m%d")
            try:
                payload = get_json(f"{BASE}/{key}/scoreboard?dates={day}")
            except urllib.error.HTTPError as exc:
                # Some ESPN competition feeds reject the dates parameter with HTTP 400.
                # Retry that feed once without the optional parameter; never invent fixtures.
                if exc.code == 400 and not date_fallback_used:
                    date_fallback_used = True
                    try:
                        payload = get_json(f"{BASE}/{key}/scoreboard", attempts=2)
                        errors.append(f"scoreboard[{day}]: HTTP 400; recovered using provider default scoreboard")
                    except Exception as fallback_exc:
                        errors.append(f"scoreboard[{day}]: HTTP 400; fallback failed: " + str(fallback_exc)[:100])
                        continue
                else:
                    errors.append(f"scoreboard[{day}]: " + str(exc)[:120])
                    continue
            except Exception as exc:
                errors.append(f"scoreboard[{day}]: " + str(exc)[:120])
                continue
            successful_days += 1
            # ESPN exposes competition artwork separately from club crests.
            # Keep only a real HTTPS competition badge; never accept its generic team placeholder.
            if not result.get("logo"):
                for competition_meta in payload.get("leagues") or []:
                    for artwork in competition_meta.get("logos") or []:
                        candidate = str(artwork.get("href") or artwork.get("url") or "").strip()
                        if (candidate.startswith("https://")
                                and "default-team-logo" not in candidate.lower()):
                            result["logo"] = candidate
                            result["logo_source"] = "ESPN"
                            break
                    if result.get("logo"):
                        break
            for event in payload.get("events", []):
                event_id = str(event.get("id", ""))
                if event_id:
                    events_by_id[event_id] = event
        for event in events_by_id.values():
            comp = (event.get("competitions") or [{}])[0]
            competitors = comp.get("competitors", [])
            home = next((x for x in competitors if x.get("homeAway") == "home"), {})
            away = next((x for x in competitors if x.get("homeAway") == "away"), {})
            status = (comp.get("status") or {}).get("type", {})
            ht, at = home.get("team") or {}, away.get("team") or {}
            home_name = ht.get("displayName") or ht.get("shortDisplayName")
            away_name = at.get("displayName") or at.get("shortDisplayName")
            if (not event.get("id") or not home_name or not away_name
                    or status.get("state") not in {"pre", "in", "post"}):
                errors.append("scoreboard: skipped an event with incomplete identity or invalid status")
                continue
            result["matches"].append({
                "id": str(event.get("id", "")),
                "date": event.get("date", ""),
                "time": event.get("date", ""),
                "home": {"name": home_name,
                         "logo": ht.get("logo", ""), "score": home.get("score")},
                "away": {"name": away_name,
                         "logo": at.get("logo", ""), "score": away.get("score")},
                "status": status.get("state", "pre"),
                "detail": status.get("shortDetail") or status.get("detail", ""),
                "venue": (comp.get("venue") or {}).get("fullName", ""),
                "broadcast": ", ".join(x.get("names", [""])[0] for x in comp.get("broadcasts", []) if x.get("names")),
                "broadcast_regions": [
                    {
                        "name": item.get("media", {}).get("shortName") or item.get("media", {}).get("name") or "",
                        "region": item.get("region", ""),
                        "language": item.get("lang", ""),
                        "market": (item.get("market") or {}).get("type", ""),
                        "type": (item.get("type") or {}).get("shortName", "")
                    }
                    for item in comp.get("geoBroadcasts", [])
                    if (item.get("media", {}).get("shortName") or item.get("media", {}).get("name"))
                ],
                "status_detail": status.get("detail", ""),
                "status_short": status.get("shortDetail", ""),
                "period": (comp.get("status") or {}).get("period"),
                "clock": (comp.get("status") or {}).get("displayClock", "")
            })
        # A date-filter fallback that returns an empty scoreboard is not proof
        # of fresh data; preserve the last verified fixtures and expose the feed as stale.
        if date_fallback_used and not result["matches"] and successful_days:
            successful_days = 0
            errors.append("scoreboard fallback returned no usable fixtures; keeping the last verified feed")
        result["scoreboard_days_succeeded"] = successful_days
        result["scoreboard_days_expected"] = len(day_offsets)
        result["partial"] = successful_days < len(day_offsets)
        if successful_days > 0:
            # A failed adjacent-day request must not invalidate today's
            # successful scoreboard. Keep the failure visible for monitoring.
            result["updated_at"] = NOW()
            result["stale"] = False
        else:
            result["matches"] = []
            result["updated_at"] = None
            result["stale"] = True
            errors.append(
                f"scoreboard incomplete: {successful_days}/{len(day_offsets)} date requests succeeded"
            )
    except Exception as exc:
        errors.append("scoreboard: " + str(exc)[:140])
    if key in DETAILED_FEEDS:
        try:
            payload = get_json(f"{BASE}/{key}/news")
            for article in payload.get("articles", [])[:20]:
                published = article.get("published", "")
                published_dt = parse_published(published)
                age = (datetime.now(timezone.utc) - published_dt).total_seconds() if published_dt else None
                link = (article.get("links", {}).get("web") or {}).get("href", "")
                host = (urlparse(link).hostname or "").lower()
                # Keep only recent articles from ESPN's official HTTPS domains.
                if not (published_dt and 0 <= age <= 7 * 86400 and link.startswith("https://")
                        and (host == "espn.com" or host.endswith(".espn.com") or host == "espn.co.uk" or host.endswith(".espn.co.uk"))):
                    continue
                images = article.get("images") or []
                result["news"].append({
                    "headline": article.get("headline") or article.get("description") or "خبر رياضي",
                    "description": article.get("description", ""),
                    "link": link,
                    "image": images[0].get("url", "") if images else "",
                    "source": name,
                    "published": published_dt.isoformat(timespec="seconds").replace("+00:00", "Z"),
                    "fetched_at": NOW(),
                    "category": "transfers" if re.search(r"transfer|signs|signing|deal|loan|gossip|انتقال|صفقة|ضم|تعاقد", (article.get("headline") or "") + " " + (article.get("description") or ""), re.I) else "news"
                })
        except Exception as exc:
            errors.append("news: " + str(exc)[:100])
    if category == "football" and key in DETAILED_FEEDS:
        try:
            result["teams"] = team_rows(get_json(f"{BASE}/{key}/teams"))
        except Exception as exc:
            errors.append("teams: " + str(exc)[:100])
        try:
            result["standings"] = standings_rows(get_json(f"{STANDINGS_BASE}/{key}/standings"))
        except Exception as exc:
            errors.append("standings: " + str(exc)[:100])
    result["errors"] = errors
    return key, result

def send_ntfy(title, message, priority="default"):
    topic = os.getenv("NTFY_TOPIC", "").strip()
    if not topic:
        return False
    server = (os.getenv("NTFY_SERVER") or "https://ntfy.sh").rstrip("/")
    req = urllib.request.Request(
        server + "/" + topic,
        data=message.encode("utf-8"),
        headers={"Title": title, "Priority": priority, "Tags": "soccer"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            return 200 <= response.status < 300
    except Exception as exc:
        print("ntfy notification failed:", str(exc)[:120])
        return False

def preserve_verified_match_fields(previous, current):
    """Preserve scores and manually verified broadcaster links for matching fixture IDs."""
    old_matches = {}
    for league in (previous.get("leagues") or {}).values():
        for match in league.get("matches", []):
            if match.get("id"):
                old_matches[str(match["id"])] = match

    preserved = 0
    now = datetime.now(timezone.utc)
    for league in (current.get("leagues") or {}).values():
        for match in league.get("matches", []):
            old = old_matches.get(str(match.get("id", "")))
            if not old:
                continue
            for side in ("home", "away"):
                current_team = match.setdefault(side, {})
                old_team = old.get(side) or {}
                if current_team.get("score") is None and old_team.get("score") is not None:
                    current_team["score"] = old_team["score"]
                    preserved += 1
                if not current_team.get("name") and old_team.get("name"):
                    current_team["name"] = old_team["name"]
                if not current_team.get("logo") and old_team.get("logo"):
                    current_team["logo"] = old_team["logo"]

            # Preserve manually verified broadcaster links for the same fixture ID.
            # The feed supplies channel names, not watch URLs; never derive a stream URL from it.
            if old.get("broadcast_verified") is True and (
                old.get("broadcast_free") is True
                or str(old.get("free_status") or old.get("freeStatus") or "").lower()
                in {"free", "free-selected", "free-all"}
            ):
                match["broadcast_verified"] = True
                match["broadcast_free"] = True
                free_status = str(old.get("free_status") or old.get("freeStatus") or "").lower()
                if free_status in {"free", "free-selected", "free-all"}:
                    match["free_status"] = free_status
                for field in ("broadcast_url", "watch_url"):
                    raw_url = old.get(field)
                    parsed_url = urlparse(str(raw_url or ""))
                    if parsed_url.scheme == "https" and parsed_url.netloc:
                        match[field] = raw_url
                source_name = old.get("broadcast_source")
                if isinstance(source_name, str) and source_name.strip():
                    match["broadcast_source"] = source_name.strip()

            # Protect a live match from a brief stale "pre" response. Explicit
            # postponements, suspensions and cancellations remain authoritative.
            detail = str(match.get("detail", "")) + " " + str(match.get("status_detail", ""))
            kickoff = parse_published(match.get("date") or old.get("date"))
            if (old.get("status") == "in" and match.get("status") == "pre"
                    and kickoff and kickoff <= now
                    and not re.search(r"postpon|suspend|cancel|delay|abandon", detail, re.I)):
                match["status"] = "in"
                for field in ("detail", "status_detail", "status_short", "period", "clock"):
                    if old.get(field) not in (None, ""):
                        match[field] = old[field]
                preserved += 1
            # Preserve an independently verified final result only when the
            # refreshed feed still identifies the same completed fixture and score.
            if old.get("result_verified") is True and old.get("status") == "post" and match.get("status") == "post":
                old_home = str((old.get("home") or {}).get("name") or "").strip().casefold()
                old_away = str((old.get("away") or {}).get("name") or "").strip().casefold()
                new_home = str((match.get("home") or {}).get("name") or "").strip().casefold()
                new_away = str((match.get("away") or {}).get("name") or "").strip().casefold()
                old_kickoff = parse_published(old.get("date") or old.get("time"))
                new_kickoff = parse_published(match.get("date") or match.get("time"))

                def safe_score_pair(item):
                    values = []
                    for side in ("home", "away"):
                        raw = (item.get(side) or {}).get("score")
                        value = str(raw).strip() if raw is not None and not isinstance(raw, bool) else ""
                        if not re.fullmatch(r"\d+", value):
                            return None
                        number = int(value)
                        if number > 9007199254740991:
                            return None
                        values.append(number)
                    return tuple(values)

                same_kickoff_minute = bool(
                    old_kickoff and new_kickoff
                    and int(old_kickoff.timestamp() // 60) == int(new_kickoff.timestamp() // 60)
                )
                if (
                    old_home and old_away and old_home == new_home and old_away == new_away
                    and same_kickoff_minute
                    and safe_score_pair(old) is not None
                    and safe_score_pair(old) == safe_score_pair(match)
                ):
                    match["result_verified"] = True
                    for field in ("result_verification", "result_source"):
                        if old.get(field):
                            match[field] = old[field]
                    preserved += 1

    return preserved



def preserve_recent_verified_final_matches(previous, current, max_age_hours=48):
    """Keep recent independently verified finals when the fast ESPN feed omits them."""
    now = datetime.now(timezone.utc)
    current_leagues = current.setdefault("leagues", {})
    preserved = 0

    def fixture_identity(match):
        home = str((match.get("home") or {}).get("name") or "").strip().casefold()
        away = str((match.get("away") or {}).get("name") or "").strip().casefold()
        kickoff = parse_published(match.get("date") or match.get("time"))
        if not home or not away or not kickoff:
            return None
        return (home, away, int(kickoff.timestamp() // 60))

    def score_pair(match):
        values = []
        for side in ("home", "away"):
            raw = (match.get(side) or {}).get("score")
            value = str(raw).strip() if raw is not None and not isinstance(raw, bool) else ""
            if not re.fullmatch(r"\d+", value):
                return None
            number = int(value)
            if number > 9007199254740991:
                return None
            values.append(number)
        return tuple(values)

    for league_key, old_league in (previous.get("leagues") or {}).items():
        current_league = current_leagues.get(league_key)
        if not isinstance(current_league, dict):
            continue
        matches = list(current_league.get("matches") or [])
        existing = set()
        existing_ids = {str(match.get("id")) for match in matches if match.get("id")}
        for match in matches:
            identity = fixture_identity(match)
            if identity:
                existing.add(identity)
        for old_match in old_league.get("matches") or []:
            if not isinstance(old_match, dict) or old_match.get("status") != "post" or old_match.get("result_verified") is not True:
                continue
            kickoff = parse_published(old_match.get("date") or old_match.get("time"))
            if not kickoff:
                continue
            age = now - kickoff
            if age < timedelta(0) or age > timedelta(hours=max_age_hours):
                continue
            old_id = str(old_match.get("id") or "")
            identity = fixture_identity(old_match)
            if not identity or identity in existing or (old_id and old_id in existing_ids) or score_pair(old_match) is None:
                continue
            matches.append(dict(old_match))
            existing.add(identity)
            if old_id:
                existing_ids.add(old_id)
            preserved += 1
        current_league["matches"] = matches
    return preserved


def notify_match_changes(previous, current):
    old_matches = {}
    for league in (previous.get("leagues") or {}).values():
        for match in league.get("matches", []):
            if match.get("id"):
                old_matches[str(match["id"])] = match
    notices = []
    for league_id, league in (current.get("leagues") or {}).items():
        for match in league.get("matches", []):
            event_id = str(match.get("id", ""))
            old = old_matches.get(event_id)
            if not old:
                continue
            home, away = match.get("home") or {}, match.get("away") or {}
            old_home, old_away = old.get("home") or {}, old.get("away") or {}
            teams = (home.get("name", "Home") + " - " + away.get("name", "Away"))
            if str(home.get("score")) != str(old_home.get("score")) or str(away.get("score")) != str(old_away.get("score")):
                notices.append(("⚽ هدف / تحديث النتيجة", f"{teams}\n{home.get('score', '0')} - {away.get('score', '0')}\n{league.get('name', league_id)}"))
            elif old.get("status") != "in" and match.get("status") == "in":
                notices.append(("🔴 بدأت المباراة", f"{teams}\n{league.get('name', league_id)}"))
            elif not re.search(r"postpon|delay|suspend|abandon", str(old.get("status_detail", "")), re.I) and re.search(r"postpon|delay|suspend|abandon", str(match.get("status_detail", "")) + " " + str(match.get("detail", "")), re.I):
                notices.append(("⚠️ مباراة مؤجلة أو متوقفة", f"{teams}\n{match.get('status_detail') or match.get('detail') or 'لم يعلن السبب'}"))
            elif old.get("status") == "in" and match.get("status") == "post":
                notices.append(("🏁 انتهت المباراة", f"{teams}\n{home.get('score', '0')} - {away.get('score', '0')}"))
    for title, message in notices[:12]:
        send_ntfy(title, message, "high")
    if notices:
        print(f"Sent {min(len(notices), 12)} match notifications (if NTFY_TOPIC is configured).")

def preserve_secondary_provider_data(previous, current):
    """Keep hourly API-Football fixtures and trusted Arabic news across ESPN refreshes."""
    now = datetime.now(timezone.utc)
    muscat_today = (now + timedelta(hours=4)).date()
    api_leagues = {
        "soccer/eng.1", "soccer/esp.1", "soccer/ita.1",
        "soccer/ger.1", "soccer/fra.1", "soccer/ksa.1",
    }

    def team_key(value):
        return re.sub(r"[^\w]+", "", str(value or "").casefold(), flags=re.UNICODE)

    def same_team(left, right):
        # Exact normalized names only: substring matching can confuse clubs
        # such as "United" and "Manchester United" and suppress a real fixture.
        a, b = team_key(left), team_key(right)
        return bool(a and b and a == b)

    preserved_fixtures = 0
    for league_key in api_leagues:
        old_league = (previous.get("leagues") or {}).get(league_key) or {}
        new_league = (current.get("leagues") or {}).get(league_key) or {}
        cached = []
        for match in old_league.get("matches") or []:
            if not str(match.get("id") or "").startswith("api-football-"):
                continue
            kickoff = parse_published(match.get("date") or match.get("time"))
            if not kickoff:
                continue
            match_day = (kickoff + timedelta(hours=4)).date()
            if muscat_today - timedelta(days=1) <= match_day <= muscat_today + timedelta(days=1):
                cached.append(match)

        if not cached:
            continue

        current_matches = list(new_league.get("matches") or [])
        retained_current = []
        for match in current_matches:
            kickoff = parse_published(match.get("date") or match.get("time"))
            home = (match.get("home") or {}).get("name")
            away = (match.get("away") or {}).get("name")
            duplicate = False
            if kickoff:
                for api_match in cached:
                    api_kickoff = parse_published(api_match.get("date") or api_match.get("time"))
                    api_home = (api_match.get("home") or {}).get("name")
                    api_away = (api_match.get("away") or {}).get("name")
                    if (api_kickoff and abs((kickoff - api_kickoff).total_seconds()) <= 900
                            and same_team(home, api_home) and same_team(away, api_away)):
                        duplicate = True
                        break
            if not duplicate:
                retained_current.append(match)

        new_league["matches"] = sorted(
            retained_current + cached, key=lambda item: item.get("date") or ""
        )
        current["leagues"][league_key] = new_league
        preserved_fixtures += len(cached)

    # Merge only direct Arabic-publisher stories from current and previous data.
    # Never retain Google News, English publishers, or machine-translated headlines.
    allowed_hosts = TRUSTED_NEWS_HOSTS
    merged_news = {}
    cutoff = now - timedelta(hours=48)
    arabic_re = re.compile(r"[\u0600-\u06FF]")
    for collection in (current.get("news_sources") or [], previous.get("news_sources") or []):
        for item in collection:
            link = str(item.get("link") or "")
            published = parse_published(item.get("published"))
            headline = str(item.get("headline") or "")
            host = (urlparse(link).hostname or "").lower()
            trusted = any(host == domain or host.endswith("." + domain) for domain in allowed_hosts)
            if not (link.startswith("https://") and trusted and arabic_re.search(headline)
                    and published and cutoff <= published <= now + timedelta(hours=1)):
                continue
            existing = merged_news.get(link)
            candidate = dict(item)
            if existing:
                if not str(existing.get("image") or "").startswith("https://") and str(candidate.get("image") or "").startswith("https://"):
                    existing["image"] = candidate["image"]
                if not existing.get("description") and candidate.get("description"):
                    existing["description"] = candidate["description"]
            else:
                merged_news[link] = candidate

    sorted_news = sorted(
        merged_news.values(),
        key=lambda item: parse_published(item.get("published")) or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )[:100]
    current["news_sources"] = sorted_news
    if sorted_news:
        current["news_sources_updated_at"] = NOW()
    print(f"Preserved {len(sorted_news)} recent Arabic stories from trusted publishers only.")

    previous_provider = str(previous.get("provider") or "")
    if "API-Football" in previous_provider:
        current["provider"] = previous_provider
    elif not current.get("provider"):
        current["provider"] = "ESPN public API"
    if previous.get("artwork_provider"):
        current["artwork_provider"] = previous["artwork_provider"]
    current["timezone"] = "Asia/Muscat"
    print(f"Preserved hourly provider cache: {preserved_fixtures} API-Football fixtures.")
    return preserved_fixtures


def main():
    started_monotonic = time.monotonic()
    started_at = NOW()
    path = os.path.join(os.path.dirname(__file__), "data.json")
    try:
        with open(path, encoding="utf-8") as f:
            previous = json.load(f)
    except Exception:
        previous = {}
    old_leagues = previous.get("leagues", previous if isinstance(previous, dict) else {})
    output = {
        "generated_at": started_at,
        "collector_started_at": started_at,
        "timezone": "Asia/Muscat",
        "provider": "ESPN public API",
        "leagues": {}
    }
    output["news_sources"], output["news_errors"] = fetch_rss_news()
    output["news_sources_updated_at"] = NOW()
    success = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(fetch_feed, item) for item in FEEDS.items()]
        for future in as_completed(futures):
            try:
                key, data = future.result()
                if data["updated_at"]:
                    success += 1
                else:
                    old = old_leagues.get(key, {})
                    # Retain old content for reference, but clearly mark it stale.
                    for field in ("matches", "news", "teams", "standings"):
                        if not data[field] and old.get(field):
                            data[field] = old[field]
                    data["updated_at"] = old.get("updated_at")
                    data["stale"] = True
                old = old_leagues.get(key, {})
                # A temporary metadata omission must not erase a previously verified league crest.
                if not data.get("logo") and old.get("logo"):
                    data["logo"] = old["logo"]
                    data["logo_source"] = old.get("logo_source") or "preserved"
                output["leagues"][key] = data
                print(f"{key}: matches={len(data['matches'])}, teams={len(data['teams'])}, logo={'yes' if data.get('logo') else 'no'}, stale={data['stale']}, errors={'; '.join(str(e) for e in data['errors']) or 'none'}")
            except Exception as exc:
                print("Feed task failed:", str(exc)[:200])
    if success == 0:
        send_ntfy("⚠️ تحديث بيانات SLOOM360 فشل", "لم ينجح تحديث أي مصدر لنتائج كرة القدم. يرجى فحص الموقع ومصادر البيانات.", "urgent")
        raise SystemExit("No scoreboard feed succeeded; keeping existing data.json unchanged.")
    # generated_at means the data was completed and is ready to publish, not
    # merely when the collector started. This makes freshness checks meaningful.
    output["generated_at"] = NOW()
    output["collector_completed_at"] = output["generated_at"]
    output["collection_duration_seconds"] = round(time.monotonic() - started_monotonic, 1)
    output["scoreboard_success_count"] = success
    output["scoreboard_total_count"] = len(FEEDS)
    output["preserved_verified_fields"] = preserve_verified_match_fields(previous, output)
    output["preserved_secondary_provider_fields"] = preserve_secondary_provider_data(previous, output)
    notify_match_changes(previous, output)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print(
        f"Published {success}/{len(FEEDS)} current scoreboards; "
        f"total matches={sum(len(x['matches']) for x in output['leagues'].values())}; "
        f"duration={output['collection_duration_seconds']}s"
    )

if __name__ == "__main__":
    main()
