# Over-the-top mount for the flat rack

Keep the rack bridge, motor, 18T module 0.8 pinion, rack and electronics box. Remove both old side hooks and snap keys. All new parts are printed. The two hooks rest on the top corners and drop behind the upper edge. The seats already on the bridge bear against the front.

![Hangers, key and plate layout](top-mount.png)

## Print the hanger plate once

Print [top-mount-plate.stl](STLs/top-mount/top-mount-plate.stl) at 100% in mm. Keep the plate together in the supplied orientation. Its footprint is 143.4 × 133.2 mm. Use a 0.20 mm first layer and 0.20 mm fixed layers to preserve key thickness. Start with PETG, four walls, no supports. Clean the first-layer edges and the small gaps between the key arms. The hanger stems should slide through the empty guides by hand.

Keep the pairs in order as you lift them off the bed. With the two big hangers nearest you, each column holds a pair. The middle rows are depth keys from 1.2 to 3.2 mm in 0.4 mm steps, thinnest on the left. The far rows are optional side stops from 1.5 to 5.5 mm in 1 mm steps, also thinnest on the left. Use the individual STLs only for replacements or a smaller bed.

## 6 mm clip-on stops

[Print this pair once](STLs/top-mount/side-stops-6mm-clip-pair.stl) at 100% in the supplied orientation. Start with PETG, 0.20 mm layers, four walls, 40% infill and no supports. These replace the loose 6 mm inserts. The hanger plate and bridge stay the same.

1. With power off, support the unit, pull the keys and slide the bridge off the hangers. Remove the old stops.
2. On each side, position the 6 mm pad facing the thermostat. Align its two tabs with the holes on the inner face of the guide. The short end of the pad, where the tabs are closer to the edge, faces the motor side of the bridge. The longer end projects toward the wall.
3. Push outward from the center of the bridge until the upper and lower hooks catch the outside edge of the guide. Check that both hooks are seated and the pad stays on when you let go. Do not force it. To remove, gently lift both hooks away from the guide and slide the pad inward.
4. Check that the hanger rails still slide through freely. The installed pair leaves a nominal 79 mm opening. Keep a small gap at the cover and avoid pinching the sides.

The clips snap around the printed bridge. The original top hooks still carry the actuator. The 2.4 × 9.6 mm alignment tabs sit 1.6 mm into the 2.4 mm guide walls. Dimensional checks cover assembled clearance and hook engagement. Actual snap force and retention depend on your print.

## Fit without measuring

1. Disconnect power, support the box and disengage the pinion. Try the two hangers alone first. The short lips point down behind the top edge. Both flat shelves should rest on solid portions of the cover, with the center and vents open. Each lip needs a clear 3 mm behind the cover and 7.5 mm down. Do not wedge a hook into the housing seam. Stop if the cover moves or either shelf floats.
2. Bring the bridge up from the front. Feed the two projecting rails through the old guide tunnels, center the fork around the tab and bring both front seats into light contact. Support the weight while fitting keys.
3. [Find the nearest usable slot](mount-guide.svg) on each rail **where it sticks out toward you**. Look at both rows. Slide the thinnest key from the outside inward, tips first, flat against the front of the guide. Use the closest slot where it snaps through freely. Leave the two old holes on the outside of the guide empty.
4. Try the next thicker key in that same slot until the rocking stops. A thicker key takes up 0.4 mm. If a key needs force, go back one size. Start with equal keys and adjust either side separately if one seat lifts. Both shelves and both front seats must stay seated without bending the cover. Pull on the wide end to remove a key while supporting the bridge and pinching the tips together.
5. Skip this step if you already installed the 6 mm clips. For the smaller slip-in stops, take it forward off the rails. Place one stop on the **inside** of each guide with both little lugs pointing outward into the old holes. Start thin. Hold the stops in place as you refit the bridge. Use the thickest pair that still leaves a sliver of clearance. The stops should stay captured in the gaps, clear of vents. Omit them if they fall loose or squeeze the sides.
6. With the pinion still disengaged, check the fork by hand from low to high, including the middle. Confirm it straddles the tab without riding up, scraping the ledge or touching the scale. If it rides too low, print the two `raise-fork` hangers in [height-options](STLs/top-mount/height-options/). If too high, use the two `lower-fork` hangers. These change the fork height by 2 mm. Never mix heights.
7. Test again under the weight of the box and cables. Stop if the cover flexes, hooks lift, keys slide out or the fork binds. Support the unit to withdraw the keys, slide the bridge forward, then lift the hangers individually. Refit the pinion and check alignment before powering up. Verify both taught endpoints with scheduling off and recalibrate if the alignment changed. No firmware change is needed.

