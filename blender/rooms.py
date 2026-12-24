"""Two walls for the demo page: the ward, where the nurse's board hangs, and the patient's home."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
W, H = 10.0, 7.0  # what the camera sees


def frame(x, z, w, h, color, inner):
    slab(x - w / 2, x + w / 2, -0.10, 0.0, z - h / 2, z + h / 2, felt(color, 1.4), 0.04)
    slab(x - w / 2 + 0.09, x + w / 2 - 0.09, -0.13, -0.08, z - h / 2 + 0.09, z + h / 2 - 0.09, felt(inner, 1.6), 0.01)


def pendant(x, z, color):
    strand([(x, -0.5, 4), (x, -0.5, z + 0.9), (x, -0.5, z + 0.42)], 0.012, felt("#0d2622", 1.4))
    v, n = [], 48
    for dz, r in ((0.0, 0.52), (0.10, 0.50), (0.26, 0.34), (0.42, 0.07)):
        v += [(x + r * math.cos(q / n * math.tau), -0.5 + r * math.sin(q / n * math.tau), z + dz) for q in range(n)]
    mesh("shade", v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)], felt(color, 1.4))
    bulb = felt("#ffe2a8", 2, "bulb")
    p = bulb.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = hexc("#ffcf80")
    p.inputs["Emission Strength"].default_value = 3
    ball((x, -0.5, z + 0.02), 0.13, bulb, seg=24)


def wall(color, seam, low, trim):
    mesh("wall", [(-7, 0, -5), (7, 0, -5), (7, 0, 5), (-7, 0, 5)], [(0, 1, 2, 3)], felt(color, 0.8))
    y = yarn(seam)
    y.node_tree.nodes["twists"].inputs[1].default_value = 4
    for x in range(-4, 5):
        dashes((x * 1.25, -0.02, -2.25), (x * 1.25, -0.02, 4.2), 26, y, 0.013)
    slab(-7, 7, -0.12, 0, -5, -2.45, felt(low, 1), 0.05)
    slab(-7, 7, -0.20, 0, -2.5, -2.32, felt(trim, 1.2), 0.05)
    dashes((-6.4, -0.14, -2.75), (6.4, -0.14, -2.75), 46, y, 0.013)


def ward():
    wall("#1c5a4d", "#5fae98", "#174a40", "#2f7a6b")
    pendant(-2.6, 2.75, "#efb04a")
    pendant(2.4, 2.75, "#efb04a")
    frame(-4.35, 1.2, 0.95, 1.2, "#8fcbb8", "#fbf3e6")
    # her patient's window, with the light on
    glass = felt("#ffd479", 2, "picture")
    p = glass.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = hexc("#ff9a2e")
    p.inputs["Emission Strength"].default_value = 0.4
    slab(-4.65, -4.05, -0.17, -0.12, 0.84, 1.56, glass, 0.02)
    slab(-4.38, -4.32, -0.21, -0.16, 0.84, 1.56, felt("#fbf3e6", 1.6), 0.01)
    slab(-4.65, -4.05, -0.21, -0.165, 1.17, 1.23, felt("#fbf3e6", 1.6), 0.01)


def home():
    wall("#54406a", "#9d83b8", "#453358", "#7a5c8c")
    pendant(1.2, 2.75, "#ee6a3c")
    frame(4.35, 1.3, 0.95, 1.15, "#efb04a", "#dff0e9")
    heart = [(0.0150 * 16 * math.sin(a) ** 3, 0.0150 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in (q / 60 * math.tau for q in range(60))]
    cutout(heart, 0.08, felt("#cf5a3d", 2), loc=(4.35, -0.17, 1.30), rot=(math.pi / 2, 0, 0), puff=0.02)


os.makedirs(o["out"], exist_ok=True)
for name, make in (("ward", ward), ("home", home)):
    if o["only"] and name not in o["only"]:
        continue
    reset(1400, 980, o, transparent=False)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.24
    make()
    camera((0, -14, 0), (0, 0, 0), ortho=W)
    light((-4, -7, 6), (0, 0, 0.5), 260, 4, "#e6f1ff")
    for x in (-2.6, 2.4) if name == "ward" else (1.2,):
        light((x, -1.5, 2.9), (x, 0, 0.2), 120 if name == "ward" else 200, 0.6, "#ffd59a")
    render(os.path.join(o["out"], f"room_{name}.png"))
