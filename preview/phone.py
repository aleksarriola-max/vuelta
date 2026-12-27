"""Walks the judges' path on a simulated iPhone and fails if what they need is out of sight.

    npm run preview:local                # in another window
    python preview/phone.py en           # or es. Needs playwright
"""
import re, sys
from playwright.sync_api import sync_playwright

es = sys.argv[1:] == ["es"]
L = lambda en, sp: sp if es else en
READY, WRONG, FAST = L("I'm ready for the question", "Listo para la pregunta"), L("A wrong answer", "Respuesta equivocada"), L("Very fast", "Muy rápido")
bad = []

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    kind = {k: v for k, v in pw.devices["iPhone 13"].items() if k != "default_browser_type"}

    def visit():
        p = b.new_context(**kind, locale=L("en-US", "es-US")).new_page()
        p.on("pageerror", lambda e: bad.append(f"error: {e}"))
        p.goto("http://localhost:5199/#/judge")
        p.wait_for_selector(".to-question")
        p.wait_for_timeout(1500)
        return p

    def seen(p, what, name):
        box = what.first.bounding_box() if what.count() else None
        ok = box and box["y"] >= 0 and box["y"] + box["height"] <= p.evaluate("innerHeight")
        print("ok " if ok else "BAD", name)
        ok or bad.append(name)

    def press(p, name):
        p.get_by_role("button", name=re.compile(name)).first.click()
        p.wait_for_timeout(1500)

    p = visit()
    phone = p.locator(".phone")
    seen(p, phone.locator(".caption"), "Alma's words")
    seen(p, phone.get_by_role("button", name=L("Turn on sound", "Activar sonido")), "her sound button")
    seen(p, p.locator(".to-question"), "the button to go on")
    for answer in (WRONG, FAST):
        press(p, READY)
        seen(p, p.locator(".mic"), "the microphone")
        press(p, answer)
        seen(p, p.locator(".talk blockquote"), "what she heard")
        press(p, L("Yes, that", "Sí, eso"))
        seen(p, phone.locator(".says-verdict"), "what she says")
        seen(p, phone.locator(".screen > button.primary"), "the button to go on")
        if answer == WRONG:
            phone.locator(".screen > button.primary").first.click()
            p.wait_for_timeout(1500)
    seen(p, p.locator(".to-board"), "the way to the nurse's board")
    p.locator(".to-board").click()
    p.wait_for_timeout(800)
    seen(p, p.get_by_role("button", name=L("Fill the evening shift", "Llenar el turno de la noche")), "the evening shift")
    press(p, L("Fill the evening shift", "Llenar el turno de la noche"))
    seen(p, p.locator(".judge.ran h2"), "what really ran")

    # A laptop: the card with the step floats, and must not leave the last button under it.
    for w, h in ((1440, 900), (1366, 650), (1024, 768)):
        p = b.new_context(viewport={"width": w, "height": h}, locale=L("en-US", "es-US")).new_page()
        p.goto("http://localhost:5199/#/judge")
        p.wait_for_selector(".to-question")
        p.wait_for_timeout(1500)
        for answer in (WRONG, FAST):
            press(p, READY)
            press(p, answer)
            press(p, L("Yes, that", "Sí, eso"))
            if answer == WRONG:
                p.locator(".phone .screen > button.primary").first.click()
                p.wait_for_timeout(1500)
        p.locator(".to-board").click()
        p.wait_for_timeout(800)
        fill = p.get_by_role("button", name=L("Fill the evening shift", "Llenar el turno de la noche"))
        seen(p, fill, f"the evening shift, {w} by {h}")
        free = fill.evaluate(
            "b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }"
        )
        free or bad.append(f"something covers the evening shift, {w} by {h}")

    # A phone with the microphone blocked: her second question still has to show.
    p = visit()
    press(p, READY)
    p.locator(".mic").click()
    p.wait_for_timeout(2500)
    why = p.locator(".nurse-says").first.inner_text()
    p.locator(".talk textarea").fill("I keep it dry but I take a sitz bath")
    # A real press, held as long as a finger does. Something that shows up under it would steal it.
    p.locator(".talk form button").scroll_into_view_if_needed()
    box = p.locator(".talk form button").bounding_box()
    p.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.mouse.down()
    p.wait_for_timeout(120)
    p.mouse.up()
    p.wait_for_timeout(1200)
    if p.locator(".talk blockquote").count():
        press(p, L("Yes, that", "Sí, eso"))
    asks = p.locator(".nurse-says").first.inner_text()
    print("ok " if asks != why else "BAD", "with no microphone she asks:", asks)
    asks != why or bad.append("her question, with no microphone")
    b.close()

sys.exit("\n".join(bad) or 0)
