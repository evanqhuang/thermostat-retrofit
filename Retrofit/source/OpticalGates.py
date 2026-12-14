"""Dual optical add-on for the 27-body retrofit. Run once, dimensions in mm."""
import adsk.core, adsk.fusion
import math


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
    if name == 'flagged-rack': return 0,131,0
    if name.startswith(('optical-','shuttle-','comb-','rail-lock-')): return 0,153,0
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


def lock():
    return [prism('xy',[(START-6,37.4),(END+8,37.4),(END+8,41.8),
                         (END+5,41.8),(END+5,39+(END+5-START)*SLOPE),
                         (START-6,39-6*SLOPE)],33.1,42.9)]

X = 82.5
Z = 36.2
FLAG = 65.0

def flagged_rack():
    # Filleted shoulders inside the fixed guide. The blade prints flat in six
    # 0.2 mm layers. Its full section runs all the way through the sensor gap.
    end = [(45.5,14.3),(46.45,14.3),(47.1,15.3),(48.1,16.1),
           (49.3,16.55),(50.5,16.7),(FLAG-.7,16.7),(FLAG,17.4),
           (FLAG,21.8),(FLAG-.7,22.5),(50.5,22.5),(49.3,22.65),
           (48.1,23.1),(47.1,23.9),(46.45,24.9),(45.5,24.9)]
    wing = [prism('xy',end,35.6,36.8)]
    return rack()+wing+mirror(wing)

def optical_rail():
    return [box(-97,97,33,37.4,32.4,43.6)]+crossbar()[1:]

def shuttle():
    # Longitudinal channel opens at both ends. The lower lips support only
    # the PCB margins. The central strip above the board clears solder joints.
    half = [(8.1,42),(8.1,26.4),(7.3,25.6),(4.50,25.6),(4.05,26.05),
            (4.05,27.6),(5.44,27.6),(5.44,29.85),(3.75,29.85),(3.75,31.62)]
    stock=prism('xy',[(X+u,y) for u,y in half]+[(X-u,y) for u,y in reversed(half)],26,45.6)
    top=[(X-9.1,33),(X+9.1,33),(X+9.1,39+17.2*.055),(X-9.1,39-.055)]
    slot=prism('xy',top,32.12,43.88,True)
    ramps=[]
    for lo,hi in [(X-5.44,X-3.75),(X+3.75,X+5.44)]:
        ramps.append(prism('yz',[(29.8,25.9),(31.105,25.9),(30.11,45.8),(29.8,45.8)],lo,hi,True))
    return [stock,slot]+ramps

def comb():
    # 1:20 matching taper and central wire/solder clearance. Push toward room.
    handle=box(X-6,X+6,29.2,32.6,14,17)
    blade=[(29.2,16.5),(31.575,16.5),(29.945,49.1),(29.2,49.1)]
    return [handle]+[prism('yz',blade,X+u,X+u+1.25) for u in [-5.27,4.02]]

def optical_lock():
    return [prism('xy',[(x+X-71.5,y) for x,y in lock()[0][1]],33.1,42.9)]

def parts():
    results={'flagged-rack':flagged_rack(),'optical-rail':optical_rail()}
    for name,ops in [('shuttle',shuttle()),('comb',comb()),('rail-lock',optical_lock())]:
        results[name+'-right']=ops
        results[name+'-left']=mirror(ops)
    return results

def groups():
    p=parts()
    return [('Optical rack',{'flagged-rack':p.pop('flagged-rack')}),('Dual optical gates',p)]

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
    assert root.bRepBodies.count==27 and design.timeline.timelineGroups.count==15
    assert abs(root.bRepBodies.itemByName('Rack bridge').volume*1000-33176.54)<1
    assert root.bRepBodies.itemByName('button-holder-left') is not None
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
