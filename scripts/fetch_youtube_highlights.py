#!/usr/bin/env python3
"""Collect public Atom feeds from verified football competition/federation channels."""
import json
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

SOURCES = [
    {"league":"الدوري الإنجليزي الممتاز","channel_id":"UCG5qGWdu8nIRZqJ_GgDwQ-w","channel":"Premier League","country":"England"},
    {"league":"الدوري الإسباني","channel_id":"UCTv-XvfzLX3i4IGWAm4sbmA","channel":"LALIGA","country":"Spain"},
    {"league":"بطولات الاتحاد الأوروبي","channel_id":"UCyGa1YEx9ST66rYrJTGIKOw","channel":"UEFA","country":"Europe"},
    {"league":"الدوري الألماني","channel_id":"UC6UL29enLNe4mqwTfAyeNuw","channel":"Bundesliga","country":"Germany"},
    {"league":"الدوري الإيطالي","channel_id":"UCBJeMCIeLQos7wacox4hmLQ","channel":"Serie A","country":"Italy"},
    {"league":"الدوري الفرنسي","channel_id":"UCQsH5XtIc9hONE1BQjucM0g","channel":"Ligue 1","country":"France"},
    {"league":"دوري روشن السعودي","channel_id":"UCqXAWrjSgLb0EPa_icPt-pw","channel":"Saudi Pro League","country":"Saudi Arabia"},
    {"league":"دوري نجوم العراق","channel_id":"UCdMps09znjEUMG4TbMy5-mg","channel":"Iraq Stars League","country":"Iraq"},
    {"league":"الدوري التايلندي","channel_id":"UCHTEwXoFZY8BZTGskr53zSQ","channel":"Thai League Official","country":"Thailand"},
    {"league":"كرة القدم العمانية","channel_id":"UCjOs-BaLOUBB8cZLVb_o1JA","channel":"OmanFA","country":"Oman"},
    {"league":"الدوري الأرجنتيني","channel_id":"UCJmCVoUfCBQb9lcfXIS8nXQ","channel":"Liga Profesional de Fútbol de la AFA","country":"Argentina"},
    {"league":"دوري نجوم قطر","channel_id":"UC55yDKHTJcYllsWMSlYMWrg","channel":"Qatar Stars League","country":"Qatar"},
    {"league":"الدوري الياباني","channel_id":"UCmQp6ZaAejJKKkXc_Y_lh1A","channel":"J.LEAGUE International","country":"Japan"},
    {"league":"كرة القدم البرازيلية الرسمية","channel_id":"UCdQuDaRww5NkKpQQ1BJBWww","channel":"Confederação Brasileira de Futebol","country":"Brazil"}
]
NS = {"atom":"http://www.w3.org/2005/Atom","yt":"http://www.youtube.com/xml/schemas/2015","media":"http://search.yahoo.com/mrss/"}
KEYWORDS = re.compile(r"highlight|highlights|goal|goals|match|ملخص|أهداف|اهداف|هدف|مباراة|لقاء|حصاد|جولة|نتيجة", re.I)
OUT = Path("data/youtube-highlights.json")

def fetch(source):
    url = "https://www.youtube.com/feeds/videos.xml?channel_id=" + source["channel_id"]
    req = urllib.request.Request(url, headers={"User-Agent":"SLOOM-KORA-365 highlights bot/1.0"})
    with urllib.request.urlopen(req, timeout=25) as response:
        root = ET.fromstring(response.read())
    entries = []
    for entry in root.findall("atom:entry", NS):
        title = (entry.findtext("atom:title", default="", namespaces=NS) or "").strip()
        video_id = (entry.findtext("yt:videoId", default="", namespaces=NS) or "").strip()
        published = (entry.findtext("atom:published", default="", namespaces=NS) or "").strip()
        description = (entry.findtext("media:group/media:description", default="", namespaces=NS) or entry.findtext("atom:summary", default="", namespaces=NS) or "").strip()
        if not video_id or not title or not KEYWORDS.search(title):
            continue
        summary = re.sub(r"\s+", " ", description).strip() or title
        entries.append({
            "video_id": video_id,
            "title": title,
            "competition": source["league"],
            "date": published,
            "source": source["channel"],
            "source_url": "https://www.youtube.com/watch?v=" + video_id,
            "embed_url": "https://www.youtube-nocookie.com/embed/" + video_id,
            "summary_text": "ملخص نصي: " + summary[:420],
            "country": source["country"]
        })
    return entries

def main():
    previous = {}
    if OUT.exists():
        try:
            old = json.loads(OUT.read_text(encoding="utf-8"))
            previous = {x.get("video_id"):x for x in old.get("response",[]) if x.get("video_id")}
        except Exception:
            previous = {}
    failures = []
    fetched = 0
    for source in SOURCES:
        try:
            items = fetch(source)
            fetched += len(items)
            for item in items:
                previous[item["video_id"]] = item
            print(f'{source["league"]}: {len(items)} recent highlight items')
        except Exception as exc:
            failures.append({"channel":source["channel"],"error":str(exc)})
            print(f'{source["league"]}: feed unavailable: {exc}')
        time.sleep(0.25)
    items = sorted(previous.values(), key=lambda x:x.get("date",""), reverse=True)[:350]
    payload = {
        "updated_at":datetime.now(timezone.utc).isoformat(),
        "provider":"Official YouTube channel Atom feeds",
        "source_count":len(SOURCES),
        "successful_new_or_seen":fetched,
        "failures":failures,
        "response":items
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Saved {len(items)} official-channel highlights; {len(failures)} feeds unavailable.")

if __name__ == "__main__":
    main()
