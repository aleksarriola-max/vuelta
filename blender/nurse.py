"""The nurse: a felt puppet with replacement mouths, the way stop motion does it.

Frames: 5 mouths x 12 poses. The site picks the mouth from the word being said
and walks through the poses at 8 per second.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
SKIN, DARK, SCRUB, HAIR = "#d99a70", "#2a1712", "#2f9a85", "#2c1b18"
A, B, C = 0.86, 0.80, 1.0  # head half-extents: x, depth, z
MOUTHS = ["rest", "closed", "open", "wide", "round"]
POSES = 12


def g(x, z, cx, cz, r):
    return math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / r**2))


def on_face(x, z, off=0.0):
    """The front of the face: an egg with round cheeks and a small chin."""
    w = A * (1 + 0.07 * math.exp(-(((z + 0.30) / 0.40) ** 2)))

    def y(x, z):
        k = max(0.0, 1 - (x / w) ** 2 - (z / C) ** 2)
        lump = 0.055 * (g(x, z, 0.44, -0.30, 0.30) + g(x, z, -0.44, -0.30, 0.30)) + 0.05 * g(x, z, 0, -0.76, 0.24)
        return -math.sqrt(k) * B - lump * min(1, k * 4)

    e = 0.01
    n = Vector(((y(x + e, z) - y(x - e, z)) / (2 * e), -1, (y(x, z + e) - y(x, z - e)) / (2 * e)))
    return Vector((x, y(x, z), z)) + n.normalized() * off


def face_mesh(mat, parent):
    seg, r = 128, 72
    v = []
    for i in range(r + 1):
        z = C * math.cos(math.pi * i / r)
        s = math.sin(math.pi * i / r)
        w = A * (1 + 0.07 * math.exp(-(((z + 0.30) / 0.40) ** 2)))
        for j in range(seg):
            q = math.tau * j / seg
            x, y = w * s * math.cos(q), B * s * math.sin(q)
            if y < 0:
                y = on_face(x, z).y if s > 1e-3 else 0
            v.append((x, y, z))
    f = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(r) for j in range(seg)]
    ob = mesh("head", v, f, mat)
    ob.parent = parent
    return ob


def blushing(color, blush):
    """Skin felt with color in the cheeks and on the nose, soft at the edges."""
    m = felt(color, 1.5, f"skin {color}")
    n, l = m.node_tree.nodes, m.node_tree.links
    if n.get("blush"):
        return m
    hsv = next(x for x in n if x.type == "HUE_SAT")
    tc = next(x for x in n if x.type == "TEX_COORD")
    last = n["base"].outputs[0]
    for c, r, k in (((0.52, -0.62, -0.27), 0.33, 0.62), ((-0.52, -0.62, -0.27), 0.33, 0.62), ((0, -0.86, -0.13), 0.20, 0.35)):
        d = n.new("ShaderNodeVectorMath")
        d.operation = "DISTANCE"
        d.inputs[1].default_value = c
        l.new(tc.outputs["Object"], d.inputs[0])
        r_ = n.new("ShaderNodeMapRange")
        r_.interpolation_type = "SMOOTHSTEP"
        r_.inputs["From Min"].default_value, r_.inputs["From Max"].default_value = 0, r
        r_.inputs["To Min"].default_value, r_.inputs["To Max"].default_value = k, 0
        l.new(d.outputs["Value"], r_.inputs["Value"])
        mix = n.new("ShaderNodeMix")
        mix.data_type, mix.name = "RGBA", "blush"
        mix.inputs["B"].default_value = (0, 0, 0, 0)
        mix.inputs[7].default_value = hexc(blush)
        l.new(r_.outputs["Result"], mix.inputs[0])
        l.new(last, mix.inputs[6])
        last = mix.outputs[2]
    l.new(last, hsv.inputs["Color"])
    p = n["Principled BSDF"]
    p.inputs["Subsurface Weight"].default_value = 0.12
    p.inputs["Subsurface Radius"].default_value = (0.10, 0.04, 0.02)
    b = next(x for x in n if x.type == "BUMP")
    b.inputs["Strength"].default_value = 0.30
    return m


EYE = (0.150, 0.085, 0.185)


def eye(s, head, skin, open_=1.0, gaze=(0, 0), happy=False):
    ex, ez = s * 0.315, 0.045
    ink = felt("#2a1712", 2)
    if happy:
        patch(stroke((ex - 0.15, ez - 0.03), (ex + 0.15, ez - 0.03), 0.115, 0.026), ink, head, 0.014, 0.03)
        return
    c = on_face(ex, ez, -0.012)
    ball(c, EYE, shiny("#fffaf2", 0.18), "white", 48, head)
    gx, gz = gaze[0] - s * 0.012, gaze[1]
    f = Vector((gx, -EYE[1] * 0.72, gz))
    ball(c + f, (0.102, 0.036, 0.118), shiny("#6a3a1e", 0.12), "iris", 40, head)
    ball(c + f + Vector((0, -0.020, 0)), (0.060, 0.026, 0.070), shiny("#120a08", 0.08), "pupil", 32, head)
    glint = shiny("#ffffff", 0.3)
    p = glint.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    p.inputs["Emission Strength"].default_value = 1.2
    ball(c + f + Vector((-0.036, -0.046, 0.044)), (0.024, 0.008, 0.027), glint, "glint", 20, head)
    ball(c + f + Vector((0.034, -0.044, -0.040)), (0.011, 0.006, 0.012), glint, "glint", 16, head)
    # felt lids that really close
    R = [1.13 * e for e in EYE]
    for top in (True, False):
        turn = math.radians(-46 + 62 * (1 - open_)) if top else math.radians(58 - 44 * (1 - open_))
        seg, r, v = 40, 10, []

        def at(th, ph):
            x, y, z = math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th) * (1 if top else -1)
            y, z = y * math.cos(turn) - z * math.sin(turn), y * math.sin(turn) + z * math.cos(turn)
            return (x * R[0], y * R[1], z * R[2])

        for i in range(r + 1):
            for j in range(seg):
                v.append(at(math.pi / 2 * i / r, math.tau * j / seg))
        fa = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(r) for j in range(seg)]
        lid = mesh("lid", v, fa if top else [q[::-1] for q in fa], skin)
        lid.location, lid.parent = c, head
        if top:
            rim = [Vector(at(math.pi / 2, math.pi + math.pi * k / 16)) * 1.03 + c for k in range(17)]
            strand([tuple(q) for q in rim], 0.017, ink, parent=head)
            out = rim[-1] if s > 0 else rim[0]
            near = rim[-3] if s > 0 else rim[2]
            strand([tuple(near), tuple(out), tuple(out + Vector((s * 0.055, -0.01, 0.040)))], 0.013, ink, parent=head)


def patch(outline, mat, parent, off=0.0, thick=0.035, rings=6, name="patch"):
    """A felt shape glued on the curved face."""
    cx = sum(p[0] for p in outline) / len(outline)
    cz = sum(p[1] for p in outline) / len(outline)
    n = len(outline)
    v = [on_face(cx, cz, off)]
    for r in range(1, rings + 1):
        for x, z in outline:
            v.append(on_face(cx + (x - cx) * r / rings, cz + (z - cz) * r / rings, off))
    f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
    for r in range(rings - 1):
        for j in range(n):
            a, b = 1 + r * n + j, 1 + r * n + (j + 1) % n
            f.append((a, a + n, b + n, b))
    ob = mesh(name, [tuple(p) for p in v], f, mat)
    ob.parent = parent
    m = ob.modifiers.new("t", "SOLIDIFY")
    m.thickness, m.offset = thick, 0
    b = ob.modifiers.new("b", "BEVEL")
    b.width, b.segments = thick * 0.4, 3
    return ob


def oval(cx, cz, rx, rz, n=36, smile=0.0, flat=0.0):
    pts = []
    for i in range(n):
        a = math.tau * i / n
        x, z = math.cos(a) * rx, math.sin(a) * rz
        if z > 0:
            z *= 1 - flat
        pts.append((cx + x, cz + z + smile * (x / rx) ** 2))
    return pts


def stroke(p0, p1, bow, w, n=14):
    """A thin curved strip, like an eyebrow."""
    up, dn = [], []
    for i in range(n + 1):
        k = i / n
        x = p0[0] + (p1[0] - p0[0]) * k
        z = p0[1] + (p1[1] - p0[1]) * k + bow * math.sin(math.pi * k)
        t = w * (0.62 + 0.38 * math.sin(math.pi * k) ** 0.5)
        up.append((x, z + t))
        dn.append((x, z - t))
    return up + dn[::-1]


def lips(outline, color, head, r=0.017, off=0.022):
    strand([tuple(on_face(x, z, off)) for x, z in outline[::2]], r, felt(color, 2), parent=head, cyclic=True)


def mouth(kind, head, lip="#a94a3f"):
    z = -0.44
    dark, tongue, teeth = felt("#5a1a1a", 2), felt("#dd7566", 2), felt("#fffaf0", 2)

    def smile(w, up, bow, r):
        strand([tuple(on_face(-w + 2 * w * k / 14, z + up - bow * math.sin(math.pi * k / 14) ** 0.8, 0.016)) for k in range(15)], r, felt(lip, 2), parent=head)
        for s in (-1, 1):
            ball(on_face(s * w, z + up, 0.016), r * 1.05, felt(lip, 2), "corner", 20, head)

    if kind == "rest":
        smile(0.24, 0.055, 0.105, 0.024)
    elif kind == "closed":
        smile(0.17, 0.0, 0.028, 0.026)
    elif kind == "small":
        smile(0.13, -0.01, 0.022, 0.023)
    else:
        rx, rz, sm, fl = {"open": (0.205, 0.165, 0.02, 0.45), "wide": (0.285, 0.165, 0.055, 0.72), "round": (0.105, 0.120, 0, 0)}[kind]
        shape = oval(0, z, rx, rz, smile=sm, flat=fl)
        patch(shape, dark, head, 0.006)
        if kind != "round":
            patch(oval(0, z - rz * 0.62, rx * 0.56, rz * 0.27), tongue, head, 0.022, 0.018)
            patch(oval(0, z + rz * (1 - fl) * 0.45, rx * 0.72, rz * 0.17, smile=sm * 0.8), teeth, head, 0.024, 0.018)
        lips(shape, lip, head)


def over(d, R):
    """A point above the skull in direction d."""
    d = d.normalized()
    return (d.x * A * R, d.y * B * R + 0.02, d.z * C * R)


def bun(head):
    """Alma's hair: wool swept up into a bun, held by a needle still threaded in violet."""
    wool = [yarn(c) for c in ("#5a3220", "#6b3d27", "#4b2919", "#623722")]
    for m in wool:
        m.node_tree.nodes["twists"].inputs[1].default_value = 22
        m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.08
        m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1
    top = Vector((0, 0.26, 1)).normalized()
    cap = ball((0, 0.05, 0.05), (A * 1.0, B * 1.02, C * 1.0), felt("#4b2919", 2), parent=head)
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(cap.data)
    cut = []
    for f in bm.faces:
        c = f.calc_center_median()
        ph = abs(math.degrees(math.atan2(c.x, -c.y)))
        line = 0.70 if ph < 30 else 0.70 - (ph - 30) / 60 * 0.63 if ph < 90 else 0.07 - (ph - 90) / 90 * 0.6
        if c.z < line + 0.05:
            cut.append(f)
    bmesh.ops.delete(bm, geom=cut, context="FACES")
    bm.to_mesh(cap.data)
    bm.free()
    n = 104
    for i in range(n):
        ph = -180 + 360 * (i + 0.5) / n
        q = abs(ph)
        line = 0.74 if q < 30 else 0.74 - (q - 30) / 60 * 0.64 if q < 90 else 0.10 - (q - 90) / 90 * 0.62
        r = math.sqrt(1 - line**2)
        s = Vector((r * math.sin(math.radians(ph)), -r * math.cos(math.radians(ph)), line))
        R = 1.045 + 0.022 * math.sin(i * 2.4)
        pts = [over(s, 0.99)] + [over(s.slerp(top, k / 9), R + 0.02 * math.sin(math.pi * k / 9)) for k in range(1, 10)]
        strand(pts, 0.043, wool[i % 4], parent=head)
    # a side-swept fringe
    for side, count, x0 in ((-1, 11, 0.30), (1, 6, 0.36)):
        for i in range(count):
            t = i / (count - 1)
            a = Vector((x0 + side * 0.02 * i * -0.4, -0.56 + 0.42 * t, 0.86)).normalized()
            e = Vector((side * 0.99, -0.34 + 0.40 * t, 0.10 - 0.07 * math.sin(i * 1.9))).normalized()
            dip = (0.20 if side < 0 else 0.10) * (1 - t * 0.7)
            pts = []
            for k in range(12):
                d = a.slerp(e, k / 11)
                d.z -= dip * math.sin(math.pi * (k / 11) ** 0.9) * 0.55
                d.y -= dip * math.sin(math.pi * k / 11) * 0.6
                pts.append(over(d, 1.095 - 0.03 * t + 0.012 * math.sin(i * 2.1)))
            strand(pts, 0.044, wool[(i + 1) % 4], parent=head)
    # one loose curl by each ear
    for s in (-1, 1):
        pts = [(s * (0.89 + 0.03 * math.sin(k * 1.25)), -0.30 - 0.035 * math.cos(k * 1.25), 0.10 - 0.075 * k) for k in range(8)]
        strand(pts, 0.026, wool[1], parent=head)
    c = Vector((0.02, 0.30, 1.27))
    ball(c, 0.33, felt("#4b2919", 2), "bun", 40, head)
    for i in range(15):
        ax = Vector((math.sin(i * 2.4) * 0.9, math.cos(i * 2.4) * 0.9, 0.55 + 0.5 * math.sin(i * 1.3))).normalized()
        u = ax.orthogonal().normalized()
        w = ax.cross(u)
        o_ = 0.10 * math.sin(i * 1.7)
        rr = 0.345
        strand([tuple(c + ax * o_ + (u * math.cos(k / 26 * math.tau) + w * math.sin(k / 26 * math.tau)) * rr) for k in range(26)], 0.044, wool[i % 4], parent=head, cyclic=True)
    violet = yarn("#4f43ea")
    violet.node_tree.nodes["twists"].inputs[1].default_value = 34
    for i in range(3):
        strand([(c.x + (0.335 + 0.01 * i) * math.cos(k / 28 * math.tau), c.y - 0.03 + 0.335 * math.sin(k / 28 * math.tau), 1.035 + 0.055 * i - 0.02 * math.sin(k / 28 * math.tau)) for k in range(28)], 0.030, violet, parent=head, cyclic=True)
    a, b = c + Vector((-0.60, -0.17, -0.10)), c + Vector((0.60, -0.10, 0.27))
    rot = (b - a).to_track_quat("Z", "Y")
    L, seg = (b - a).length, 20
    rings = [(0, 0.002), (0.20, 0.022), (0.8, 0.030), (L - 0.03, 0.034), (L, 0.018)]
    v = [tuple(a + rot @ Vector((r * math.cos(j / seg * math.tau), r * math.sin(j / seg * math.tau), z))) for z, r in rings for j in range(seg)]
    mesh("needle", v, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(4) for j in range(seg)], shiny("#e9eef0", 0.22, 1)).parent = head
    e = a + (b - a) * 0.93
    tail = [e + Vector((0, 0.05, 0.02)), e + Vector((0.0, -0.05, 0.0)), e + Vector((0.07, -0.10, -0.12)), e + Vector((0.16, -0.06, -0.24)), e + Vector((0.10, -0.06, -0.38)), e + Vector((0.18, -0.05, -0.50))]
    strand([tuple(q) for q in tail], 0.022, violet, parent=head)


