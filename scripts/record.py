"""Records docs/demo.gif from the local preview. Needs: npm run preview:local, playwright, ffmpeg."""
import glob, os, subprocess, tempfile
from playwright.sync_api import sync_playwright

URL = "http://localhost:5199/"
out = tempfile.mkdtemp()
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 1200, "height": 760}, locale="en-US", record_video_dir=out, record_video_size={"width": 1200, "height": 760})
    g = c.new_page()
    w = g.wait_for_timeout
    g.goto(URL); g.wait_for_selector(".scene"); w(1800)
    g.click("text=Try the demo"); g.wait_for_selector(".phone h2"); w(1600)
    g.click("text=I'm ready"); g.wait_for_selector(".options"); w(1500)
    g.click(".options >> text=Shower as usual"); g.wait_for_selector(".picked"); w(2200)
    g.click("text=Explain it another way"); w(1800)
    g.click("text=I'm ready"); g.wait_for_selector(".options"); w(900)
    g.click(".options >> text=Pat them dry"); g.wait_for_selector(".picked.good"); w(2000)
    g.click("nav >> text=The crew"); g.wait_for_selector(".controls"); w(900)
    g.click(".controls button"); g.wait_for_selector(".decision", timeout=20000)
    g.locator(".trail").scroll_into_view_if_needed(); w(2500)
    g.click("nav >> text=Guardrails"); g.wait_for_selector(".lab"); w(1500)
    for name in ["Lose the", "Prescribe", "A good script"]:
        g.click(f"text={name}"); w(1500)
    c.close(); b.close()
video = glob.glob(out + "/*.webm")[0]
os.makedirs("docs", exist_ok=True)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "0.6", "-i", video, "-vf", "fps=7,scale=840:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none", "docs/demo.gif"], check=True)
