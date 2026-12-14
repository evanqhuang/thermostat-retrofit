"""Fusion design generator. Dimensions in mm. XY is parallel to the wall."""
import math
import adsk.core
import adsk.fusion

# Plate parallel to wall. Positive Y points up, positive Z points into room.
PLATE_BACK = 40.0
RACK_BACK = 35.6
FINGER_REACH = 22.6
TAB_GAP = 5.5
# Installed example. Slot 1 is nearest the top hooks. Slots alternate
# between upper and lower. Each increment in key thickness tightens the fit.
MOUNT_SLOT = 2
KEY_MM = 2.0
CROWN_Y = 34.0
STOP_MM = 3.5
CASE_WIDTH = 83.0
SIDE_CLEARANCE = 4.0
MODULE = 0.8
PINION_TEETH = 18
SHAFT_Y = 2.0
PITCH = MODULE * math.pi
PITCH_Y = SHAFT_Y + PINION_TEETH * MODULE / 2 + 0.16
RACK_TOP = 30.0

def gear_outline(teeth, count, first_center, center_y):
    """Sample standard 20-degree involute flanks. All angles in radians."""
    pitch = MODULE * teeth / 2
    base = pitch * math.cos(math.radians(20))
    root = pitch - 1.25 * MODULE
    tip = pitch + MODULE
    period = 2 * math.pi / teeth
    # Thin each tooth by 0.10 mm at pitch diameter for print clearance.
    half_width = period / 4 - 0.05 / pitch

    def involute(radius):
        angle = math.acos(min(1, base / radius))
        return math.tan(angle) - angle

    start = max(base, root)
    radii = [start + (tip - start) * i / 4 for i in range(5)]
    points = []

    def polar(radius, angle):
        points.append((radius * math.cos(angle), center_y + radius * math.sin(angle)))

    for i in range(count):
        center = first_center + i * period
        polar(root, center-period/2)
        for side, flank in [(-1, radii), (1, reversed(radii))]:
            for radius in flank:
                angle = center + side * (half_width + involute(pitch) - involute(radius))
                if side == -1 and radius == start and start > root:
                    polar(root, angle)
                polar(radius, angle)
                if side == 1 and radius == start and start > root:
                    polar(root, angle)
    if count < teeth:
        polar(root, first_center+(count-0.5)*period)
        points.append((0, center_y))
    return points


