"""Felt, yarn and light: the small sewn world every Vuelta animation is made of."""
import math, os, sys
import bpy
import numpy as np
from mathutils import Vector

FPS = 12  # stop motion: few frames, on purpose


def hexc(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def args():
    """--out DIR --scale 1.0 --samples 96 --only 0,12"""
    a = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    o = {"out": "/tmp/r", "scale": "1", "samples": "96", "only": ""}
    for i in range(0, len(a) - 1, 2):
        o[a[i].lstrip("-")] = a[i + 1]
    return o


def reset(w, h, o, transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                s.cycles.device = "GPU"
                break
        except TypeError:
            pass
    s.cycles.samples = int(o["samples"])
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = int(float(o["scale"]) * 100)
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    s.view_settings.view_transform = "Standard"
    s.render.fps = FPS
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = hexc("#dfece8")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    s.world = w
    return s


def light(loc, target, power, size, color="#ffffff"):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.size, d.color = power, size, hexc(color)[:3]
    ob = bpy.data.objects.new("l", d)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)
    return ob


def camera(loc, target, ortho=None, lens=50):
    d = bpy.data.cameras.new("c")
    if ortho:
        d.type, d.ortho_scale = "ORTHO", ortho
    d.lens = lens
    ob = bpy.data.objects.new("c", d)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


_mats = {}


def felt(color, scale=1.0, name=None):
    """Pressed wool: matte, mottled, with a soft bright rim."""
    key = (color, scale, name)
    if key in _mats:
        try:
            _mats[key].name
            return _mats[key]
        except ReferenceError:
            pass
    m = bpy.data.materials.new(name or f"felt {color}")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = 1
    p.inputs["Specular IOR Level"].default_value = 0.1
    p.inputs["Sheen Weight"].default_value = 0.35
    p.inputs["Sheen Roughness"].default_value = 0.5
    tc = n.new("ShaderNodeTexCoord")
    base = n.new("ShaderNodeRGB")
    base.name = "base"
    base.outputs[0].default_value = hexc(color)
    blot = n.new("ShaderNodeTexNoise")
    blot.inputs["Scale"].default_value = 14 * scale
    blot.inputs["Detail"].default_value = 6
    fib = n.new("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 95 * scale
    fib.inputs["Detail"].default_value = 4
    fib.inputs["Distortion"].default_value = 2.5
    hsv = n.new("ShaderNodeHueSaturation")
    mr = n.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 0.3, 0.7
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 0.8, 1.14
    add = n.new("ShaderNodeMath")
    add.operation = "ADD"
    half = n.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.5
    l.new(blot.outputs[0], add.inputs[0])
    l.new(fib.outputs[0], add.inputs[1])
    l.new(add.outputs[0], half.inputs[0])
    l.new(half.outputs[0], mr.inputs[0])
    l.new(mr.outputs[0], hsv.inputs["Value"])
    l.new(base.outputs[0], hsv.inputs["Color"])
    l.new(hsv.outputs[0], p.inputs["Base Color"])
    b = n.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.55
    b.inputs["Distance"].default_value = 0.02 / scale
    l.new(fib.outputs[0], b.inputs["Height"])
    l.new(b.outputs[0], p.inputs["Normal"])
    for t in (blot, fib):
        l.new(tc.outputs["Object"], t.inputs["Vector"])
    _mats[key] = m
    return m


def yarn(color):
    """Two-ply thread: a stripe that winds around the strand."""
    m = bpy.data.materials.new(f"yarn {color}")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(color)
    p.inputs["Roughness"].default_value = 0.8
    p.inputs["Sheen Weight"].default_value = 0.12
    p.inputs["Specular IOR Level"].default_value = 0.25
    uv = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ")
    a = n.new("ShaderNodeMath")
    a.operation = "MULTIPLY"
    a.name = "twists"
    a.inputs[1].default_value = 40
    s = n.new("ShaderNodeMath")
    s.operation = "MULTIPLY_ADD"
    s.inputs[1].default_value = 2
    sn = n.new("ShaderNodeMath")
    sn.operation = "SINE"
    k = n.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    k.inputs[1].default_value = math.tau
    l.new(uv.outputs["UV"], sep.inputs[0])
    l.new(sep.outputs[0], a.inputs[0])
    l.new(sep.outputs[1], s.inputs[0])
    l.new(a.outputs[0], s.inputs[2])
    l.new(s.outputs[0], k.inputs[0])
    l.new(k.outputs[0], sn.inputs[0])
    b = n.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.8
    b.inputs["Distance"].default_value = 0.01
    l.new(sn.outputs[0], b.inputs["Height"])
    l.new(b.outputs[0], p.inputs["Normal"])
    return m


def shiny(color, rough=0.2, metal=0.0):
    m = bpy.data.materials.new(f"shiny {color}")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m


def mesh(name, verts, faces, mat, smooth=True):
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.update()
    if smooth:
        d.polygons.foreach_set("use_smooth", [True] * len(d.polygons))
    ob = bpy.data.objects.new(name, d)
    if mat:
        d.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    return ob


def ball(loc, size, mat, name="ball", seg=48, parent=None):
    """An ellipsoid. `size` is the half-extent on each axis."""
    r = seg // 2
    v = [
        (math.sin(math.pi * i / r) * math.cos(math.tau * j / seg), math.sin(math.pi * i / r) * math.sin(math.tau * j / seg), math.cos(math.pi * i / r))
        for i in range(r + 1)
        for j in range(seg)
    ]
    f = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(r) for j in range(seg)]
    s = (size,) * 3 if isinstance(size, (int, float)) else size
    ob = mesh(name, [(a * s[0], b * s[1], c * s[2]) for a, b, c in v], f, mat)
    ob.location = loc
    ob.parent = parent
    return ob


def strand(points, radius, mat, name="strand", parent=None, cyclic=False, smooth=True):
    d = bpy.data.curves.new(name, "CURVE")
    d.dimensions = "3D"
    d.bevel_depth, d.bevel_resolution = radius, 4
    d.use_fill_caps = True
    sp = d.splines.new("NURBS" if smooth else "POLY")
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (*q, 1)
    if smooth:
        sp.order_u, sp.use_endpoint_u, sp.resolution_u = 3, True, 6
    sp.use_cyclic_u = cyclic
    d.materials.append(mat)
    ob = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    return ob


def cutout(outline, thick, mat, name="cutout", loc=(0, 0, 0), rot=(0, 0, 0), parent=None, puff=0.02):
    """A shape cut from thick felt: flat outline in XY, soft edges."""
    d = bpy.data.curves.new(name, "CURVE")
    d.dimensions, d.fill_mode = "2D", "BOTH"
    d.extrude, d.bevel_depth, d.bevel_resolution = max(0.001, thick / 2 - puff), puff, 4
    d.offset = -puff
    sp = d.splines.new("POLY")
    sp.points.add(len(outline) - 1)
    for p, q in zip(sp.points, outline):
        p.co = (q[0], q[1], 0, 1)
    sp.use_cyclic_u = True
    d.materials.append(mat)
    ob = bpy.data.objects.new(name, d)
    ob.location, ob.rotation_euler, ob.parent = loc, rot, parent
    bpy.context.collection.objects.link(ob)
    return ob


def rounded(w, h, r, n=8):
    pts = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return pts


def fuzz(ob, color, density, length=0.03, radius=0.0016, seed=1):
    """Loose fibers that catch the light. This is what makes it read as wool.
    `density` is fibers per square unit."""
    rng = np.random.default_rng(seed)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    tri = np.empty(len(me.loop_triangles) * 3, dtype=int)
    me.loop_triangles.foreach_get("vertices", tri)
    T = co.reshape(-1, 3)[tri.reshape(-1, 3)]
    ev.to_mesh_clear()
    N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    A = np.linalg.norm(N, axis=1)
    count = max(1, int(A.sum() / 2 * density))
    pick = rng.choice(len(T), count, p=A / A.sum())
    n = N[pick] / A[pick][:, None]
    r1, r2 = np.sqrt(rng.random(count))[:, None], rng.random(count)[:, None]
    root = T[pick, 0] * (1 - r1) + T[pick, 1] * r1 * (1 - r2) + T[pick, 2] * r1 * r2
    side = rng.normal(size=(count, 3))
    side -= n * (side * n).sum(1)[:, None]
    side /= np.linalg.norm(side, axis=1)[:, None]
    bend = rng.normal(size=(count, 3)) * 0.35
    L = length * rng.uniform(0.4, 1.3, count)[:, None]
    P = np.stack([root, root + L * (n * 0.45 + side * 0.4), root + L * (n * 0.55 + side * 0.9 + bend)], 1)
    c = bpy.data.hair_curves.new("fuzz")
    c.add_curves([3] * count)
    c.attributes["position"].data.foreach_set("vector", P.astype("f").ravel())
    rad = c.attributes.get("radius") or c.attributes.new("radius", "FLOAT", "POINT")
    rad.data.foreach_set("value", np.tile([radius, radius * 0.8, radius * 0.3], count).astype("f"))
    m = bpy.data.materials.new(f"fiber {color}")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(color)
    p.inputs["Roughness"].default_value = 1
    p.inputs["Specular IOR Level"].default_value = 0.1
    c.materials.append(m)
    hair = bpy.data.objects.new("fuzz", c)
    hair.parent = ob
    bpy.context.collection.objects.link(hair)
    return hair


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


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
