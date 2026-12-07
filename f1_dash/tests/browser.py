"""Run against a locally running F1 Paddock server with Playwright installed."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("PADDOCK_URL", "http://127.0.0.1:8765")
PAGES = sorted((ROOT / "frontend").glob("*.html"))
ARTIFACTS = ROOT / "artifacts" / "local"
ARTIFACTS.mkdir(parents=True, exist_ok=True)


def visit(tab, page, query=""):
    response = tab.goto(f"{BASE}/frontend/{page}.html{query}", wait_until="domcontentloaded")
    assert response.ok
    expect(tab.locator("#paddock-menu-btn")).to_be_visible()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    for width in (1440, 390):
        tab = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        tab.on("pageerror", lambda error: errors.append(str(error)))
        tab.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
        for file in PAGES:
            visit(tab, file.stem)
            expect(tab.locator("main")).to_be_visible()
            assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth"), file.name
        visit(tab, "index")
        tab.locator("#paddock-menu-btn").click()
        expect(tab.locator("#paddock-menu a")).to_have_count(len(PAGES))
        tab.keyboard.press("Escape")
        expect(tab.locator("#paddock-menu")).to_be_hidden()
        tab.locator("#paddock-language").select_option("es")
        expect(tab.locator("html")).to_have_attribute("lang", "es")
        tab.reload()
        expect(tab.locator("#paddock-language")).to_have_value("es")
        for reference, page in {
            "home": "index", "race-hub-2026": "hub", "papers": "papers", "race-hub": "seasons",
            "live-timing": "race", "encyclopedia": "encyclopedia", "rankings": "stats", "fanprix": "fanprix",
        }.items():
            visit(tab, page)
            if page == "race":
                expect(tab.locator("#race-board tbody tr")).to_have_count(8, timeout=20000)
                before = tab.locator("#race-flag").inner_text()
                expect(tab.locator("#race-flag")).not_to_have_text(before, timeout=5000)
                tab.locator("#car-b").select_option("HAM")
                expect(tab.locator('#race-compare circle[aria-label^="HAM"]').first).to_be_attached()
                tab.locator('#race-map [data-driver="RUS"]').press("Enter")
                expect(tab.locator("#car-a")).to_have_value("RUS")
                tab.locator("#car-diagram summary").click()
                tab.locator("#car-system").select_option("wing")
                expect(tab.locator("#system-readout")).to_contain_text("DRS")
            if page == "stats":
                expect(tab.locator("#result tbody tr").first).to_be_visible(timeout=20000)
            tab.screenshot(path=ARTIFACTS / f"{width}-{reference}.png", animations="disabled")
        tab.locator("#p2").select_option(tab.locator("#p1").input_value())
        tab.locator("#prediction button").click()
        expect(tab.locator("#prediction [role=status]")).to_contain_text("distintos")
        tab.locator("#p2").select_option("HAM")
        tab.locator("#prediction button").click()
        tab.reload()
        expect(tab.locator("#p2")).to_have_value("HAM")
        visit(tab, "replay")
        expect(tab.locator("#replay-lap")).to_be_visible(timeout=25000)
        tab.locator("#replay-play").click()
        expect(tab.locator("#replay-readout")).to_contain_text("Vuelta 2", timeout=3000)
        visit(tab, "standings", "?year=2024&data=season")
        expect(tab.locator("#result tbody tr").first).to_be_visible(timeout=25000)
        tab.locator("#sort").select_option("wins")
        expect(tab.locator("#result tbody tr").first).to_contain_text("Verstappen")
        visit(tab, "drivers", "?year=2024&data=season")
        tab.locator("#profile-search").fill("norris", timeout=25000)
        expect(tab.locator("details[data-profile]:visible")).to_have_count(1)
        visit(tab, "calendar", "?year=2024&data=season")
        tab.locator("#result a").first.click(timeout=25000)
        expect(tab.locator("#classification tbody tr").first).to_be_visible(timeout=25000)
        assert not errors, errors
        print(f"{width}px: {len(PAGES)} routes, menu, locale, predictions, WebSocket, chart, replay, standings, profiles, calendar and results passed")
        tab.close()
    browser.close()
