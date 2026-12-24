"""Makes the cover and the picture for links.

    blender -b -P blender/tonight.py -- --out frames/cover --clip home --only 0 --scale 1.45 --samples 32
    python scripts/cover.py      # needs playwright and pillow
"""
import base64, glob, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
def font(p): return base64.b64encode(open(sorted([x for x in glob.glob("node_modules/@fontsource*/**/*.woff2",recursive=True) if p in x],key=len)[0],"rb").read()).decode()
img=lambda p: "data:image/png;base64,"+base64.b64encode(open(p,"rb").read()).decode()
css=f"@font-face{{font-family:B;src:url(data:font/woff2;base64,{font('bricolage-grotesque-latin-wght-normal')});font-weight:200 800}}@font-face{{font-family:A;src:url(data:font/woff2;base64,{font('atkinson-hyperlegible-next-latin-600-normal')});font-weight:600}}*{{margin:0;box-sizing:border-box}}"
def alma():
    b = io.BytesIO()
    Image.open("public/felt/nurse.webp").convert("RGBA").crop((0, 0, 440, 440)).save(b, "PNG")
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
def html(w,h,k): return f'''<style>{css}</style><div style="position:relative;width:{w}px;height:{h}px;background:#132636;overflow:hidden;color:#fff">
<img src="{img('frames/cover/home_00.png')}" style="position:absolute;right:{-60*k}px;bottom:0;width:{1130*k}px;-webkit-mask:linear-gradient(90deg,transparent,#000 7%),linear-gradient(#0000,#000 3%);-webkit-mask-composite:source-in">
<div style="position:absolute;left:{54*k}px;top:{50*k}px"><p style="font:750 {38*k}px B;color:#f2c14e">Vuelta</p><h1 style="font:750 {88*k}px/.94 B;letter-spacing:-.045em;margin-top:{26*k}px;width:{500*k}px">Say it back before you go home.</h1></div>
<img src="{alma()}" style="position:absolute;left:{10*k}px;bottom:{-6*k}px;height:{310*k}px">
<p style="position:absolute;left:{292*k}px;bottom:{104*k}px;width:{250*k}px;background:#fffdf4;color:#12201d;border-radius:{20*k}px;padding:{15*k}px {20*k}px;font:600 {25*k}px/1.28 A">What will you do about showering tonight?</p></div>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME"))
    for name,w,h,k in (("docs/cover.png",1600,900,1),("public/social.png",1200,630,.72)):
        g=b.new_page(viewport={"width":w,"height":h}); g.set_content(html(w,h,k)); g.wait_for_timeout(600); g.screenshot(path=name)
    b.close()
