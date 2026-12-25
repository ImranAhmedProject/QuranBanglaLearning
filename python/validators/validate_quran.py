#!/usr/bin/env python3
"""Fail (exit 1) when the bundled Quran data is incomplete or has been altered."""
from __future__ import annotations

import hashlib, json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
errors: list[str] = []
warnings: list[str] = []


def load(path: str):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def check(ok: bool, message: str) -> None:
    if not ok:
        errors.append(message)


def skeleton(text: str) -> str:
    """Bare consonants, so two differently-encoded Uthmani texts can be compared."""
    text = unicodedata.normalize("NFD", text)
    text = re.sub(r"[^\u0621-\u063a\u0641-\u064a\u0671-\u06d3]", "", text)
    return re.sub(r"[\u0621\u0627\u0671\u0649\u064a\u0648\u06cc\u06d2]", "", text)


def main() -> int:
    surahs, manifest = load("data/quran/surahs.json"), load("data/quran/manifest.json")
    check(len(surahs) == 114, "expected 114 surahs")
    check(len({s["slug"] for s in surahs}) == 114, "surah slugs must be unique")
    digest, expected_g, last = hashlib.sha256(), 0, {"j": 1, "p": 1, "h": 1, "r": 1}
    pages, juzs, compared, matched = set(), set(), 0, 0

    for surah in surahs:
        n = surah["n"]
        verses = load(f"data/quran/verses/{n}.json")
        words = load(f"public/data/wbw/{n}.json")["a"]
        check(len(verses) == surah["count"], f"surah {n}: ayah count mismatch")
        check(len(words) == surah["count"], f"surah {n}: word-by-word ayah count mismatch")
        for i, v in enumerate(verses):
            expected_g += 1
            check(v["a"] == i + 1 and v["g"] == expected_g, f"{n}:{i + 1}: numbering broken")
            check(all(v[k].strip() for k in ("ar", "bn", "en", "tr")), f"{n}:{v['a']}: empty text")
            for key in last:
                check(v[key] >= last[key], f"{n}:{v['a']}: '{key}' goes backwards")
                last[key] = v[key]
            digest.update(v["ar"].encode("utf-8"))
            pages.add(v["p"])
            juzs.add(v["j"])
            if i < len(words):
                compared += 1
                matched += skeleton(v["ar"]) == skeleton("".join(w[0] for w in words[i]))
        for lang_dir in (ROOT / "public/data/translations").iterdir():
            rows = load(f"public/data/translations/{lang_dir.name}/{n}.json")
            check(len(rows) == surah["count"], f"{lang_dir.name} surah {n}: ayah count mismatch")

    check(expected_g == 6236 == manifest["ayahs"], "expected 6236 ayahs")
    check(pages == set(range(1, 605)), "mushaf pages 1-604 not all present")
    check(juzs == set(range(1, 31)), "juz 1-30 not all present")
    check(digest.hexdigest() == manifest["arabicSha256"], "Arabic text checksum changed")
    ratio = matched / max(compared, 1)
    check(ratio > 0.97, f"Arabic text and word-by-word data agree on only {ratio:.2%}")
    if matched != compared:
        warnings.append(f"{compared - matched} ayahs differ in spelling from the word-by-word corpus")

    for line in warnings:
        print("WARN ", line)
    for line in errors[:30]:
        print("ERROR", line)
    print(f"{'FAILED' if errors else 'OK'}: {expected_g} ayahs, {len(errors)} errors, "
          f"cross-source agreement {ratio:.2%}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