def hair(head, tones=("#21120e", "#2b1813", "#190d0a"), drop=0.80, cap_color=HAIR):
    cap = ball((0, 0.07, 0.10), (A * 1.03, B * 1.04, C * 1.02), felt(cap_color, 2), parent=head)
    # keep the cap off the face
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(cap.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -0.12 and f.calc_center_median().z < 0.60], context="FACES")
    bm.to_mesh(cap.data)
    bm.free()
    wool = [yarn(c) for c in tones]
    for m in wool:
        m.node_tree.nodes["twists"].inputs[1].default_value = 26
    part = 0.24
    n = 64
    for i in range(n):
        phi = math.radians(-180 + 360 * (i + 0.5) / n)
        if abs(phi) < math.radians(47):
            continue
        R = 1.10 + 0.03 * math.sin(i * 2.4)
        front = 1 - abs(phi) / math.pi
        s = Vector((part, -0.85 * (front - 0.32) * 1.5, 0)) 
        s.x *= 1
        s.z = math.sqrt(max(0.05, 1 - (s.x / A) ** 2 - (s.y / B) ** 2)) * C
        s = Vector((s.x / A, s.y / B, s.z / C)).normalized()
        e = Vector((math.sin(phi), -math.cos(phi), -0.05)).normalized()
        pts = []
        for k in range(9):
            t = k / 8
            d = s.slerp(e, t)
            if abs(phi) < 1.6:  # sweep the fringe across the forehead
                d.z += 0.10 * math.sin(math.pi * t)
                d.normalize()
            pts.append((d.x * A * R, d.y * B * R + 0.03, d.z * C * R))
        ex, ey, ez = pts[-1]
        for k in range(1, 6):
            t = k / 5
            curl = 1 - 0.20 * t**3
            pts.append((ex * curl, ey * curl, ez - drop * t + 0.02 * math.sin(i)))
        strand(pts, 0.062, wool[i % 3], parent=head)