def run(context):
    app = adsk.core.Application.get()
    design = adsk.fusion.Design.cast(app.activeProduct)
    if not design:
        raise RuntimeError("Open a Fusion design first.")
    root = design.rootComponent
    if design.timeline.count or root.bRepBodies.count:
        raise RuntimeError("Run the generator in a blank parametric part.")
    op = adsk.fusion.FeatureOperations

    def point(x, y):
        return adsk.core.Point3D.create(x / 10, y / 10, 0)

    def mm(value):
        return adsk.core.ValueInput.createByString(f"{value} mm")

    def sketch(name):
        result = root.sketches.add(root.xYConstructionPlane)
        result.name = name
        return result

    def rectangle(s, x0, y0, x1, y1):
        s.sketchCurves.sketchLines.addTwoPointRectangle(point(x0,y0), point(x1,y1))

    def outline(s, coords):
        s.isComputeDeferred = True
        for start, end in zip(coords, coords[1:] + coords[:1]):
            s.sketchCurves.sketchLines.addByTwoPoints(point(*start), point(*end))
        s.isComputeDeferred = False

    def extrude(s, z, height, name, new_body=False, holes=0):
        profiles = adsk.core.ObjectCollection.create()
        for profile in s.profiles:
            if profile.profileLoops.count == 1+holes:
                profiles.add(profile)
        features = root.features.extrudeFeatures
        spec = features.createInput(profiles, op.NewBodyFeatureOperation if new_body else op.JoinFeatureOperation)
        if z:
            spec.startExtent = adsk.fusion.OffsetStartDefinition.create(mm(z))
        spec.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(mm(height)),
                              adsk.fusion.ExtentDirections.PositiveExtentDirection)
        result = features.add(spec)
        result.name = name
        if new_body:
            result.bodies.item(0).name = name
        s.isLightBulbOn = False

    def group(first, name):
        g = design.timeline.timelineGroups.add(first, design.timeline.count-1)
        g.name = name
        g.isCollapsed = True

    edge = CASE_WIDTH/2 + SIDE_CLEARANCE
    s = sketch("Bridge plate and mounting holes")
    rectangle(s, -edge-6, -21, edge+6, 33)
    for x,y,r in [(0,+SHAFT_Y,5.5),(-17.5,+SHAFT_Y-8,1.7),(17.5,+SHAFT_Y-8,1.7)]:
        s.sketchCurves.sketchCircles.addByCenterRadius(point(x,y),r/10)
    extrude(s, PLATE_BACK, 3, "Rack bridge", True, 3)
    # Through channel. The pinion enters through the break in the lower rail.
    for lip in (False, True):
        label = "Capture lips" if lip else "Rail walls"
        s = sketch(label + " footprint")
        rectangle(s,-49,27.5 if lip else RACK_TOP+0.28,49,33)
        for left,right in [(-49,-11),(11,49)]:
            rectangle(s,left,5.5,right,11.3 if lip else PITCH_Y-MODULE-0.28)
        extrude(s,32.8 if lip else 35.2,2.4 if lip else 4.8,label)
    group(0,"Bridge")
    first = design.timeline.count
    s = sketch("Pinion teeth and shaft bore")
    outline(s,gear_outline(PINION_TEETH,PINION_TEETH,math.pi/2 + math.pi/PINION_TEETH,+SHAFT_Y))
    def shaft_point(x,y):
        return point(x,y+SHAFT_Y)
    radius, flat = 2.6, 1.6
    chord = math.sqrt(radius**2 - flat**2)
    a,b = shaft_point(-chord,flat),shaft_point(chord,flat)
    c,d = shaft_point(chord,-flat),shaft_point(-chord,-flat)
    lines, arcs = s.sketchCurves.sketchLines,s.sketchCurves.sketchArcs
    lines.addByTwoPoints(a,b)
    arcs.addByThreePoints(b,shaft_point(radius,0),c)
    lines.addByTwoPoints(c,d)
    arcs.addByThreePoints(d,shaft_point(-radius,0),a)
    extrude(s,35,4,"Pinion 18T",True,1)
    group(first,"Pinion")
    first = design.timeline.count
    # Pitch line tooth thickness reduced by 0.10 mm to match the printed pinion.
    s = sketch("Straight rack and carriage")
    flank = math.tan(math.radians(20))
    half = PITCH/4 - 0.05
    foot = half + 1.25*MODULE*flank
    tip = half - MODULE*flank
    root_y = PITCH_Y + 1.25*MODULE
    tip_y = PITCH_Y - MODULE
    end = 18.5*PITCH
    path = [(-end,root_y)]
    for i in range(-18,19):
        x = i*PITCH
        path.extend([(x-foot,root_y),(x-tip,tip_y),(x+tip,tip_y),(x+foot,root_y)])
    path.extend([(end,root_y),(end,RACK_TOP),(-end,RACK_TOP)])
    outline(s,path)
    extrude(s,RACK_BACK,4,"Flat rack 37T",True)
    s = sketch("Fixed height tab fingers")
    for x in [-(TAB_GAP/2+1.4),TAB_GAP/2+1.4]:
        rectangle(s,x-1.4,20,x+1.4,26.5)
    extrude(s,RACK_BACK-FINGER_REACH,FINGER_REACH,"Fork fingers")
    group(first,"Sliding rack")
    add_fit_adjustments(design,root,FINGER_REACH)
    telescoping(design,root)
    enclosure(design,root)
    telescoping(design,root,mount=True)
    reinforce_fork(design, root)
    clip_stops(design, root)


def add_fit_adjustments(design, root, reach):
    def mm(value):
        return adsk.core.ValueInput.createByString(f"{value} mm")

    fork = root.features.extrudeFeatures.itemByName("Fork fingers")
    design.userParameters.add("ForkReach", mm(reach), "mm", "Distance from rack face to tips")
    fork.extentOne.distance.expression = "ForkReach"
    fork.startExtent.offset.expression = f"{RACK_BACK} mm - ForkReach"


