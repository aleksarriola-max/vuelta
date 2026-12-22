"""What the clip is about, played out on a felt table beside the nurse.

    python props.py -- --scene dry|signs|call --out DIR
36 frames, 3 seconds, and each one loops.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

o = args()
SCENE = o.get("scene", "dry")
N = 36
SKIN = "#d9a27c"
TABLE = -0.72


def stage():
    wall = mesh("wall", [(-5, 1.6, -3), (5, 1.6, -3), (5, 1.6, 4), (-5, 1.6, 4)], [(0, 1, 2, 3)], felt("#cfe5dc", 1.0))
    table = mesh("table", [(-5, -4, TABLE), (5, -4, TABLE), (5, 1.6, TABLE), (-5, 1.6, TABLE)], [(0, 1, 2, 3)], felt("#a9cfc1", 1.0))
    pale = yarn("#f4faf6")
    pale.node_tree.nodes["twists"].inputs[1].default_value = 5
    for row in range(4):
        for i in range(-14, 15):
            x = i * 0.24 + (0.12 if row % 2 else 0)
            z = 0.02 + row * 0.62
            strand([(x, 1.58, z), (x + 0.07, 1.55, z + 0.03), (x + 0.14, 1.58, z + 0.06)], 0.014, pale)
    for i in range(-14, 15):
        x = i * 0.22
        strand([(x, 1.0, TABLE), (x + 0.07, 1.0, TABLE + 0.03), (x + 0.14, 1.0, TABLE)], 0.016, pale)


def arm(red=0.0, pus=0.0):
    root = bpy.data.objects.new("arm", None)
    bpy.context.collection.objects.link(root)
    root.location = (0, 0.1, TABLE + 0.37 + 0.012 * red)
    seg, rings, v, f = 48, 40, [], []
    x0, x1 = -3.0, -0.62

    def radius(x):
        return 0.40 - 0.12 * ease((x + 1.9) / 1.3) + 0.045 * red * math.exp(-(((x + 1.35) / 0.35) ** 2))

    for i in range(rings + 1):
        x = x0 + (x1 - x0) * i / rings
        for j in range(seg):
            q = math.tau * j / seg
            v.append((x, radius(x) * math.cos(q), radius(x) * math.sin(q) * 0.94))
    f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(rings) for j in range(seg)]
    skin = felt(SKIN, 1.6)
    a = mesh("forearm", v, f, skin)
    a.parent = root
    fuzz(a, "#edc3a2", 2600, 0.035, 0.0015, 2)
    palm = ball((-0.36, 0, -0.02), (0.40, 0.29, 0.285), skin, "palm", 48, root)
    fuzz(palm, "#edc3a2", 2600, 0.035, 0.0015, 3)
    th = ball((-0.36, -0.12, 0.26), (0.23, 0.10, 0.095), skin, "thumb", 32, root)
    th.rotation_euler = (0, -0.22, 0.05)

    # a hospital wristband
    for dx in (-0.045, 0, 0.045):
        strand([(-0.67 + dx, 0.312 * math.cos(q / 30 * math.tau), 0.300 * math.sin(q / 30 * math.tau)) for q in range(30)], 0.036, felt("#fbf3e6", 1.6), parent=root, cyclic=True)

    def on(x, q, off=0.0):
        r = radius(x) + off
        return (x, -r * math.cos(q), r * math.sin(q) * 0.94)

    # redness is a thin felt patch that spreads
    if red > 0.02:
        pts, fa = [], []
        R = 28
        for i in range(8):
            for j in range(R):
                w = i / 7
                t = math.tau * j / R
                wob = 1 + 0.07 * math.sin(3 * t) + 0.05 * math.sin(5 * t + 1)
                pts.append(on(-1.35 + w * wob * (0.30 + 0.26 * red) * math.cos(t), 0.72 + w * wob * (0.42 + 0.30 * red) * math.sin(t), 0.012))
        fa = [(i * R + j, i * R + (j + 1) % R, (i + 1) * R + (j + 1) % R, (i + 1) * R + j) for i in range(7) for j in range(R)]
        c0, c1 = hexc(SKIN), hexc("#e0482c")
        m = felt("#e0482c", 1.8, "redness")
        m.node_tree.nodes["base"].outputs[0].default_value = tuple(c0[i] + (c1[i] - c0[i]) * ease(red * 1.2) for i in range(4))
        p = mesh("redness", pts, fa, m)
        p.parent = root
        s = p.modifiers.new("t", "SOLIDIFY")
        s.thickness, s.offset = 0.02, 0
    dark = felt("#7a2f22", 2)
    strand([on(-1.72 + 0.74 * k / 12, 0.72 + 0.03 * math.sin(k * 2), 0.020) for k in range(13)], 0.020, dark, parent=root)
    violet = yarn("#4a3fe0")
    violet.node_tree.nodes["twists"].inputs[1].default_value = 7
    for x in (-1.58, -1.35, -1.12):
        for s in (-1, 1):
            strand([on(x - 0.075 * s, 0.72 - 0.34, 0.01), on(x - 0.04 * s, 0.72 - 0.18, 0.055), on(x, 0.72, 0.068 + 0.012 * s), on(x + 0.04 * s, 0.72 + 0.18, 0.055), on(x + 0.075 * s, 0.72 + 0.34, 0.01)], 0.024, violet, parent=root)
    if pus > 0.03:
        b = ball(on(-1.235, 0.60, 0.04 + 0.04 * pus), 0.085 * pus, felt("#f0cf4a", 2), "pus", 32, root)
        ball(on(-1.215, 0.60 - 0.20 * pus, 0.03 + 0.03 * pus), 0.055 * pus, felt("#f0cf4a", 2), "pus", 32, root)


def dry(f):
    arm()
    t = f / N
    sway = math.sin(math.tau * t)
    top = Vector((-1.18, -0.02, 0.62 + 0.02 * sway))
    um = bpy.data.objects.new("umbrella", None)
    bpy.context.collection.objects.link(um)
    um.location = top
    um.rotation_euler = (0.20, 0.07 * sway - 0.05, 0)
    # eight gores in two colors
    G, R, r0 = 8, 7, 0.80
    for g in range(G):
        v = []
        for i in range(R + 1):
            w = i / R
            for j in range(7):
                a = math.tau * (g + j / 6) / G
                sag = 0.05 * w**3 * (1 - (abs(j / 6 - 0.5) * 2) ** 2)
                rr = r0 * math.sin(w * math.pi / 2 * 0.98) * (1 - 0.10 * w**2 * (1 - (abs(j / 6 - 0.5) * 2) ** 2))
                v.append((rr * math.cos(a), rr * math.sin(a), 0.42 * math.cos(w * math.pi / 2) + sag))
        fa = [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(R) for j in range(6)]
        ob = mesh("gore", v, fa, felt("#4a3fe0" if g % 2 else "#f4ead6", 1.6))
        ob.parent = um
        s = ob.modifiers.new("t", "SOLIDIFY")
        s.thickness = 0.03
    ball((0, 0, 0.45), 0.045, felt("#f0b43c", 2), parent=um)
    strand([(0, 0, 0.42), (0, 0, 0), (0, 0, -0.34)], 0.020, shiny("#8a5a34", 0.5), parent=um)
    # cloud
    cl = bpy.data.objects.new("cloud", None)
    bpy.context.collection.objects.link(cl)
    cl.location = (-1.15 + 0.03 * sway, 0.25, 1.56)
    for x, z, r in ((-0.48, -0.03, 0.20), (-0.2, 0.08, 0.27), (0.12, 0.06, 0.29), (0.42, -0.03, 0.21), (0, -0.10, 0.24)):
        fuzz(ball((x, 0, z), (r, r * 0.8, r * 0.85), felt("#eef4f6", 1.6), parent=cl), "#ffffff", 2200, 0.05, 0.0018, int(100 * x + 60))
    # drops fall, land on the umbrella and jump away from the arm
    blue = felt("#3f97cf", 2)
    P = 12
    for k, x in enumerate((-0.62, -0.38, -0.12, 0.16, 0.40, 0.66)):
        ph = ((f + k * 5) % P) / P
        zt = top.z + 0.42 * math.sqrt(max(0.05, 1 - (x / 0.82) ** 2)) + 0.05
        xx = -1.18 + x
        if ph < 0.6:
            q = ph / 0.6
            z = 1.36 + (zt - 1.36) * q**1.6
            d = ball((xx, -0.18, z), (0.042, 0.042, 0.072), blue, "drop", 24)
        else:
            q = (ph - 0.6) / 0.4
            for s, w in ((1, 1.0), (-1, 0.55)):
                dirx = (1 if x > 0 else -1) * w * s
                ball((xx + dirx * 0.24 * q, -0.22 - 0.1 * q, zt + 0.30 * q - 0.42 * q * q), 0.028 * (1 - 0.6 * q), blue, "splash", 20)
    # the tag that says how long
    tag = bpy.data.objects.new("tag", None)
    bpy.context.collection.objects.link(tag)
    tag.location = (-0.42, -0.62, TABLE + 0.02)
    tag.rotation_euler = (math.radians(68), 0, 0.10)
    cutout([(x, y + 0.20) for x, y in rounded(0.86, 0.36, 0.09)], 0.05, felt("#fbf3e6", 1.6), parent=tag, puff=0.015)
    d = bpy.data.curves.new("txt", "FONT")
    d.body, d.size, d.align_x, d.align_y = "24–48 h", 0.21, "CENTER", "CENTER"
    d.extrude, d.offset, d.bevel_depth = 0.008, 0.007, 0.003
    d.materials.append(felt("#143c36", 3))
    tx = bpy.data.objects.new("txt", d)
    tx.location, tx.parent = (0, 0.20, 0.035), tag
    bpy.context.collection.objects.link(tx)


def signs(f):
    # calm like yesterday, then redder, then back
    k = ease(f / 18) if f < 18 else 1 if f < 31 else 1 - ease((f - 30) / 6)
    throb = 0.05 * math.sin(f * 1.6) * (k > 0.95)
    arm(max(0, k + throb), ease(k * 1.6 - 0.6))
    th = bpy.data.objects.new("thermo", None)
    bpy.context.collection.objects.link(th)
    th.location = (-0.92, 0.45, 0.30)
    th.rotation_euler = (0.05, 0.22 + 0.03 * math.sin(f * 1.6) * k, 0)
    cutout([(x, z) for x, z in rounded(0.36, 1.50, 0.18)], 0.12, felt("#fbf3e6", 1.5), loc=(0, 0.02, 0.30), rot=(math.pi / 2, 0, 0), parent=th, puff=0.03)
    red = felt("#d63a1e", 1.6)
    ball((0, -0.09, -0.26), (0.13, 0.09, 0.13), red, "bulb", 40, th)
    strand([(0, -0.07, -0.2), (0, -0.07, 0.35), (0, -0.07, 0.90)], 0.045, felt("#cfe0da", 1.6), parent=th)
    h = 0.12 + 0.86 * k
    strand([(0, -0.085, -0.2), (0, -0.085, -0.2 + h / 2), (0, -0.085, -0.2 + h)], 0.055, red, parent=th)
    for i in range(6):
        z = -0.02 + i * 0.16
        strand([(0.08, -0.05, z), (0.105, -0.055, z), (0.13, -0.05, z)], 0.011, felt("#143c36", 2), parent=th)
    # little heat stitches
    for i, x in enumerate((-1.62, -1.36, -1.10)):
        a = ease(k * 2 - 1)
        if a > 0.05:
            z = 0.12 + 0.05 * ((f + i * 2) % 6) / 6
            strand([(x + 0.045 * math.sin(j * 1.5 + f), -0.1, z + 0.075 * j * a) for j in range(5)], 0.020, yarn("#ee6a3c"))


def call(f):
    ring = f % 18 < 11
    j = math.sin(f * 2.4) * (0.075 if ring else 0)
    ph = bpy.data.objects.new("phone", None)
    bpy.context.collection.objects.link(ph)
    ph.location = (-1.16, 0, 0.18 + (0.03 * abs(math.sin(f * 1.2)) if ring else 0))
    ph.rotation_euler = (-0.08, j, 0.16)
    up = (math.pi / 2, 0, 0)
    body = cutout(rounded(0.92, 1.66, 0.17), 0.20, felt("#1c3a5e", 1.5), rot=up, parent=ph, puff=0.05)
    cutout(rounded(0.76, 1.32, 0.09), 0.03, felt("#bfe9da", 1.5), loc=(0, -0.11, 0.03), rot=up, parent=ph, puff=0.01)
    cutout([(0.27 * math.cos(q / 40 * math.tau), 0.27 * math.sin(q / 40 * math.tau)) for q in range(40)], 0.06, felt("#17805f", 1.5), loc=(0, -0.15, -0.16), rot=up, parent=ph, puff=0.02)
    white = felt("#ffffff", 2)
    hs = [(-0.115, -0.20, -0.07), (-0.11, -0.21, -0.16), (-0.05, -0.215, -0.235), (0.04, -0.21, -0.275), (0.115, -0.20, -0.28)]
    strand(hs, 0.026, white, parent=ph)
    ball(hs[0], (0.048, 0.035, 0.055), white, "ear", 24, ph).rotation_euler = (0, 0.3, 0)
    ball(hs[-1], (0.055, 0.035, 0.048), white, "ear", 24, ph).rotation_euler = (0, 0.3, 0)
    # the clinic on the screen: a cross
    c = [(-.05, .15), (.05, .15), (.05, .05), (.15, .05), (.15, -.05), (.05, -.05), (.05, -.15), (-.05, -.15), (-.05, -.05), (-.15, -.05), (-.15, .05), (-.05, .05)]
    cutout([(x, y) for x, y in c][::-1], 0.05, felt("#ee6a3c", 1.6), loc=(0, -0.15, 0.40), rot=up, parent=ph, puff=0.012)
    # sound, in yarn
    for s in (-1, 1):
        for i in range(3):
            k = (f % 18) / 11 * 3.6 - i
            a = max(0, min(1, k)) * max(0, min(1, (17 - f % 18) / 5))
            if a < 0.06:
                continue
            R = 0.66 + 0.19 * i
            m = yarn("#4a3fe0")
            m.node_tree.nodes["twists"].inputs[1].default_value = 9
            strand([(-1.16 + s * R * math.cos(q) , -0.05, 0.25 + R * math.sin(q)) for q in [(-0.55 + 1.1 * n / 8) * (0.4 + 0.6 * a) for n in range(9)]], 0.036, m)


only = [int(x) for x in o["only"].split(",")] if o["only"] else range(N)
os.makedirs(o["out"], exist_ok=True)
for f in only:
    reset(800, 600, o, transparent=False)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    stage()
    {"dry": dry, "signs": signs, "call": call}[SCENE](f)
    camera((-0.1, -9.4, 1.9), (0, 0, 0.42), lens=84)
    light((-3.6, -4.5, 4.5), (-0.8, 0, 0), 420, 1.6, "#fff0dc")
    light((3.5, -4, 1.5), (-0.5, 0, 0), 110, 3, "#dcefff")
    render(os.path.join(o["out"], f"{SCENE}_{f:03d}.png"))
if o.get("save"):
    bpy.ops.wm.save_as_mainfile(filepath=o["save"])
