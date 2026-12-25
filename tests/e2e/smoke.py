#!/usr/bin/env python3
"""Browser smoke test. Start the site (npm run start), then: python3 tests/e2e/smoke.py
Needs: pip install playwright && playwright install chromium"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
ROUTES = [
    "/", "/surah", "/surah/al-fatihah", "/juz", "/juz/30", "/page/1", "/hizb/1", "/ruku/1", "/search", "/listen", "/topics",
    "/topics/allah", "/hadith", "/hadith/bukhari", "/tafsir", "/ai-tafsir", "/dictionary", "/tajweed", "/exams",
    "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/admin",
    "/profile", "/profile/edit", "/profile/security", "/profile/preferences", "/profile/bookmarks", "/profile/notes",
    "/profile/history", "/profile/statistics", "/profile/settings",
    "/prayer-times", "/qibla", "/ramadan", "/planner", "/reading-plan", "/statistics",
    "/about", "/contact", "/help", "/faq", "/support", "/privacy", "/terms", "/cookie-policy", "/account-deletion", "/data-policy",
]
failures: list[str] = []


def check(ok: bool, message: str) -> None:
    if not ok:
        failures.append(message)


def main() -> int:
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        links: set[str] = set()
        for width, height, langs in ((390, 844, ("", "/ar")), (1366, 900, ("", "/en"))):
            context = browser.new_context(viewport={"width": width, "height": height})
            page = context.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
            for lang in langs:
                for route in ROUTES:
                    path = (lang + route).rstrip("/") or "/"
                    errors.clear()
                    response = page.goto(BASE + path, wait_until="load")
                    check(response is not None and response.status == 200, f"{width} {path}: status {response and response.status}")
                    check(page.locator("h1").count() >= 1, f"{width} {path}: no h1")
                    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                    check(overflow <= 1, f"{width} {path}: {overflow}px horizontal overflow")
                    check(not errors, f"{width} {path}: {errors[:2]}")
                    links.update(page.eval_on_selector_all("a[href^='/']", "els => els.map(e => e.getAttribute('href').split('#')[0])"))
            context.close()

        page = browser.new_page()
        for link in sorted(links):
            if link.startswith(("/data/", "/api/")) or "?" in link:
                continue
            if link.rstrip("/").count("/") > 3:
                continue
            status = page.request.get(BASE + link, max_redirects=5).status
            check(status == 200, f"broken link {link}: {status}")

        page.goto(BASE + "/")
        page.locator("#splash").wait_for(state="detached", timeout=10000)
        page.goto(BASE + "/surafatiha")
        check(page.url.endswith("/surah/al-fatihah"), f"friendly url landed on {page.url}")
        check(page.request.get(BASE + "/no-such-page").status == 404, "unknown page should be 404")
        page.goto(BASE + "/ar/surah/al-ikhlas")
        check(page.get_attribute("html", "dir") == "rtl", "Arabic must be RTL")

        page.goto(BASE + "/surah/al-ikhlas")
        first = page.locator("article[data-verse='112:1']")
        first.get_by_role("button", name="শুনুন 112:1").click()
        page.locator("aside[aria-label]").wait_for(timeout=5000)  # player appears
        page.locator("aside[aria-label]").get_by_role("button", name="বন্ধ করুন").click()
        first.get_by_role("button", name="বুকমার্ক").click()
        first.get_by_role("button", name="নোট", exact=True).click()
        first.get_by_role("textbox").fill("পরীক্ষার নোট")
        first.get_by_role("button", name="সংরক্ষণ করুন").click()
        page.reload()
        page.get_by_role("button", name="বুকমার্ক করা").wait_for(timeout=10000)  # raises if not persisted
        page.get_by_text("পরীক্ষার নোট").wait_for(timeout=10000)
        page.get_by_role("button", name="শব্দে শব্দে অর্থ").click()
        page.locator("ol[lang=ar] li").first.wait_for(timeout=10000)
        page.get_by_role("button", name="তাজবীদ").click()
        check(page.locator(".tj-qalqalah").count() > 0, "tajweed colours missing")
        page.goto(BASE + "/profile/bookmarks")
        page.locator("article").get_by_text("১১২:১").wait_for(timeout=10000)
        page.locator("article [lang=ar]").first.wait_for(timeout=10000)

        page.goto(BASE + "/surah/al-ikhlas")
        page.get_by_role("button", name="শব্দে শব্দে অর্থ").click()  # off again (turned on above)
        page.get_by_role("button", name="উচ্চারণ", exact=True).click()
        page.get_by_text("কুল হুওয়া").first.wait_for(timeout=10000)  # Bengali pronunciation
        page.get_by_role("button", name="সেটিংস").click()
        page.get_by_label("আরও একটি অনুবাদ").select_option("ur")
        page.locator("p[lang=ur]").first.wait_for(timeout=10000)
        page.get_by_label("হিফজ মোড (আরবি আড়াল)").check()
        page.get_by_role("dialog").get_by_role("button", name="বন্ধ করুন").click()
        page.get_by_role("button", name="দেখতে চাপুন").first.click()
        page.get_by_role("combobox", name="ভাষা").select_option("en")
        page.wait_for_url(BASE + "/en/surah/al-ikhlas", timeout=10000)

        page.goto(BASE + "/juz/30")
        check(page.locator("article[data-verse]").count() == 564, "juz 30 should hold 564 ayahs")

        page.goto(BASE + "/search")
        page.get_by_role("searchbox").fill("2:255")
        page.locator(f"a[href='/surah/al-baqarah#ayah-255']").wait_for(timeout=10000)

        page.goto(BASE + "/")
        page.get_by_role("button", name="থিম").click()
        theme = page.get_attribute("html", "data-theme")
        check(theme in ("dark", "light"), "theme toggle did nothing")
        page.reload()
        check(page.get_attribute("html", "data-theme") == theme, "theme not remembered")

        page.goto(BASE + "/login")
        if os.environ.get("EXPECT_FIREBASE"):
            page.locator("input[type=email]").wait_for(timeout=10000)
            page.goto(BASE + "/profile/edit")
            page.get_by_text("এই পেজ দেখতে সাইন ইন করুন।").wait_for(timeout=15000)

        page.goto(BASE + "/planner")
        page.get_by_role("button", name="তৈরি করুন").click()
        page.get_by_role("button", name="আজকের পড়া শেষ").click()
        check(page.get_by_role("button", name="আজ শেষ হয়েছে").is_disabled(), "plan day not recorded")
        browser.close()

    for line in failures[:40]:
        print("FAIL", line)
    print(f"{'FAILED' if failures else 'PASSED'}: {len(ROUTES)} routes x 4 runs, {len(links)} links, {len(failures)} failures")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
