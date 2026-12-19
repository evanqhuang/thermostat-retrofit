"""Mocked browser regression coverage for the history graph."""
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

SCRIPT = (Path(__file__).resolve().parents[1] / "firmware/control.js").read_text()
NOW = 1797379800


def test_history_graph():
    sensors = {
        "Motion": "2,0,0,2768,56,0", "RoomControl": "on,70,heat_hold",
        "WindowMode": "off", "Schedule": "1,0,65,525,75,570,70,1151",
        "Room": "matched,2677,701,720", "RoomLearning": "heat,0,0",
        "HistoryStorage": "waiting,0,0", "HeatCycle": "76,56,20,7",
        "HeatDiagnostics": "0,0,7250,0,0,0,30,-10000,0",
        "HeatMap": "v1;69,76,1,0,0;70,0,0,57,1;71,0,0,56,2",
        "BacklashCurve": "42,31,36,42",
    }
    # Different ages distinguish each range. The last two samples are one minute apart.
    rows = [
        f"{NOW-age},{room},70,{dial},4,10,2,20,0"
        for age, room, dial in [
            (120 * 3600, 680, 600), (48 * 3600, 685, 610),
            (12 * 3600, 690, 620), (3 * 3600, 695, 630),
            (120, 700, 640), (60, 705, 650), (0, 710, 660),
        ]
    ]
    errors = []

    def intercept(route):
        url = urlsplit(route.request.url)
        if url.hostname != "history.invalid":
            errors.append(route.request.url)
            return route.abort()
        if url.path == "/":
            return route.fulfill(content_type="text/html", body='<html><body><script type="module" src="/0.js"></script></body></html>')
        if url.path == "/0.js":
            return route.fulfill(content_type="text/javascript", body=SCRIPT)
        if url.path == "/history.csv":
            return route.fulfill(content_type="text/csv", body="\n".join(rows))
        if url.path.startswith("/text_sensor/"):
            name = url.path.rsplit("/", 1)[-1]
            if name in sensors:
                return route.fulfill(json={"state": sensors[name]})
        errors.append(route.request.url)
        return route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(viewport={"width": 320, "height": 844})
        page.add_init_script(f"""(() => {{ const fixed={NOW * 1000}; const NativeDate=Date;
          class MockDate extends NativeDate {{ constructor(...a) {{ super(...(a.length ? a : [fixed])); }}
          static now() {{ return fixed; }} }}; window.Date=MockDate; }})();""")
        page.route("**/*", intercept)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://history.invalid/")
        expect(page.locator("#connection")).to_have_text("Connected")
        expect(page.locator('[data-hours="1"]')).to_have_attribute("aria-pressed", "true")
        expect(page.locator("#histRoom")).to_have_text("71.0°F")
        expect(page.locator("#histBand")).to_have_text("75%")
        expect(page.locator("#histRange")).to_contain_text("1h")
        cursor = page.locator("#historyCursor")
        cursor.focus()
        cursor.press("Home")
        expect(page.locator("#histRoom")).to_have_text("70.0°F")
        expect(page.locator("#histGoal")).to_have_text("70°F")
        expect(page.locator("#histDial")).to_have_text("64.0°F")
        cursor.press("ArrowRight")
        expect(page.locator("#histRoom")).to_have_text("70.5°F")
        cursor.press("End")
        expect(page.locator("#histRoom")).to_have_text("71.0°F")
        cursor.press("ArrowLeft")
        expect(page.locator("#histRoom")).to_have_text("70.5°F")
        plot = page.locator("#historyPlot")
        expect(plot.locator('[stroke="var(--room)"]')).to_have_count(1)
        expect(plot.locator('[stroke="var(--goal)"][stroke-dasharray]')).to_have_count(1)
        expect(plot.locator('[stroke="var(--dial)"], [stroke="var(--learn)"]')).to_have_count(0)
        expect(plot.locator("#targetBand")).to_have_count(1)
        expect(plot.locator("#heatBands")).to_have_count(1)
        ticks = plot.locator("text").all_text_contents()
        assert "70°" in ticks and "64°" not in ticks
        band = plot.locator("#targetBand")
        assert band.get_attribute("d") or band.get_attribute("points"), "Target band needs geometry"
        assert plot.evaluate("""el => el.querySelector('#heatBands').getBoundingClientRect().top >=
          el.querySelector('#targetBand').getBoundingClientRect().bottom"""), "Heat requests belong below temperatures"
        for hours, first in [(6, "69.5°F"), (24, "69.0°F"), (72, "68.5°F"), (168, "68.0°F")]:
            button = page.locator(f'[data-hours="{hours}"]')
            button.click()
            expect(button).to_have_attribute("aria-pressed", "true")
            cursor.press("Home")
            expect(page.locator("#histRoom")).to_have_text(first)
            # Only the last two one-minute intervals are contiguous.
            assert plot.locator("#targetBand").get_attribute("d").count("M") == 2
        for width in [320, 400, 520]:
            page.set_viewport_size({"width": width, "height": 844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="Performance").click()
        expect(page.locator("#performance")).to_be_visible()
        expect(page.locator("#avgError")).not_to_have_text("—")
        page.get_by_role("button", name="Graph").click()
        expect(plot).to_be_visible()
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    test_history_graph()
    print("History graph browser regression passed.")
