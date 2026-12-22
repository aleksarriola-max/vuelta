"""The first night at home, sewn: the ward, the patient's chair, and one thread
that keeps traveling between them. 36 frames, loops."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import nurse

o = args()
N = 36
FLOOR = -1.62


def empty(loc, scale=1.0, rot=0.0):
    e = bpy.data.objects.new("e", None)
    e.location, e.scale, e.rotation_euler = loc, (scale,) * 3, (0, 0, rot)
    bpy.context.collection.objects.link(e)
    return e


def slab(x0, x1, y0, y1, z0, z1, mat, puff=0.05, parent=None):
    """A padded block."""
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    ob = mesh("slab", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat)
    ob.parent = parent
    m = ob.modifiers.new("b", "BEVEL")
    m.width, m.segments = min(puff * 1.3, 0.45 * min(x1 - x0, y1 - y0, z1 - z0)), 5
    return ob


def dashes(p0, p1, n, mat, r=0.016):
    for i in range(n):
        a, b = (i + 0.15) / n, (i + 0.7) / n
        q = [Vector(p0).lerp(Vector(p1), k) for k in (a, (a + b) / 2, b)]
        q[1].y -= 0.03
        strand([tuple(v) for v in q], r, mat)


def window(x, z, w, h, y, frame):
    slab(x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.06, y, z - h / 2 - 0.08, z + h / 2 + 0.08, felt(frame, 1.4))
    slab(x - w / 2, x + w / 2, y - 0.10, y - 0.05, z - h / 2, z + h / 2, felt("#0f2f3a", 1.4), 0.01)
    slab(x - 0.03, x + 0.03, y - 0.14, y - 0.08, z - h / 2, z + h / 2, felt(frame, 1.4), 0.01)
    slab(x - w / 2, x + w / 2, y - 0.14, y - 0.08, z - 0.03, z + 0.03, felt(frame, 1.4), 0.01)
    for a, b in ((-0.28, 0.25), (0.22, -0.2), (0.3, 0.3)):
        ball((x + a * w, y - 0.12, z + b * h), 0.022, felt("#fbf3e6", 2), seg=16)


def ward(f, a):
    slab(-5.4, -1.95, 1.1, 1.3, FLOOR, 2.2, felt("#1f5c50", 1))
    pale = yarn("#8fcbb8")
    pale.node_tree.nodes["twists"].inputs[1].default_value = 4
    dashes((-5.2, 1.08, -0.35), (-2.1, 1.08, -0.35), 16, pale)
    slab(-1.97, -1.85, 0.2, 1.3, FLOOR, 2.2, felt("#2f7a6b", 1.2))
    window(-4.35, 0.92, 0.95, 1.05, 1.08, "#8fcbb8")
    # the nurse at the desk, watching the screen
    nr = empty((-3.45, 0.35, 0.40), 0.62, 0.30)
    nurse.build("rest", (f // 3) % 12, nr, look=(0.05, 0, 0.10), gaze=(0.030, -0.030))
    slab(-5.4, -1.75, -0.75, 0.25, -1.02, -0.84, felt("#c98f5f", 1.2))
    slab(-5.0, -4.8, -0.6, 0.1, FLOOR, -0.95, felt("#a5703f", 1.2))
    slab(-2.15, -1.95, -0.6, 0.1, FLOOR, -0.95, felt("#a5703f", 1.2))
    # her board: three parts, sewn one after another
    m = empty((-2.42, -0.35, -0.38), 1, -0.18)
    slab(-0.56, 0.56, -0.05, 0.05, -0.38, 0.38, felt("#0d2622", 1.4), parent=m)
    slab(-0.49, 0.49, -0.07, -0.04, -0.31, 0.31, felt("#a5dccb", 1.6), 0.008, parent=m)
    slab(-0.07, 0.07, -0.02, 0.02, -0.50, -0.36, felt("#0d2622", 1.4), parent=m)
    for i in range(3):
        x = -0.31 + 0.31 * i
        on = f > 6 + i * 8
        if on:
            pop = 1 + 0.35 * math.exp(-(f - 7 - i * 8) * 0.9)
            v = yarn("#4a3fe0" if i != 1 else "#f0b43c")
            v.node_tree.nodes["twists"].inputs[1].default_value = 4
            for s in (-1, 1):
                strand([(x - 0.085 * pop, -0.10, -0.12 * s * pop), (x, -0.13, 0), (x + 0.085 * pop, -0.10, 0.12 * s * pop)], 0.022, v, parent=m)
        else:
            cutout([(0.12 * math.cos(q / 24 * math.tau), 0.05 * math.sin(q / 24 * math.tau)) for q in range(24)], 0.02, felt("#ee6a3c", 2), loc=(x, -0.08, 0), rot=(math.pi / 2, 0, 0), parent=m, puff=0.004)
    # mug
    mug, n = [], 40
    for r, z in ((0.0, -0.835), (0.10, -0.835), (0.125, -0.80), (0.13, -0.56), (0.115, -0.55), (0.105, -0.60), (0.0, -0.60)):
        mug += [(-4.6 + r * math.cos(q / n * math.tau), -0.3 + r * math.sin(q / n * math.tau), z) for q in range(n)]
    mesh("mug", mug, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(6) for j in range(n)], felt("#fbf3e6", 1.6))
    strand([(-4.72, -0.32, -0.62), (-4.83, -0.32, -0.66), (-4.80, -0.32, -0.78), (-4.71, -0.32, -0.78)], 0.026, felt("#fbf3e6", 1.6))
    steam = yarn("#dff0ea")
    for s in (0, 1):
        strand([(-4.64 + 0.09 * s + 0.035 * math.sin(j * 1.3 - a * 2 + s), -0.3, -0.48 + j * 0.09) for j in range(5)], 0.012, steam)


def home(f, a):
    slab(1.95, 5.4, 1.1, 1.3, FLOOR, 2.2, felt("#5c4470", 1))
    pale = yarn("#a78cc0")
    pale.node_tree.nodes["twists"].inputs[1].default_value = 4
    dashes((2.1, 1.08, -0.35), (5.2, 1.08, -0.35), 16, pale)
    slab(1.85, 1.97, 0.2, 1.3, FLOOR, 2.2, felt("#7a5c8c", 1.2))
    window(2.65, 1.0, 0.8, 0.95, 1.08, "#a78cc0")
    chair = felt("#cf5a3d", 1.3)
    b = slab(3.0, 4.75, 0.45, 0.85, FLOOR + 0.25, 0.62, chair, 0.14)
    slab(3.1, 4.65, -0.35, 0.6, FLOOR + 0.2, -0.95, chair, 0.12)
    pr = empty((3.85, 0.18, 0.38), 0.60, -0.42)
    nurse.build("rest", (f // 3 + 5) % 12, pr, patient=True, look=(0.14, 0, -0.10), gaze=(-0.030, -0.045))
    for x in (2.95, 4.8):
        arm = slab(x - 0.2, x + 0.2, -0.65, 0.6, FLOOR + 0.2, -0.62, chair, 0.1)
    # the phone, with the nurse's color on it
    ph = empty((3.02, -0.72, -0.35 + 0.02 * math.sin(a)), 1, 0.35)
    ph.rotation_euler = (-0.15, 0.06 * math.sin(a), 0.35)
    slab(-0.22, 0.22, -0.04, 0.04, -0.38, 0.38, felt("#12201d", 1.4), parent=ph)
    slab(-0.175, 0.175, -0.06, -0.03, -0.31, 0.31, felt("#bfe9da", 1.6), 0.008, parent=ph)
    ball((0, -0.07, 0.06), (0.085, 0.03, 0.10), felt("#d99a70", 2), seg=24, parent=ph)
    ball((0, -0.06, 0.10), (0.105, 0.022, 0.10), felt("#5a3220", 2), seg=24, parent=ph)
    ball((0, -0.06, 0.215), (0.045, 0.022, 0.045), felt("#5a3220", 2), seg=24, parent=ph)
    ball((0, -0.065, -0.13), (0.13, 0.03, 0.09), felt("#2f9a85", 2), seg=24, parent=ph)
    fuzz(ball((0.05, 0.08, -0.36), (0.22, 0.16, 0.17), felt("#e0a883", 1.8), "hand", parent=ph), "#efc4a4", 2600, 0.03, 0.0014, 5)
    ball((-0.10, -0.08, -0.25), (0.065, 0.06, 0.13), felt("#e0a883", 1.8), "thumb", 24, ph).rotation_euler = (0, 0.5, 0)
    strand([(3.75, -0.25, -0.98), (3.40, -0.55, -0.98), (3.08, -0.66, -0.80)], 0.15, felt("#efb04a", 1.4))
    # lamp
    strand([(5.05, 0.6, FLOOR), (5.05, 0.6, 0.2), (5.05, 0.6, 0.95)], 0.035, felt("#2b2033", 1.4))
    v, n = [], 40
    for z, r in ((0.88, 0.40), (1.02, 0.34), (1.18, 0.27), (1.32, 0.22)):
        v += [(5.05 + r * math.cos(q / n * math.tau), 0.6 + r * math.sin(q / n * math.tau), z) for q in range(n)]
    shade = felt("#ffd591", 1.6, "shade")
    p = shade.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = hexc("#ffb95a")
    p.inputs["Emission Strength"].default_value = 0.9
    mesh("shade", v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)], shade)
    l = bpy.data.lights.new("lamp", "POINT")
    l.energy, l.shadow_soft_size, l.color = 38, 0.2, hexc("#ffc27a")[:3]
    lo = bpy.data.objects.new("lamp", l)
    lo.location = (4.95, 0.1, 0.9)
    bpy.context.collection.objects.link(lo)


def night(f, a):
    mesh("sky", [(-9, 3.4, -4), (9, 3.4, -4), (9, 3.4, 5), (-9, 3.4, 5)], [(0, 1, 2, 3)], felt("#14403a", 0.7))
    mesh("floor", [(-9, -3, FLOOR), (9, -3, FLOOR), (9, 3.4, FLOOR), (-9, 3.4, FLOOR)], [(0, 1, 2, 3)], felt("#17463e", 0.8))
    for i, (x, w, h, y, c) in enumerate(((-1.1, 1.5, 0.95, 2.4, "#1f5a4c"), (0.5, 1.7, 0.75, 2.2, "#256757"), (1.6, 1.3, 1.05, 2.7, "#1b5246"))):
        fuzz(ball((x, y, FLOOR), (w, 0.6, h), felt(c, 1)), "#3b8571", 260, 0.06, 0.003, i + 1)
    for i, (x, z, s, c, rf) in enumerate(((-1.15, -0.72, 0.30, "#f4ead6", "#cf5a3d"), (-0.45, -0.98, 0.24, "#a5dccb", "#4a3fe0"), (0.25, -0.92, 0.28, "#efb04a", "#7a3b2a"), (0.95, -0.98, 0.24, "#f4ead6", "#2f7a6b"), (1.45, -0.72, 0.26, "#dba0a0", "#5c4470"))):
        y = 1.45
        slab(x - s, x + s, y, y + 0.4, z - s, z + s * 0.7, felt(c, 1.6), 0.04)
        cutout([(x - s * 1.25, z + s * 0.62), (x + s * 1.25, z + s * 0.62), (x, z + s * 1.7)], 0.5, felt(rf, 1.6), loc=(0, y + 0.2, 0), rot=(math.pi / 2, 0, 0), puff=0.03)
        lit = felt("#ffd27a", 2, f"lit{i}{(f // 6 + i) % 5 == 0}")
        lit.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = hexc("#ffb648")
        lit.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.35 if (f // 6 + i) % 5 == 0 else 1.0
        slab(x - s * 0.38, x + s * 0.38, y - 0.05, y, z - s * 0.45, z + s * 0.30, lit, 0.01)
    moon = ball((0.75, 2.9, 1.38), (0.42, 0.10, 0.42), felt("#f7e7bd", 1.4))
    fuzz(moon, "#fff6da", 900, 0.05, 0.002, 9)
    star = [(math.cos(math.pi / 2 + k * math.pi / 5) * (0.075 if k % 2 == 0 else 0.032), math.sin(math.pi / 2 + k * math.pi / 5) * (0.075 if k % 2 == 0 else 0.032)) for k in range(10)]
    for i, (x, z) in enumerate(((-1.5, 1.5), (-0.95, 0.85), (-0.45, 1.65), (0.05, 1.0), (1.45, 1.75), (1.55, 0.9), (-1.35, 0.3))):
        tw = 1 + 0.35 * math.sin(a * (1 + i % 2) + i * 1.7)
        dz = 0.03 * math.sin(a + i)
        s = cutout([(p * tw * 1.3, q * tw * 1.3) for p, q in star], 0.05, felt("#fbf3e6", 2), loc=(x, 2.2, z + dz), rot=(math.pi / 2, 0.3 * math.sin(a + i), 0), puff=0.010)
        strand([(x, 2.25, z + dz + 0.08), (x, 2.25, 2.0), (x, 2.25, 3.2)], 0.004, felt("#cfe5dc", 2))


def thread_between(f, a):
    """Yarn from her screen to the phone. Loops of it travel, one full step per loop."""
    violet = yarn("#6a5cff")
    violet.node_tree.nodes["twists"].inputs[1].default_value = 90
    pts = []
    for i in range(121):
        k = i / 120
        x = -1.88 + 4.72 * k
        sag = -0.36 * math.sin(math.pi * k)
        env = math.sin(math.pi * k) ** 0.6
        z = -0.30 + sag + env * 0.17 * math.sin(k * math.tau * 3 - a)
        y = -0.85 + env * 0.13 * math.cos(k * math.tau * 3 - a)
        # one curl in the middle that rolls home
        pts.append((x, y, z))
    strand(pts, 0.030, violet, smooth=False)
    # the needle leads at the phone's end of the thread
    q = f / N
    e = Vector(pts[int(10 + 95 * ease(q))])
    e2 = Vector(pts[int(10 + 95 * ease(q)) + 3])
    d = (e2 - e).normalized()
    rot = d.to_track_quat("Z", "Y")
    seg, rings = 16, [(-0.02, 0.015), (0.05, 0.030), (0.35, 0.030), (0.62, 0.003)]
    show = min(1, q * 8, (1 - q) * 8)
    if show > 0.05:
        v = [tuple(e + Vector((0, -0.05, 0.05)) + rot @ Vector((r * show * math.cos(j / seg * math.tau), r * show * math.sin(j / seg * math.tau), z * show))) for z, r in rings for j in range(seg)]
        mesh("needle", v, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(3) for j in range(seg)], shiny("#f2f5f7", 0.2, 1))


only = [int(x) for x in o["only"].split(",")] if o["only"] else range(N)
os.makedirs(o["out"], exist_ok=True)
for f in only:
    a = math.tau * f / N
    reset(1600, 622, o, transparent=False)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    night(f, a)
    ward(f, a)
    home(f, a)
    thread_between(f, a)
    camera((0, -15.5, 1.2), (0, 0, 0.18), lens=58)
    light((-5.5, -5, 5), (-3, 0, 0), 420, 2, "#fff0dc")
    light((3.0, -6, 5), (3, 0, 0), 330, 2.5, "#ffe6d0")
    light((0, -4, 5), (0, 2, 0.5), 160, 3, "#cfe6ff")
    render(os.path.join(o["out"], f"hero_{f:03d}.png"))
if o.get("save"):
    bpy.ops.wm.save_as_mainfile(filepath=o["save"])