def telescoping(design, root, mount=False):
    op = adsk.fusion.FeatureOperations
    features = root.features.extrudeFeatures
    def mm(n):
        return adsk.core.ValueInput.createByString(f"{n} mm")
    def group(first, label):
        g=design.timeline.timelineGroups.add(first, design.timeline.count-1)
        g.name=label
        g.isCollapsed=True

    def profiles(label,plane,loops,start,length,operation,participants=None):
        s=root.sketches.add(getattr(root,plane+"ConstructionPlane"))
        s.name=label+" profile"
        s.isComputeDeferred=True
        for loop in loops:
            pts=[]
            for a,b in loop:
                xyz={"xY":(a,b,0),"xZ":(a,0,b),"yZ":(0,a,b)}[plane]
                pt=adsk.core.Point3D.create(*(v/10 for v in xyz))
                pts.append(s.modelToSketchSpace(pt))
            for a,b in zip(pts,pts[1:]+pts[:1]):
                s.sketchCurves.sketchLines.addByTwoPoints(a,b)
        s.isComputeDeferred=False
        assert s.profiles.count==len(loops),label
        coll=adsk.core.ObjectCollection.create()
        for p in s.profiles: coll.add(p)
        spec=features.createInput(coll,operation)
        spec.startExtent=adsk.fusion.OffsetStartDefinition.create(mm(start))
        spec.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(mm(length)),
                             adsk.fusion.ExtentDirections.PositiveExtentDirection)
        if participants: spec.participantBodies=participants
        feat=features.add(spec)
        feat.name=label
        s.isLightBulbOn=False
        return feat
    def rect(a,b,c,d): return [(a,b),(c,b),(c,d),(a,d)]
    def pair(loop):
        return [[(sign*x,y) for x,y in loop] for sign in (-1,1)]
    def name_pair(feat,part):
        assert feat.bodies.count==2
        for b in feat.bodies:
            b.name=("Left " if b.boundingBox.maxPoint.x<0 else "Right ")+part

    first=design.timeline.count
    edge=CASE_WIDTH/2+SIDE_CLEARANCE
    plate=PLATE_BACK
    if not mount:
        profiles("Guide housings","xY",pair(rect(edge,-19,edge+11,5)),plate-30,33,op.JoinFeatureOperation)
        profiles("Bezel seats","xY",pair(rect(edge-10,-17,edge,3)),plate-10,10,op.JoinFeatureOperation)
        profiles("Through guides","xY",pair(rect(edge+2.4,-16.6,edge+8.6,2.6)),plate-31,35,op.CutFeatureOperation)
        windows=[rect(-12,plate-d-1.35,-2,plate-d+1.35) for d in (14,20)]
        profiles("Staggered key ports","yZ",windows,-edge-12,2*(edge+12),op.CutFeatureOperation)
        group(first,"Sliding guides and front seats")
        return

    # Both hangers print outside-face down. The tall posts stand clear of
    # the sides. Only the two short tongues go behind the crown.
    assert MOUNT_SLOT in range(1, 8) and KEY_MM in (1.2, 1.6, 2.0, 2.4, 2.8, 3.2)
    front = plate + 3
    far = 46.2 + 2.4 * MOUNT_SLOT
    rear = front + KEY_MM - far
    first = design.timeline.count
    center = edge + 5.5
    outside = center + 2.9
    inside = center - 2.9
    rise = CROWN_Y
    top = rise + 5.6
    # Flat 9 mm land with a 7.5 mm drop. Break the rear edges to aid seating.
    saddle = [(rise-7.5,rear),(rise-7.5,rear-2),(rise-6.5,rear-3),
              (top-1,rear-3),(top,rear-2),(top,rear+8),(top-1,rear+9),
              (rise,rear+9),(rise,rear)]
    for side, start in (("Left",-outside), ("Right",30.0)):
        name = side + " top hanger"
        cap = profiles(name,"yZ",[saddle],start,outside-30,op.NewBodyFeatureOperation)
        cap.bodies.item(0).name = name
    posts = [(edge-1.5,-14.4),(edge+.5,-16.4),(outside,-16.4),
             (outside,rise),(edge-1.5,rise)]
    profiles("Uprights","xY",pair(posts),rear-3,12,op.JoinFeatureOperation)
    # The 5.8 by 18.8 stems fit the original 6.2 by 19.2 passages.
    end = rear + 66.4
    stem = [(inside,rear+8),(outside,rear+8),(outside,end-0.8),
            (outside-0.8,end),(inside+0.8,end),(inside,end-0.8)]
    positive_y = root.xZConstructionPlane.geometry.normal.y > 0
    profiles("Guide stems","xZ",pair(stem),-16.4 if positive_y else -2.4,
             18.8,op.JoinFeatureOperation)
    slots = []
    for i in range(1, 8):
        y = -11.5 + 9 * (i % 2)
        end_z = rear + 46.2 + 2.4 * i
        slots.append(rect(y-3.3,end_z-3.6,y+3.3,end_z))
    hangers = [root.bRepBodies.itemByName(side+" top hanger") for side in ("Left","Right")]
    assert all(hangers)
    profiles("Alternating key slots","yZ",slots,-outside-1,2*(outside+1),
             op.CutFeatureOperation,hangers)
    group(first,"Over-top hangers")

    first = design.timeline.count
    # A gauge sits against the front of the original guide. Its flat faces
    # set the spacing. The spring tips only keep the gauge from falling out.
    y = -11.5 + 9 * (MOUNT_SLOT % 2)
    half = [(12,4.6),(11,5.6),(3.25,5.6),(3.25,4.05),(8.4,4.05),
            (8.4,3.05),(-3.1,3.05),(-3.85,3.87),(-5.1,2.85),
            (-5.1,1.75),(7.6,1.75),(8.4,0.95)]
    clip = half + [(u,-v) for u,v in reversed(half)]
    keys = profiles("Gauge clips","xY",pair([(center+u,y+v) for u,v in clip]),
                    front,KEY_MM,op.NewBodyFeatureOperation)
    name_pair(keys,"gauge key")
    group(first,"Fine depth keys")

    # The two lugs index each optional side stop in the old guide windows.
    # Preserve lateral running clearance, never spring the case inwards.
    first = design.timeline.count
    a = edge - STOP_MM
    fin = [(a,plate-27),(a+.7,plate-27.7),(edge,plate-27.7),
           (edge,plate-21.1),(edge+2,plate-21.1),(edge+2,plate-18.9),
           (edge,plate-18.9),(edge,plate-15.1),(edge+2,plate-15.1),
           (edge+2,plate-12.9),(edge,plate-12.9),(edge,plate-11.5),
           (a+.7,plate-11.5),(a,plate-12.2)]
    stops = profiles("Window locators","xZ",pair(fin),-11.7 if positive_y else 2.3,
                     9.4,op.NewBodyFeatureOperation)
    name_pair(stops,"side stop")
    group(first,"Optional side stops")