def build(kind, pose, root=None, patient=False, look=(0, 0, 0), mood="warm", gaze=(0, 0), wave=0.0):
    """The nurse, or the patient at home with the same pattern in other wool."""
    SKIN, SCRUB = ("#e0a883", "#efb04a") if patient else (globals()["SKIN"], globals()["SCRUB"])
    HAIR = "#7d7a86" if patient else globals()["HAIR"]
    trim, tuft = ("#d8902c", "#f7cd84") if patient else ("#1f7466", "#5cc0aa")
    glow = "#efc4a4" if patient else "#e3b08a"
    a = math.tau * pose / POSES
    body = bpy.data.objects.new("body", None)
    head = bpy.data.objects.new("head", None)
    for e in (body, head):
        bpy.context.collection.objects.link(e)
        e.parent = root
    head.rotation_euler = (0.045 * math.sin(a * 2), 0.050 * math.sin(a), 0.10 + 0.075 * math.sin(a + 0.6))
    head.rotation_euler = [p + q for p, q in zip(head.rotation_euler, look)]
    head.location = (0, 0, 0.018 * math.sin(a * 2 + 1))
    body.rotation_euler = (0, 0.012 * math.sin(a), 0)

    skin = blushing(SKIN, "#e0745c")
    h = face_mesh(skin, head)
    fuzz(h, glow, 5200, 0.010, 0.0006)
    plain = felt(SKIN, 1.6)
    lift, slant = {"warm": (0.0, 0.0), "listen": (0.045, 0.0), "proud": (0.05, 0.0), "care": (0.02, 0.055)}[mood]
    blink = {8: 0.45, 9: 0.0}.get(pose, 1.0) if mood == "warm" else 1.0
    for s in (-1, 1):
        ball((s * 0.885, 0.05, -0.08), (0.10, 0.09, 0.165), plain, "ear", 32, head)
        if not patient:
            ball((s * 0.92, -0.05, -0.29), 0.045, shiny("#f0b43c", 0.25, 0.9), "earring", 24, head)
        eye(s, head, plain, blink * (0.92 if mood == "warm" else 1), gaze, mood == "proud")
        inner, outer = 0.335 + lift + slant, 0.315 + lift - slant * 0.6
        bow = 0.055 + 0.012 * math.sin(a)
        ends = ((s * 0.17, inner), (s * 0.49, outer))
        patch(stroke(*(ends if s > 0 else ends[::-1]), bow, 0.024), felt("#8b8892" if patient else "#5a3220", 2), head, 0.016, 0.034, name="brow")
    ball(on_face(0, -0.135, 0.0), (0.082, 0.075, 0.068), blushing("#d98f68" if not patient else "#e39f7c", "#d9775c"), "nose", 40, head)
    mouth(kind, head)
    if patient:
        hair(head, ("#8a8794", "#a19eab", "#95929f"), 0.16, HAIR)
        frame = shiny("#3a2f4a", 0.3)
        for s in (-1, 1):
            strand([tuple(on_face(s * 0.315 + 0.215 * math.cos(q / 30 * math.tau), 0.02 + 0.215 * math.sin(q / 30 * math.tau), 0.10)) for q in range(30)], 0.014, frame, parent=head, cyclic=True)
        strand([tuple(on_face(x, 0.05, 0.11)) for x in (-0.10, 0, 0.10)], 0.014, frame, parent=head)
    else:
        bun(head)

    # body, sewn from flat scrubs felt
    scrub = felt(SCRUB, 1.4)
    ball((0, 0.10, -1.05), (0.30, 0.28, 0.42), skin, "neck", 40, body)
    rings, seg, v, f = 22, 72, [], []
    for i in range(rings + 1):
        t = i / rings
        z = -1.14 - 1.75 * t
        w = 0.36 + 0.98 * math.sin(min(1, t * 1.9) * math.pi / 2) ** 0.75
        d = 0.33 + 0.36 * math.sin(min(1, t * 1.7) * math.pi / 2)
        for j in range(seg):
            q = math.tau * j / seg
            v.append((w * math.copysign(abs(math.cos(q)) ** 0.85, math.cos(q)), 0.12 + d * math.sin(q), z))
    for i in range(rings):
        for j in range(seg):
            f.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    torso = mesh("torso", v, [q[::-1] for q in f], scrub)
    torso.parent = body
    fuzz(torso, tuft, 3600, 0.016, 0.0008, 4)

    def chest(x, z, off=0.02):
        t = max(0.0, (-1.14 - z) / 1.75)
        w = 0.36 + 0.98 * math.sin(min(1, t * 1.9) * math.pi / 2) ** 0.75
        d = 0.33 + 0.36 * math.sin(min(1, t * 1.7) * math.pi / 2)
        c = min(0.9, abs(x) / w) ** (1 / 0.85)
        return Vector((x, 0.12 - d * math.sqrt(1 - c * c) - off, z))

    # neckline: skin shows in the V, with a band and running stitches
    vee = []
    for i in range(9):
        for j in range(9):
            z = -1.12 - 0.55 * i / 8
            w = 0.29 * (1 - i / 8) + 0.002
            vee.append(tuple(chest(-w + 2 * w * j / 8, z, 0.016)))
    vm = mesh("vee", vee, [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(8) for j in range(8)], skin)
    vm.parent = body
    cream = yarn("#f6ead2")
    for s in (-1, 1):
        band = [tuple(chest(s * 0.33 * (1 - k / 8), -1.10 - 0.62 * k / 8, 0.030)) for k in range(9)]
        strand(band, 0.052, felt(trim, 1.6), parent=body)
        for k in range(6):
            t0, t1 = 0.06 + k * 0.155, 0.14 + k * 0.155
            p = [tuple(chest(s * (0.46 - 0.40 * t), -1.12 - 0.72 * t, 0.030)) for t in (t0, (t0 + t1) / 2, t1)]
            strand(p, 0.014, cream, parent=body)
        if patient:
            continue
        # stethoscope
        way = ((0.30, -1.13), (0.46, -1.30), (0.52, -1.55), (0.44, -1.85)) if s > 0 else ((0.30, -1.13), (0.42, -1.28), (0.42, -1.50), (0.30, -1.90), (0.24, -2.60))
        tube = [tuple(chest(s * x, z, 0.075)) for x, z in way]
        strand(tube, 0.038, shiny("#f08a63", 0.45), parent=body)
    if patient:
        return head, body
    p = chest(0.44, -1.93, 0.08)
    disc = ball(p, (0.13, 0.05, 0.13), shiny("#d9e0e4", 0.2, 1), "disc", 40, body)
    # badge with the Vuelta stitch
    p = chest(-0.70, -1.66, 0.05)
    tag = bpy.data.objects.new("tag", None)
    bpy.context.collection.objects.link(tag)
    tag.location, tag.rotation_euler, tag.parent = p, (math.radians(84), 0, math.radians(-20)), body
    cutout(rounded(0.50, 0.32, 0.06), 0.04, felt("#fbf3e6", 2), parent=tag, puff=0.012)
    d = bpy.data.curves.new("name", "FONT")
    d.body, d.size, d.align_x, d.align_y = "Alma", 0.165, "CENTER", "CENTER"
    d.extrude, d.offset, d.bevel_depth = 0.006, 0.004, 0.002
    d.materials.append(felt("#143c36", 3))
    t = bpy.data.objects.new("name", d)
    t.location, t.parent = (0, 0.045, 0.026), tag
    bpy.context.collection.objects.link(t)
    violet = yarn("#4a3fe0")
    for i in range(3):
        for d in (-1, 1):
            x = -0.10 + 0.10 * i
            strand([(x - 0.028, -0.095 - 0.028 * d, 0.03), (x, -0.095, 0.045), (x + 0.028, -0.095 + 0.028 * d, 0.03)], 0.009, violet, parent=tag)
    # a mitten that talks along
    lift = 0.10 * math.sin(a + 0.4)
    mit = bpy.data.objects.new("mit", None)
    bpy.context.collection.objects.link(mit)
    mit.parent = root
    mit.location = (-1.27, -0.62, -1.72 + lift)
    mit.rotation_euler = (0, -0.35 + 0.16 * math.sin(a + 0.4), 0.3)
    mit.rotation_euler.y += wave
    m1 = ball((0, 0, 0), (0.200, 0.105, 0.215), plain, "palm", 40, mit)
    fuzz(m1, glow, 5200, 0.010, 0.0006, 7)
    for i, (x, h_) in enumerate(((-0.135, 0.17), (-0.045, 0.215), (0.045, 0.205), (0.130, 0.16))):
        fan = x * 0.55
        strand([(x, 0, 0.10), (x + fan * 0.5, -0.01, 0.10 + h_ * 0.6), (x + fan, -0.02, 0.12 + h_)], 0.056, plain, parent=mit)
        ball((x + fan, -0.02, 0.12 + h_), 0.056, plain, "tip", 24, mit)
    strand([(0.12, -0.02, -0.08), (0.24, -0.04, 0.0), (0.30, -0.05, 0.10)], 0.060, plain, parent=mit)
    ball((0.30, -0.05, 0.10), 0.060, plain, "tip", 24, mit)
    strand([(-1.18, -0.15, -2.75), (-1.33, -0.42, -2.40), (-1.29, -0.60, -1.98 + lift)], 0.215, scrub, parent=root)
    strand([(-1.29 + 0.20 * math.cos(q / 24 * math.tau), -0.60 + 0.20 * math.sin(q / 24 * math.tau), -1.98 + lift) for q in range(24)], 0.045, felt(trim, 1.6), parent=root, cyclic=True)
    return head, body


