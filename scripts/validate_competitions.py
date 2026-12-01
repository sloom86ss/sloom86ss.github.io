#!/usr/bin/env python3
"""Validate the central competition registry against the live collector configuration."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOT = (ROOT / "bot.py").read_text(encoding="utf-8")
BACKUP = (ROOT / "backup_collector.py").read_text(encoding="utf-8")
REGISTRY = json.loads((ROOT / "data/competitions-registry.json").read_text(encoding="utf-8"))

feed_section = BOT.split("FEEDS = {", 1)[1].split("\n}\n\n# Keep richer", 1)[0]
backup_section = BACKUP.split("ALIASES = {", 1)[1].split("\n}\n\ndef now", 1)[0]
feeds = {
    key: name
    for key, name in re.findall(
        r'["\'](soccer/[^"\']+)["\']\s*:\s*\(\s*["\']([^"\']+)["\']\s*,\s*["\']football["\']\s*\)',
        feed_section,
    )
}
backup_keys = set(re.findall(r'["\'](soccer/[^"\']+)["\']\s*:', backup_section))
entries = REGISTRY.get("competitions", [])
registry = {item.get("id"): item for item in entries}

assert len(feeds) == 168, f"Expected 168 configured ESPN feeds, found {len(feeds)}"
assert len(entries) == len(registry), "Duplicate or missing competition IDs in registry"
assert set(registry) == set(feeds), (
    f"Registry mismatch: missing={sorted(set(feeds)-set(registry))}, "
    f"extra={sorted(set(registry)-set(feeds))}"
)
for key, name in feeds.items():
    item = registry[key]
    assert item.get("name_ar") == name, f"Arabic name mismatch for {key}"
    assert item.get("primary_source") == "ESPN", f"Unexpected primary source for {key}"
    expected_backup = "OpenLigaDB" if key in backup_keys else None
    assert item.get("backup_source") == expected_backup, f"Backup source mismatch for {key}"
    assert item.get("status") == "configured_unverified", f"Unverified feed mislabeled for {key}"

print(f"Competition registry valid: {len(registry)} feeds; {len(backup_keys)} have OpenLigaDB fallback configuration.")
