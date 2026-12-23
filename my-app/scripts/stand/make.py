# Takes the pictures that stand in for the city while it loads.
# python3 scripts/stand/make.py http://localhost:3222/h.html
# The page needs the engine bundled as `E` and a canvas called `c`.
import base64, json, os, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright

here = os.path.dirname(os.path.abspath(__file__))
app = os.path.join(here, "..", "..")
counts = json.load(open(os.path.join(app, "components/madison/stand.json")))
out = os.path.join(app, "public/map/ride")
os.makedirs(out, exist_ok=True)
flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
with sync_playwright() as p:
    for kind, W, H in (("w", 512, 288), ("t", 288, 512)):
        browser = p.chromium.launch(args=flags)
        page = browser.new_page(viewport={"width": W, "height": H})
        page.goto(sys.argv[1])
        page.evaluate(
            "(async()=>{window.e=await E.createEngine(c);e.resize(innerWidth,innerHeight);"
            "await new Promise(r=>setTimeout(r,600))})()"
        )
        for leg, (a, b, n) in counts.items():
            for i in range(n):
                at = a + (b - a) * i / (n - 1)
                url = page.evaluate(
                    "([leg,p])=>{for(let k=0;k<2;k++)e.draw({leg,p,time:23,view:[-1,3],"
                    "night:0,px:0,py:0});return c.toDataURL()}",
                    [leg, at],
                )
                raw = np.frombuffer(base64.b64decode(url.split(",")[1]), np.uint8)
                shot = cv2.resize(cv2.imdecode(raw, 1), (W, H), interpolation=cv2.INTER_AREA)
                name = os.path.join(out, f"{kind}-{leg}-{i}.webp")
                cv2.imwrite(name, shot, [cv2.IMWRITE_WEBP_QUALITY, 42])
        browser.close()
