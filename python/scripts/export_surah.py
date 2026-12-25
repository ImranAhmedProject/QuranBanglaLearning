#!/usr/bin/env python3
"""Export one surah to CSV.  Usage: python3 python/scripts/export_surah.py 36 yasin.csv"""
import csv, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

if len(sys.argv) != 3 or not sys.argv[1].isdigit() or not 1 <= int(sys.argv[1]) <= 114:
    sys.exit(__doc__)
verses = json.loads((ROOT / f"data/quran/verses/{sys.argv[1]}.json").read_text(encoding="utf-8"))
with open(sys.argv[2], "w", newline="", encoding="utf-8-sig") as handle:
    writer = csv.writer(handle)
    writer.writerow(["surah", "ayah", "arabic", "bengali", "english", "transliteration"])
    writer.writerows([v["s"], v["a"], v["ar"], v["bn"], v["en"], v["tr"]] for v in verses)
print(f"Wrote {len(verses)} ayahs to {sys.argv[2]}")