def enclosure(design,root):
    # Local XY is the rear face. Z increases towards the removable lid.
    ox,oy,oz=0,-66,44
    # Reference PCB footprints, long axis vertical on ESP and horizontal on driver.
    esp_w,esp_h=28.3,51.5
    driver_w,driver_h=35,32
    esp_x,esp_y=22,-6
    driver_x,driver_y=-23,-2
    op=adsk.fusion.FeatureOperations
    features=root.features.extrudeFeatures
    def mm(n): return adsk.core.ValueInput.createByString(f"{n} mm")
    def rect(x0,y0,x1,y1):
        return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    def rounded(w,h,r):
        a,b=w/2,h/2
        q=r*math.sqrt(.5)
        return [(-a+r,-b),(a-r,-b),(a-r+q,-b+r-q,a,-b+r),
                (a,b-r),(a-r+q,b-r+q,a-r,b),(-a+r,b),
                (-a+r-q,b-r+q,-a,b-r),(-a,-b+r),(-a+r-q,-b+r-q,-a+r,-b)]
    def make(name,loops,z0,z1,target=None,cut=False,section=False):
        plane=root.xZConstructionPlane if section else root.xYConstructionPlane
        sk=root.sketches.add(plane)
        sk.name=name+" outline"
        sk.isComputeDeferred=True
        def pt(a,b):
            xyz=(ox+a,0,oz+b) if section else (ox+a,oy+b,0)
            return sk.modelToSketchSpace(adsk.core.Point3D.create(*(v/10 for v in xyz)))
        for loop in loops:
            p=pt(*loop[0])
            for v in loop[1:]+([loop[0]] if loop[-1][-2:]!=loop[0] else []):
                end=pt(*v[-2:])
                if len(v)==4:
                    sk.sketchCurves.sketchArcs.addByThreePoints(p,pt(*v[:2]),end)
                else:
                    sk.sketchCurves.sketchLines.addByTwoPoints(p,end)
                p=end
        sk.isComputeDeferred=False
        assert sk.profiles.count==len(loops),name
        coll=adsk.core.ObjectCollection.create()
        for p in sk.profiles: coll.add(p)
        action=op.CutFeatureOperation if cut else (op.JoinFeatureOperation if target else op.NewBodyFeatureOperation)
        spec=features.createInput(coll,action)
        base=oy if section else oz
        sign=plane.geometry.normal.y if section else plane.geometry.normal.z
        start=(base+z0) if sign>0 else -(base+z1)
        spec.startExtent=adsk.fusion.OffsetStartDefinition.create(mm(start))
        spec.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(mm(z1-z0)),adsk.fusion.ExtentDirections.PositiveExtentDirection)
        if cut: spec.participantBodies=[target]
        feat=features.add(spec)
        feat.name=name
        sk.isLightBulbOn=False
        if not target:
            body=feat.bodies.item(0)
            body.name=name
            return body
    def group(first,name):
        g=design.timeline.timelineGroups.add(first,design.timeline.count-1)
        g.name=name
        g.isCollapsed=True

    first=design.timeline.count
    box=make("Electronics tray",[rounded(100,76,7)],0,40)
    make("Interior",[rounded(96,72,5)],3,41,box,True)
    # Motor tab faces are nominally 1 mm proud of the 43 mm bridge face.
    ear=[(14.7,37),(34,37),(34,38),(26,46),(26,61),(22,65),(16.7,65),(14.7,63)]
    make("Integral motor hangers",[[(side*x,y) for x,y in ear] for side in (-1,1)],0,4,box)
    make("Hanger stiffeners",[rect(side*23,37,side*26,57) for side in (-1,1)],4,8,box)
    def bore(x,y,r):
        return [(x+r,y),(x,y+r,x-r,y),(x,y-r,x+r,y)]
    make("Motor bolt pair",[bore(x,60,1.8) for x in (-17.5,17.5)],-1,5,box,True)
    # Raised central rails keep the two rows of ESP32 headers open below.
    make("ESP32 supports",[rect(x-1.8,esp_y-esp_h/2+4,x+1.8,esp_y+esp_h/2-6) for x in (esp_x-5.5,esp_x+5.5)],3,26,box)
    make("Driver supports",[rect(x-2,driver_y-driver_h/2+2,x+2,driver_y+driver_h/2-2) for x in (driver_x-9,driver_x+9)],3,7,box)
    # Two stops straddle the USB opening. Keep the central plug path clear.
    make("USB end stops",[rect(esp_x+side*10.5,-35,esp_x+side*(esp_w/2+1),esp_y-esp_h/2-0.65) for side in (-1,1)],3,28,box)
    make("Driver end stops",[rect(driver_x+side*11,-22,driver_x+side*(driver_w/2-2),driver_y-driver_h/2-0.8) for side in (-1,1)],3,9,box)
    # The rear recesses conceal the tie returns.
    stations=[(3,41,-17),(3,41,8),(-44,-2,-11),(-44,-2,8)]
    make("Tie return recesses",[rect(a-2,y-2.6,b+2,y+2.6) for a,b,y in stations],-1,1.25,box,True)
    make("Board strap slots",[rect(x-1.25,y-2,x+1.25,y+2) for a,b,y in stations for x in (a,b)],-1,4,box,True)
    make("USB access",[rect(12,-39,32,-35)],19,41,box,True)
    make("Motor lead exit",[rect(-9,35,9,39)],7,41,box,True)
    make("Latch windows",[rect(x-2,-8,x+2,8) for x in (-49,49)],23,29,box,True)
    group(first,"Electronics tray and board mounts")

    first=design.timeline.count
    lid=make("Vented lid",[rounded(100,76,7)],40,42.4)
    # Narrow ribs locate the lid. The flexible catches hold it shut.
    tabs=[]
    for sign in (-1,1):
        tabs.extend([rect(sign*47.6,y-5,sign*45.8,y+5) for y in (-21,21)])
        tabs.extend([rect(x-5,sign*35.6,x+5,sign*33.8) for x in ((-30,17) if sign>0 else (-30,0))])
    make("Lid registers",tabs,36.4,40,lid)
    hook=[(33.8,40),(35.5,40),(35.5,28.4),(36.9,27.2),(36.9,26.5),(35.3,24),(33.8,24)]
    make("Spring catches",[[(side*(y+12),z) for y,z in hook] for side in (-1,1)],-7,7,lid,section=True)
    vents=[]
    for y in (-24,24):
        for x in (-39,-34,-29,-24,-19,-14,14,19,24,29,34,39):
            vents.append(rect(x-1.2,y-5,x+1.2,y+5))
    make("Air slots",vents,39.9,43,lid,True)
    group(first,"Vented snap lid")