# After the talking frames: four poses each of listening, proud and care.
MOODS = [("closed", "listen"), ("wide", "proud"), ("small", "care")]


def shoot(w, h, look_at=(-0.08, 0, -0.42), lens=78, clear=True):
    reset(w, h, o, clear)
    bg = bpy.context.scene.world.node_tree.nodes["Background"].inputs
    bg[1].default_value = 0.8
    camera((look_at[0], -9.5, look_at[2] + 0.25), look_at, lens=lens)
    light((-3.2, -4.5, 3.2), (0, 0, -0.3), 330, 3.0, "#fff0dc")
    light((4.0, -3.5, 0.6), (0, 0, -0.5), 150, 3.0, "#fff4ea")
    light((1.5, 3.5, 3.0), (0, 0, 0.2), 260, 1.5, "#fff6ea")
    return bg


def main():
    os.makedirs(o["out"], exist_ok=True)
    if "portrait" in o:  # the still that becomes her video avatar
        bg = shoot(1024, 1024, (-0.02, 0, -0.30), 80, False)
        bg[0].default_value = hexc("#cfe5dc")
        build("rest", 0, look=(0, 0, -0.06), mood="listen" if o["portrait"] == "listen" else "warm")
        mesh("wall", [(-9, 3, -6), (9, 3, -6), (9, 3, 6), (-9, 3, 6)], [(0, 1, 2, 3)], felt("#cfe5dc", 1))
        return render(os.path.join(o["out"], "alma.png"))
    talking = len(MOUTHS) * POSES
    only = [int(x) for x in o["only"].split(",")] if o["only"] else range(talking + 4 * len(MOODS))
    for i in only:
        shoot(520, 520)
        if i < talking:
            build(MOUTHS[i // POSES], i % POSES)
        else:
            kind, mood = MOODS[(i - talking) // 4]
            k = (i - talking) % 4
            sway = math.sin(math.tau * k / 4)
            look = {"listen": (0.04 * sway, 0.13 + 0.02 * sway, 0), "proud": (-0.06 + 0.06 * sway, 0.04 * sway, 0), "care": (0.05, -0.10 + 0.02 * sway, 0)}[mood]
            build(kind, k, look=look, mood=mood, wave=0.25 * sway if mood == "proud" else 0)
        render(os.path.join(o["out"], f"nurse_{i:03d}.png"))
    if o.get("save"):
        bpy.ops.wm.save_as_mainfile(filepath=o["save"])


if __name__ == "__main__":
    main()
