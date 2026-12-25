#!/usr/bin/env python3
"""Rebuild data/quran/*.json and public/data/translations/* from published datasets.

Sources (never hand-edit the output):
  * quran-json 3.1.2 (CC BY-SA 4.0) - Uthmani text: quranenc.com, transliteration and translations
  * fawazahmed0/quran-api info.json - juz, page, rub', ruku and sajdah for every ayah
Usage: python3 python/scripts/import_quran.py
"""
from __future__ import annotations

import hashlib, io, json, re, tarfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PACKAGE = "https://registry.npmjs.org/quran-json/-/quran-json-3.1.2.tgz"
INFO = "https://raw.githubusercontent.com/fawazahmed0/quran-api/1/info.json"
EXTRA_LANGS = ["ur", "es", "fr", "id", "ru", "sv", "tr", "zh"]


def fetch(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=120) as res:
        return res.read()


def dump(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "").replace("’", "")).strip("-")


def main() -> None:
    archive = tarfile.open(fileobj=io.BytesIO(fetch(PACKAGE)), mode="r:gz")

    def chapter(lang: str, n: int) -> dict:
        return json.load(archive.extractfile(f"package/dist/chapters/{lang}/{n}.json"))  # type: ignore[arg-type]

    info = json.loads(fetch(INFO))["chapters"]
    names_bn = json.loads((ROOT / "data/content/surah-names-bn.json").read_text(encoding="utf-8"))
    surahs, global_number, digest = [], 0, hashlib.sha256()

    for n in range(1, 115):
        bn, en = chapter("bn", n), chapter("en", n)
        meta = info[n - 1]["verses"]
        verses = []
        for i, verse in enumerate(bn["verses"]):
            global_number += 1
            m = meta[i]
            digest.update(verse["text"].encode("utf-8"))
            item = {
                "s": n, "a": verse["id"], "g": global_number, "ar": verse["text"],
                "bn": verse["translation"], "en": en["verses"][i]["translation"],
                "tr": verse["transliteration"], "j": m["juz"], "p": m["page"],
                "h": m["maqra"], "r": m["ruku"],
            }
            if m["sajda"]:
                item["sj"] = True
            verses.append(item)
        dump(ROOT / f"data/quran/verses/{n}.json", verses)
        surahs.append({
            "n": n, "slug": slugify(en["transliteration"]), "ar": en["name"],
            "name": en["transliteration"], "bn": names_bn[n - 1],
            "meaningBn": bn["translation"], "meaningEn": en["translation"],
            "type": en["type"], "count": en["total_verses"],
            "juz": verses[0]["j"], "page": verses[0]["p"],
        })
        for lang in EXTRA_LANGS:
            dump(ROOT / f"public/data/translations/{lang}/{n}.json",
                 [v["translation"] for v in chapter(lang, n)["verses"]])

    dump(ROOT / "data/quran/surahs.json", surahs)
    dump(ROOT / "data/quran/manifest.json", {
        "surahs": len(surahs), "ayahs": global_number, "arabicSha256": digest.hexdigest(),
        "sources": [PACKAGE, INFO],
    })
    print(f"Imported {len(surahs)} surahs / {global_number} ayahs")


if __name__ == "__main__":
    main()