def reinforce_fork(design, root):
    """Add tangent buttresses without changing the guide faces or the rack teeth."""
    first = design.timeline.count
    plane = root.xZConstructionPlane
    sketch = root.sketches.add(plane)
    sketch.name = "Fork root radii and tapered webs"
    curves = sketch.sketchCurves
    def point(x, z):
        return sketch.modelToSketchSpace(adsk.core.Point3D.create(x / 10, 0, z / 10))
    def mm(value):
        return adsk.core.ValueInput.createByString(f"{value} mm")

    half = TAB_GAP / 2
    outer = half + 2.8
    start = RACK_BACK - 14.6
    slope = math.radians(25)
    # Two tangent arcs blend the straight flank into the finger and the rack.
    def lower(a):
        return outer + 6 * (1 - math.cos(a)), start + 6 * math.sin(a)
    px, pz = lower(slope)
    qz = RACK_BACK - 5 * (1 - math.sin(slope))
    end = px + (qz - pz) * math.tan(slope) + 5 * math.cos(slope)
    def upper(a):
        return end - 5 * math.cos(a), RACK_BACK - 5 + 5 * math.sin(a)

    sketch.isComputeDeferred = True
    line = curves.sketchLines.addByTwoPoints
    arc = curves.sketchArcs.addByThreePoints
    for sign in (-1, 1):
        def side(x, z):
            return point(sign * x, z)
        a = side(outer - .8, start)
        b = side(outer, start)
        c = side(px, pz)
        d = side(*upper(slope))
        e = side(end, RACK_BACK)
        f = side(outer - .8, RACK_BACK)
        line(a, b)
        arc(b, side(*lower(slope / 2)), c)
        line(c, d)
        arc(d, side(*upper((slope + math.pi / 2) / 2)), e)
        line(e, f)
        line(f, a)

    # Round the blind end of the slot. Keep the opening straight past the bezel.
    throat = RACK_BACK - .6 - half
    a, b = point(-half, throat), point(half, throat)
    arc(a, point(0, RACK_BACK - .6), b)
    back = [b, point(half+.4, throat), point(half+.4, RACK_BACK),
            point(-half-.4, RACK_BACK), point(-half-.4, throat), a]
    for p, q in zip(back, back[1:]):
        line(p, q)
    sketch.isComputeDeferred = False
    assert sketch.profiles.count == 3
    profiles = adsk.core.ObjectCollection.create()
    for p in sketch.profiles:
        profiles.add(p)
    extrudes = root.features.extrudeFeatures
    spec = extrudes.createInput(profiles, adsk.fusion.FeatureOperations.JoinFeatureOperation)
    spec.startExtent = adsk.fusion.OffsetStartDefinition.create(mm(20 if plane.geometry.normal.y > 0 else -26.5))
    spec.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(mm(6.5)),
                          adsk.fusion.ExtentDirections.PositiveExtentDirection)
    extrudes.add(spec).name = "Full-height fork bracing"
    sketch.isLightBulbOn = False

    # Reference the four vertical tip edges so the lead-ins follow ForkReach.
    body = root.bRepBodies.itemByName("Flat rack 37T")
    edges = adsk.core.ObjectCollection.create()
    z = body.boundingBox.minPoint.z
    for edge in body.edges:
        box = edge.boundingBox
        lo, hi = box.minPoint, box.maxPoint
        if (abs(hi.z-z) < 1e-5 and abs(lo.y-2.0) < 1e-5 and
                abs(hi.y-2.65) < 1e-5 and abs(hi.x-lo.x) < 1e-5):
            edges.add(edge)
    assert edges.count == 4
    chamfers = root.features.chamferFeatures
    spec = chamfers.createInput2()
    spec.chamferEdgeSets.addEqualDistanceChamferEdgeSet(edges, mm(.45), False)
    chamfers.add(spec).name = "Fork tip lead-ins"
    group = design.timeline.timelineGroups.add(first, design.timeline.count - 1)
    group.name = "Reinforced rack fork"
    group.isCollapsed = True


