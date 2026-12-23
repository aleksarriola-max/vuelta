"""The doll on the care page. Visitors touch the place that hurts."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from shapely.geometry import LineString, Point
from shapely.affinity import scale as stretch
from shapely.ops import unary_union

o = args()
W, H = 5.4, 7.2  # what the camera sees


def limb(*pts, r):
    return LineString(pts).buffer(r)


def body():
    parts = [stretch(Point(0, 2.25).buffer(1), 1.06, 0.98), limb((0, 1.3), (0, 0.6), r=0.62), limb((0, 0.75), (0, -0.55), r=0.92)]
    for s in (-1, 1):
        parts += [limb((0.55 * s, 0.95), (1.98 * s, -0.25), r=0.36), Point(2.02 * s, -0.30).buffer(0.44)]
        parts += [limb((0.46 * s, -0.8), (0.72 * s, -2.75), r=0.46), limb((0.74 * s, -2.8), (1.02 * s, -2.88), r=0.44)]
    return unary_union(parts).buffer(0.16).buffer(-0.32).buffer(0.16)


def along(poly, step):
    ring = poly.exterior
    n = int(ring.length / step)
    return [ring.interpolate(i * ring.length / n) for i in range(n)]


reset(int(W * 200), int(H * 200), o)
bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
shape = body()
FRONT = (math.pi / 2, 0, 0)
wool, back = "#f3cd94", "#cf8a4e"
under = cutout([(p.x, p.y) for p in along(shape.buffer(0.07), 0.03)], 0.16, felt(back, 1.2), rot=FRONT, loc=(0, 0.10, 0), puff=0.05)
top = cutout([(p.x, p.y) for p in along(shape, 0.03)], 0.30, felt(wool, 1.1), rot=FRONT, loc=(0, -0.08, 0), puff=0.13)
fuzz(top, "#fbe2b4", 1500, 0.045, 0.0016)
fuzz(under, "#dca873", 700, 0.05, 0.0016, seed=3)

thread = yarn("#4a3fe0")
thread.node_tree.nodes["twists"].inputs[1].default_value = 4
inner = shape.buffer(-0.13)
for p in along(shape, 0.235):  # blanket stitch
    q = inner.exterior.interpolate(inner.exterior.project(p))
    strand([(p.x, -0.10, p.y), ((p.x + q.x) / 2, -0.25, (p.y + q.y) / 2), (q.x, -0.235, q.y)], 0.022, thread)

# face
dark = felt("#2b1a14", 2)
for s in (-1, 1):
    ball((0.36 * s, -0.30, 2.28), (0.105, 0.05, 0.115), shiny("#23130e", 0.25), seg=32)
    ball((0.36 * s + 0.035, -0.345, 2.325), 0.026, shiny("#ffffff", 0.3), seg=16)
    ball((0.60 * s, -0.215, 1.98), (0.17, 0.03, 0.12), felt("#ea9a7c", 2), seg=32)
strand([(-0.20, -0.26, 1.98), (0, -0.28, 1.87), (0.20, -0.26, 1.98)], 0.026, dark)
# a tuft of yarn hair
hair = yarn("#7a3f22")
hair.node_tree.nodes["twists"].inputs[1].default_value = 5
for i in range(11):
    a = (i - 5) / 5
    strand([(a * 0.62, 0.0, 3.16 - 0.20 * a * a), (a * 0.70, -0.26, 3.10 - 0.24 * a * a), (a * 0.66 + 0.05, -0.33, 2.86 - 0.18 * a * a + 0.05 * (i % 2))], 0.075, hair)
# seam down the middle, and a hospital bracelet
dashes((0, -0.235, 1.02), (0, -0.235, -1.25), 11, yarn("#c98f5a"), 0.018)
c, s = Vector((1.62, 0, 0.06)), Vector((0.64, 0, 0.77)).normalized()
strand([tuple(c - s * 0.40 + Vector((0, 0.05, 0))), tuple(c - s * 0.30 + Vector((0, -0.29, 0))), tuple(c + s * 0.30 + Vector((0, -0.29, 0))), tuple(c + s * 0.40 + Vector((0, 0.05, 0)))], 0.062, felt("#fbfdfc", 2))

camera((0, -14, 0.0), (0, 0, 0.0), ortho=H)
light((-4, -7, 6), (0, 0, 0.5), 420, 3, "#fff1dc")
light((5, -5, 1), (0, 0, 0), 120, 3, "#cfe4ff")
light((0, 3, 5), (0, 0, 1), 200, 2, "#ffe0b0")
os.makedirs(o["out"], exist_ok=True)
render(os.path.join(o["out"], "doll.png"))
