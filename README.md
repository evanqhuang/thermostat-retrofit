# Thermostat retrofit

An ESP32 drives a printed rack and pinion to move the temperature lever on a mechanical thermostat. The original heat and cool selector stays manual. A phone on the local network can set the dial, schedule changes, and view seven days of room temperature history.

![Rack and mounting assembly](Retrofit/assembly.png)

## Build and setup

1. Check the [mount dimensions and fit notes](fit-notes.md) before printing. The [base parts](STLs/) are specific to this thermostat.
2. Follow the [electronics enclosure guide](enclosure.md). Use the [revised lid and bottom springs](Lid-and-springs-v2/) for a tighter fit.
3. The [optical retrofit guide](Retrofit/START-HERE.md) covers optional mechanical parts. The firmware counts motor steps and does **not** read optical switches or home the rack. Supervise calibration and check for slipping.
4. Follow the [ESPHome setup guide](firmware/thermostat-retrofit-setup.md) for wiring, local secrets, flashing, and calibration. Keep the controls on a trusted network. Anyone with network access can move the dial.

Auto Heat uses a room probe and learns how far the temperature rises after a heat request ends. It cannot sense whether the heater actually switched. Startup takes at least 30 seconds. Heat requests start at least 15 minutes apart and at least five minutes after release during uninterrupted operation.

## Tuning the mechanism

The [selector drive](Selector-drive/) includes a rack, a driver, and an alternate driver that sits 2 mm higher. Choose one driver and check clearance through the lever’s arc.

Use [backlash compensation](firmware/thermostat-retrofit-setup.md#backlash-compensation) if the pointer lags when the rack reverses. The [performance graph](firmware/thermostat-retrofit-setup.md#graph-and-performance) shows how the room responds to dial changes.

## Firmware checks

Run `sh tests/run.sh` from the repository root with a C++17 compiler and Node.js. These simulations cover timing, calibration bounds for automatic moves, sensor faults, learning, and history storage. They do not operate the device.
