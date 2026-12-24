"""Packs rendered frames into what the site loads: sheets of frames, and one
short film for the home page.   python blender/pack.py FRAMES_DIR"""
import glob, os, subprocess, sys
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), "..", "public", "felt")
film = os.path.join(os.path.dirname(__file__), "film", "art")
os.makedirs(out, exist_ok=True)
os.makedirs(film, exist_ok=True)


def sheet(name, cols, size, quality, crop=None, to=None):
    files = sorted(glob.glob(f"{src}/{name}/{name}_*.png"))
    if not files:
        return print("missing", name)
    rows = -(-len(files) // cols)
    first = Image.open(files[0])
    im = Image.new(first.mode, (cols * size[0], rows * size[1]))
    for i, f in enumerate(files):
        fr = Image.open(f)
        im.paste(fr.crop(crop).resize(size, Image.LANCZOS) if crop else fr.resize(size, Image.LANCZOS), (i % cols * size[0], i // cols * size[1]))
    p = f"{out}/{to or name}.webp"
    im.save(p, quality=quality, method=6, alpha_quality=80)
    small = p.replace(".webp", ".avif")
    im.save(small, quality=quality - 22, speed=4)
    print(to or name, len(files), im.size, os.path.getsize(p) // 1024, "KB webp", os.path.getsize(small) // 1024, "KB avif")


sheet("nurse", 10, (160, 160), 72, crop=(113, 4, 415, 306), to="face")  # beside what she says
sheet("nurse", 10, (440, 440), 74)
if os.path.exists(f"{src}/alma/alma.png"):
    Image.open(f"{src}/alma/alma.png").save(f"{out}/alma.png", optimize=True)
for scene in ("dry", "signs", "call"):
    sheet(scene, 6, (640, 480), 76)
hero = sorted(glob.glob(f"{src}/hero/hero_*.png"))
if hero:
    Image.open(hero[0]).save(f"{film}/hero.webp", quality=84, method=6)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "12", "-i", f"{src}/hero/hero_%03d.png", "-c:v", "libx264", "-preset", "veryslow", "-crf", "21", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709", "-movflags", "+faststart", "-an", f"{film}/hero.mp4"], check=True)
    print("hero", os.path.getsize(f"{film}/hero.mp4") // 1024, "KB")
for n in ("off", "on"):
    if os.path.exists(f"{src}/stage/street_{n}.png"):
        Image.open(f"{src}/stage/street_{n}.png").convert("RGB").save(f"{out}/street-{n}.webp", quality=80, method=6)
for n in ("ward", "home"):
    if os.path.exists(f"{src}/rooms/room_{n}.png"):
        Image.open(f"{src}/rooms/room_{n}.png").convert("RGB").crop((0, 135, 1400, 980)).save(f"{out}/room-{n}.webp", quality=80, method=6)  # the lamps stay above the page, only their light shows

# The four people the thread joins.
for who in ("nurse", "patient", "family", "doctor"):
    if os.path.exists(f"{src}/people/{who}.png"):
        Image.open(f"{src}/people/{who}.png").save(f"{out}/person-{who}.webp", quality=82, method=6)

# The doll is one still picture.
if os.path.exists(f"{src}/doll/doll.png"):
    d = Image.open(f"{src}/doll/doll.png")
    d.save(f"{out}/doll.webp", quality=84, method=6)

# The house on the board: seven pictures, one under another.
panes = [f"{src}/windows/windows_{i}.png" for i in range(7)]
if all(map(os.path.exists, panes)):
    tall = Image.new("RGBA", (780, 260 * 7))
    for i, p in enumerate(panes):
        tall.paste(Image.open(p).resize((780, 260), Image.LANCZOS), (0, 260 * i))
    tall.save(f"{out}/windows.webp", quality=78, method=6, alpha_quality=80)
    print("windows", os.path.getsize(f"{out}/windows.webp") // 1024, "KB")
