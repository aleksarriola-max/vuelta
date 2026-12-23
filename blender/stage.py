"""The first screen: the patient's street at night, with a moon big enough to stand in front of.
Rendered twice, before and after the windows light up. `--who alma` adds her, for the cover."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
FLOOR = -1.75
MOON = (1.95, 3.2, 0.95)


def house(x, z, s, wall, roof, y, on, i):
    slab(x - s, x + s, y, y + 0.4, z - s, z + s * 0.7, felt(wall, 1.6), 0.04)
    cutout([(x - s * 1.25, z + s * 0.62), (x + s * 1.25, z + s * 0.62), (x, z + s * 1.7)], 0.5, felt(roof, 1.6), loc=(0, y + 0.2, 0), rot=(math.pi / 2, 0, 0), puff=0.03)
    slab(x + s * 0.45, x + s * 0.7, y + 0.1, y + 0.3, z + s * 0.9, z + s * 1.6, felt(roof, 1.6), 0.02)
    m = felt("#ffd27a" if on else "#22343c", 2, f"lit{i}{on}")
    if on:
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = hexc("#ffb648")
        p.inputs["Emission Strength"].default_value = 1.1
        d = bpy.data.lights.new("w", "POINT")
        d.energy, d.shadow_soft_size, d.color = 9 * s, 0.1, hexc("#ffbf6a")[:3]
        ob = bpy.data.objects.new("w", d)
        ob.location = (x, y - 0.45, z - s * 0.3)
        bpy.context.collection.objects.link(ob)
    slab(x - s * 0.38, x + s * 0.38, y - 0.05, y, z - s * 0.45, z + s * 0.30, m, 0.01)
    slab(x - 0.012, x + 0.012, y - 0.07, y - 0.04, z - s * 0.45, z + s * 0.30, felt(wall, 1.6), 0.004)


def street(lit):
    mesh("sky", [(-12, 4.2, -5), (12, 4.2, -5), (12, 4.2, 7), (-12, 4.2, 7)], [(0, 1, 2, 3)], felt("#123a36", 0.7))
    pale = yarn("#2c6a5e")
    pale.node_tree.nodes["twists"].inputs[1].default_value = 4
    for r in range(4):  # quilting on the sky
        dashes((-7, 4.12, 0.1 + r * 0.95), (7, 4.12, 0.35 + r * 0.95), 46, pale, 0.010)
    moon = ball(MOON, (1.85, 0.16, 1.85), felt("#f7e3ae", 0.9))
    fuzz(moon, "#fff4d0", 700, 0.06, 0.0022, 9)
    for x, z, s in ((-0.95, 0.75, 0.25), (1.05, 0.65, 0.17), (-1.15, -0.55, 0.15), (1.15, -0.45, 0.22), (-0.35, 1.35, 0.12)):
        ball((MOON[0] + x, MOON[1] - 0.14, MOON[2] + z), (s, 0.03, s), felt("#ecd292", 1.6), seg=32)
    hills = ((-4.6, 2.6, 1.25, 3.2, "#1b5046"), (-1.6, 2.5, 0.95, 2.9, "#1f5a4c"), (1.6, 3.0, 0.75, 2.8, "#1b5246"), (4.9, 2.7, 1.2, 3.1, "#1f5a4c"), (-3.0, 3.2, 0.62, 1.9, "#256757"), (3.4, 3.4, 0.60, 1.8, "#256757"))
    for i, (x, w, h, y, c) in enumerate(hills):
        fuzz(ball((x, y, FLOOR), (w, 0.7, h), felt(c, 1)), "#3b8571", 200, 0.07, 0.003, i + 1)
    mesh("floor", [(-12, -4, FLOOR), (12, -4, FLOOR), (12, 4.2, FLOOR), (-12, 4.2, FLOOR)], [(0, 1, 2, 3)], felt("#17463e", 0.8))
    rows = (
        (-4.75, -0.62, 0.30, "#dba0a0", "#5c4470", 2.2), (-3.95, -0.92, 0.34, "#f4ead6", "#cf5a3d", 1.6), (-3.05, -0.98, 0.27, "#a5dccb", "#4a3fe0", 1.5),
        (-2.25, -0.90, 0.33, "#efb04a", "#7a3b2a", 1.6), (-1.35, -1.02, 0.26, "#f4ead6", "#2f7a6b", 1.5), (3.75, -0.96, 0.31, "#a5dccb", "#cf5a3d", 1.5),
        (4.50, -0.88, 0.32, "#efb04a", "#4a3fe0", 1.6), (5.20, -0.62, 0.27, "#f4ead6", "#5c4470", 2.1),
    )
    for i, (x, z, s, w, r, y) in enumerate(rows):
        house(x, z, s, w, r, y, lit or i == 3, i)
    star = [(math.cos(math.pi / 2 + k * math.pi / 5) * (0.095 if k % 2 == 0 else 0.040), math.sin(math.pi / 2 + k * math.pi / 5) * (0.095 if k % 2 == 0 else 0.040)) for k in range(10)]
    for i, (x, z) in enumerate(((-4.9, 1.9), (-3.9, 0.75), (-2.9, 2.35), (-1.5, 0.55), (-0.9, 2.2), (-2.2, 1.35), (4.15, 2.3), (4.75, 1.1), (5.35, 1.9))):
        cutout(star, 0.05, felt("#fbf3e6", 2), loc=(x, 3.0, z), rot=(math.pi / 2, 0.3 * math.sin(i * 2.1), 0), puff=0.010)
        strand([(x, 3.05, z + 0.09), (x, 3.05, 3.0), (x, 3.05, 5.0)], 0.005, felt("#7fb5a6", 2))


W, H = (int(x) for x in o.get("size", "2400x1500").split("x"))
os.makedirs(o["out"], exist_ok=True)
for lit in ([True] if o.get("who") else [False, True]):
    reset(W, H, o, transparent=False)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.34
    street(lit)
    if o.get("who"):
        import nurse

        nurse.build("wide", 0, empty((1.95, 0.0, 0.42), 1.12, -0.10), look=(0, 0, 0), gaze=(0, 0))
    camera((0, -15.5, 0.9), (0, 0, float(o.get("aim", 0.30))), lens=float(o.get("lens", 56)))
    light((-6, -5, 6), (-3, 1, 0), 380, 2.5, "#cfe6ff")
    light((5, -6, 5), (2, 0, 0), 360, 2.5, "#ffe6d0")
    light((1.9, 1.0, 5.0), MOON, 120, 1.5, "#fff0c8")
    render(os.path.join(o["out"], "cover.png" if o.get("who") else f"street_{'on' if lit else 'off'}.png"))
