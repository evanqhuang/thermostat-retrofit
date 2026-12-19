# Why 65°F can behave differently from one cycle to the next

The front photos show a Honeywell lever thermostat. They do not establish the exact model, the type of internal switch or its factory calibration. The ESP32 reads a separate probe and tracks motor steps. It cannot see the physical selector, the actual lever position or a call for heat.

## What the dial does

The lever sets a threshold. On similar mechanical Honeywell models, a coiled strip of two metals bends as the local temperature changes and operates a switch. Some models also warm that strip slightly during heating so the switch can open before leftover heat reaches the room. See the [Honeywell T834C/T8034C product data](https://lit.stromquist.com/docs/HONEYWELL/REGULAR/68-0075.PDF) and [Honeywell’s explanation of heat anticipation](https://customer.resideo.com/resources/Techlit/TechLitDocuments/60-0000s/60-2485.pdf#page=21).

As a room cools, the heat starts at one temperature. As it warms, the heat stops at another. Between those temperatures the previous state matters. Recent run time and heating load can shift the starting point too. Honeywell describes these effects as [operating differential and droop](https://www.energystar.gov/sites/default/files/Honeywell-Comments.pdf#page=2). A reading of 65°F alone cannot predict which state the switch is in.

## What to check on this retrofit

- Watch the lever during normal moves, especially after a reversal. If the motor moves before the lever follows, allow for mechanical play when interpreting the graph. If the fork skips, the step count can stay wrong until the rack is realigned.
- Keep the probe in representative room air, clear of the ESP32, stepper, drafts and direct sun. Keep air paths around the thermostat clear. A good side-by-side match at 69°F confirms one point only.
- Compare several natural cycles with the same dial setting. If you can tell when heating starts and stops, note the times separately and compare them with the graph. A rising room temperature alone cannot distinguish heating from sun, people or residual warmth. Ignore the shift at the time of the probe rematch when estimating a trend.

## How Auto responds

The matched wall temperature plus 2.4°F gives the desk baseline. The manual Window Open switch selects an offset from this baseline. Auto, the display and new chart samples use 0°F when closed and −3.6°F when open. The controller applies the correction after averaging wall readings. Switching changes the control temperature immediately while leaving the measured rate and wall-based dial history intact. The actual temperature at the desk can vary with airflow.

With a 70°F room target, Auto Heat watches the recent averages and estimates where the temperature will be when the room starts warming. For example, at 69°F the starting dial setting is typically 76°F. Previous successful requests can raise that setting up to 78°F. Auto returns the dial to the calibrated 56°F mark to release heat, including at the 65°F overnight target.

The room can keep warming after the dial drops. Auto learns that rise over the next five minutes and tracks how long it takes for the room to warm after a request. At a 72°F target, Auto ends the request at a filtered room reading of 72.5°F. It can restart at 71.5°F or below when the latest 15 seconds of readings show a level or cooling room. The measured rise and the forecast are for reference only. Auto can request heat again as soon as the rack is idle and the readings meet the heating criteria. An early restart discards the unfinished observation.

Auto Heat can request up to the calibrated 80°F mark. A flat or falling room temperature does not trigger a timed dial increase or a shutdown. If heat loss matches the heater’s output, a request can stay active without reaching cutoff. The controller checks the expected motor position, probe, clock and stored rack state. It cannot see the pointer or confirm heater output.

Check **Mode & learning** for the estimated temperature at heat onset while waiting, and the room cutoff during a request. Changing the target during a cycle discards that observation. Cool retains the previous gradual corrections.

Window Open uses the same target and heating thresholds as ordinary Auto Heat. Switching from closed to open lowers the desk estimate by 3.6°F at a steady wall temperature. That step can start a request. The rate calculation continues to use the wall readings so the switch alone does not register as rapid cooling. The controller uses only the local probe. You can toggle Window Open during heating. The new reading determines whether heat is still needed. Manual target edits keep the window setting until you switch it off or the next schedule event.

Window Open starts each session with a 0.5°F estimate for warming after release. That is approximately the rise on the filtered wall probe during the first draft test. It learns from complete cycles in that session and leaves normal heat learning intact. Switching modes discards an unfinished observation. The countdown only applies while collecting startup readings.

Use the 7d view to compare the peaks and troughs during similar scheduled periods. Check that a downward step is followed by a leveling room temperature, especially if the mechanism has slipped before. Heat can stop asking for warmth but cannot actively cool the room.

See [Auto adjust and learning](thermostat-retrofit-setup.md#auto-and-learning) for timing, limits and recovery.
