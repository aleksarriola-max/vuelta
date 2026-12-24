"""Films the real app from the local preview. The microphone is simulated: words arrive the way AssemblyAI sends them."""
import base64, json, os, sys, time
from playwright.sync_api import sync_playwright
TEST = len(sys.argv) > 1
OUT = "./film-tmp"
os.makedirs(f"{OUT}/raw", exist_ok=True)
CSS = """.top nav,.sound,.langs,.tour,.site-foot,.samples,.stage-controls,.clip .fine,.phone footer,.phone .talk>.fine,.phone .ask-open,.board .to-shift{display:none!important}
.demo{padding-top:26px!important} body{overflow:hidden!important}
.go,.opening~*{display:none!important}
.phone{zoom:.83}.phone .windows{width:58%}.phone .screen>.lead~p{display:none}
#cur{position:fixed;z-index:99;left:900px;top:560px;width:34px;height:34px;margin:-6px 0 0 -8px;transition:left .7s cubic-bezier(.4,0,.2,1),top .7s cubic-bezier(.4,0,.2,1),transform .12s;pointer-events:none;filter:drop-shadow(0 3px 4px #0008)}
#cur.tap{transform:scale(.78)}"""
CUR = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 2.500v17l4.600-4.200 2.900 6.500 3-1.300-2.900-6.400 6.300-.5z" fill="#fff" stroke="#12201d" stroke-width="1.400" stroke-linejoin="round"/></svg>'
FIRST = ["I shower", "I shower like", "I shower like always", "I shower like always and wash it"]
SECOND = ["la seco", "la seco con toquecitos", "la seco con toquecitos, I don't", "la seco con toquecitos, I don't rub it"]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--force-device-scale-factor=1.2"])
    c = b.new_context(viewport={"width": 1600, "height": 800}, device_scale_factor=1.2, locale="en-US")
    g = c.new_page()
    g.on("pageerror", lambda e: print("ERR", e))
    say = {"w": FIRST, "n": 0}
    def ws(w):
        say["n"] = 0
        def on(m):
            if isinstance(m, bytes):
                say["n"] += 1
                k = say["n"]
                if k % 6 == 0 and k // 6 <= len(say["w"]):
                    w.send(json.dumps({"type": "Turn", "turn_order": 0, "transcript": say["w"][k // 6 - 1], "end_of_turn": k // 6 == len(say["w"])}))
            else:
                w.send(json.dumps({"type": "Termination"}))
        w.on_message(on)
    g.route_web_socket("**/v3/ws**", ws)
    s = c.new_cdp_session(g)
    frames, marks = [], {}
    def got(e):
        s.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        fn = f"{OUT}/raw/{len(frames):05d}.jpg"
        open(fn, "wb").write(base64.b64decode(e["data"]))
        frames.append((e["metadata"]["timestamp"], fn))
    s.on("Page.screencastFrame", got)
    w = g.wait_for_timeout
    def mark(n):
        marks[n] = time.time()
        if TEST: g.screenshot(path=f"{OUT}/t_{len(marks):02d}_{n}.png")
    def dress():
        g.add_style_tag(content=CSS)
        g.evaluate("h=>{scrollTo(0,0);window.scrollTo=()=>{};Element.prototype.scrollIntoView=()=>{};const d=document.createElement('div');d.id='cur';d.innerHTML=h;document.body.append(d)}", CUR)
    def tap(target):
        el = g.locator(target).first
        r = el.bounding_box()
        g.evaluate("([x,y])=>{const c=document.getElementById('cur');c.style.left=x+'px';c.style.top=y+'px'}", [r["x"] + r["width"] / 2, r["y"] + r["height"] / 2])
        w(780)
        g.evaluate("document.getElementById('cur').classList.add('tap')")
        el.click()
        w(130)
        g.evaluate("document.getElementById('cur').classList.remove('tap')")
    # 1. the first screen
    g.goto("http://localhost:5199/")
    g.wait_for_selector(".tonight video.on")
    dress(); w(500)
    s.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": 1920, "maxHeight": 960, "everyNthFrame": 1})
    mark("home"); w(300)
    tap("text=a dangerous one"); mark("wrong"); w(6300)
    tap("text=Hear it another way"); mark("again"); w(4600)
    tap("text=Get the next question"); mark("ask"); w(1500)
    tap("text=a good answer"); mark("right"); w(12500); mark("lit")
    # 2. one patient, out loud
    g.goto("http://localhost:5199/#/demo"); g.reload(); g.wait_for_selector(".phone h2"); dress(); g.add_style_tag(content=".top{display:none!important}"); w(1200)
    mark("explain"); w(3600)
    tap("text=I'm ready"); mark("q1"); w(1800)
    tap(".mic"); mark("speak1"); w(3600); g.click(".talk .primary"); g.wait_for_selector("text=Yes, that's it"); mark("read1"); w(1500)
    tap("text=Yes, that's it"); g.wait_for_selector(".says-verdict"); mark("open"); w(5600)
    tap(".phone .screen .primary"); mark("other"); w(3200)
    tap("text=I'm ready"); say["w"] = SECOND; mark("q2"); w(1500)
    tap(".mic"); mark("speak2"); w(3600); g.click(".talk .primary"); g.wait_for_selector("text=Yes, that's it"); mark("read2"); w(1300)
    tap("text=Yes, that's it"); g.wait_for_selector(".says-verdict"); mark("sew"); w(6500); mark("sewn")
    # 3. the whole evening
    tap(".board-head .primary"); w(500)
    g.add_style_tag(content=".pane-phone,.pane-board .pane-label,.demo>svg,.thread,[class*=thread]{display:none!important}.demo{grid-template-columns:minmax(0,1fr)!important}.pane-board{width:78%;margin:0 auto;zoom:.74}.walls i:last-child{opacity:0}.walls i:first-child{width:100%!important}.board .mine .topics{display:none}")
    mark("shift"); w(16000); mark("busy")
    g.wait_for_selector(".needs-call .primary", timeout=60000); w(17000 if TEST else 19000); mark("call"); w(1200)
    tap(".needs-call .primary"); mark("clear"); w(3500); mark("end")
    s.send("Page.stopScreencast")
    json.dump({"frames": frames, "marks": marks}, open(f"{OUT}/take.json", "w"))
    print(len(frames), {k: round(v - marks["home"], 1) for k, v in marks.items()})
    b.close()
