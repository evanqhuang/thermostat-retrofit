"""Mocked browser regression for the manual Window Open offset across Auto Heat targets."""
from pathlib import Path
import re
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def test_window_offsets():
    script = (ROOT / "firmware/control.js").read_text()
    sensors = {
        "Motion": "2,0,0,2768,56,0",
        "RoomControl": "on,72,heat_hold",
        "Schedule": "1,0,65,525,75,570,72,1151",
        "Room": "matched,2677,744,720",
        "RoomLearning": "heat,0,0",
        "HistoryStorage": "waiting,0,0",
        "HeatCycle": "76,56,20,7",
        "HeatDiagnostics": "0,30,7250,0,0,0,30,-10000,0",
        "HeatMap": "v1;69,76,1,0,0;70,0,0,57,1;71,80,2,56,2",
        "BacklashCurve": "42,31,36,42",
    }
    window_state = "off"
    commands, outbound, errors = [], [], []
    now = int(time.time())
    history = "\n".join(
        f"{now - (3-i)*60},{room},75,780,4,10,2,300,0"
        for i, room in enumerate([732, 736, 740, 744])
    )
    sensors["RoomControl"] = "on,75,heat_request"

    def intercept(route):
        nonlocal window_state
        url = urlsplit(route.request.url)
        if url.hostname != "window.invalid":
            outbound.append(route.request.url)
            return route.abort()
        if url.path == "/":
            return route.fulfill(content_type="text/html", body='<html><body><script type="module" src="/0.js"></script></body></html>')
        if url.path == "/0.js":
            return route.fulfill(content_type="text/javascript", body=script)
        if url.path.startswith("/text_sensor/"):
            name = url.path.split("/")[-1]
            value = window_state if name == "WindowMode" else sensors[name]
            return route.fulfill(json={"state": value})
        if url.path == "/text/WindowCommand/set" and route.request.method == "POST":
            command = parse_qs(url.query).get("value", [""])[0]
            commands.append(command)
            target = sensors["RoomControl"].split(",")[1]
            sensors["Room"] = "matched,2677,708,720" if command == "on" else "matched,2677,744,720"
            window_state = f"on,0,,,{target}" if command == "on" else "off"
            return route.fulfill(status=200, body="OK")
        if url.path == "/history.csv":
            return route.fulfill(content_type="text/csv", body=history)
        errors.append(route.request.url)
        return route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(viewport={"width": 320, "height": 844})
        page.route("**/*", intercept)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://window.invalid/")
        expect(page.locator("#connection")).to_have_text("Connected")
        expect(page.locator("#autoMode")).to_have_text("Heat")
        toggle = page.locator("#windowBoostToggle")
        expect(page.locator("#windowBoostHelp")).to_contain_text("Closed 0°F · Open −3.6°F")
        expect(page.locator("#roomHint")).to_contain_text("Desk baseline +2.4°F")
        expected_commands = []

        # The server changes its room reading as soon as the offset changes.
        # Old history must not turn that step into a cooling or warming rate.
        eta = page.locator("#timeToTarget")
        expect(eta).to_contain_text(re.compile(r"About \d+ min|Less than a minute"))
        toggle.click()
        expected_commands.append("on")
        expect(page.locator("#autoActual")).to_have_text("70.8°F", timeout=2000)
        expect(page.locator("#windowBoostMode")).to_have_text("Active")
        expect(eta).to_contain_text(re.compile(r"About 14 min to 75°F"), timeout=3000)
        sensors["HeatDiagnostics"] = "0,0,7250,0,0,0,30,-10000,0"
        expect(eta).not_to_contain_text(re.compile(r"\d+ min|Less than a minute"))
        sensors["HeatDiagnostics"] = "0,30,7250,0,0,0,30,-10000,0"
        toggle.click()
        expected_commands.append("off")
        expect(page.locator("#autoActual")).to_have_text("74.4°F")
        expect(page.locator("#windowBoostMode")).to_have_text("Off")
        for target, status in [(70, "heat_hold"), (72, "heat_coast"),
                               (74, "heat_request"),
                               (75, "heat_hold"), (80, "heat_hold"),
                               (56, "heat_range"), (61, "heat_range")]:
            sensors["RoomControl"] = f"on,{target},{status}"
            expect(page.locator("#autoTargetValue")).to_have_text(f"{target}°F")
            expect(toggle).to_be_enabled()
            expect(page.locator("#roomHint")).to_contain_text("Window offset 0°F (closed)")
            expect(page.locator("#autoActual")).to_have_text("74.4°F")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            toggle.click()
            expected_commands.append("on")
            expect(page.locator("#windowBoostMode")).to_have_text("Active")
            expect(page.locator("#roomHint")).to_contain_text("Window offset −3.6°F")
            expect(page.locator("#windowBoostInfo")).to_contain_text(f"Target {target}°F")
            expect(page.locator("#windowBoostInfo")).to_contain_text("Window offset −3.6°F")
            expect(page.locator("#autoActual")).to_have_text("70.8°F")
            expect(page.locator("#autoTargetValue")).to_have_text(f"{target}°F")
            assert commands == expected_commands, commands

            # Stopping remains available during a heat request.
            sensors["RoomControl"] = f"on,{target},heat_request"
            expect(page.locator("#heatWait")).to_have_text("Requesting heat")
            expect(toggle).to_be_enabled()
            toggle.click()
            expected_commands.append("off")
            expect(page.locator("#windowBoostMode")).to_have_text("Off")
            expect(page.locator("#roomHint")).to_contain_text("Window offset 0°F (closed)")
            expect(page.locator("#autoActual")).to_have_text("74.4°F")
            expect(page.locator("#autoTargetValue")).to_have_text(f"{target}°F")
            expect(toggle).to_be_enabled()
            assert not toggle.is_checked()
            assert commands == expected_commands, commands

        # A range pause is eligible only at the lower targets.
        sensors["RoomControl"] = "on,62,heat_range"
        expect(page.locator("#autoTargetValue")).to_have_text("62°F")
        expect(toggle).to_be_disabled()
        sensors["RoomControl"] = "on,62,heat_hold"
        expect(toggle).to_be_enabled()
        sensors["RoomControl"] = "on,62,heat_fault"
        expect(toggle).to_be_disabled()
        sensors["RoomControl"] = "on,62,heat_request"
        sensors["Motion"] = "2,0,1,2768,56,0"
        expect(page.locator("#motorStatus")).to_have_text("Moving")
        expect(toggle).to_be_disabled()
        sensors["Motion"] = "2,0,0,2768,56,0"
        expect(toggle).to_be_enabled()

        # A manually changed target keeps the window setting reported by the server.
        toggle.click()
        expected_commands.append("on")
        expect(page.locator("#windowBoostMode")).to_have_text("Active")
        sensors["RoomControl"] = "on,65,heat_request"
        window_state = "on,0,,,65"
        expect(page.locator("#windowBoostInfo")).to_contain_text("Target 65°F")
        expect(page.locator("#autoTargetValue")).to_have_text("65°F")
        expect(toggle).to_be_checked()
        page.locator("#settings > summary").click()
        page.locator("#heatMap > summary").click()
        expect(page.locator("#heatMapRows")).to_contain_text("80°F ×2")
        assert commands == expected_commands, commands
        assert not outbound, outbound
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    test_window_offsets()
    print("Passed manual window offset, stop during heat, and mobile layout.")
