"""Thermostat retrofit. Run once on the 13-body top-mount model.
Appends alternative parts above the base assembly. Dimensions in millimeters.
"""
import adsk.core, adsk.fusion


def prism(plane, points, low, high, cut=False):
    assert plane in ('xy','xz','yz') and low < high
    return (plane, list(points), low, high, cut)

def box(x0,x1,y0,y1,z0,z1,cut=False):
    assert x0 < x1 and y0 < y1
    return prism('xy',[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,cut)


def mirror(ops):
    return [(plane, pts if plane=='yz' else ((-pts[0],pts[1],pts[2]) if isinstance(pts,tuple)
             else [(-x,y) for x,y in pts]), -hi if plane=='yz' else lo,
             -lo if plane=='yz' else hi, cut) for plane,pts,lo,hi,cut in ops]

def placement(name):
    # Exploded sets sit above the original. The medium shoe is engaged.
    side = -1 if name.endswith('left') else 1
    if name in ('floating-rack','shoe-46'): return 0,43,0
    if name == 'shoe-38': return -20,66,0
    if name == 'shoe-54': return 20,66,0
    if name.startswith('spring'): return 12*side,75,0
    if name.startswith('brace'): return 54*side,106,0
    if name.startswith('wedge'): return 12*side,75,0
    if name.startswith(('switch','button')): return 0,90,0
    raise ValueError(name)

def drive_parts():
    """Fresh 37T rack. An open-top slot accepts a one-piece, headed follower.
    The assembled bridge closes the slot. The fork prints flat on its broad side.
    """
    import math

    CENTRE = 22.6
    GAPS = (4.6, 3.8, 5.4)

    def rack():
        module = .8
        pitch = math.pi * module
        pitch_y = 2 + 9*module + .16
        root, tip = pitch_y + 1.25*module, pitch_y - module
        slope = math.tan(math.radians(20))
        half_tooth = pitch/4 - .05
        toe, foot = half_tooth - module*slope, half_tooth + 1.25*module*slope
        end = 18.5*pitch
        pts = [(-end,root)]
        for i in range(-18,19):
            x = i*pitch
            pts.extend([(x-foot,root),(x-toe,tip),(x+toe,tip),(x+foot,root)])
        pts.extend([(end,root),(end,30),(-end,30)])
        # 2.1 mm shoulders behind the head. Chamfers lead the stud in at the top.
        def slot(w, floor, start):
            return prism('xy',[(-w-.7,31),(-w-.7,30),(-w,29.3),(-w,floor+.55),
                               (-w+.55,floor),(w-.55,floor),(w,floor+.55),
                               (w,29.3),(w+.7,30),(w+.7,31)],start,40,True)
        return [prism('xy',pts,35.6,39.6), slot(2.60,18.1,35), slot(4.40,17.5,37.7)]

    def shoe(gap):
        # Recessed flexures backed by two stout outer stops. Wide radiused roots
        # and entry facets keep the tab off the sharp corners of a rectangular fork.
        g = gap/2
        inner = [
            (g+.8,13), (g+.32,13.48), (g+.10,14.0),(g,14.65),
            (g,17.25),(g+.08,17.8),(g+.35,18.45),(g+.55,19.5),
            (g+.6,20.5),(g+.6,26.8),(g+.55,27.75),(g+.37,28.55),
            (g+.1,29.35),(g-.38,30.22),(g-1.05,30.94),(g-1.65,31.3)]
        outer = [
            (g+1.46,13),(g+2.06,13.6),(g+2.18,14.1),(g+2.18,16.4),
            (g+2.13,17.2),(g+2.04,18.2),(g+2.04,25.8),
            (g+2.15,26.5),(g+2.39,26.91),(g+2.77,27.03),
            (g+3.13,26.91),(g+3.38,26.5),(g+3.48,25.8),
            (g+3.48,20.5),(g+3.18,19.5),(g+3.18,17),
            (g+3.63,16.55),(g+4.3,16.55),(g+4.95,17.2),
            (g+4.95,28.9),(g+4.55,30.2),(g+3.55,31.3),
            (g+2.1,32.42),(3.4,32.42)]
        right = inner[::-1]+outer
        outline = right+[(-x,z) for x,z in reversed(right)]
        ops=[prism('xz',outline,CENTRE-3.2,CENTRE+3.2)]
        # Faces flare toward the base of the tapered tab. Avoid pressing the tip.
        for sign in [1,-1]:
            entry=[(0,-3.6),(g+1.05,-3.6),(g+.82,-3.2),(g+.09,-.7),
                   (g,0),(g,2.5),(g+.45,3.2),(g+.8,3.7),(0,3.7)]
            ops.append(prism('xy',[(sign*x,CENTRE+y) for x,y in entry],12,20.8,True))
        # Flat feet bridge the short undersides of the integral pin and head.
        # Keep a flat on the crown so that the upper rail limits upward float.
        def pad(w,corner,back,front):
            h=3.2
            pts=[(w-corner,-h),(w,corner-h),(w,h-corner),(w-corner,h)]
            pts += [(-x,y) for x,y in reversed(pts)]
            return prism('xy',[(x,CENTRE+y) for x,y in pts],back,front)
        ops += [pad(3.55,1.25,31.68,35.35)]
        # Tangential bearing flats around the pin, with a broader lower print land.
        stem = [(-1.15,-3.2),(1.15,-3.2),(1.99,-1.55),(2.27,-.75),
                (2.35,-.25),(2.35,.25),(2.27,.75),(1.99,1.55),(1.15,2.12),
                (.55,2.30),(-.55,2.30),(-1.15,2.12),(-1.99,1.55),
                (-2.27,.75),(-2.35,.25),(-2.35,-.25),(-2.27,-.75),(-1.99,-1.55)]
        ops += [prism('xy',[(x,y+CENTRE) for x,y in stem],35.05,38.35),
                pad(4.05,1.7,37.95,39.4)]
        return ops

    def name(g):
        return 'shoe-'+str(round(g*10))

    def parts():
        return {'floating-rack':rack(),**{name(g):shoe(g) for g in GAPS}}
    return parts()

def support_parts():
    """Spring-loaded replacements for the 6 mm stops and clip-over tray braces."""

    def _side():
        # Local origin on the thermostat-side face of the right guide at its mid-height.
        # Relief facets at both bends leave the 1.4 mm snap beams free to spread.
        hook = [(0,10.85),(-.55,11.4),(-.48,11.72),(-.25,11.99),(.15,12.1),
                (11.05,12.1),(11.45,11.3),(11.8,11.3),(12.95,12.45),
                (12.95,13.1),(12.55,13.5),(-1.2,13.5),(-2.2,12.5)]
        # A relief behind the 1.2 mm cantilever, plus a backing stop at its toe.
        # The outer pad contacts the case at 6.45 mm and has 1.1 mm of free travel.
        spring = [(-2.2,-9.5),(-2.7,-9.0),(-3.0,-9.0),(-3.0,-6.4),
                  (-2.2,-5.6),(-2.2,7.8),(-2.6,8.2),(-3.6,8.2),
                  (-4.1,7.7),(-4.1,-8.6),(-4.6,-9.1),(-5.65,-9.1),
                  (-6.45,-8.3),(-6.45,-7.1),(-5.3,-5.95),(-5.3,8.7),
                  (-5.1,9.4),(-4.3,10.2),(-3.0,10.2),(-2.2,11.0)]
        shape = hook + spring[::-1] + [(u,-v) for u,v in reversed(hook)]
        wrap = prism('xy',[(45.5+u,v-7) for u,v in shape],17.6,28.4)
        # The lugs use the two old windows and never enter the sliding rail channel.
        tabs = [(-2.2,13),(-1.5,12.3),(0,12.3)]
        for z in (20,26):
            tabs += [(0,z-1.2),(1.4,z-1.2),(1.6,z-1),(1.6,z-.4),(0,z+1.2)]
        tabs += [(0,28.4),(-2.2,28.4)]
        return [wrap,prism('xz',[(45.5+u,v) for u,v in tabs],-11.8,-2.2)]

    def _brace():
        # The deep U slips over the closed tray. Its front return ends above the vents.
        # At the back, a vertical leaf carries a small chamfered foot at Y=-45.
        yz = [(-25.5,32.25),(-25.5,87.9),(-26.25,88.65),
              (-33.5,88.65),(-34.25,87.9),(-34.25,87.2),(-33.45,86.4),
              (-31.5,86.4),(-31.1,86.8),(-28,86.8),(-28,44),
              (-48.5,44),(-49.3,43.2),(-49.3,40.6),(-48.5,39.8),
              (-47.5,39.8),(-47.5,34.2),(-43.3,34.2),(-42.3,35.2),
              (-42.3,38.8),(-41.3,39.8),(-30.0,39.8),(-29,38.8),
              (-29,33.7),(-29.7,33),(-46.8,33),(-47.5,32.3),
              (-47.5,30.5),(-46.7,29.7),(-44.4,29.7),(-42.5,31.6),
              (-26.15,31.6)]
        return [prism('yz',yz,34.5,40.5)]

    def parts():
        side,brace = _side(),_brace()
        return {'spring-stop-right':side,'spring-stop-left':mirror(side),
                'brace-right':brace,'brace-left':mirror(brace)}
    return parts()

def wedges_parts():
    """Opposing, continuously tapered depth keys for the original hanger slots."""

    EDGE = 53.9                 # outside cheek of the 5.8 mm tongue
    BASE = 43.0                 # front face of bridge guides
    ROW = -11.5                 # slot 2, shift by +9 for the upper row
    LEAD = 8.6                  # tooth has passed the inner cheek at first contact
    TRAVEL = 16.4               # inward motion from first to final working position
    MINIMUM, MAXIMUM = 1.0, 3.4

    def depth_at(thickness):
        return LEAD + TRAVEL * (thickness - MINIMUM) / (MAXIMUM - MINIMUM)


    def right(thickness=2.0):
        nose = EDGE - depth_at(thickness)
        # In the free state, the two leaves bow 0.2 mm past each slot edge.
        # The opposite ramps on the tips form a captive stop after insertion.
        upper = [(0, 2.6), (1.45, 4.05), (1.95, 4.05), (2.4, 3.50),
                 (19.6, 3.50), (23.6, 3.05), (25.6, 3.05), (26.5, 3.95),
                 (26.5, 4.65), (27.1, 5.25), (32.3, 5.25), (33.3, 4.25)]
        # Rounded-off inside corners keep the beam roots broad and printable.
        inner = [(0, 1.9), (0.35, 1.55), (24.9, 1.55),
                 (25.8, 1.3), (26.3, 0.8), (26.5, 0.3)]
        loop = upper + [(x, -y) for x, y in reversed(upper)]
        loop += [(x, -y) for x, y in inner] + inner[::-1]
        outline = [(nose + x, ROW + y) for x, y in loop]
        # Flat side bears on the guide. Only the outward-facing surface tapers.
        top = [(nose-1, BASE+MINIMUM), (nose+LEAD, BASE+MINIMUM),
               (nose+LEAD+TRAVEL, BASE+MAXIMUM), (nose+34, BASE+MAXIMUM),
               (nose+34, BASE+5), (nose-1, BASE+5)]
        return [prism('xy', outline, BASE, BASE+4),
                prism('xz', top, ROW-6, ROW+6, cut=True)]


    def parts():
        key = right()
        return {'wedge-left': mirror(key), 'wedge-right': key}
    return parts()

def bar_parts():
    """Clip-over crossbar, adjustable switch clips and wedging slide locks."""

    SLOPE = .055
    START,END = 63.4,79.6

    def crossbar():
        # Full-width top deck with paired undercuts under the fixed rail. A long
        # opposing leaf accommodates insertion. Small outer shoulders index the ends.
        bar = [box(-91,55,33,37.4,32.4,43.6)]
        # Thicken the outside of the hook without overhanging the inverted print.
        hook = [(34.9,32.5),(33.2,30.8),(26.65,30.8),(25.95,31.5),
                (25.95,32.95),(26.65,33.55),(27.25,33.55),(27.25,32.6),
                (33.0,32.6),(33.0,33.1),(34.9,33.1)]
        # The front leaves bow toward the room to let the short rear hooks seat.
        # Insert with the whole bar 0.85 mm toward the wall, then shift it back.
        leaf = [(35.5,43.35),(33.25,45.6),(20.3,45.6),(19.25,44.55),
                (17.05,44.55),(16.35,43.85),(16.35,43.7),(17.05,43.0),
                (18.0,43.0),(19.1,44.1),(33.0,44.1),(33.0,43.15),(35.5,43.15)]
        end = [prism('yz',hook,40,48), prism('yz',leaf,38,48),
               box(51.7,54,22,33.4,40.4,43.6)]
        return bar + end + mirror(end)


    def button_holder():
        # Draw on +X then mirror to the cold side. Body is 5.76 tall, 6.41 deep,
        # 1.88 thick. Button faces the rack. Slot is open toward the room.
        def roof(x): return 39.0+(x-START)*SLOPE
        cavity = [(START-1,33),(END+1,33),(END+1,roof(END+1)),(START-1,roof(START-1))]
        ops=[box(START,END,30.98,42,30.4,45.6),
             prism('xy',cavity,32.12,43.88,True)]
        # Seating lips touch only the two short edges. The center of the rear stop
        # is relieved for leads, as are the two gaps alongside the back key.
        case=[(65.4,18.08),(66.7,18.08),(66.7,19.10),(72.8,19.10),
              (72.8,31.45),(65.4,31.45)]
        ops += [prism('xy',case,30.4,42.4),
                prism('xz',[(69.95+(z-37.6)*.06,z) for z in (30.4,42.4)]+
                      [(72.8,42.4),(72.8,30.4)],10.8,20),
                prism('xy',[(65.4,11.7),(66.3,10.8),(72.8,10.8),
                            (72.8,12.9),(66.7,12.9),(66.7,13.92),(65.4,13.92)],
                      30.4,42.4)]
        for y in [12.65,17.7]:
            ops.append(box(66.55,68.45,y,y+1.65,30.4,34.15))
        # Long bent leaf, wide face riding against the rack. The low shoulder
        # intercepts the foot near the end of its stroke. No metal touches the rack.
        leaf=[(65.9,30.98),(65.9,32.9),(62.6,32.9),(62.1,32.4),
              (62.1,18.7),(61.75,18.1),(60.7,17.45),(60.2,16.95),
              (60.2,15.05),(60.75,14.5),(62.1,13.7),(62.65,12.8),
              (63.88,12.8),(63.88,17.36),
              (63.3,18.55),(63.3,29.4),(63.6,30.35),(64.15,30.98)]
        # The top of the leaf sits *below* the rail and clear of the rack.
        ops += [prism('xy',leaf,30.4,40.4),
                prism('xz',[(63.65,34.85),(65.45,36.65),(65.45,38.55),
                            (64.95,39.05),(63.65,39.05)],14.9,16.8)]
        # The contact projects 1.9 mm inward of the leaf, so the flat rack
        # strikes the paddle at its free end. Its root stays clear through the click.
        for i in range(2,len(ops)):
            plane,pts,lo,hi,cut=ops[i]
            ops[i]=(plane,[(u+2,v) for u,v in pts],lo,hi,cut)
        return ops

    def button_key():
        # Flat face bears on the back of the switch. Feed from the room side.
        return [prism('xz',[(70.58,32.85),(71.665,32.85),(72.325,43.85),
                            (73.7,43.85),(73.7,46.85),(70.58,46.85)],14.35,17.65)]

    def lock():
        return [prism('xy',[(START-6,37.4),(END+8,37.4),(END+8,41.8),
                             (END+5,41.8),(END+5,39+(END+5-START)*SLOPE),
                             (START-6,39-6*SLOPE)],33.1,42.9)]

    def parts():
        return {'switch-crossbar':crossbar(), 'switch-lock-left':mirror(lock()),
                'button-holder-left':mirror(button_holder()),'button-key':mirror(button_key())}
    return parts()

def groups():
    return [
        ('Captive rack and shoes', drive_parts()),
        ('Spring stops and tray feet', support_parts()),
        ('Adjustable depth wedges', wedges_parts()),
        ('Single button home mount', bar_parts()),
    ]

def make_body(root, name, ops):
    move = placement(name)
    feature = root.features.extrudeFeatures
    targets = adsk.fusion.FeatureOperations
    body = None
    for i,(plane, vertices, low, high, cut) in enumerate(ops):
        datum, axis = {'xy':(root.xYConstructionPlane,2),
                        'yz':(root.yZConstructionPlane,0),
                        'xz':(root.xZConstructionPlane,1)}[plane]
        sk = root.sketches.add(datum)
        sk.name = f'{name} {i+1} profile'
        def local_point(uv):
            u,v = uv
            xyz = {'xy':(u,v,0),'xz':(u,0,v),'yz':(0,u,v)}[plane]
            pt = adsk.core.Point3D.create(*[(xyz[k]+move[k])/10 if k!=axis else 0 for k in range(3)])
            return sk.modelToSketchSpace(pt)
        sk.isComputeDeferred = True
        first = local_point(vertices[0])
        p = first
        lines = sk.sketchCurves.sketchLines
        for uv in vertices[1:]:
            seg = lines.addByTwoPoints(p,local_point(uv))
            p = seg.endSketchPoint
        lines.addByTwoPoints(p,first)
        sk.isComputeDeferred = False
        assert sk.profiles.count == 1, (name, i, sk.profiles.count)
        mode = targets.NewBodyFeatureOperation if body is None else (
               targets.CutFeatureOperation if cut else targets.JoinFeatureOperation)
        spec = feature.createInput(sk.profiles.item(0), mode)
        start = low+move[axis] if datum.geometry.normal.asArray()[axis]>0 else -high-move[axis]
        spec.startExtent = adsk.fusion.OffsetStartDefinition.create(adsk.core.ValueInput.createByReal(start/10))
        distance = adsk.fusion.DistanceExtentDefinition.create(adsk.core.ValueInput.createByReal((high-low)/10))
        spec.setOneSideExtent(distance,adsk.fusion.ExtentDirections.PositiveExtentDirection)
        if body is not None:
            spec.participantBodies=[body]
        feat=feature.add(spec)
        feat.name=f'{name} {i+1}'
        sk.isLightBulbOn=False
        if body is None:
            body=feat.bodies.item(0)
            body.name=name
        assert body.isSolid and feat.bodies.count==1,(name,i)
    return body

def run(_context: str):
    design=adsk.fusion.Design.cast(adsk.core.Application.get().activeProduct)
    root=design.rootComponent
    assert root.bRepBodies.count==13 and design.timeline.timelineGroups.count==11
    assert abs(root.bRepBodies.itemByName('Rack bridge').volume*1000-33176.54)<1
    assert root.bRepBodies.itemByName('Left 6 mm clip stop') is not None
    assert design.timeline.markerPosition == design.timeline.count
    for label,group_parts in groups():
        first=design.timeline.count
        for name,ops in group_parts.items():
            body=make_body(root,name,ops)
            print(name,round(body.volume*1000,3))
        group=design.timeline.timelineGroups.add(first,design.timeline.count-1)
        group.name=label
        group.isCollapsed=True
    print('Bodies',root.bRepBodies.count,'groups',design.timeline.timelineGroups.count)
