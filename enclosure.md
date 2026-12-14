# Bridge-mounted electronics

![Front and assembled views](enclosure.png)

The 100 × 76 × 42.4 mm case hangs below the motor on the existing 35 mm bolt pattern. The tray is 103 mm tall including the hangers. Allow extra space below for USB. This is for the rack bridge. No bridge reprint is needed.

## Parts

Print one electronics-tray.stl with its back on the bed and one vented-lid.stl with its outer face down. The meshes are already oriented. PETG, 0.2 mm layers and four perimeters are a starting point. Inspect the bridges over the latch windows and remove strings from the slots. Test the catches before loading the boards. Use four slim nylon ties, about 2.5 mm wide and 150 mm long, and the motor mounting hardware.

## Assembly

1. Disconnect USB and motor power. Support the actuator off the thermostat. Trial-fit the empty tray over the two motor tabs. Each 3.6 mm hole fits over an M3 screw. The ears add 4 mm under the nuts. Check both nuts can fully engage and the tray sits flat. Use longer screws if necessary, keeping screw heads clear of the drive. Leave the motor seated directly on the bridge.
2. Take the tray off to thread two ties per board through the paired slots from the back. Route the returns through the shallow rear grooves. Use the low rails on the left for the 35 × 32 mm ULN2003 with components out. Keep solder joints clear of the supports.
3. Plug the jumpers onto the ESP32 before seating it on the tall right rails. Face components outward and USB down between the stops. The board reference is 51.5 × 28.3 mm. There is 23 mm below the PCB for headers, plugs and bends. Guide wires around the rail ends. If the plugs are too tall, use shorter leads or right-angle connectors.
4. Loop ties gently across clear board areas, avoiding buttons, the antenna, parts and headers. Move the strap along the board if needed. Cut tails flush. A tie must not force a connector sideways. Fit the tray onto the bolts again. Pass the motor wires through the open top notch, away from the gears. Keep USB accessible and secure the external cable so it cannot pull on the mount.
5. Press the lid squarely until both latches seat. To open, depress the catches through the side windows as you lift each edge. Stop if anything resists. Check for trapped jumpers.
6. Check the extra weight does not tilt the mount or pull the thermostat cover loose. Confirm the rack can travel freely with the pinion disengaged. Leave the thermostat vents unobstructed. Check for a shift in room temperature readings with the electronics powered before using schedules.

The board outlines are based on the [30-pin DevKit V1 reference](https://mokxi.com/docs/boards/esp32-devkit) and [driver datasheet](https://www.it-teknolog.dk/download/ULN2003%20Stepper%20Driver/ULN2003%20Stepper%20Driver.pdf#page=2). The preview shows simplified boards. CAD checks cover the envelope, mounting bolts, USB opening, tie paths and seated lid. Cable bends, snap force, heat and real load capacity require a physical check.
