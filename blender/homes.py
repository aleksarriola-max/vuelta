"""One small felt home, dark and lit in three colours, for the hundred homes.
blender -b -P blender/homes.py -- --out frames/homes"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
W, H = 2.7, 2.9
FRONT = (math.pi / 2, 0, 0)
LOOKS = {
    "dark": ("#244c45", "#33655b", False),
    "rust": ("#cf6a45", "#f0e6cd", True),
    "violet": ("#6a63d6", "#f0e6cd", True),
    "green": ("#3c9c82", "#f0e6cd", True),
}
os.makedirs(o["out"], exist_ok=True)
for name, (wall, roof, lit) in LOOKS.items():
    reset(int(W * 200), int(H * 200), o)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.40 if lit else 0.30
    thread = yarn("#5a4ff0" if lit else "#6fa497")
    thread.node_tree.nodes["twists"].inputs[1].default_value = 3
    body = cutout([(-0.86, -1.1), (0.86, -1.1), (0.86, 0.38), (-0.86, 0.38)], 0.34, felt(wall, 1.5), rot=FRONT, puff=0.09)
    fuzz(body, wall, 260, 0.045, 0.0022, seed=2)
    slab(0.40, 0.68, -0.05, 0.12, 0.70, 1.28, felt(wall, 1.5), 0.04)
    top = cutout([(-1.22, 0.22), (1.22, 0.22), (0.10, 1.22), (-0.10, 1.22)], 0.40, felt(roof, 1.5), loc=(0, -0.10, 0), rot=FRONT, puff=0.10)
    fuzz(top, roof, 260, 0.045, 0.0022, seed=5)
    dashes((-0.98, -0.36, 0.34), (0.98, -0.36, 0.34), 8, thread, 0.022)
    # the window, and the light behind it
    glass = felt("#ffd479" if lit else "#10231f", 2, f"glass-{name}")
    if lit:
        p = glass.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = hexc("#ff9a2e")
        p.inputs["Emission Strength"].default_value = 0.62
    slab(-0.42, 0.42, -0.30, -0.20, -0.72, 0.04, glass, 0.03)
    slab(-0.03, 0.03, -0.35, -0.29, -0.74, 0.06, felt(roof, 1.6), 0.01)
    slab(-0.44, 0.44, -0.35, -0.29, -0.37, -0.31, felt(roof, 1.6), 0.01)
    slab(-0.05, 0.05, -0.37, -0.30, -0.39, -0.29, felt(roof, 1.6), 0.01)
    camera((0, -12, 0.08), (0, 0, 0.08), ortho=max(W, H))
    light((-3, -5, 5), (0, 0, 0), 230 if lit else 130, 2.0, "#fff1dc" if lit else "#cfe6ff")
    light((4, -4, 2), (0, 0, 0), 90, 2.5, "#cfe0ff")
    render(os.path.join(o["out"], f"{name}.png"))
