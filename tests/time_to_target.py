"""Mocked browser regression for the Auto time-to-target estimate."""
from pathlib import Path
import re
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

SCRIPT = (Path(__file__).resolve().parents[1] / "firmware/control.js").read_text()
NOW = 1797379800


def history(rooms, target, mode, age, heating):
    if not target:
        details = ",560,0,,0"
    elif mode == 4:
        details = f"{target},{780 if heating else 560},4,10,2,{300 if heating else 0},0"
    else:
        details = f"{target},700,3,10,2"
    return "\n".join(
        f"{NOW-age-(len(rooms)-1-i)*60},{room},{details}"
        for i, room in enumerate(rooms)
    )


def test_time_to_target():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)

        def scenario(status, target, rooms, mode=4, age=0, auto="on", *,
                     readings=None, overrides=None):
            sensors = {
                "Motion": "2,0,0,2768,56,0",
                "RoomControl": f"{auto},{target if auto == 'on' else 0},{status}",
                "WindowMode": "off", "Schedule": "1,0,65,525,75,570,70,1151",
                "Room": f"matched,2677,{rooms[-1]},720",
                "RoomLearning": "heat,0,0" if mode == 4 else "cool,0,0", "HistoryStorage": "waiting,0,0",
                "HeatCycle": "76,56,20,7", "HeatDiagnostics": "0,0,7250,0,0,0,30,-10000,0",
                "HeatMap": "v1;69,76,1,0,0;70,0,0,57,1;71,0,0,56,2",
                "BacklashCurve": "42,31,36,42",
            }
            sensors.update(overrides or {})
            errors, commands = [], []
            csv = readings if readings is not None else history(rooms, target, mode, age, status == "heat_request")

            def intercept(route):
                url = urlsplit(route.request.url)
                if (url.hostname == "eta.invalid" and url.path == "/text/AutoCommand/set"
                        and route.request.method == "POST"):
                    value = parse_qs(url.query)["value"][0]
                    commands.append(value)
                    sensors["RoomControl"] = f"on,{value},{status}"
                    return route.fulfill(status=200, body="OK")
                if route.request.method != "GET" or url.hostname != "eta.invalid":
                    commands.append(route.request.url)
                    return route.abort()
                if url.path == "/":
                    return route.fulfill(content_type="text/html", body='<html><body><script type="module" src="/0.js"></script></body></html>')
                if url.path == "/0.js":
                    return route.fulfill(content_type="text/javascript", body=SCRIPT)
                if url.path == "/history.csv":
                    return route.fulfill(content_type="text/csv", body=csv)
                if url.path.startswith("/text_sensor/"):
                    name = url.path.rsplit("/", 1)[-1]
                    if name in sensors:
                        return route.fulfill(json={"state": sensors[name]})
                errors.append(route.request.url)
                return route.abort()

            context = browser.new_context(viewport={"width": 320, "height": 844})
            page = context.new_page()
            page.add_init_script(f"""(() => {{ const fixed={NOW * 1000}; const NativeDate=Date;
              class MockDate extends NativeDate {{ constructor(...a) {{ super(...(a.length ? a : [fixed])); }}
              static now() {{ return fixed; }} }}; window.Date=MockDate; }})();""")
            page.route("**/*", intercept)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto("http://eta.invalid/")
            expect(page.locator("#connection")).to_have_text("Connected")
            expect(page.locator("#autoMode")).to_have_text(
                "Off" if auto == "off" else "Heat" if mode == 4 else "Cool")
            if auto == "on" and not (overrides and "Room" in overrides):
                expect(page.locator("#autoActual")).to_have_text(f"{rooms[-1]/10:.1f}°F")
            expect(page.locator("#histRoom")).to_have_text(f"{rooms[-1]/10:.1f}°F")
            return page, context, errors, commands

        for status, target, rooms, mode, minutes in [
            ("heat_request", 77, [732, 735, 738, 741, 744], 4, 9),
            # Reopen mid-request, over five minutes since the room was 2°F away.
            ("heat_request", 77, list(range(742, 763, 2)), 4, 4),
            ("heat_hold", 71, [756, 753, 750, 747, 744], 4, 11),
            ("cooler", 71, [756, 753, 750, 747, 744], 3, 11),
        ]:
            page, context, errors, commands = scenario(status, target, rooms, mode)
            eta = page.locator("#timeToTarget")
            expect(eta).to_be_visible()
            expect(eta).to_contain_text(f"{target}°F")
            expect(eta).to_contain_text(f"About {minutes} min")
            assert ("Passive cooling" in eta.inner_text()) == (status == "heat_hold")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if status == "heat_request":
                slider = page.locator("#autoTarget")
                slider.focus()
                slider.press("ArrowRight")
                expect(page.locator("#autoTargetValue")).to_have_text(f"{target + 1}°F")
                expect(page.locator("#autoTargetCaption")).to_have_text("New target")
                expect(page.locator("#autoScheduleHint")).to_contain_text(f"{target}°F")
                expect(page.locator("#applyAutoTarget")).to_be_visible()
                expect(page.locator("#cancelTarget")).to_be_visible()
                expect(eta).to_contain_text(f"to {target}°F")
                page.locator("#cancelTarget").click()
                expect(page.locator("#autoTargetValue")).to_have_text(f"{target}°F")
                expect(page.locator("#autoTargetCaption")).to_have_text("Target")
                expect(page.locator("#applyAutoTarget")).to_be_hidden()
                expect(page.locator("#cancelTarget")).to_be_hidden()
            assert not commands, commands
            assert not errors, errors
            context.close()

        for status, target, rooms, age, auto in [
            ("heat_request", 77, [732, 735, 738, 741, 744], 3600, "on"),
            ("heat_request", 77, [744, 744, 744, 744, 744], 0, "on"),
            ("heat_request", 77, [756, 753, 750, 747, 744], 0, "on"),
            ("heat_request", 77, [696, 699, 702, 738, 741], 0, "on"),
            ("heat_fault", 77, [732, 735, 738, 741, 744], 0, "on"),
            ("off", 0, [732, 735, 738, 741, 744], 0, "off"),
        ]:
            page, context, errors, commands = scenario(status, target, rooms, age=age, auto=auto)
            eta = page.locator("#timeToTarget")
            if status == "off":
                expect(eta).to_be_hidden()
            else:
                expect(eta).to_be_visible()
                assert not re.search(r"\b\d+\s*min", eta.text_content() or "", re.I)
            assert not commands, commands
            assert not errors, errors
            context.close()
        for target, rooms, expected in [
            (75, [737, 738, 740, 742, 744], "About 3 min to 75°F"),
            (75, [725, 730, 735, 740, 746], "Less than a minute to 75°F"),
        ]:
            page, context, errors, commands = scenario("heat_request", target, rooms)
            expect(page.locator("#timeToTarget")).to_contain_text(expected)
            assert not commands and not errors, (commands, errors)
            context.close()

        for rooms in [
            [725, 725, 725, 726, 725, 725, 725, 725, 725, 724, 723],
            [725, 724, 723],
        ]:
            page, context, errors, commands = scenario("heat_hold", 68, rooms)
            eta = page.locator("#timeToTarget")
            expect(eta).to_be_visible()
            assert not re.search(r"\d+\s*min|Less than a minute", eta.inner_text(), re.I)
            assert not commands and not errors, (commands, errors)
            context.close()

        page, context, errors, commands = scenario(
            "heat_request", 74, [735],
            readings=f"{NOW},735,74,780,4,2,66,20,0",
            overrides={"HeatDiagnostics": "0,12,7000,60,21,66,30,7350,54"})
        eta = page.locator("#timeToTarget")
        expect(eta).to_contain_text(re.compile(r"About 1 min|Less than a minute"))
        page.route("**/text_sensor/Room", lambda route: route.fulfill(
            json={"state": "matched,2677,733,720"}))
        expect(page.locator("#autoActual")).to_have_text("73.3°F", timeout=8000)
        expect(eta).to_contain_text(re.compile(r"About 1 min|Less than a minute"))
        page.route("**/text_sensor/RoomControl", lambda route: route.fulfill(
            json={"state": "on,77,heat_request"}))
        expect(eta).to_contain_text("Estimating time", timeout=8000)
        page.route("**/text_sensor/RoomControl", lambda route: route.fulfill(
            json={"state": "on,74,heat_fault"}))
        expect(eta).to_contain_text("Unavailable", timeout=8000)
        assert not commands and not errors, (commands, errors)
        context.close()

        page, context, errors, commands = scenario(
            "heat_hold", 75, [735, 738, 741, 744, 746])
        expect(page.locator("#timeToTarget")).to_contain_text("At target")
        assert not commands and not errors, (commands, errors)
        context.close()

        page, context, errors, commands = scenario(
            "heat_request", 77, [732, 735, 738, 741, 744],
            overrides={"Room": "estimate,2677,744,720"})
        eta = page.locator("#timeToTarget")
        expect(eta).to_be_visible()
        assert not re.search(r"\b\d+\s*min", eta.inner_text(), re.I)
        assert not commands and not errors, (commands, errors)
        context.close()

        page, context, errors, commands = scenario(
            "heat_request", 77, [732, 735, 738, 741, 744])
        slider = page.locator("#autoTarget")
        slider.focus()
        slider.press("ArrowRight")
        expect(page.locator("#timeToTarget")).to_contain_text("to 77°F")
        page.locator("#applyAutoTarget").click()
        expect(page.locator("#autoTargetValue")).to_have_text("78°F")
        expect(page.locator("#cancelTarget")).to_be_hidden()
        expect(page.locator("#timeToTarget")).to_contain_text("Estimating time")
        assert commands == ["78"], commands
        assert not errors, errors
        context.close()
        # A step in the target must not inherit the preceding trend.
        rising = [722, 725, 728, 731, 734]
        old = history(rising, 76, 4, 0, True)
        just_started = f"{NOW},734,77,780,4,2,66,20,0"
        rates = {"HeatDiagnostics": "0,12,7750,60,21,66,30,7340,54"}
        for data, overrides, expected in [
            (old, {}, "Estimating time"),
            (just_started, rates, "About 6 min to 77°F · Past heat cycles"),
            (just_started, {**rates, "WindowMode": "on,900,,,77"}, "Estimating time"),
            (history(rising, 77, 4, 0, True),
             {"Schedule": "1,0,65,480,77,570,70,565"}, "Target changes at 9:30 AM"),
            (history([722, 725, 728], 77, 4, 600, True) + "\n" +
             history([731, 734], 77, 4, 0, True), {}, "Estimating time"),
        ]:
            page, context, errors, commands = scenario(
                "heat_request", 77, rising, readings=data, overrides=overrides)
            expect(page.locator("#timeToTarget")).to_contain_text(expected)
            assert not commands, commands
            assert not errors, errors
            context.close()
        browser.close()


if __name__ == "__main__":
    test_time_to_target()
    print("Time-to-target browser regression passed.")