## Geometry checked

Seven alternating slots and six key gauges give 42 nominal depths from 32.4 to 48.8 mm. The model shows slot 2 with 2.0 mm keys at 36 mm depth. Slot 1 is nearest the hooks. Each slot farther toward the room adds 2.4 mm. The contact surface sits 10.75 mm above the fork center. The stem has 0.2 mm nominal clearance on each face inside the guide.

Checks used a simplified 83 mm wide cover with a 15 mm deep raised top. The 3.5 mm stops leave 0.5 mm per side on that model. Actual top shape and height are estimates. The checks covered seating, capture, guide insertion, the 45 mm stroke at 451 positions and clearance to the enclosure. They do not predict printed snap force, wear, cover strength, real tab clearance or stability under load.

## Replacing a broken fork

Print one **flat-rack-reinforced.stl** from the rack files. Keep the bridge, pinion, hangers and housing. The separate hanger plate contains no rack. The [fork section](fork-guide.svg) shows the braces and lead-ins.

Keep the long smooth edge on the bed, the gear teeth pointing up and the fingers horizontal. For a 0.4 mm nozzle start with 0.20 mm layers, five walls, 50% infill, a 5 mm brim and build-plate supports under both fingers with three interface layers. The fingers begin 3.5 mm above the bed. Check the slicer preview for support all the way to both tips. Remove support residue from the slot and clear the rail edges of brim before assembly.

The 5.5 mm slot has a 19.25 mm depth from the tip to the start of the inside radius, including the 0.45 mm entry bevels. The curve begins 2.25 mm toward the rack from the front seat plane. The reinforcement occupies extra space on both sides near the rack. Check that the tab never bottoms in the curve or binds against a finger. If the mechanism jams, stop and correct alignment before powering the motor. Slicing and clearance checks cannot establish break strength.

## Bench check for a new rack assembly

For a fresh build, use one rack bridge, one flat rack and the 18T module 0.8 pinion. The earlier module 1 pinion will bind.

1. Use the rack orientation above. Print the bridge with its motor side flat. Support the projecting rail lips as needed. Remove support residue from inside the channel, especially under the upper lip. Check the small teeth for first-layer flare.
2. With power disconnected and pinion removed, slide the rack in from either side. The teeth point down toward the motor opening. The fingers point toward the thermostat. Center the fingers over the shaft hole, then check 22.5 mm left and right by hand. There are no end stops. The open ends allow assembly. Leave 70 mm clear on either side of the shaft centerline.
3. The fingers are 6.5 mm tall with a 5.5 mm gap. Use the hanger height options above to line them up with the tab. ForkReach in Fusion adjusts depth only.
4. The motor sits on the room side with the wire exit down. Fit the pinion through the break between the lower rails on the thermostat side. Verify gear faces overlap and the pinion clears the bridge. Test direction off the thermostat with rack firmware. Warmer should move right as viewed from the room.
5. Power off and disengage the pinion. Align the fingers to the tab near 56°F and check both endpoints fit within the tested stroke. Remesh before final mounting. For a fresh build, teach 56°F and 80°F from scratch. Both calibration steps allow travel in either direction without a preset limit. Watch the rack and use fine taps near each mark. The controller cannot detect a stall or an off-center start. Once saved, the two marks bound normal moves. Leave scheduling disabled until both directions work reliably.
