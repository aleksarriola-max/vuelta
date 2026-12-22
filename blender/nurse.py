"""The nurse: a felt puppet with replacement mouths, the way stop motion does it.

Frames: 5 mouths x 12 poses. The site picks the mouth from the word being said
and walks through the poses at 8 per second.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
SKIN, DARK, SCRUB, HAIR = "#cf9168", "#2a1712", "#2f9a85", "#2c1b18"
A, B, C = 0.86, 0.80, 1.0  # head half-extents: x, depth, z
MOUTHS = ["rest", "closed", "open", "wide", "round"]
POSES = 12


def on_face(x, z, off=0.0):
    k = max(0.02, 1 - (x / A) ** 2 - (z / C) ** 2)
    n = Vector((x / A**2, -math.sqrt(k) / B, z / C**2)).normalized()
    return Vector((x, -math.sqrt(k) * B, z)) + n * off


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
        t = w * (0.35 + 0.65 * math.sin(math.pi * k) ** 0.5)
        up.append((x, z + t))
        dn.append((x, z - t))
    return up + dn[::-1]


def mouth(kind, head):
    z = -0.44
    dark, tongue, teeth = felt("#6b221f", 2), felt("#d9695a", 2), felt("#fbf3e6", 2)
    if kind == "rest":
        patch(stroke((-0.23, z + 0.03), (0.23, z + 0.03), -0.09, 0.030), dark, head, 0.012)
    elif kind == "closed":
        patch(stroke((-0.17, z), (0.17, z), -0.025, 0.030), dark, head, 0.012)
    elif kind == "open":
        patch(oval(0, z, 0.20, 0.17, flat=0.45), dark, head, 0.012)
        patch(oval(0, z - 0.09, 0.12, 0.055), tongue, head, 0.030, 0.02)
        patch(oval(0, z + 0.065, 0.13, 0.024), teeth, head, 0.030, 0.02)
    elif kind == "wide":
        patch(oval(0, z - 0.01, 0.27, 0.12, smile=0.05, flat=0.5), dark, head, 0.012)
        patch(oval(0, z + 0.025, 0.19, 0.024, smile=0.03), teeth, head, 0.030, 0.02)
    else:
        patch(oval(0, z, 0.105, 0.125), dark, head, 0.012)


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


def build(kind, pose, root=None, patient=False, look=(0, 0, 0)):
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

    skin = felt(SKIN, 1.6)
    h = ball((0, 0, 0), (A, B, C), skin, "head", 72, head)
    fuzz(h, glow, 5200, 0.030, 0.0013)
    for s in (-1, 1):
        ear = ball((s * A * 1.0, 0.02, -0.06), (0.10, 0.09, 0.17), skin, "ear", 32, head)
        strand([(s * 0.90, -0.05, -0.23), (s * 0.90, -0.06, -0.26)], 0.030, shiny("#f0b43c", 0.25, 0.9), parent=head)
        patch(oval(s * 0.50, -0.27, 0.155, 0.115), felt("#d9775c", 2), head, 0.004, 0.012, name="cheek")
        lid = pose in (8, 9)
        ex, ez = s * 0.33, 0.06
        if pose == 9:
            patch(stroke((ex - 0.11, ez), (ex + 0.11, ez), -0.045, 0.024), felt(DARK, 2), head, 0.015)
        else:
            p = on_face(ex, ez, 0.0)
            ball(p, (0.088, 0.06, 0.112 * (0.45 if lid else 1)), shiny("#17100e", 0.08), "eye", 32, head)
        patch(stroke((ex - 0.15, 0.30 + (0.02 if s > 0 else 0)), (ex + 0.15, 0.30 + (0.02 if s < 0 else 0)), 0.05 + 0.02 * math.sin(a), 0.030), felt(HAIR, 2), head, 0.02, 0.04, name="brow")
    nose = ball(on_face(0, -0.13, 0.01), (0.085, 0.085, 0.075), felt("#c07f58", 2), "nose", 32, head)
    mouth(kind, head)
    if patient:
        hair(head, ("#6b6874", "#85828f", "#777480"), 0.16, HAIR)
    else:
        hair(head)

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
    fuzz(torso, tuft, 2600, 0.032, 0.0014, 4)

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
        way = ((0.30, -1.13), (0.46, -1.30), (0.52, -1.55), (0.44, -1.85)) if s > 0 else ((0.30, -1.13), (0.40, -1.24), (0.44, -1.38), (0.36, -1.52), (0.12, -1.80), (0.0, -1.98))
        tube = [tuple(chest(s * x, z, 0.075)) for x, z in way]
        strand(tube, 0.038, shiny("#1d2b3a", 0.45), parent=body)
    if patient:
        return head, body
    p = chest(0.44, -1.93, 0.08)
    disc = ball(p, (0.13, 0.05, 0.13), shiny("#d9e0e4", 0.2, 1), "disc", 40, body)
    # badge with the Vuelta stitch
    p = chest(-0.68, -1.72, 0.05)
    cutout(rounded(0.40, 0.30, 0.05), 0.04, felt("#fbf3e6", 2), loc=p, rot=(math.radians(84), 0, math.radians(-20)), parent=body, puff=0.012)
    violet = yarn("#4a3fe0")
    for d in (-1, 1):
        strand([tuple(p + Vector((-0.075 * d, -0.045 + 0.028 * d, -0.085))), tuple(p + Vector((0, -0.065, 0))), tuple(p + Vector((0.075 * d, -0.045 - 0.028 * d, 0.085)))], 0.022, violet, parent=body)
    # a mitten that talks along
    lift = 0.10 * math.sin(a + 0.4)
    mit = bpy.data.objects.new("mit", None)
    bpy.context.collection.objects.link(mit)
    mit.parent = root
    mit.location = (-1.16, -0.62, -1.72 + lift)
    mit.rotation_euler = (0, -0.35 + 0.16 * math.sin(a + 0.4), 0.3)
    m1 = ball((0, 0, 0), (0.21, 0.12, 0.27), skin, "palm", 40, mit)
    fuzz(m1, glow, 5200, 0.026, 0.0013, 7)
    ball((0.20, -0.03, 0.02), (0.075, 0.075, 0.15), skin, "thumb", 32, mit).rotation_euler = (0, 0.6, 0)
    strand([(-1.10, -0.15, -2.75), (-1.24, -0.42, -2.40), (-1.18, -0.60, -1.98 + lift)], 0.235, scrub, parent=root)
    strand([(-1.18 + 0.23 * math.cos(q / 24 * math.tau), -0.60 + 0.23 * math.sin(q / 24 * math.tau), -1.98 + lift) for q in range(24)], 0.045, felt(trim, 1.6), parent=root, cyclic=True)
    return head, body


def main():
    only = [int(x) for x in o["only"].split(",")] if o["only"] else range(len(MOUTHS) * POSES)
    os.makedirs(o["out"], exist_ok=True)
    for i in only:
        reset(520, 520, o)
        bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
        build(MOUTHS[i // POSES], i % POSES)
        camera((0, -9.5, -0.35), (-0.08, 0, -0.62), lens=88)
        light((-3.2, -4.5, 3.2), (0, 0, -0.6), 330, 2.2, "#fff0dc")
        light((4.0, -3.0, 0.6), (0, 0, -0.8), 90, 3.0, "#dcefff")
        light((1.5, 3.5, 3.0), (0, 0, -0.2), 260, 1.5, "#fff6ea")
        render(os.path.join(o["out"], f"nurse_{i:03d}.png"))
    if o.get("save"):
        bpy.ops.wm.save_as_mainfile(filepath=o["save"])


if __name__ == "__main__":
    main()
