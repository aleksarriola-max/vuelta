"""The stitches line: a felt band whose three cuts open, or get sewn shut.

Every frame shows the same thing in all three parts, so the site can cut any
part from any frame and they still join.
Frames: 0-8 opens wide, 9-32 sewn from barely open, 33-58 sewn from wide open.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
H, NX, NY = 0.30, 90, 14
NARROW, WIDE = 0.042, 0.130
FRAMES = (
    [("open", i / 8) for i in range(9)]
    + [("first", i / 23) for i in range(24)]
    + [("again", i / 25) for i in range(26)]
)
CROSS = [0.25, 0.5, 0.75]
S = 0.074


def state(kind, t):
    """(width of the gap at u, how far the thread got, how orange the lining is)"""
    if kind == "open":
        k = ease(t)
        # a small bounce, like cloth let go
        k += 0.10 * math.sin(t * math.pi * 2) * (t > 0.5) * -1
        g = NARROW + (WIDE - NARROW) * k
        return (lambda u: g), None, ease(t * 1.6)
    g0 = NARROW if kind == "first" else WIDE
    prog = min(1, t / 0.94)
    return (lambda u: g0 * (1 - ease((prog * 1.25 - u * 0.95) / 0.30))), prog, (0 if kind == "first" else 1)


def profile(u):
    return max(0.0, math.sin(math.pi * min(1, max(0, (u - 0.06) / 0.88)))) ** 0.75


def band(gap):
    mint = felt("#a5dccb", 2.2)
    for side in (1, -1):
        v, f = [], []
        for i in range(NX * 3 + 1):
            x = i / NX
            u = x % 1.0
            g = gap(u) * profile(u)
            # the outer edge is cut with zigzag scissors and rounded at both ends
            end = min(x, 3 - x)
            r = 0.16
            top = H - (r - math.sqrt(max(0, r * r - (r - end) ** 2)) if end < r else 0)
            top -= 0.016 * abs(((x * 22) % 1) * 2 - 1)
            for j in range(NY + 1):
                k = (j / NY) ** 1.5
                y = g + (top - g) * k
                d = y - g
                z = 0.030 * math.exp(-((d / 0.055) ** 2)) * (0.35 + g / WIDE) + 0.018 * (1 - k * k)
                if g < 0.004:
                    z -= 0.022 * math.exp(-((d / 0.014) ** 2)) * profile(u)
                v.append((x, side * y, z))
        for i in range(NX * 3):
            for j in range(NY):
                a = i * (NY + 1) + j
                q = (a, a + NY + 1, a + NY + 2, a + 1)
                f.append(q if side > 0 else q[::-1])
        ob = mesh("band", v, f, mint)
        m = ob.modifiers.new("thick", "SOLIDIFY")
        m.thickness, m.offset = 0.045, -1
        b = ob.modifiers.new("soft", "BEVEL")
        b.width, b.segments, b.limit_method = 0.010, 3, "ANGLE"
        fuzz(ob, "#c9ede1", 40000 if "close" in o else 9000, 0.017, 0.00035 if "close" in o else 0.0008, seed=3 + side)


def lining(orange):
    a, b = hexc("#0e2b26"), hexc("#ee6a3c")
    m = felt("#ee6a3c", 2.2, f"lining {orange:.2f}")
    m.node_tree.nodes["base"].outputs[0].default_value = tuple(a[i] + (b[i] - a[i]) * orange for i in range(4))
    for c in range(3):
        cutout([(c + 0.5 + 0.47 * math.cos(q / 40 * math.tau), 0.2 * math.sin(q / 40 * math.tau)) for q in range(40)], 0.03, m, loc=(0, 0, -0.075), puff=0.006)


def route(gap):
    """Where the thread goes, over and under, for one part."""
    pts = []

    def over(a, b):
        for i in range(9):
            k = i / 8
            pts.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.010 + 0.052 * math.sin(math.pi * k) ** 0.6))

    def under(a, b):
        for i in range(1, 6):
            k = i / 6
            pts.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -0.10 * math.sin(math.pi * k) ** 0.5))

    pts += [(0.10, -0.06, -0.16), (0.16, -0.10, -0.10)]
    last = None
    for c in CROSS:
        y = gap(c) * profile(c) + 0.112
        A, B, C, D = (c - S, -y), (c + S, y), (c + S, -y), (c - S, y)
        if last:
            under(last, A)
        over(A, B)
        under(B, C)
        over(C, D)
        last = D
    pts += [(0.74, 0.1, -0.12), (0.85, 0.02, -0.2), (0.95, 0.0, -0.3), (1.2, 0, -0.4)]
    return pts


def at(pts, s):
    x = s * (len(pts) - 1)
    i = min(len(pts) - 2, int(x))
    k = x - i
    return Vector(pts[i]).lerp(Vector(pts[i + 1]), k)


def thread(pts, prog, color):
    n = len(pts) - 4
    s = prog * (n + 1) / (len(pts) - 1)
    steps = max(4, int(s * 260))
    path = [at(pts, s * i / steps) for i in range(steps + 1)]
    mat = yarn(color)
    mat.node_tree.nodes["twists"].inputs[1].default_value = 70 * s
    steel = shiny("#f2f5f7", 0.22, 1)
    for c in range(3):
        strand([(p.x + c, p.y, p.z) for p in path], 0.021, mat, smooth=False)
        if prog >= 0.995:
            continue
        a = at(pts, s)
        b = at(pts, min(1, s + 0.035))
        d = (b - a).normalized()
        L = 0.24
        verts, seg = [], 14
        rings = [(0, 0.010), (0.04, 0.0145), (0.12, 0.0145), (0.2, 0.009), (L, 0.001)]
        rot = d.to_track_quat("Z", "Y")
        for z, r in rings:
            for j in range(seg):
                verts.append(tuple(a + Vector((c, 0, 0)) + rot @ Vector((r * math.cos(j / seg * math.tau), r * math.sin(j / seg * math.tau), z))))
        faces = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(rings) - 1) for j in range(seg)]
        mesh("needle", verts, faces, steel)


only = [int(x) for x in o["only"].split(",")] if o["only"] else range(len(FRAMES))
os.makedirs(o["out"], exist_ok=True)
for i in only:
    kind, t = FRAMES[i]
    close = "close" in o  # one part, full screen, for the video
    s = reset(1920, 1080, o, not close) if close else reset(1200, 260, o)
    gap, prog, orange = state(kind, t)
    band(gap)
    lining(orange)
    if prog is not None:
        thread(route(gap), prog, "#4a3fe0" if kind == "first" else "#f0b43c")
    if close:
        s.world.node_tree.nodes["Background"].inputs[0].default_value = hexc("#17463e")
        mesh("table", [(-4, -4, -0.16), (6, -4, -0.16), (6, 4, -0.16), (-4, 4, -0.16)], [(0, 1, 2, 3)], felt("#17463e", 1.2))
        camera((0.5, -2.1, 5), (0.5, 0.0, 0), ortho=1.13)
    else:
        camera((1.5, -2.1, 5), (1.5, 0.0, 0), ortho=3.06)
    light((0.2, 1.8, 2.6), (1.5, 0, 0), 78, 1.0, "#fff3e2")
    light((3.4, -2.2, 2.2), (1.5, 0, 0), 22, 2.5, "#dff2ff")
    render(os.path.join(o["out"], f"suture_{i:03d}.png"))
if o.get("save"):
    bpy.ops.wm.save_as_mainfile(filepath=o["save"])
