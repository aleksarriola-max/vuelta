"""Makes the light pictures that show while the full sheets arrive, from what
pack.py already wrote.   python blender/stills.py

A sheet can't paint until all of it is here. On a slow phone that is seconds of
nothing, so each one has a small stand-in with only its resting frames."""
import os
from PIL import Image

felt = os.path.join(os.path.dirname(__file__), "..", "public", "felt")
kb = lambda p: os.path.getsize(p) // 1024


def still(name, cols, rows, frames, width, quality=50):
    sheet = Image.open(f"{felt}/{name}.webp")
    w, h = sheet.width // cols, sheet.height // rows
    height = round(h * width / w)
    out = Image.new(sheet.mode, (width, height * len(frames)))
    for i, f in enumerate(frames):
        x, y = f % cols * w, f // cols * h
        out.paste(sheet.crop((x, y, x + w, y + h)).resize((width, height), Image.LANCZOS), (0, i * height))
    for kind, q in (("webp", quality + 18), ("avif", quality)):
        p = f"{felt}/{name}-still.{kind}"
        out.save(p, quality=q, **({"method": 6} if kind == "webp" else {"speed": 3}))
        print(name, out.size, kind, kb(p), "KB")


# The frames each one rests on. src/felt.ts knows them too.
still("suture", 4, 15, [0, 8, 32, 58], 640)
still("nurse", 10, 8, [0, 60, 64, 68], 400)
still("face", 10, 8, [0, 60, 64, 68], 160)
for scene, frame in (("dry", 8), ("signs", 24), ("call", 8)):
    still(scene, 6, 6, [frame], 560)

# The hundred homes: dark, then lit in three colours, side by side.
homes = os.path.join(os.path.dirname(__file__), "..", "frames", "homes")
if os.path.exists(f"{homes}/dark.png"):
    row = Image.new("RGBA", (4 * 144, 144))
    for i, n in enumerate(("dark", "rust", "violet", "green")):
        one = Image.open(f"{homes}/{n}.png").convert("RGBA")
        side = one.width  # square, from the roof down
        one = one.crop((0, one.height - side - 8, side, one.height - 8))
        row.paste(one.resize((144, 144), Image.LANCZOS), (i * 144, 0))
    row.save(f"{felt}/homes.webp", quality=84, method=6)
    print("homes", kb(f"{felt}/homes.webp"), "KB")

for name in ("street-off", "street-on"):
    im = Image.open(f"{felt}/{name}.webp")
    im.save(f"{felt}/{name}.avif", quality=52, speed=3)
    print(name, im.size, kb(f"{felt}/{name}.avif"), "KB")
doll = Image.open(f"{felt}/doll.webp")
doll.resize((600, 800), Image.LANCZOS).save(f"{felt}/doll-small.webp", quality=80, method=6)
print("doll-small", kb(f"{felt}/doll-small.webp"), "KB")

# Phones get Alma at the size they show her. Same frames, a third less to download.
nurse = Image.open(f"{felt}/nurse.webp")
small = nurse.resize((3200, 2560), Image.LANCZOS)
small.save(f"{felt}/nurse-small.webp", quality=66, method=6, alpha_quality=80)
small.save(f"{felt}/nurse-small.avif", quality=46, speed=3)
print("nurse-small", kb(f"{felt}/nurse-small.webp"), kb(f"{felt}/nurse-small.avif"), "KB")
band = Image.open(f"{felt}/suture-small.webp")
band.save(f"{felt}/suture-small.avif", quality=30, speed=2)
print("suture-small", band.size, kb(f"{felt}/suture-small.avif"), "KB")
