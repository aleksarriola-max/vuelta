"""Films the real app. The microphone is simulated: words arrive the way AssemblyAI sends them."""
import json,sys,time,os,base64
from playwright.sync_api import sync_playwright
TEST=len(sys.argv)>1
CSS=""".top,.tour,footer,.pane-label button,.samples,.stage-controls,.fine,.demo ~ footer{display:none!important}
.demo{padding:26px 60px 0!important;max-width:none!important;align-items:start!important}
.clip .fine{display:none!important} body{overflow:hidden!important;background:#e4ece8!important}
.pane-label{font-size:1.1rem} .row-actions .ghost,.talk>.ghost,.phone .ghost,.phone .link{display:none!important}
.phone footer,.phone .source,.phone [class*=foot]{display:none!important}"""
FIRST=["I shower","I shower like always","I shower like always and wash it","I shower like always and wash it with soap"]
SECOND=["la seco","la seco con toquecitos","la seco con toquecitos, no rubbing"]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--force-device-scale-factor=1.2"])
    c=b.new_context(viewport={"width":1600,"height":800},device_scale_factor=1.2,locale="en-US"); g=c.new_page()
    say={"w":FIRST,"n":0}
    def ws(w):
        say["n"]=0
        def on(m):
            if isinstance(m,bytes):
                say["n"]+=1; k=say["n"]
                if k%6==0 and k//6<=len(say["w"]): w.send(json.dumps({"type":"Turn","turn_order":0,"transcript":say["w"][k//6-1],"end_of_turn":k//6==len(say["w"])}))
            else: w.send(json.dumps({"type":"Termination"}))
        w.on_message(on)
    g.route_web_socket("**/v3/ws**",ws)
    s=c.new_cdp_session(g); frames=[]; marks={}
    def got(e):
        s.send("Page.screencastFrameAck",{"sessionId":e["sessionId"]})
        fn=f"./film-tmp/raw/{len(frames):05d}.jpg"; open(fn,"wb").write(base64.b64decode(e["data"])); frames.append((e["metadata"]["timestamp"],fn))
    s.on("Page.screencastFrame",got)
    os.makedirs("./film-tmp/raw",exist_ok=True)
    def mark(n): marks[n]=time.time(); (g.screenshot(path=f"./film-tmp/t_{n}.png") if TEST else None)
    w=g.wait_for_timeout
    g.goto("http://localhost:5199/#/demo"); g.wait_for_selector(".phone h2"); g.add_style_tag(content=CSS); g.evaluate("scrollTo(0,0);window.scrollTo=()=>{};Element.prototype.scrollIntoView=()=>{}")
    w(2500)
    if not TEST: s.send("Page.startScreencast",{"format":"jpeg","quality":92,"maxWidth":1920,"maxHeight":960,"everyNthFrame":1})
    mark("explain"); w(7200)
    g.click("text=I'm ready"); mark("ask"); w(3200)
    g.click("text=Answer out loud") if g.locator("text=Answer out loud").count() else g.click(".mic"); mark("speak1"); w(4300); mark("heard1"); g.click(".talk .primary"); g.wait_for_selector("text=Yes, that's it"); w(2300)
    mark("read1"); g.click("text=Yes, that's it"); g.wait_for_selector(".says-verdict"); w(1500); mark("open"); w(3400)
    g.click("text=Explain it another way"); w(1500); mark("again"); w(7500)
    say["w"]=SECOND
    g.click("text=I'm ready"); mark("ask2"); w(3000)
    g.click(".mic"); mark("speak2"); w(3400); mark("heard2"); g.click(".talk .primary"); g.wait_for_selector("text=Yes, that's it"); w(2200)
    mark("read2"); g.click("text=Yes, that's it"); g.wait_for_selector(".says-verdict"); mark("sew"); w(3300); mark("sewn"); w(3000)
    g.click(".phone .primary"); w(600); g.click(".board >> text=Fill the evening shift"); mark("shift"); w(34000 if not TEST else 26000); mark("end")
    if not TEST: s.send("Page.stopScreencast")
    json.dump({"frames":frames,"marks":marks},open("./film-tmp/take.json","w")); print(len(frames)); b.close()
