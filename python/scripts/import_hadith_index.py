#!/usr/bin/env python3
"""Build data/content/hadith-sections.json (chapter names and number ranges).

Source: fawazahmed0/hadith-api. The full index is ~10 MB, too large to fetch at
request time, so only the small part the website needs is stored.
Usage: python3 python/scripts/import_hadith_index.py
"""
import json, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INDEX = "https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/info.json"

with urllib.request.urlopen(INDEX, timeout=180) as res:
    info = json.load(res)
books = json.loads((ROOT / "data/content/hadith-books.json").read_text(encoding="utf-8"))["books"]

result = {}
for book in books:
    meta = info[book["id"]]["metadata"]
    sections = []
    for key, name in meta["sections"].items():
        detail = meta.get("section_details", {}).get(key, {})
        if name and int(float(key)) > 0 and detail.get("hadithnumber_last"):
            sections.append({"n": key, "name": name, "first": detail["hadithnumber_first"],
                             "last": detail["hadithnumber_last"]})
    result[book["id"]] = sorted(sections, key=lambda s: float(s["n"]))

(ROOT / "data/content/hadith-sections.json").write_text(
    json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print({book: len(rows) for book, rows in result.items()})
