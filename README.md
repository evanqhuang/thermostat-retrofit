# Thermostat retrofit

An ESP32 drives a printed rack and pinion to move the temperature lever on a mechanical thermostat. The original heat and cool selector stays manual. A phone on the local network can set the dial, schedule changes, and view seven days of room temperature history.

![Rack and mounting assembly](Retrofit/assembly.png)

## Build and setup

1. Check the [mount dimensions and fit notes](fit-notes.md) before printing. The [base parts](STLs/) are specific to this thermostat.
2. Follow the [electronics enclosure guide](enclosure.md). Use the [revised lid and bottom springs](Lid-and-springs-v2/) for a tighter fit.
3. The [optical retrofit guide](Retrofit/START-HERE.md) covers optional mechanical parts. The firmware counts motor steps and does **not** read optical switches or home the rack. Supervise calibration and check for slipping.
4. Follow the [ESPHome setup guide](firmware/thermostat-retrofit-setup.md) for wiring, local secrets, flashing, and calibration. Keep the controls on a trusted network. Anyone with network access can move the dial.

Auto Heat uses a 15-second window and can move the dial to the calibrated 80°F mark. Slow or absent warming does not stop a request or trigger a timed retry. At a 72°F target it ends a request at 72.5°F and can restart at 71.5°F or below when the room is level or cooling. The controller records the rise after each completed observation for display only. It cannot sense whether the heater actually switched. Startup takes at least 30 seconds. Once the rack is idle, the controller can request heat again as soon as its temperature and trend checks pass. A new request interrupts the five-minute learning period.

### Settings to check before flashing

The closed-window desk baseline is 2.4°F above the matched wall probe. The room display, Auto and graph use a window offset of 0°F when closed and −3.6°F when open. These estimates are specific to this installation. Check the [probe adjustments](firmware/room_probe.h) against a thermometer where you sit.

[Window Open](firmware/thermostat-retrofit-setup.md#window-open) works locally at any Auto Heat target. The switch changes the desk reading and keeps the selected target. You can toggle it during a heat request. It stays on through manual target edits until you switch it off or the schedule changes.

## Tuning the mechanism

The [selector drive](Selector-drive/) includes a rack, a driver, and an alternate driver that sits 2 mm higher. Choose one driver and check clearance through the lever’s arc.

Use [backlash compensation](firmware/thermostat-retrofit-setup.md#backlash-compensation) if the pointer lags when the rack reverses. The [performance graph](firmware/thermostat-retrofit-setup.md#graph-and-performance) shows how the room responds to dial changes.

## Firmware checks

Run `sh tests/run.sh` from the repository root with a C++17 compiler and Node.js. These simulations cover timing, calibration bounds for automatic moves, sensor faults, learning, and history storage. They do not operate the device.

To check the dashboard with simulated readings, install Google Chrome and the Python Playwright package. Run these commands from the repository root.

```sh
python3 tests/history_graph.py
python3 tests/time_to_target.py
python3 tests/window_offsets.py
```
