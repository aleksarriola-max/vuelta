"""From a mouth to the nurse, on the live site. A browser with a recorded voice for a microphone
answers Alma out loud. Everything else is real: AssemblyAI's ear and voice, Convex, the board.

    ASSEMBLYAI_API_KEY=... python ear/live.py
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

from playwright.sync_api import sync_playwright

SITE = "https://rare-lion-544.convex.site"
KEY = os.environ.get("ASSEMBLYAI_API_KEY")
if not KEY:
    sys.exit(print("No key, nothing to do."))
SAY = [
    ("wrong", "aai-nancy", "English", "I'll take a shower tonight like always.", "Not yet"),
    ("mixed", "aai-malvina", "Spanish", "No me voy a bañar hoy, I'll keep it dry.", None),
]
os.makedirs("/tmp/live", exist_ok=True)


def record(name, voice, language, text):
    body = json.dumps({"text": text, "voice_id": voice, "language": language, "encoding": "mp3", "stream": False})
    ask = urllib.request.Request(
        "https://tts.us.assemblyai.com/v1/speech",
        body.encode(),
        {"authorization": KEY, "content-type": "application/json"},
    )
    for wait in (15, 30, 60, None):
        try:
            open(f"/tmp/live/{name}.mp3", "wb").write(urllib.request.urlopen(ask).read())
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 or wait is None:
                raise
            time.sleep(wait)
    # A second of room before and after, as when a person takes a breath.
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", f"/tmp/live/{name}.mp3", "-af", "adelay=1200,apad=pad_dur=20"]
        + ["-ar", "48000", "-ac", "1", f"/tmp/live/{name}.wav"],
        check=True,
    )


bad = 0
with sync_playwright() as p:
    for name, voice, language, text, _ in SAY:
        record(name, voice, language, text)
        b = p.chromium.launch(
            args=[
                "--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream",
                f"--use-file-for-fake-audio-capture=/tmp/live/{name}.wav%noloop",
                "--autoplay-policy=no-user-gesture-required",
            ]
        )
        g = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US").new_page()
        errors, heard_by, played = [], [], []
        g.on("console", lambda m: m.type == "error" and errors.append(m.text[:200]))
        g.on("websocket", lambda w: "assemblyai" in w.url and heard_by.append("AssemblyAI"))
        # Her own voice, not the video: only files of sound count.
        g.on(
            "response",
            lambda r: "/api/storage/" in r.url
            and "audio" in r.headers.get("content-type", "")
            and played.append(r.status),
        )
        g.goto(f"{SITE}/#/judge")
        g.wait_for_selector(".to-question", timeout=30000)
        # In English her first explanation is a video with its own controls. In any other case she has a sound button.
        clip = g.locator(".phone video[controls]")
        if clip.count():
            clip.first.evaluate("v => v.play()")
        else:
            g.get_by_role("button", name="Turn on sound").click()
        g.wait_for_timeout(4000)
        g.click(".to-question")
        g.wait_for_selector(".mic")
        t = time.time()
        g.click(".mic")
        g.wait_for_timeout(6500)
        g.screenshot(path=f"/tmp/live/{name}-1.png")
        on_board = g.locator(".board").inner_text()
        g.locator(".talk .primary").first.click()
        g.locator('.phone button', has_text="Yes, that's it").wait_for(timeout=15000)
        words = g.locator(".talk").inner_text()
        g.locator('.phone button', has_text="Yes, that's it").click()
        try:
            g.wait_for_selector(".says-verdict", timeout=12000)
            verdict = g.locator(".says-verdict").inner_text()
        except Exception:  # Alma may ask for the other half instead of deciding
            verdict = "NO DECISION: " + g.locator(".phone").inner_text()[:600]
        g.wait_for_timeout(1500)
        g.screenshot(path=f"/tmp/live/{name}-2.png")
        out = dict(said=text, screen=words[:400], verdict=verdict[:700], heard_by=heard_by, alma=played, errors=errors)
        out["board_while_speaking"] = [x for x in on_board.split("\n") if len(x) > 20][:4]
        print(json.dumps(out, ensure_ascii=False))
        bad += not heard_by or not played
        b.close()
sys.exit(bad)