def clip_stops(design, root):
    """Optional 6 mm retrofit. Model the pair 30 mm outboard of the installed positions."""
    first = design.timeline.count
    edge = CASE_WIDTH/2 + SIDE_CLEARANCE + 30
    op = adsk.fusion.FeatureOperations
    xy = root.xYConstructionPlane
    xz = root.xZConstructionPlane

    def mm(n):
        return adsk.core.ValueInput.createByString(f"{n} mm")

    def extrude_pair(name, plane, chain, start, length, action):
        sketch = root.sketches.add(plane)
        sketch.name = name + " outline"
        sketch.isComputeDeferred = True
        for sign in (-1, 1):
            def pt(x, v):
                a = sign * (edge + x)
                position = (a, v-7, 0) if plane == xy else (a, 0, v)
                return sketch.modelToSketchSpace(adsk.core.Point3D.create(*(n/10 for n in position)))
            p = pt(*chain[0])
            for segment in chain[1:] + [chain[0]]:
                q = pt(*segment[-2:])
                if len(segment) == 4:
                    sketch.sketchCurves.sketchArcs.addByThreePoints(p, pt(*segment[:2]), q)
                else:
                    sketch.sketchCurves.sketchLines.addByTwoPoints(p, q)
                p = q
        sketch.isComputeDeferred = False
        assert sketch.profiles.count == 2
        profiles = adsk.core.ObjectCollection.create()
        for profile in sketch.profiles:
            profiles.add(profile)
        features = root.features.extrudeFeatures
        spec = features.createInput(profiles, action)
        spec.startExtent = adsk.fusion.OffsetStartDefinition.create(mm(start))
        spec.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(mm(length)),
                              adsk.fusion.ExtentDirections.PositiveExtentDirection)
        feat = features.add(spec)
        feat.name = name
        sketch.isLightBulbOn = False
        assert feat.bodies.count == 2
        return feat

    # The 1.4 mm leaves flex around the guide, outside the rail passage.
    # A small relief at each bend blends into the leaf. The tip ramps inwards.
    half = [(0,10.85),(-.55,11.4),(-.345,11.895,.15,12.1),
            (11.05,12.1),(11.45,11.3),(11.8,11.3),(12.95,12.45),
            (12.95,13.1),(12.55,13.5),(-1.2,13.5),(-2.2,12.5),
            (-2.2,5.8),(-3.2,4.8),(-5.5,4.8),(-6,4.3)]
    lower = [(x,-y) for x,y in reversed(half[3:])]
    lower.extend([(.15,-12.1),(-.345,-11.895,-.55,-11.4),(0,-10.85)])
    clips = extrude_pair("Guide clips", xy, half+lower, 17.6, 10.8, op.NewBodyFeatureOperation)
    for body in clips.bodies:
        body.name = ("Left" if body.boundingBox.maxPoint.x < 0 else "Right") + " 6 mm clip stop"

    # Print from Z=28.4 towards the rear. The two 45 degree ramps support
    # the lugs, which stop 0.8 mm short of the inside rail channel.
    pad = [(-6,13),(-5.3,12.3),(0,12.3)]
    for z in (20,26):
        pad.extend([(0,z-1.2),(1.4,z-1.2),(1.6,z-1),(1.6,z-.4),(0,z+1.2)])
    pad.extend([(0,28.4),(-6,28.4)])
    extrude_pair("Tapered locating lugs", xz, pad,
                 -11.8 if xz.geometry.normal.y > 0 else 2.2, 9.6, op.JoinFeatureOperation)
    group = design.timeline.timelineGroups.add(first, design.timeline.count-1)
    group.name = "6 mm clip stops, exploded"
    group.isCollapsed = True
