"""Turns the frames of tonight.py into eight small clips and their pictures.
python blender/tonight_pack.py frames/tonight

The clips open on the lights going down over the patient standing at home, so
the change of room reads as one evening."""
import os, subprocess, sys
import cv2
from PIL import Image

src = sys.argv[1]
felt = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "felt")
W, H, FPS = 1120, 700, 12
TWOS = 14  # up to here every frame is new, and after it each one stays for two: the hand of stop motion


def frame(clip, k):
    return cv2.imread(f"{src}/{clip}_{k:02d}.png")


def dim(im, by):
    return cv2.convertScaleAbs(im, alpha=by)


def film(name, frames):
    path = f"{felt}/tonight-{name}.mp4"
    cmd = f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -an -c:v libx264 -preset veryslow -crf 27 -pix_fmt yuv420p -movflags +faststart"
    p = subprocess.Popen([*cmd.split(), path], stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait():
        sys.exit(f"ffmpeg failed on {name}")
    print(name, len(frames), "frames", os.path.getsize(path) // 1024, "KB")


def still(name, clip, k):
    im = Image.open(f"{src}/{clip}_{k:02d}.png").convert("RGB")
    im.save(f"{felt}/tonight-{name}.webp", quality=80, method=6)
    im.save(f"{felt}/tonight-{name}.avif", quality=58, speed=3)


long = {c: len([f for f in os.listdir(src) if f.startswith(c + "_")]) for c in ("home", "wet", "dry", "pat", "wash", "wait", "look", "call")}
home = [frame("home", k) for k in range(long["home"])]
film("home", [f for f in home for _ in range(2)])
still("home", "home", 0)
for clip in ("wet", "dry"):
    shots = [frame(clip, k) for k in range(long[clip])]
    out = [home[0], dim(home[0], 0.6), dim(home[0], 0.25), dim(shots[0], 0.3), dim(shots[0], 0.7)]
    for k, f in enumerate(shots):
        out += [f] * (1 if k < TWOS else 2)
    film(clip, out + [shots[-1]] * (30 if clip == "dry" else 4))  # time to read what it says
    still(clip, clip, long[clip] - 1)

# How to do it, slower so it can be copied: patting, and then washing around, twice.
pat = [frame("pat", k) for k in range(long["pat"])]
film("pat", [dim(pat[0], 0.3), dim(pat[0], 0.7)] + [f for f in pat for _ in range(3)])
still("pat", "pat", 6)
wash = [frame("wash", k) for k in range(long["wash"])]
again = wash[13:21]  # one full turn of the sponge
out = [dim(wash[0], 0.3), dim(wash[0], 0.7)] + wash[:10] + [f for f in wash[10:21] + again + wash[21:] for _ in range(3)]
film("wash", out + [wash[-1]] * 4)
still("wash", "wash", long["wash"] - 3)

# An infection: waiting, looking, and calling.
for clip in ("wait", "look", "call"):
    shots = [frame(clip, k) for k in range(long[clip])]
    slow = 0 if clip == "look" else 10  # the camera's walk in stays quick, and what happens after can be followed
    out = [dim(shots[0], 0.3), dim(shots[0], 0.7)] + shots[:slow] + [f for f in shots[slow:] for _ in range(3)]
    film(clip, out + [shots[-1]] * 6)
    still(clip, clip, long[clip] - 2)
