"""One patient's house on the board, with a window for each part of the care.

Every frame has its three windows in the same state; the page shows a third of
each. So any mix of the three needs only these seven frames.

  0 dark, not asked yet     1, 2 a small light, Alma is explaining it again
  3 lit, understood         4 lit, with a plant on the sill: it took a second explanation
  5, 6 red, with a mark: someone has to call

blender -b -P blender/windows.py -- --out frames/windows"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
W, H = 6.0, 2.0
FRONT = (math.pi / 2, 0, 0)
GLASS = [("#10231f", None, 0), ("#5a4320", "#ff9a2e", 0.10), ("#7d5a26", "#ff9a2e", 0.22), ("#ffd479", "#ff9a2e", 0.62), ("#ffd479", "#ff9a2e", 0.62), ("#e2452a", "#ff2a10", 0.45), ("#a8341f", "#ff2a10", 0.12)]


def window(x, state, wood):
    color, light_, strength = GLASS[state]
    glass = felt(color, 2, f"glass-{state}")
    if light_:
        p = glass.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = hexc(light_)
        p.inputs["Emission Strength"].default_value = strength
    slab(x - 0.62, x + 0.62, -0.34, -0.22, -0.80, 0.24, wood, 0.05)
    slab(x - 0.53, x + 0.53, -0.38, -0.30, -0.71, 0.15, glass, 0.02)
    if state < 5:  # the bars, and the sill
        slab(x - 0.035, x + 0.035, -0.445, -0.36, -0.72, 0.16, wood, 0.01)
        slab(x - 0.54, x + 0.54, -0.43, -0.37, -0.255, -0.185, wood, 0.01)
    slab(x - 0.70, x + 0.70, -0.56, -0.25, -0.88, -0.78, wood, 0.03)
    if state == 4:
        pot, leaf = felt("#c8543a", 2), felt("#2f8f63", 2)
        slab(x - 0.15, x + 0.15, -0.66, -0.44, -0.80, -0.56, pot, 0.05)
        slab(x - 0.18, x + 0.18, -0.68, -0.42, -0.60, -0.52, pot, 0.03)
        for a in (-0.9, -0.45, 0.0, 0.45, 0.9):
            strand([(x, -0.56, -0.54), (x + 0.16 * math.sin(a), -0.58, -0.36), (x + 0.38 * math.sin(a), -0.60, -0.26 + 0.20 * math.cos(a))], 0.05, leaf)
        for a, c in ((-0.45, "#ffffff"), (0.0, "#f7a9c4"), (0.45, "#ffffff")):
            ball((x + 0.36 * math.sin(a), -0.64, -0.24 + 0.20 * math.cos(a)), 0.085, felt(c, 2), seg=20)
    if state >= 5:
        white = felt("#fff6e6", 2)
        slab(x - 0.075, x + 0.075, -0.50, -0.38, -0.36, 0.09, white, 0.05)
        ball((x, -0.44, -0.54), 0.095, white, seg=24)


os.makedirs(o["out"], exist_ok=True)
for state in [int(x) for x in o["only"].split(",")] if o["only"] else range(len(GLASS)):
    reset(int(W * 180), int(H * 180), o)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    wall, wood, tiles = felt("#8fcbb4", 1.2), felt("#fbf3e6", 1.6), felt("#cf5a3d", 1.3)
    body = cutout([(-2.72, -0.97), (2.72, -0.97), (2.72, 0.45), (-2.72, 0.45)], 0.36, wall, rot=FRONT, puff=0.09)
    fuzz(body, "#a5dccb", 260, 0.04, 0.002, 2)
    top = cutout([(-2.95, 0.33), (2.95, 0.33), (2.50, 0.90), (-2.50, 0.90)], 0.46, tiles, loc=(0, -0.08, 0), rot=FRONT, puff=0.10)
    fuzz(top, "#ee9474", 260, 0.04, 0.002, 5)
    thread = yarn("#4a3fe0")
    thread.node_tree.nodes["twists"].inputs[1].default_value = 3
    dashes((-2.7, -0.36, 0.45), (2.7, -0.36, 0.45), 22, thread, 0.022)
    for i in (-1, 0, 1):
        window(i * 1.80, state, wood)
    camera((0, -12, 0.0), (0, 0, 0.0), ortho=W)
    light((-3, -6, 5), (0, 0, 0), 330, 3.0, "#fff1dc")
    light((4, -5, 2), (0, 0, 0), 110, 2.5, "#cfe0ff")
    render(os.path.join(o["out"], f"windows_{state}.png"))
