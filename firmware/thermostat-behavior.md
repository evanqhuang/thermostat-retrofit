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

With a 70°F room target, Heat first requests a 66°F dial setting when the room has cooled enough. The first time the room reaches 70°F it backs off to 62°F. At the 65°F overnight target, those settings shift to 61°F and 57°F. The estimates reflect the observed difference between the old dial and the room probe. A single 65°F dial setting cannot certify that the heat has switched.

Watch the graph after the dial drops. If the room continues from 70.0°F to 70.3°F over the next five minutes during a clean cycle, the controller can release at 69.7°F next time. Repeated observations smooth out individual peaks. Changing the target during a cycle discards that observation. Cool retains the previous gradual corrections.

Use the 7d view to compare the peaks and troughs during similar scheduled periods. Check that a downward step is followed by a leveling room temperature, especially if the mechanism has slipped before. Heat can stop asking for warmth but cannot actively cool the room.

See [Auto adjust and learning](thermostat-retrofit-setup.md#auto-adjust-and-learning) for timing, limits and recovery.
