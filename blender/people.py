"""The four people on the thread: patient, family, nurse and doctor. Same pattern as the doll, dressed."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from shapely.geometry import LineString, Point, Polygon, box
from shapely.affinity import scale as stretch
from shapely.ops import unary_union

o = args()
who = o.get("who", "patient")
W, H = 5.4, 7.4
FRONT = (math.pi / 2, 0, 0)
LOOK = {
    "patient": dict(skin="#e2ab7c", edge="#b97a4c", cheek="#d98668", hair="#e4e0d8", top="#e9a93a", legs="#5b67b8", shoe="#f0e7d3"),
    "family": dict(skin="#b97a50", edge="#8a5230", cheek="#b8604a", hair="#2c1a14", top="#c8543a", legs="#31506e", shoe="#f0e7d3"),
    "nurse": dict(skin="#efbd92", edge="#c98a5c", cheek="#e79378", hair="#6b3820", top="#2f9a84", legs="#2f9a84", shoe="#fbfdfc"),
    "doctor": dict(skin="#8b5636", edge="#613820", cheek="#984b38", hair="#1d1412", top="#f7f5ee", legs="#39465f", shoe="#3a2a22"),
}[who]


def limb(*pts, r):
    return LineString(pts).buffer(r)


def body():
    parts = [stretch(Point(0, 2.25).buffer(1), 1.06, 0.98), limb((0, 1.3), (0, 0.6), r=0.62), limb((0, 0.75), (0, -0.55), r=0.92)]
    for s in (-1, 1):
        parts += [limb((0.55 * s, 0.95), (1.86 * s, -0.45), r=0.36), Point(1.90 * s, -0.50).buffer(0.42)]
        parts += [limb((0.46 * s, -0.8), (0.62 * s, -2.75), r=0.46), limb((0.64 * s, -2.8), (0.90 * s, -2.88), r=0.44)]
    return unary_union(parts).buffer(0.16).buffer(-0.32).buffer(0.16)


def along(poly, step):
    ring = poly.exterior
    n = max(8, int(ring.length / step))
    return [ring.interpolate(i * ring.length / n) for i in range(n)]


def piece(poly, mat, depth, y, puff):
    poly = poly.buffer(-0.05).buffer(0.05)
    polys = poly.geoms if hasattr(poly, "geoms") else [poly]
    return [cutout([(p.x, p.y) for p in along(q, 0.03)], depth, mat, rot=FRONT, loc=(0, y, 0), puff=puff) for q in polys if q.area > 0.02]


def stitched(poly, thread, y, step=0.2, inset=0.09):
    polys = poly.geoms if hasattr(poly, "geoms") else [poly]
    for q in polys:
        ring = q.buffer(-inset)
        if ring.is_empty or hasattr(ring, "geoms"):
            continue
        n = int(ring.exterior.length / step)
        for i in range(n):
            a, b = (ring.exterior.interpolate((i + f) * ring.exterior.length / n) for f in (0.18, 0.72))
            strand([(a.x, y, a.y), ((a.x + b.x) / 2, y - 0.02, (a.y + b.y) / 2), (b.x, y, b.y)], 0.016, thread)


reset(int(W * 200), int(H * 200), o)
bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
shape = body()
piece(shape.buffer(0.07), felt(LOOK["edge"], 1.2), 0.16, 0.10, 0.05)
skin = piece(shape, felt(LOOK["skin"], 1.1), 0.30, -0.08, 0.13)
fuzz(skin[0], LOOK["skin"], 900, 0.04, 0.0015)

# clothes: the same pattern, cut a little bigger
arms = unary_union([limb((0.55 * s, 0.95), (1.62 * s, -0.20), r=0.42) for s in (-1, 1)])
torso = shape.buffer(0.05).intersection(box(-1.25, -1.05, 1.25, 1.22)).difference(unary_union([Point(1.9 * s, -0.5).buffer(0.5) for s in (-1, 1)]))
neck = Point(0, 1.50).buffer(0.52)
top = unary_union([torso, arms]).difference(neck).buffer(0.06).buffer(-0.12).buffer(0.06)
legs = shape.buffer(0.05).intersection(box(-1.5, -2.62, 1.5, -0.75))
shoes = shape.buffer(0.06).intersection(box(-1.8, -3.6, 1.8, -2.66))
light_thread, dark_thread = yarn("#fbf4df"), yarn("#4a3fe0")
for t in (light_thread, dark_thread):
    t.node_tree.nodes["twists"].inputs[1].default_value = 3
piece(legs, felt(LOOK["legs"], 1.3), 0.26, -0.12, 0.13)
piece(shoes, felt(LOOK["shoe"], 1.3), 0.28, -0.13, 0.14)
cloth = piece(top, felt(LOOK["top"], 1.2), 0.24, -0.17, 0.13)
fuzz(cloth[0], LOOK["top"], 700, 0.045, 0.0015, seed=4)
dashes((0, -0.27, -1.45), (0, -0.27, -2.55), 6, light_thread, 0.016)  # the seam between the legs
stitched(top, dark_thread if who in ("doctor", "patient") else light_thread, -0.345)

dark = felt("#2b1a14", 2)
for s in (-1, 1):
    ball((0.36 * s, -0.30, 2.22), (0.105, 0.05, 0.115), shiny("#23130e", 0.25), seg=32)
    ball((0.36 * s + 0.035, -0.345, 2.265), 0.026, shiny("#ffffff", 0.3), seg=16)
    ball((0.60 * s, -0.215, 1.92), (0.17, 0.03, 0.12), felt(LOOK["cheek"], 2), seg=32)
strand([(-0.20, -0.26, 1.92), (0, -0.28, 1.81), (0.20, -0.26, 1.92)], 0.026, dark)

hair = yarn(LOOK["hair"])
hair.node_tree.nodes["twists"].inputs[1].default_value = 6
R = 0.085


def cap(low):
    """Felt under the hair, so no skin shows between the strands."""
    crown = shape.buffer(0.09).intersection(box(-1.6, low, 1.6, 3.6)).difference(stretch(Point(0, 1.95).buffer(1), 0.93, 0.86))
    piece(crown, felt(LOOK["hair"], 1.8), 0.30, -0.12, 0.13)


def fringe(n, drop, spread=1.0, lift=0.0):
    """Strands from the crown down to the forehead."""
    for i in range(n):
        a = (i - (n - 1) / 2) / ((n - 1) / 2)
        strand([(a * 0.55, 0.05, 3.20 - 0.16 * a * a), (a * 0.86 * spread, -0.24, 3.02 - 0.34 * a * a + lift), (a * 1.02 * spread, -0.30, 2.62 - drop * a * a + lift)], R, hair)


if who == "nurse":
    cap(2.35)
    fringe(17, 0.45)
    for i in range(9):  # a bun
        a = i / 9 * math.tau
        strand([(0.30 * math.cos(a), -0.02, 3.42 + 0.22 * math.sin(a)), (0.34 * math.cos(a + 0.9), -0.24, 3.42 + 0.26 * math.sin(a + 0.9)), (0.12 * math.cos(a + 1.9), -0.30, 3.42 + 0.1 * math.sin(a + 1.9))], 0.095, hair)
    strand([(-0.62, -0.20, 3.22), (0, -0.40, 3.42), (0.62, -0.20, 3.62)], 0.03, shiny("#e8e6df", 0.25, 0.9))
    strand([(0.62, -0.20, 3.62), (0.86, -0.22, 3.48), (0.80, -0.22, 3.22), (0.94, -0.22, 3.02)], 0.028, dark_thread)
elif who == "family":
    cap(2.1)
    fringe(17, 0.5)
    for s in (-1, 1):  # long hair behind the shoulders
        for i in range(6):
            x = (0.72 + i * 0.075) * s
            strand([(x * 0.85, 0.10, 2.95 - i * 0.07), (x * 1.18, 0.02, 2.1), (x * 1.12, -0.02 - 0.03 * (i % 2), 1.18 + 0.05 * (i % 3))], R, hair)
elif who == "patient":
    for i in range(26):  # short grey curls
        a = math.pi * (0.03 + 0.94 * i / 25)
        r = 0.98 + 0.07 * (i % 2)
        ball((r * 1.04 * math.cos(a), -0.12 - 0.09 * (i % 3), 2.32 + r * 0.92 * math.sin(a)), 0.17 + 0.025 * (i % 3), felt(LOOK["hair"], 1.6), seg=20)
    for s in (-1, 1):  # glasses
        ring = [(0.36 * s + 0.24 * math.cos(k / 14 * math.tau), -0.37, 2.22 + 0.22 * math.sin(k / 14 * math.tau)) for k in range(15)]
        strand(ring, 0.024, shiny("#4a3fe0", 0.3))
    strand([(-0.12, -0.37, 2.26), (0, -0.39, 2.29), (0.12, -0.37, 2.26)], 0.022, shiny("#4a3fe0", 0.3))
    for z in (0.62, 0.18, -0.26):  # cardigan buttons
        ball((0, -0.36, z), (0.075, 0.03, 0.075), shiny("#4a3fe0", 0.35), seg=20)
    c, d = Vector((1.50, 0, -0.10)), Vector((0.70, 0, 0.71)).normalized()  # the hospital bracelet
    strand([tuple(c - d * 0.44 + Vector((0, 0.02, 0))), tuple(c - d * 0.30 + Vector((0, -0.38, 0))), tuple(c + d * 0.30 + Vector((0, -0.38, 0))), tuple(c + d * 0.44 + Vector((0, 0.02, 0)))], 0.066, felt("#fbfdfc", 2))
else:
    cap(2.45)
    for i in range(30):  # close-cropped
        a = math.pi * (0.02 + 0.96 * i / 29)
        ball((1.03 * math.cos(a), -0.05 - 0.10 * (i % 3), 2.36 + 0.90 * math.sin(a)), 0.125, felt(LOOK["hair"], 2), seg=16)
    # the coat opens over a blue shirt
    piece(Polygon([(-0.30, 1.10), (0.30, 1.10), (0.05, -0.55), (-0.05, -0.55)]), felt("#5b8fd1", 1.6), 0.10, -0.33, 0.04)
    for s in (-1, 1):
        piece(Polygon([(0.50 * s, 1.14), (0.24 * s, 1.16), (0.06 * s, 0.10), (0.42 * s, 0.52)]), felt("#fffdf6", 1.4), 0.08, -0.38, 0.04)

if who in ("nurse", "doctor"):  # stethoscope
    tube = shiny("#e08a2e" if who == "nurse" else "#b3330f", 0.4)
    strand([(-0.46, -0.22, 1.24), (-0.44, -0.47, 0.66), (-0.12, -0.50, 0.26), (0.24, -0.50, 0.40), (0.42, -0.47, 0.80), (0.46, -0.22, 1.24)], 0.045, tube)
    strand([(-0.12, -0.50, 0.26), (-0.06, -0.50, 0.05), (0.02, -0.50, -0.12)], 0.040, tube)
    ball((0.03, -0.50, -0.20), (0.13, 0.05, 0.13), shiny("#d8dcdc", 0.2, 0.9), seg=24)
if who == "family":
    heart = Polygon([(16 * math.sin(k / 40 * math.tau) ** 3 / 50, (13 * math.cos(k / 40 * math.tau) - 5 * math.cos(2 * k / 40 * math.tau) - 2 * math.cos(3 * k / 40 * math.tau) - math.cos(4 * k / 40 * math.tau)) / 50 + 0.35) for k in range(40)])
    piece(heart.buffer(0), felt("#f0bd4b", 1.8), 0.08, -0.34, 0.05)

camera((0, -14, 0.12), (0, 0, 0.12), ortho=H)
light((-4, -7, 6), (0, 0, 0.5), 420, 3, "#fff1dc")
light((5, -5, 1), (0, 0, 0), 120, 3, "#cfe4ff")
light((0, 3, 5), (0, 0, 1), 200, 2, "#ffe0b0")
os.makedirs(o["out"], exist_ok=True)
render(os.path.join(o["out"], f"{who}.png"))
