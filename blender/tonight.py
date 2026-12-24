"""The first night at home, in a doll's house. What the visitor answers is what she does.

  home   she has just come back, with her stitches. 12 frames, loops
  wet    she showers as always, and the thread comes out. The camera goes in with her
  dry    she keeps them dry, and the lamp comes on by her bed
  pat    they got wet: she pats around them with a clean towel, and never on them
  wash   two days later, by day: cool water and soap around them, no rubbing
  wait   she lets it be: nights and days go by in the window, and it gets redder
  look   she looks at it by day, with a thermometer: redder than yesterday, and pus
  call   she calls the clinic, and is glad she did

blender -b -P blender/tonight.py -- --out frames/tonight
python blender/tonight_pack.py frames/tonight"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import nurse

o = args()
F = -1.62  # the floor
PUSH = 10  # frames the camera takes to go in
LONG = {"home": 12, "wet": PUSH + 20, "dry": PUSH + 11, "pat": 14, "wash": PUSH + 14, "wait": PUSH + 15, "look": 14, "call": PUSH + 14}


def wool_skin(): return felt("#e0a883", 1.6)
def smooth(pts, n=12):
    """The path a thread takes through these points."""
    P = [Vector(p) for p in [pts[0], *pts, pts[-1]]]; way = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(n):
            t = i / n
            way.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    return way
def glow(ob_mat, color, k):
    p = ob_mat.node_tree.nodes["Principled BSDF"]; p.inputs["Emission Color"].default_value = hexc(color); p.inputs["Emission Strength"].default_value = k; return ob_mat
def wind(y, n): y.node_tree.nodes["twists"].inputs[1].default_value = n; return y
def lamp(loc, e, c, r=0.25):
    l = bpy.data.lights.new("p", "POINT"); l.energy, l.shadow_soft_size, l.color = e, r, hexc(c)[:3]; ob = bpy.data.objects.new("p", l); ob.location = loc; bpy.context.collection.objects.link(ob)
def lathe(rings, cx, cy, mat, n=48, sx=1, sy=1, name="lathe"):
    v = [(cx + r * sx * math.cos(q / n * math.tau), cy + r * sy * math.sin(q / n * math.tau), z) for r, z in rings for q in range(n)]
    return mesh(name, v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)], mat)
def seam(a, b, n, left, sore=0.0):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); up = Vector((-d.z, 0, d.x))
    strand([tuple(a - d * 0.03), tuple((a + b) / 2 + Vector((0, -0.012, 0))), tuple(b + d * 0.03)], 0.012 + 0.014 * sore, felt("#ee6a3c", 1.6) if sore > 0 else felt("#c9805f", 2))
    for i in range(n):
        c = a.lerp(b, (i + 0.5) / n)
        if i < n - left: continue
        for k in (-1, 1): strand([tuple(c - d * 0.026 - up * 0.058 * k), tuple(c + Vector((0, -0.03, 0))), tuple(c + d * 0.026 + up * 0.058 * k)], 0.014, wind(yarn("#4a3fe0"), 4))
def redness(a, b, much, pus=False):
    """The skin around the stitches, from a little pink to hot red."""
    if much <= 0: return
    a, b = Vector(a), Vector(b); mid = (a + b) / 2; d = (b - a).normalized()
    m = felt("#e0a883", 1.6, f"sore-{much:.2f}-{mid.x:.1f}"); n, l = m.node_tree.nodes, m.node_tree.links
    # the colour fades into the skin, away from the stitches
    at, way = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeVectorMath"); way.operation = "SUBTRACT"; way.inputs[1].default_value = mid
    flat = n.new("ShaderNodeVectorMath"); flat.operation = "MULTIPLY"; flat.inputs[1].default_value = (1 / 0.31, 0, 1 / 0.155)
    far = n.new("ShaderNodeVectorMath"); far.operation = "LENGTH"
    fade = n.new("ShaderNodeMapRange"); fade.interpolation_type = "SMOOTHSTEP"
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = 0.45, 1.05
    fade.inputs["To Min"].default_value, fade.inputs["To Max"].default_value = 0.95 * much, 0
    mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs[6].default_value = hexc("#e0a883"); mix.inputs[7].default_value = hexc("#d0301f")
    l.new(at.outputs["Object"], way.inputs[0]); l.new(way.outputs[0], flat.inputs[0]); l.new(flat.outputs[0], far.inputs[0])
    l.new(far.outputs["Value"], fade.inputs["Value"]); l.new(fade.outputs["Result"], mix.inputs[0])
    for k_ in list(n["base"].outputs[0].links): l.new(mix.outputs[2], k_.to_socket)
    strand([tuple(mid - d * 0.27), tuple(mid), tuple(mid + d * 0.27)], 0.0945, m)
    if pus:
        for k_, up in ((0.3, -0.062), (0.55, -0.075), (0.8, -0.058)): ball(tuple(a.lerp(b, k_) + Vector((0, -0.078, up))), (0.024, 0.014, 0.028), shiny("#f0cf3c", 0.25), seg=16)
def limb(pts, radius, mat, tuft):
    o_ = strand(pts, radius, mat); fuzz(o_, tuft, 1500, 0.014, 0.0009, 5)
    for p in (pts[0], pts[-1]): ball(p, radius * 0.995, mat, seg=28)
def hand(p, d):
    """A small mitten: palm, three fingers and a thumb. d = -1 points left."""
    skin = wool_skin()
    x, y, z = p; m = ball((x + 0.06 * d, y, z), (0.105, 0.07, 0.085), skin, seg=28)
    for i, h in enumerate((0.045, 0.0, -0.045)): strand([(x + 0.10 * d, y - 0.01, z + h), (x + 0.17 * d, y - 0.015, z + h * 1.1), (x + 0.225 * d, y - 0.005, z + h * 1.1 - 0.01)], 0.030, skin); ball((x + 0.225 * d, y - 0.005, z + h * 1.1 - 0.01), 0.030, skin, seg=16)
    strand([(x + 0.03 * d, y - 0.03, z + 0.05), (x + 0.07 * d, y - 0.05, z + 0.105), (x + 0.12 * d, y - 0.05, z + 0.125)], 0.030, skin); ball((x + 0.12 * d, y - 0.05, z + 0.125), 0.030, skin, seg=16)
def person(x, y, hip, lean, turn, pose, kind, mood, look, gaze, cloth, tuft):
    skin = wool_skin()
    """Head, neck and trunk, about four heads tall when she stands."""
    sh = hip + 0.80
    root = empty((x + lean, y, sh + 0.43), 0.385, turn)
    head, body = nurse.build(kind, pose, root, patient=True, look=look, mood=mood, gaze=gaze)
    for ob in body.children_recursive: ob.hide_render = True
    ball((x + lean, y + 0.03, sh + 0.04), (0.105, 0.10, 0.17), skin, seg=28)
    rings = [(0.0, 0.0), (0.27, 0.0), (0.32, 0.10), (0.30, 0.30), (0.29, 0.48), (0.315, 0.62), (0.30, 0.72), (0.20, 0.79), (0.10, 0.82), (0.0, 0.82)]
    n = 48; v = []
    for q, h in rings:
        for j in range(n):
            t = math.tau * j / n; px, py = q * math.cos(t), q * 0.66 * math.sin(t)
            v.append((x + lean * h / 0.8 + px * math.cos(turn) - py * math.sin(turn), y + px * math.sin(turn) + py * math.cos(turn), hip + h))
    t = mesh("trunk", v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)], cloth)
    m = t.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = 2
    fuzz(t, tuft, 1300, 0.018, 0.001, 4)
    return sh


def scene(clip, frame):
    WET, HOME, SINK, DAY = clip == "wet", clip == "home", clip in ("pat", "wash", "look"), clip in ("wash", "look")
    since = frame - PUSH  # frames since the camera got close
    # In "wait" the window shows night, day, night, day.
    if clip == "wait": DAY = since >= 0 and (since // 4) % 2 == 1
    lamp_on = HOME or clip == "call" or (clip == "dry" and frame >= 7) or (clip == "wait" and not DAY)
    skin, stitch = wool_skin(), wind(yarn("#4a3fe0"), 4)
    # night outside
    mesh("sky", [(-14, 6, -5), (14, 6, -5), (14, 6, 9), (-14, 6, 9)], [(0, 1, 2, 3)], felt("#8cc6de" if DAY else "#16324a", 0.5))
    mesh("ground", [(-14, -5, F - 0.35), (14, -5, F - 0.35), (14, 6, F - 0.35), (-14, 6, F - 0.35)], [(0, 1, 2, 3)], felt("#1c4a42", 0.7))
    for i, (x, w, h, c) in enumerate(((-7, 3.4, 1.5, "#1f5a4c"), (7.2, 3.6, 1.3, "#256757"), (0, 6, 0.8, "#1b5246"))): fuzz(ball((x, 4.4, F - 0.4), (w, 0.8, h), felt(c, 1)), "#3b8571", 140, 0.07, 0.003, i + 1)
    moon = ball((5.7, 5.2, 4.15), (0.72, 0.16, 0.72), glow(felt("#ffcf4d" if DAY else "#f7e7bd", 1.4), "#ffcf4d" if DAY else "#f7e7bd", 0.6 if DAY else 0.25)); fuzz(moon, "#fff6da", 600, 0.06, 0.002, 9)
    star = [(math.cos(math.pi / 2 + k * math.pi / 5) * (0.13 if k % 2 == 0 else 0.055), math.sin(math.pi / 2 + k * math.pi / 5) * (0.13 if k % 2 == 0 else 0.055)) for k in range(10)]
    if not DAY:
        for x, z in ((-6.2, 3.9), (-5.2, 2.6), (-3.9, 4.6), (4.4, 3.3), (6.7, 2.4)):
            cutout(star, 0.05, glow(felt("#fbf3e6", 2), "#fbf3e6", 0.2), loc=(x, 4.8, z), rot=(math.pi / 2, 0, 0), puff=0.012); strand([(x, 4.85, z + 0.12), (x, 4.85, 5), (x, 4.85, 8)], 0.007, felt("#7fa4b8", 2))
    # the house, open like a doll's house
    cream, roof = felt("#f1e4c8", 1.2), felt("#c8543a", 1.1)
    slab(-4.25, 4.25, -0.2, 2.0, F - 0.3, F, felt("#b98255", 1.2), 0.06)
    for x in (-4.2, 4.2): slab(x - 0.13, x + 0.13, -0.2, 2.0, F, 1.85, cream, 0.06)
    slab(-0.09, 0.09, 0.0, 1.95, F, 1.85, cream, 0.05); slab(-4.33, 4.33, -0.25, 2.0, 1.82, 2.02, cream, 0.06)
    slab(-4.1, -0.05, 1.8, 2.0, F, 1.9, felt("#3f93a0" if WET or HOME or SINK else "#2d6a74", 1)); slab(0.05, 4.1, 1.8, 2.0, F, 1.9, felt("#6b5488", 1))
    slab(-4.1, -0.05, -0.15, 1.8, F - 0.02, F + 0.05, felt("#dfeee9", 1.4), 0.03); slab(0.05, 4.1, -0.15, 1.8, F - 0.02, F + 0.05, felt("#a86a45", 1.2), 0.03)
    g = [(-4.75, 2.0), (4.75, 2.0), (0, 3.95)]
    cutout(g, 0.5, cream, loc=(0, 1.2, 0), rot=(math.pi / 2, 0, 0), puff=0.08)
    for s in (-1, 1):
        L = math.hypot(4.9, 2.02); e = empty((s * 2.42, 0.75, 3.06)); e.rotation_euler = (0, s * math.atan2(2.02, 4.9), 0)
        r = slab(-L / 2, L / 2, -1.05, 1.15, -0.12, 0.12, roof, 0.1, parent=e); fuzz(r, "#e98a6c", 90, 0.06, 0.0026, 5 + s)
    slab(2.15, 2.75, 0.6, 1.1, 2.9, 4.1, felt("#8a5a44", 1.4), 0.06)
    stitch = wind(yarn("#4a3fe0"), 4)
    dashes((-4.0, -0.27, 1.92), (4.0, -0.27, 1.92), 30, stitch, 0.022)
    ring = [(0.42 * math.cos(q / 40 * math.tau), 0.42 * math.sin(q / 40 * math.tau)) for q in range(40)]
    cutout(ring, 0.1, glow(felt("#ffd27a", 2, "attic"), "#ffb648", 0.9 if lamp_on else 0.2), loc=(0, 0.92, 2.72), rot=(math.pi / 2, 0, 0), puff=0.03)
    # bathroom
    pale = wind(yarn("#9fd2d6"), 4)
    for z in (-0.6, 0.35, 1.3): dashes((-4.0, 1.78, z), (-0.2, 1.78, z), 18, pale, 0.016)
    tub = felt("#f8f3e8", 1.3)
    lathe([(0.0, F + 0.08), (1.05, F + 0.08), (1.28, F + 0.45), (1.36, -0.62), (1.44, -0.56), (1.44, -0.46), (1.34, -0.42), (1.24, -0.50), (1.16, F + 0.5), (0, F + 0.4)], -2.70 if SINK else -2.35, 0.45, tub, sx=0.98, sy=0.74)
    fuzz(bpy.data.objects["lathe"], "#ffffff", 180, 0.04, 0.0018, 3)
    for x in (-3.2, -1.5): ball((x, -0.25, F + 0.12), 0.12, shiny("#e0a93c", 0.25, 0.9), seg=24)
    strand([(-3.85, 1.6, -0.4), (-3.85, 1.55, 1.2), (-3.75, 0.9, 1.52), (-2.8, 0.1, 1.58), (-1.99, -0.5, 1.45)], 0.05, shiny("#d9e0e4", 0.2, 1)); lathe([(0.05, 1.46), (0.08, 1.40), (0.24, 1.32), (0.24, 1.27), (0, 1.27)], -1.96, -0.55, shiny("#d9e0e4", 0.2, 1))
    slab(-0.95, -0.35, 1.68, 1.8, -0.1, 0.9, felt("#bfe3ec", 2), 0.04); slab(-1.02, -0.28, 1.72, 1.84, -0.17, 0.97, felt("#e0a93c", 1.5), 0.04)
    if not SINK:  # by the sink there is no room for the stool
        slab(-0.78, -0.28, 0.75, 1.25, -1.08, -0.98, felt("#c98f5f", 1.4), 0.04)
        for x, y in ((-0.72, 0.8), (-0.34, 0.8), (-0.72, 1.2), (-0.34, 1.2)): strand([(x, y, F), (x, y, -1.3), (x, y, -1.05)], 0.035, felt("#a5703f", 1.4))
        lathe([(0, -0.98), (0.085, -0.98), (0.09, -0.76), (0.035, -0.70), (0.035, -0.64), (0, -0.63)], -0.60, 0.95, felt("#ee6a3c", 1.8)); slab(-0.48, -0.32, 0.88, 1.06, -0.98, -0.90, felt("#8fcbb8", 1.8), 0.03)
    # bedroom
    v = wind(yarn("#a78cc0"), 4)
    for x in (0.7, 1.5, 2.3, 3.1, 3.8): dashes((x, 1.78, -1.4), (x, 1.78, 1.7), 13, v, 0.014)
    slab(3.78, 4.02, 0.0, 1.6, F, 0.35, felt("#8a5534", 1.2), 0.1)
    slab(0.95, 3.8, 0.1, 1.5, F + 0.2, -0.95, felt("#a5703f", 1.2), 0.08); slab(1.0, 3.8, 0.08, 1.52, -0.98, -0.66, felt("#fbf3e6", 1.3), 0.14)
    slab(3.12, 3.78, 0.25, 1.4, -0.72, -0.30, felt("#ffffff", 1.4), 0.2)
    slab(0.32, 0.86, 0.5, 1.3, F, -0.78, felt("#8a5534", 1.2), 0.06)
    shade = felt("#ffd591", 1.6, "shade2"); glow(shade, "#ffb95a", 1.1 if lamp_on else 0.05)
    strand([(0.58, 0.9, -0.78), (0.58, 0.9, -0.5), (0.58, 0.9, -0.3)], 0.04, felt("#2b2033", 1.4)); lathe([(0.30, -0.36), (0.26, -0.18), (0.20, 0.02), (0.17, 0.10)], 0.58, 0.9, shade)
    slab(1.65, 2.55, 1.70, 1.8, 0.45, 1.45, felt("#efb04a", 1.4), 0.04); slab(1.73, 2.47, 1.66, 1.74, 0.53, 1.37, felt("#8cc6de" if DAY else "#12303f", 1.4), 0.01); slab(2.07, 2.13, 1.62, 1.7, 0.5, 1.4, felt("#efb04a", 1.4), 0.01); slab(1.7, 2.5, 1.62, 1.7, 0.92, 0.98, felt("#efb04a", 1.4), 0.01)
    k, near = frame, frame - PUSH  # `near` counts from when the camera is close
    if WET:
        calm = near < 5
        sh = person(-1.50, 0.42, -0.98, 0.08, -0.30, (k // 2) % 8, "wide" if calm else "small", "proud" if calm else "care", (0.05, 0, -0.08) if calm else (0.20, 0, -0.16), (0, 0) if calm else (-0.03, -0.06), skin, "#efc4a4")
        limb([(-1.16, 0.28, sh - 0.12), (-1.14, -0.08, sh - 0.16), (-1.32, -0.46, -0.31)], 0.098, skin, "#efc4a4")
        limb([(-1.32, -0.46, -0.31), (-1.62, -0.60, -0.31), (-2.00, -0.63, -0.31)], 0.092, skin, "#efc4a4"); hand((-2.06, -0.63, -0.31), -1)
        seam((-1.68, -0.700, -0.305), (-1.98, -0.724, -0.305), 4, 4 if near < 4 else 3 if near < 6 else 2 if near < 8 else 1, ease((near - 4) / 6))
        limb([(-1.78, 0.45, sh - 0.12), (-1.95, 0.30, -0.42), (-2.2, 0.25, -0.62)], 0.095, skin, "#efc4a4")
        rng = np.random.default_rng(4); foam = felt("#eaf7fb", 1.6)
        ball((-2.35, 0.45, -0.60), (1.18, 0.86, 0.06), felt("#8fd3f2", 1.6))
        for i in range(130):
            x, y = -2.35 + rng.uniform(-1.12, 1.12), 0.42 + rng.uniform(-0.72, 0.55); q = 0.10 + 0.10 * (abs(x + 1.62) < 0.45 and y < 0.4)
            ball((x, y, -0.56 + rng.uniform(0, q)), rng.uniform(0.05, 0.12), foam, seg=16)
        water = [wind(yarn(c), 5) for c in ("#5fb7e6", "#8fd3f2", "#3f9ad6")]
        for i in range(75):  # it falls, a full step each frame, from the tap on to the tap off
            way = 1.24
            drop = (rng.uniform(0, way) + k * 0.31) % way
            x, y = -1.96 + rng.uniform(-0.14, 0.14), -0.62 + rng.uniform(-0.16, 0.12)
            since, gone = (k - 5) * 0.31, (k - 24) * 0.31
            if drop > since or drop < gone: continue
            z = 1.12 - drop
            strand([(x, y, z + 0.11), (x, y - 0.005, z), (x, y - 0.01, z - 0.10)], 0.011, water[i % 3])
        for i in range(16):
            p = (-1.90 + rng.uniform(-0.22, 0.22), -0.68 + rng.uniform(-0.08, 0.05), -0.20 + rng.uniform(0, 0.16)); size = rng.uniform(0.012, 0.024)
            if 9 < k < 28 and (i + k) % 3: ball((p[0], p[1], p[2] + 0.03 * ((i + k) % 4)), size, shiny("#8fd3f2", 0.1), seg=12)
        out = ease((near - 4) / 10)
        if out > 0:  # the thread, as long as it has come out so far
            way = smooth([(-1.84, -0.735, -0.31), (-1.88, -0.80, -0.45), (-1.76, -0.78, -0.75), (-1.80, -0.74, -1.10), (-1.68, -0.72, F + 0.09), (-1.35, -0.75, F + 0.08), (-1.15, -0.55, F + 0.08), (-1.40, -0.42, F + 0.08), (-0.85, -0.40, F + 0.08), (-0.45, -0.62, F + 0.08), (-0.75, -0.80, F + 0.08)])
            strand(way[: max(3, int(len(way) * out))], 0.016, wind(yarn("#4a3fe0"), 90))
        pool = ease((near - 1) / 11)
        if pool > 0.05: cutout([(pool * 0.62 * math.cos(q / 40 * math.tau) * (1 + 0.12 * math.sin(3 * q / 40 * math.tau)), pool * 0.24 * math.sin(q / 40 * math.tau)) for q in range(40)], 0.05, shiny("#6cc3ea", 0.12), loc=(-1.6, -0.50, F + 0.05), puff=0.02)
        slab(1.05, 3.0, 0.0, 1.6, -0.78, -0.56, felt("#cf5a3d", 1.2), 0.12)
        lamp((-2.4, -0.9, 1.3), 42, "#dff2ff"); lamp((-1.0, 0.3, 1.3), 18, "#fff0dc")
    elif SINK:
        china, chrome = felt("#f8f3e8", 1.3), shiny("#d9e0e4", 0.2, 1)
        lathe([(0.16, F + 0.05), (0.09, F + 0.2), (0.08, -0.95), (0.14, -0.86)], -0.50, -0.02, china)
        lathe([(0.0, -0.88), (0.20, -0.86), (0.34, -0.70), (0.37, -0.62), (0.33, -0.60), (0.29, -0.68), (0.0, -0.78)], -0.50, -0.02, china, sy=0.85)
        strand([(-0.42, 0.26, -0.62), (-0.42, 0.28, -0.20), (-0.42, 0.20, 0.0), (-0.42, 0.02, 0.02), (-0.42, -0.08, -0.08)], 0.032, chrome)
        pj, tuft, x, y = felt("#efb04a", 1.4), "#f7cd84", -1.06, 0.02
        for s in (-1, 1):
            limb([(x + 0.13 * s, y, -0.62), (x + 0.135 * s, y - 0.01, -1.05), (x + 0.14 * s, y, F + 0.16)], 0.125, felt("#5b67b8", 1.4), "#8590da")
            ball((x + 0.15 * s, y - 0.05, F + 0.11), (0.125, 0.17, 0.09), felt("#f0e7d3", 1.4), seg=28)
        sh = person(x, y, -0.70, 0.05, 0.22, (k // 2) % 8, "small" if clip == "look" and k > 6 else "closed", "care" if clip == "look" and k > 6 else "listen" if clip == "look" or (near if DAY else k) < 11 else "proud", (0.20, 0, 0.12), (0.02, -0.06), pj, tuft)
        z = -0.33
        limb([(x - 0.26, y - 0.08, sh - 0.12), (x - 0.36, y - 0.20, sh - 0.30), (x - 0.24, y - 0.34, z)], 0.105, pj, tuft)
        limb([(x - 0.24, y - 0.34, z), (x - 0.18, y - 0.35, z)], 0.105, pj, tuft)
        limb([(x - 0.18, y - 0.35, z), (x + 0.10, y - 0.36, z), (x + 0.42, y - 0.36, z)], 0.085, skin, "#efc4a4"); hand((x + 0.46, y - 0.36, z), 1)
        seam((x - 0.02, y - (0.452 if clip == "look" else 0.440), z + 0.005), (x + 0.24, y - (0.454 if clip == "look" else 0.442), z + 0.005), 4, 4)
        if clip == "look": redness((x + 0.0, y - 0.36, z), (x + 0.22, y - 0.36, z), ease((k - 3) / 6), k > 7)
        # the other hand goes beside the stitches, over them in the air, and beside them again
        if clip == "look": dx, dz = (0.36, 0.24 - 0.09 * ease((k - 6) / 4))  # she points beside it
        elif DAY:
            around = [(-0.10, 0.11), (0.0, 0.17), (0.11, 0.185), (0.23, 0.17), (0.34, 0.11), (0.23, 0.17), (0.11, 0.185), (0.0, 0.17)]
            dx, dz = around[max(0, near) % 8]
        else:
            dx, dz = [(0.35, 0.30), (0.35, 0.13), (0.35, 0.13), (0.35, 0.28), (0.11, 0.33), (-0.10, 0.28), (-0.10, 0.13), (-0.10, 0.13), (-0.10, 0.28), (0.11, 0.33), (0.35, 0.28), (0.35, 0.13), (0.35, 0.13), (0.35, 0.30)][k]
        h = Vector((x + dx, y - 0.37, z + dz))
        limb([(x + 0.30, y + 0.06, sh - 0.12), (x + 0.46, y - 0.06, sh - 0.26), tuple(h + Vector((0.22, 0.10, 0.10)))], 0.10, pj, tuft)
        limb([tuple(h + Vector((0.22, 0.10, 0.10))), tuple(h + Vector((0.10, 0.03, 0.09)))], 0.08, skin, "#efc4a4"); hand(tuple(h + Vector((0.07, 0.0, 0.085))), -1)
        rng = np.random.default_rng(6)
        if clip == "look":  # a thermometer, and it goes up
            tip = Vector((x + 0.17, y - 0.33, sh + 0.255)); far_ = tip + Vector((0.27, -0.16, -0.05)); up = 0.15 + 0.8 * ease((k - 4) / 6)
            strand([tuple(tip), tuple(far_)], 0.026, felt("#fbfdfc", 2)); strand([tuple(tip + Vector((0, -0.022, 0.006))), tuple(tip.lerp(far_, up) + Vector((0, -0.022, 0.006)))], 0.013, felt("#d63a1e", 2))
        elif DAY:
            ball(tuple(h), (0.085, 0.07, 0.055), felt("#f3c34f", 2.4), "sponge", 32)
            for i in range(34):  # soap on the skin around them, none on them
                px, top = rng.uniform(-0.17, 0.42), rng.uniform(0.2, 1.0)
                if near > i / 5 and (px < -0.05 or px > 0.27 or top > 0.8): ball((x + px, y - 0.36 - 0.085 * math.cos(top * 1.5), z + 0.085 * math.sin(top * 1.5)), rng.uniform(0.016, 0.034), felt("#f2fbfd", 1.6), seg=12)
            water = [wind(yarn(c), 5) for c in ("#5fb7e6", "#8fd3f2", "#3f9ad6")]
            for i in range(14):
                q = -0.10 - (rng.uniform(0, 0.6) + k * 0.17) % 0.6
                strand([(-0.42 + rng.uniform(-0.025, 0.025), -0.08, q), (-0.42, -0.085, q - 0.05), (-0.42 + rng.uniform(-0.02, 0.02), -0.09, q - 0.11)], 0.012, water[i % 3])
        else:
            slab(h.x - 0.10, h.x + 0.10, h.y - 0.075, h.y + 0.075, h.z - 0.035, h.z + 0.035, felt("#f6fbf8", 1.8), 0.03)
            slab(h.x - 0.102, h.x + 0.102, h.y - 0.078, h.y + 0.078, h.z - 0.012, h.z + 0.008, felt("#6fc0ad", 1.8), 0.01)
            for i in range(12):  # the drops, fewer after each pat
                px = rng.uniform(-0.15, 0.40)
                if i >= 12 - max(0, k - 1): continue
                ball((x + px, y - 0.445, z + rng.uniform(-0.05, 0.06)), rng.uniform(0.012, 0.02), shiny("#8fd3f2", 0.1), seg=12)
        slab(1.05, 3.0, 0.0, 1.6, -0.78, -0.56, felt("#cf5a3d", 1.2), 0.12)
        lamp((-1.6, -1.2, 1.3), 30, "#fff3dc"); lamp((-0.6, 0.6, 1.3), 12, "#fff0dc")
        if DAY: lamp((2.2, -1.0, 1.0), 30, "#fff3dc"); light((0, -10, 6), (0, 0, 1), 420, 5, "#fff6e4")
    elif HOME:
        fuzz(slab(1.05, 3.0, 0.0, 1.6, -0.78, -0.56, felt("#cf5a3d", 1.2), 0.12), "#ee9474", 240, 0.05, 0.002, 6)
        pj, tuft = felt("#efb04a", 1.4), "#f7cd84"
        x, y, sway = 1.32, 0.0, 0.012 * math.sin(math.tau * k / 12)
        trousers, shoe = felt("#5b67b8", 1.4), felt("#f0e7d3", 1.4)
        for s in (-1, 1):
            limb([(x + 0.13 * s, y, -0.62), (x + 0.135 * s, y - 0.01, -1.05), (x + 0.14 * s, y, F + 0.16)], 0.125, trousers, "#8590da")
            ball((x + 0.15 * s, y - 0.05, F + 0.11), (0.125, 0.17, 0.09), shoe, seg=28)
        sh = person(x, y, -0.70, sway, -0.10, k, "rest", "warm", (0.04, 0, -0.06), (0, 0), pj, tuft)
        limb([(x + 0.29 + sway, y, sh - 0.12), (x + 0.37, y - 0.02, sh - 0.42), (x + 0.36, y - 0.08, sh - 0.62)], 0.105, pj, tuft)
        limb([(x + 0.36, y - 0.08, sh - 0.62), (x + 0.34, y - 0.12, sh - 0.78)], 0.085, skin, "#efc4a4"); ball((x + 0.34, y - 0.12, sh - 0.86), (0.085, 0.08, 0.10), skin, seg=28)
        # the other arm is folded, so the stitches show
        limb([(x - 0.29 + sway, y, sh - 0.12), (x - 0.40, y - 0.06, sh - 0.34), (x - 0.32, y - 0.24, sh - 0.50)], 0.105, pj, tuft)
        limb([(x - 0.32, y - 0.24, sh - 0.50), (x - 0.08, y - 0.31, sh - 0.44), (x + 0.10, y - 0.30, sh - 0.40)], 0.085, skin, "#efc4a4"); hand((x + 0.12, y - 0.30, sh - 0.40), 1)
        seam((x - 0.23, y - 0.375, sh - 0.475), (x + 0.03, y - 0.395, sh - 0.415), 4, 4)
        lamp((0.62, 0.35, 0.05), 30, "#ffc27a"); lamp((2.3, -0.5, 1.4), 22, "#ffd9a0"); lamp((-2.2, 0.2, 1.3), 22, "#dff2ff")
    else:
        pj, tuft = felt("#efb04a", 1.4), "#f7cd84"
        WAIT, CALL = clip == "wait", clip == "call"
        glad = near > (9 if CALL else 1) if not WAIT else near < 3
        nod = 0.07 * math.sin(near * 0.9) if glad else 0.16
        sh = person(3.02, 0.80, -0.70, 0.14, -0.42, (k // 2) % 8, ("open" if (k // 2) % 2 else "rest") if CALL and not glad and near >= 0 else "wide" if glad else "small" if WAIT else "rest", "proud" if glad else "care" if WAIT else "listen", (nod, 0, -0.05 if glad else -0.12), (0, 0) if glad else (-0.02, -0.05), pj, tuft)
        rug = felt("#cf5a3d", 1.1)
        blanket = slab(1.02, 3.05, -0.02, 1.58, -0.80, -0.55, rug, 0.12); fuzz(blanket, "#ee9474", 240, 0.05, 0.002, 6)
        for y in (0.55, 0.98):  # her legs under it
            b = strand([(3.0, y, -0.56), (2.5, y, -0.50), (2.05, y, -0.49), (1.55, y, -0.58)], 0.16, rug); ball((1.52, y, -0.56), (0.16, 0.2, 0.18), rug); ball((3.0, y, -0.56), 0.17, rug); fuzz(b, "#ee9474", 240, 0.04, 0.002, 7)
        cream_y = wind(yarn("#f6ead2"), 3)
        for k in range(6): dashes((1.2 + k * 0.33, -0.06, -0.76), (1.2 + k * 0.33, -0.06, -0.58), 2, cream_y, 0.014)
        limb([(3.40, 0.62, sh - 0.12), (3.46, 0.36, sh - 0.34), (3.36, 0.18, -0.24)], 0.115, pj, tuft)
        limb([(3.36, 0.18, -0.24), (3.22, 0.14, -0.25), (3.10, 0.12, -0.25)], 0.115, pj, tuft)
        limb([(3.10, 0.12, -0.25), (2.90, 0.10, -0.25), (2.66, 0.10, -0.25)], 0.092, skin, "#efc4a4"); hand((2.60, 0.10, -0.25), -1)
        if WAIT or CALL: redness((2.98, 0.10, -0.25), (2.70, 0.10, -0.25), 0.45 if CALL else ease((near + 1) / 13), WAIT and near > 8)
        out = 0.012 if WAIT or CALL else 0
        seam((3.00, 0.012 - out, -0.245), (2.68, 0.006 - out, -0.245), 4, 4)
        if CALL:
            ear = Vector((2.72, 0.46, sh + 0.33))
            limb([(2.86, 0.92, sh - 0.12), (2.62, 0.62, sh - 0.22), (2.68, 0.46, sh + 0.06)], 0.105, pj, tuft)
            limb([(2.68, 0.46, sh + 0.06), tuple(ear + Vector((-0.02, 0.0, -0.10)))], 0.08, skin, "#efc4a4"); ball(tuple(ear + Vector((-0.01, 0.0, -0.02))), (0.095, 0.075, 0.105), skin, seg=28)
            ph = empty(tuple(ear + Vector((0.03, -0.05, 0.02)))); ph.rotation_euler = (0.1, 0.22, -0.35)
            slab(-0.075, 0.075, -0.03, 0.03, -0.20, 0.20, felt("#1c3a5e", 2), 0.03, parent=ph); slab(-0.055, 0.055, -0.045, -0.025, -0.15, 0.15, felt("#bfe9da", 2), 0.008, parent=ph)
            for i in range(3):  # sound, in yarn, going out
                if near < 0 or (near // 2) % 4 <= i: continue
                q = 0.26 + 0.13 * i
                strand([(ear.x - q * math.cos(a_), 0.36, ear.z + 0.06 + q * math.sin(a_)) for a_ in [(-0.6 + 1.2 * n_ / 8) for n_ in range(9)]], 0.024, wind(yarn("#6a5cff"), 9))
        else:
            limb([(2.86, 0.98, sh - 0.12), (2.66, 0.80, sh - 0.38), (2.52, 0.62, -0.24)], 0.11, pj, tuft); hand((2.48, 0.60, -0.25), -1)
        if lamp_on: lamp((0.62, 0.35, 0.05), 42, "#ffc27a")
        lamp((2.3, -0.5, 1.4), 34 if lamp_on else 12, "#ffd9a0" if lamp_on else "#b9c8ff"); lamp((-2.2, 0.2, 1.3), 7, "#bfe0ff")
    t = 0 if HOME else 1 if clip in ("pat", "look") else ease((frame + 1) / PUSH)
    if HOME: x = 0
    else: x = -1.95 if WET else -0.88 if SINK else 2.35
    at = lambda a, b: a + (b - a) * t
    # the eye and the lens go together, so the walk in is even
    camera((at(0, x), at(-17.5, -9.0), at(2.3, 1.0)), (at(0, x), 0.4, at(0.98, 0.02 if SINK else 0.05)), lens=62 * ((108 if SINK else 78) / 62) ** t)
    light((-6, -8, 7), (0, 0, 0), {"wet": 420, "home": 380, "dry": 330}.get(clip, 420), 3, "#dcebff" if WET else "#ffe9cc")
    light((6, -7, 5), (1, 0, 0), 200, 3, "#cfe0ff")


if __name__ == "__main__":
    os.makedirs(o["out"], exist_ok=True)
    for clip in o.get("clip", "home,wet,dry,pat,wash,wait,look,call").split(","):
        for k in [int(x) for x in o["only"].split(",")] if o["only"] else range(LONG[clip]):
            path = os.path.join(o["out"], f"{clip}_{k:02d}.png")
            if os.path.exists(path): continue  # so it can go on where it stopped
            reset(1120, 700, o, transparent=False)
            bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
            scene(clip, k)
            render(path)
