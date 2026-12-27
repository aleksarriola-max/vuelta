"""Takes every picture in the README again, from the local preview.

    npm run preview:local        # in another window, with PREVIEW_VOICE=1
    python scripts/shots.py      # needs playwright and ffmpeg
"""
import os, re, subprocess, tempfile
from playwright.sync_api import sync_playwright

SITE = "http://localhost:5199/#/"
DOCS = os.path.join(os.path.dirname(__file__), "..", "docs")
out = lambda name: os.path.join(DOCS, name)


def page(b, w=1280, h=800, scale=1.25, motion="reduce"):
    c = b.new_context(viewport={"width": w, "height": h}, locale="en-US", device_scale_factor=scale, reduced_motion=motion)
    return c.new_page()


def go(p, where):
    p.goto(SITE + where)
    p.reload()
    p.add_style_tag(content=".top{position:static!important}")  # or it lands in the middle of a tall picture
    p.wait_for_timeout(2500)


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--autoplay-policy=no-user-gesture-required"])

    p = page(b)
    go(p, "care/ankle")
    p.locator("#plan").screenshot(path=out("care.png"))

    go(p, "")
    p.locator(".web").scroll_into_view_if_needed()
    p.wait_for_timeout(1200)
    p.locator(".web").screenshot(path=out("thread.png"))
    p.locator(".homes-pick button").nth(1).click()
    p.wait_for_timeout(1500)
    p.locator(".homes").screenshot(path=out("homes.png"))

    # One patient: three right answers and the sheet
    p = page(b, 1280, 900)
    go(p, "demo")
    for i, sample in enumerate(["A wrong answer", "Very fast", "Strong accent", "Very fast"]):
        p.get_by_role("button", name="ready for the question").click()
        p.wait_for_timeout(1200)
        p.locator(".phone").get_by_role("button", name=sample).click()
        p.wait_for_timeout(900)
        if i == 1:
            p.evaluate("scrollTo(0,80)")
            p.wait_for_timeout(300)
            p.screenshot(path=out("demo.png"))
        yes = p.locator(".phone").get_by_role("button", name="Yes, that")
        if yes.count():
            yes.first.click()
        p.wait_for_timeout(2600)
        more = p.locator(".phone").get_by_role("button", name=re.compile("another way|Continue|how it went", re.I))
        if more.count():
            more.first.click()
            p.wait_for_timeout(1200)
    p.wait_for_timeout(1500)
    if p.locator(".phone .home-sheet").count():
        p.locator(".phone .home-sheet").first.screenshot(path=out("sheet.png"))
    else:
        print("no sheet:", p.locator(".phone").inner_text()[:300])

    # The evening shift, then its record
    p = page(b, 1280, 1000)
    go(p, "demo")
    p.get_by_role("button", name="Fill the evening shift").click()
    best = 0
    for _ in range(40):
        p.wait_for_timeout(700)
        talking = p.locator(".board .speaking").count()
        if talking > best:
            best = talking
            p.locator(".board").first.screenshot(path=out("evening.png"))
        if best >= 5:
            break
    print("talking at once:", best)
    p.wait_for_timeout(45000)
    p.get_by_role("link", name="Shift record").or_(p.get_by_role("button", name="Shift record")).first.click()
    p.wait_for_timeout(2500)
    q = p.context.pages[-1]
    q.screenshot(path=out("shift.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 1000})

    # The first screen, moving
    p = page(b, 1200, 740, 1, "no-preference")
    with tempfile.TemporaryDirectory() as d:
        p.goto(SITE)
        p.add_style_tag(content=".go,.opening~*{display:none!important}body{overflow:hidden}")
        p.wait_for_timeout(700)
        n = 0
        for i in range(230):
            if i == 25:
                p.get_by_role("button", name="a dangerous one").evaluate("b => b.click()")
            if i == 78:
                p.get_by_role("button", name="Hear it another way").evaluate("b => b.click()")
            if i == 125:
                p.get_by_role("button", name="Get the next question").evaluate("b => b.click()")
            if i == 138:
                p.get_by_role("button", name="a good answer").evaluate("b => b.click()")
            p.screenshot(path=f"{d}/{n:04}.jpg", type="jpeg", quality=92)
            n += 1
            p.wait_for_timeout(50)
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-framerate", "10", "-i", f"{d}/%04d.jpg", "-vf",
             "scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=256[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
             out("demo.gif")], check=True)
