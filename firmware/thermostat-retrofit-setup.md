# Thermostat retrofit setup

This starter firmware targets a classic ESP32 DevKit driving an assumed 5 V 28BYJ-48 through a ULN2003 board and an external module 0.8 rack driven by an 18-tooth pinion. The pinion pitch radius is nominally 7.2 mm. At about 4096 motor half-steps per revolution, one turn advances the rack about 45 mm. Calibration has no preset travel limits. Watch the rack at all times while teaching the two marks. The local control page opens directly on your phone. Anyone who can reach it can move the arm and change calibration. Keep it on a trusted network and do not forward its port to the internet. It has no Home Assistant API and restores step counts without homing. The dial setting uses the two manually taught rack positions. The D32 probe supplies room feedback when **Auto** is enabled. The physical heat/cool selector stays manual.

## Room temperature

With the controller powered off, connect the two leads of a bare NTC thermistor between **D32 (GPIO32)** and **GND**. Either lead can go to either pin. This build enables the ESP32's internal pull-up after analog setup. Leave the probe away from heat from the boards and motor. No separate resistor or power lead is needed for this configuration.

Open [the thermostat controls](http://thermostat.local/) and expand **Room sensor**. The ≈ symbol marks an estimate based on a 100 kΩ NTC at 25°C, beta 3950 K, a nominal 45 kΩ pull-up and 3.3 V. These are assumptions about the salvaged sensor and board.

To improve the estimate, put a known thermometer beside the probe and let both readings settle. Enter the thermometer reading in °F and tap **Match reading**. Allow five seconds for storage before disconnecting power. The ESP32 stores the reference and probe voltage separately from the rack calibration. This corrects the reading near the reference temperature. Accuracy farther away still depends on the sensor curve and pull-up. Choose **Clear room reference** if you replace the sensor.

After matching, Auto, the room display and new history samples use the desk estimate. The controller adds 2.4°F to the matched wall temperature to establish the closed-window desk baseline. **Window Open** applies an offset to that baseline. The offset is 0°F when closed and −3.6°F when open. A 73.6°F wall reading gives 76.0°F closed or 72.4°F open. These offsets are estimates from this installation. The controller has no window sensor. Use the switch to match the window position.

The switch can create a 3.6°F step on the graph. The trend calculation uses the underlying wall readings, so the step does not count as warming or cooling. Switching preserves the probe match, past readings and saved learning. Only match a thermometer placed next to the wall probe. Changing the match resets learning.

**Check D32** indicates a voltage near either end of the input range. Expand the row to see the voltage, then check the wiring with power removed. **Match probe** means the voltage is measurable but the calculated temperature is outside the expected range. Manual dial controls and the original dial schedule remain independent of the probe when Auto is off.

## Auto and learning

Open [the phone controls](http://thermostat.local/). Auto starts off on first installation. Check that the pointer is engaged and the thermometer match is current before you enable it. A single match near 70°F leaves more uncertainty at 56°F. A loose fork, a bad probe location or a wrong heat/cool selection can all produce misleading feedback.

- **Off** lets you set the dial directly. The schedule also sets the dial directly. **Stop Auto** or switching Auto off stops automatic movement and leaves the dial in place. Disable the schedule separately to prevent future scheduled moves.
- **On** uses the current scheduled temperature as a room target. If the schedule is off, it starts from the current dial setting. Move the slider to preview a **New target**. The active target stays in effect until you tap **Apply** and the controller confirms the change. Tap **Cancel** to discard the edit. An override lasts until the next scheduled event. With scheduling disabled, the override remains until changed. Enable or edit the schedule to load the active period's target. Turning on Auto alone does not trigger a large move.
- Below the graph, open **Mode & learning** and set **Selector** to match the wall switch. Before changing that selector, turn Auto off, check the lever, change both settings, and then re-enable Auto. An outstanding heat request or fault blocks mode changes. None keeps bidirectional corrections without learning.

### Time to target

**Time to target** stays visible in Auto, including while you move the slider. It refers to the active target and estimates how long the room will take to reach it. When the room is within 0.5°F, the page shows **At target** unless the controller is still adjusting toward it. A heat request may continue past the target to the usual cutoff. During a pause, a stall or a loss of readings, the page shows a status in place of minutes.

During the first two minutes of a heat request with the window closed, **Past heat cycles** uses the typical rise from at least three prior observations. Once enough readings arrive, the page compares the recent pace with up to ten minutes of room movement and uses the slower rate. Cool mode uses its own recent readings.

**Less than a minute** means the estimated time remaining is under 60 seconds. The display smooths changes over several seconds. A small, brief reversal in the live reading can keep the previous estimate visible for up to 30 seconds. A change of target, mode or window offset clears that estimate. If a scheduled change is likely to happen first, the page shows that time instead.

In Heat mode the room cools on its own. **Waiting for steady cooling** appears until at least five consecutive minute readings show cooling in both halves of the period. To show a **Passive cooling** estimate, the drop between the first and last pairs of readings must average at least 0.4°F and cover at least a quarter of the remaining gap to the target. A flat or reversing trend stops the forecast.

The estimate uses readings the page already receives. It has no effect on the rack, cycle timing, schedule or learned settings.

### Heat

Heat uses the matched room probe. The schedule and temporary overrides set the room target. The wall selector must stay on Heat. The controller estimates the dial position from motor steps and cannot detect the switch, water flow or a slipped fork.

For a **70°F target**, the first request depends on how cold the room is. These are starting estimates for this apartment.

| Room at request | Dial for heat | Dial after heat |
| --- | --- | --- |
| 69.5°F | 75°F | 56°F |
| 69°F | 76°F | 56°F |
| 68°F | 77°F | 56°F |
| 67°F or lower | 78°F | 56°F |

- **Start.** Auto Heat collects 30 seconds of fresh readings after reboot or activation. It then checks the most recent 15 one-second readings. The filtered temperature must be at least 0.5°F below the active target. To avoid starting while the room warms, the average of the last five readings must be no more than 0.1°F higher than the first five. At 72°F, the restart threshold is 71.5°F.
- **Request.** The starting dial is the target plus 5°F plus the shortfall rounded to the nearest degree (ties round down, maximum 3°F). A successful setting for this room temperature can raise that by up to 2°F. The maximum is the calibrated 80°F mark. With a 74°F target and a 71°F room estimate, the dial goes to 80°F.
- **Long requests.** A flat or falling room temperature does not raise the dial again or pause Auto. If the room never reaches cutoff, the heat request can remain active until a target or mode change, a manual stop or a fault.
- **Release.** The cutoff is 0.5°F above the active target up to a maximum of 80°F. For a 72°F target, it is 72.5°F. Once the filtered 15-second reading reaches it, Auto Heat returns to the **56°F calibration mark** (motor position zero). It never drives below that mark. This ends the request. The controller has no sensor to confirm equipment shutoff. Historical dial settings remain visible but cannot override the release position. At targets of 61°F and below, Auto only backs off and reports the dial limit. A target change discards the current learning observation. With Window Open active, manual edits keep the request running if the new cutoff still calls for heat.
- **Restart.** There is no fixed wait between requests. Once the rack is idle, the same 15-second check applies. A new request ends an incomplete learning period. The equipment can cycle independently.

#### Window Open

Use **Auto → Window Open** while Auto Heat is on and the probe is matched. You can switch it on during a heat request once the dial stops moving. Tap the info button beside the switch to see the offset and, when active, the remaining time. The switch works across the normal 56–80°F Auto target range. It changes the window offset from 0°F to −3.6°F and leaves your selected target unchanged. Everything runs locally. Auto, the room display and the graph use the corrected reading.

Opening the window in the app lowers the estimate by 3.6°F at the same wall temperature and can trigger a heat request. The usual dial limits still apply. Targets from 56°F to 61°F only lower the dial. At 72°F, Auto can request heat at 71.5°F and releases it at 72.5°F.

Switch **Window Open** off when you close the window, even during a heat request. Manual target edits keep the switch on and preserve its original expiration time. It turns off at the next scheduled event, including an event with the same target. Editing the schedule, leaving Auto Heat, restarting or losing the clock or probe also clears it. Closing the page leaves it unchanged.

Switching immediately refreshes the room estimate. Auto Heat checks the corrected temperature against the usual cutoff. If the room still needs heat, the request continues. A manual target increase can raise the dial directly. The controller uses the wall temperature to measure physical warming and discards the interrupted learning observation.

**Time to target** recalculates for the corrected reading. For up to three minutes after a switch, **Current pace** uses the wall probe’s one-minute warming rate while new history accumulates. If the trend is too weak, the dashboard shows **Estimating** until there is enough evidence.

Each session starts with an expected 0.5°F rise after the heat request ends. This estimate is for display only. After five minutes of uninterrupted observation, the controller learns the rise for this session only. Each update can change the estimate by at most 0.3°F. It preserves the normal rise, rates, response delay and dial history. Window Open uses the same 56°F release position and temperature-based restart criteria as ordinary Auto Heat.

#### What Auto learns

Expand **Mode & learning** on the [phone controls](http://thermostat.local/). **Est. room at heat onset** projects how cold the room may get before warming starts. **Learned delay** shows the time from a request to a sustained rise of at least 0.15°F. Auto assumes 30 seconds until it learns from a qualifying response. It uses delays from 10 to 180 seconds.

**Room cutoff** shows the filtered temperature threshold for ending heat during a request. Neither the estimated temperature at heat onset nor the rise after cutoff changes when heat starts or stops. **Rise after cutoff** estimates the residual warmth from the highest filtered reading during the five minutes after release. This estimate can change by at most 0.3°F per cycle, up to 2°F total. It is shared across heating targets.

**Learned dial settings** groups results by room temperature rounded to the nearest degree. The Heat column records the dial setting used during a successful request. Back off uses the room temperature at release. A setting is credited when the room levels off near target or cools from its peak. Counts are per column and room temperature, with the latest successful dial setting shown.

Learning requires a commanded move up, at least 15 seconds at the final setting, 0.2°F of warming, a move down and five uninterrupted minutes with valid readings, unchanged target and expected step count. Counts stop at 99 and learning continues. Settings survive a clean restart. Changing the probe match, restarting calibration or **Reset all learning** clears these records including response delay and rise after cutoff. History remains available.

#### If Auto pauses

An unexpected rack position, lost probe or clock during heating, or an interrupted request found on restart causes a downward return and pause when alignment and storage allow it. Check the lever, selector, probe and actual heating response before switching Auto off and back on. Turning Auto off, pressing Stop or losing power can leave the lever at its last position.

### Cool and None

Cool and None continue to use one-degree corrections at most every five minutes outside a ±0.5°F band, within four degrees of target and the taught limits. A scheduled event uses the target plus any applicable learned offset. The controller defers a correction if the room moves 0.3°F toward target in three minutes without reversing during the latest minute. Cool can wait for passive warming after backing off.

Cool learns a separate offset at each target after two recoveries with at least 0.3°F of progress and 30 minutes within half a degree of target. Previous Heat offsets remain stored but do not affect adaptive Heat. A probe fault halts automatic corrections. A reset clears both offset tables and the learned heating advance.

## Temperature history

Scroll to **History** on [thermostat.local](http://thermostat.local/). The graph opens on **1h**. Choose **6h**, **24h**, **72h** or **7d** for a longer view. Tap the graph, drag the slider or use the arrow keys to inspect a reading. The timestamp, room, target, dial and learning status follow the selected sample. Times are Eastern. The live status and rate stay current.

- **Room** shows the matched D32 reading in °F. It stays blank when the probe is unavailable or has no reference.
- **Target** shows the active room target with Auto on, including any temporary override. With Auto off, **Schedule** shows the planned temperature for that time as a reference. With both off, this line is blank.
- Open **Dial & learning** to inspect the motor and learning data. **Dial** is calculated from the current motor step count between the two taught marks. A slipped fork or missed step cannot be detected here.
- **Learning first cycle** means Auto has yet to finish a suitable heating cycle and the five-minute observation that follows. After that, **Dial & learning** shows the cycle count and historical rise after cutoff. Earlier Heat and current Cool entries show learned dial offsets for the selected target once two observations are available. The counter refers to the selected sample.

After clock sync, the ESP32 restores up to seven days of saved history and records one sample each minute, even with the phone disconnected. The most recent hour shows one-minute samples and older readings appear at five-minute intervals. Power outages leave gaps. The chart refreshes once per minute while visible. Each browser also caches up to seven days of viewed readings for each address. Clearing site data clears that browser’s cache only.

The ESP32 automatically saves new readings every five minutes while the rack is idle. A busy rack delays the save until the move finishes. A sudden power loss can drop the last five minutes, or more during a long move or a storage error. If you want to keep the newest readings before unplugging, expand **History & backups**, tap **Save history now**, wait for **History saved** and check **Last saved**. If a save fails, keep the controller powered and check again. Saving the graph does not move the motor or save an unfinished move.

The read-only endpoint [history.csv](http://thermostat.local/history.csv) serves the current device buffer, oldest first, without a header. Columns are Unix seconds, room in tenths of a degree, target or schedule in whole °F, dial in tenths, mode (0 manual, 1 Auto without learning, 2 legacy Heat, 3 Cool, 4 adaptive Heat), offset in tenths or historical rise in tenths for mode 4, and observation count. A missing value has an empty field. Anyone with access to the controller page can read it.

## Graph and Performance

**Requesting heat** shows the controller’s request. The ESP32 cannot confirm that the wall unit is heating. The page keeps the last timing and temperature rate visible during a refresh. If the timing request fails, the rate clears and the countdown shows **Timing unavailable**. A confirmed heat request or pause stays visible while connected.

The solid teal line shows room temperature and the dashed line shows the target or schedule. The temperature axis scales to those readings. Green shading marks the range within 0.5°F of the Auto Heat target. The percentage summarizes time in that range over the selected period, using the same intervals as **Performance**. Gaps in the room data break the line.

The orange strip below the plot shows estimated heat requests in 20-second increments. The hourly rate appears after 15 minutes of tracked Auto Heat. Actual heater operation is unverified. Seven-field legacy rows have no request evidence. New Heat CSV rows append the older and newer ages in seconds of the most recent request in the preceding five minutes. Two zeros mean no request. If several requests occur between samples, only the most recent one fits in the row. The countdown covers startup sampling only. Temperature and fault checks still apply.

Performance uses the selected range. It estimates absolute error and time in band with equal weight at each end of each valid interval, excluding missing samples and target changes. Peak overshoot is the largest positive room error. Request frequency needs 15 minutes of tracked Auto Heat. Counts are observations per room temperature and direction, not probability estimates or counts for a particular dial value.

The 15-second filter discards the two highest and two lowest readings. The displayed forecast uses longer trends from the last minute and three minutes. When the trends agree and the filtered reading is below the last minute’s average, the forecast can project up to 0.25°F of additional cooling. The forecast has no effect on either threshold.

## Backlash compensation

Teach 56°F while moving cooler and 80°F while moving warmer. Calibration uses raw motor steps. After both marks are saved, the controller estimates the pointer position inside the gap between the two faces of the fork. It takes up only the remaining slack when direction changes. The existing motor limits stay fixed. A quick tap after reversing can therefore take more motor steps than the same tap in the original direction. A partial reversal followed by Stop preserves the remaining slack.

The controller estimates the gap from the current dial position. The room temperature and Auto target do not select the compensation. The default values come from the fork geometry and still need a physical check.

| Dial | Motor half-steps |
| --- | ---: |
| 56°F | 42 |
| 65°F | 31 |
| 76–80°F | 36 |

Between points the controller interpolates linearly and rounds to a whole half-step. At a 70°F dial position the default is 33. This is the full gap. A reversal that has already taken up some of the gap needs fewer steps.

**Motor & calibration** shows the active value under **Backlash**. To tune it, stop the rack with Auto off and both calibration marks saved. Enter three whole numbers from 0 to 96 and press **Save curve**. Three equal values give fixed compensation. Three zeros turn compensation off. Saving keeps the motor count unchanged and may slightly change the estimated dial reading. Very short spans can limit which values fit.

Compare the physical pointer after approaching the same setting from both directions. Use a setting just inside the calibrated range near each point. If the pointer reads lower after moving warmer than after moving cooler, increase the nearest value by 4 half-steps and repeat. If it reads higher, decrease that value by 4. If the error varies between runs or the fork disengages, check the mechanical fit. Software cannot detect a missed step or a slipped pointer.

Upgrading from the previous 36 half-step setting selects the default curve. Other fixed settings, including zero, remain flat. The controller retains raw calibration marks and motor position, including unfinished calibration. A stopped rack saves the curve and contact position together. Older firmware may require recalibration after a downgrade.

## Pointer correction

With Auto off, use Cooler or Warmer and Fine − or Fine + within the taught limits. Once idle, open **Motor & calibration**, select the physical dial reading within 3°F and choose **Correct pointer**. Confirm only with the fork engaged. This changes the saved step coordinate without moving the motor, clearing learning or changing the span. **Restart calibration** clears learning and both marks.

## Daily schedule

Open [thermostat.local](http://thermostat.local/) and scroll to **Daily schedule**. The initial example is 65°F at 10 PM and 70°F at 7 AM. Scheduling starts switched off.

1. Choose two different times and the temperature for each, from 56°F to 80°F. Optionally check **Daytime** and choose a third time after Wake up and before the following Bedtime. Existing two-event plans stay unchanged until saved.
2. Turn the switch on. **Save schedule** appears when you make a change. Tap it to apply your edits. Wait for confirmation. To pause the schedule, switch it off and save again. Your times and temperatures stay in place.
3. Check the thermostat clock and the next change. The ESP32 uses Eastern time (America/New_York) and synchronizes over the network. If network time is unavailable after boot, opening the page supplies the phone’s time once. A valid device clock ignores later time submissions from browsers. The board runs the schedule every day even with the phone closed. Allow a few seconds after saving before disconnecting power.

Saving a plan does not trigger an immediate dial move. A scheduled move is skipped if the arm is busy, the clock is unsynchronized or calibration is incomplete. In Auto, a probe or storage fault also skips that move. The room target still follows the valid schedule. Missed moves are not replayed. The repeated hour in autumn runs once. In spring the last event skipped by the clock change runs at the jump.

## Unplugging and restarting

For the newest chart readings, save the history as described above. Wait until the controls show **Idle**, then give the board a second to save before unplugging. Allow five seconds after changing the plan, room reference, Auto, target or learning settings. The board remembers the plan, both calibration marks, the dial setting and the last stopped step count. It also remembers a saved 56°F mark during calibration. At startup it sets both step counters to the saved position without driving the motor. The schedule resumes at the next eligible event. A clean restart remembers Auto and learning. If Auto was on, it waits at least 30 seconds before new Heat requests or five minutes before Cool or None corrections and keeps an override only if still in the same scheduled period. Lost rack alignment disables Auto.

Before a move, the board marks the stored position as uncertain. It saves a new position once the motor has stopped. If power fails during that interval or the record is invalid, the controls return to calibration and skip scheduled moves until you teach both marks again. The ESP32 cannot detect a skipped step, a slipped fork or movement by hand. If the pointer no longer matches the display, open **Motor & calibration** and choose **Restart calibration** before using the schedule. This clears the saved alignment.

## Hardware and configuration

- Preserve the existing ULN2003 wiring: inputs A, B, C, and D remain on GPIO19, GPIO18, GPIO17, and GPIO16 respectively. The rack above the pinion reverses motion relative to the old fork at the top of the sector, so the firmware reverses the phase order in software. Do not swap the physical wires.
- Power the motor/driver from a separate regulated 5 V supply and connect its ground to ESP32 ground. Do not power the motor from an ESP32 GPIO.
- For a bench clearance check, remove the pinion and manually centre the rack in its 45 mm stroke. Sweep the rack by hand end to end and check for interference; centering is only for this bench check. For installation, with power off and the pinion still disengaged, set the thermostat dial near 56 °F and align the actuator fingers laterally with the 56 °F tab on the left. Confirm this position is within ±22.5 mm of rack midstroke and not against an end stop. Mesh and secure the pinion at that 56 °F alignment, rather than at rack centre. Reconnect power, use fine jogs to finish alignment, and reteach both endpoints. The normal jog remains 96 motor half-steps and Fine remains 12. The controller cannot detect a jam or the end of the rack. Use fine taps near either end.
- Mount the arm without trapping fingers or risking damage if the stepper stalls. The thermostat geometry is unknown, so keep the motion slow and supervise every calibration jog.
- Keep `wifi_ssid`, `wifi_password`, `fallback_ap_password` (at least 8 characters), and `thermostat__ota_esphome_key` in a private `secrets.yaml` beside the configuration. Preserve the original key for wireless updates. A new device needs its own random 32-byte key encoded in base64.

## Flash and connect

1. Keep `daily_schedule.h`, `backlash.h`, `rack_memory.h`, `room_probe.h`, `heat_cycle.h`, `window_mode.h`, `room_control.h`, `temperature_log.h`, `history_flash.h`, `history_server.h`, `control.js` and the YAML together. Install ESPHome 2026.11.3, then compile and flash `thermostat-retrofit.yaml` to the ESP32. The first flash is over USB. For later updates, use encrypted ESPHome OTA from the configured project directory with `esphome run thermostat-retrofit.yaml --device thermostat.local --ota-platform esphome --no-logs`. Browser uploads are disabled on the regular network.
2. Open `http://thermostat.local/` on your phone or browse to the device's DHCP address. No sign-in is required. If it cannot join Wi-Fi, connect to the `Thermostat-Retrofit-Setup` access point and use the captive page to configure Wi-Fi.
3. With the pinion not yet coupled to the rack, test **Warmer** and **Cooler** direction. During calibration a short tap moves 96 motor half-steps. Holding either button for about a quarter second continues motion until release. Fine buttons move 12 half-steps per tap. During both calibration steps, you can tap or hold in either direction, even back past the saved 56°F mark. Once you save 80°F, manual and scheduled moves stay between the two marks.
4. After meshing at the 56 °F tab, use fine controls to bring the rack pointer exactly to 56 °F without pressing the thermostat end stop, then tap **Save 56°F position**. Saving 56°F sets the step counter to zero. Approach 80°F from the cooler side and save the second position. The counter must be positive to save 80°F. The temperature slider then appears. Choose a value and tap **Set temperature**. Check the pointer at 68°F from both directions.
5. The live step counter tracks commanded movement. A stall or disconnected motor can still produce a changing count. Releasing a hold sends HoldStop. If updates from the phone stop, the ESP32 checks for a 500 ms timeout every 100 ms. Check the fit with power off before using either direction. Open **Motor & calibration** and tap **Restart calibration** to realign. The page loads directly from the board.
