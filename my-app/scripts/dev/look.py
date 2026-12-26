"""Takes pictures of the running site (run.sh first) and joins them in one sheet.

    python3 scripts/dev/look.py out.png "theme|event|spot|keys|seconds" ...

theme    an id from themes.ts, or empty for dusk
event    what the menu would open: "wild", "fish", "arms", "roam:out-discs",
         "drive:stadium", "defend", "craft:angle", "menu" ...
spot     somewhere to stand: x,z or x,z,yaw in metres and radians
keys     w,a held down; -w let go; +e pressed; ~2 waits two seconds; click:CSS
seconds  how long to wait before the picture (6)
SAVE=file.json loads a save first (scripts/look/found.ts makes one).
Put "phone " in front of a job for a phone-sized screen. There is no graphics card
here, so it runs at a frame or two a second: good for looks, not for speed."""
import json, os, sys, cv2, numpy as np
from playwright.sync_api import sync_playwright

out, jobs, shots = sys.argv[1], sys.argv[2:], []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for job in jobs:
        phone = job.startswith("phone ")
        theme, event, spot, keys, wait = (job.removeprefix("phone ").split("|") + [""] * 5)[:5]
        c = b.new_context(**(dict(viewport=dict(width=390, height=844), device_scale_factor=2, has_touch=True, is_mobile=True)
                             if phone else dict(viewport=dict(width=1280, height=760))))
        c.add_init_script(f"localStorage.setItem('madison-theme','{theme or 'dusk'}')")
        if os.environ.get("SAVE"):
            for k, v in json.load(open(os.environ["SAVE"])).items():
                c.add_init_script(f"localStorage.setItem({json.dumps(k)},{json.dumps(json.dumps(v))})")
        g = c.new_page()
        g.on("pageerror", lambda e: print("PAGE ERROR", str(e)[:400]))
        g.on("console", lambda m: m.type == "error" and "KHR" not in m.text and "Failed to load" not in m.text and print("CONSOLE", m.text[:300]))
        url = "http://localhost:3111/"
        if spot:
            x, z, *yaw = [float(v) for v in spot.split(",")]
            url += f"?spot=walk_{round(x*10)}_{round(z*10)}_50_{round((yaw or [0])[0]*100)}"
        g.goto(url)
        g.wait_for_function("() => window.city" + (" && window.fauna" if spot else ""), timeout=120000)
        g.wait_for_timeout(5000)
        if event:
            g.evaluate("d => dispatchEvent(new CustomEvent('explore', { detail: d }))", event)
            g.wait_for_timeout(3000)
        for k in filter(None, keys.split(",")):
            if k.startswith("click:"): g.locator(k[6:]).first.click(timeout=20000)
            elif k[0] == "~": g.wait_for_timeout(int(float(k[1:]) * 1000))
            elif k[0] == "-": g.keyboard.up(k[1:])
            elif k[0] == "+": g.keyboard.press(k[1:])
            else: g.keyboard.down(k)
        g.wait_for_timeout(int(float(wait or 6) * 1000))
        i = cv2.imdecode(np.frombuffer(g.screenshot(), np.uint8), 1)
        shots.append(cv2.resize(i, (int(i.shape[1] * 760 / i.shape[0]), 760), interpolation=cv2.INTER_AREA))
        c.close()
rows, row, wide = [], [], 0
for s in shots:
    if wide + s.shape[1] > 2600 and row: rows.append(np.hstack(row)); row, wide = [], 0
    row.append(s); wide += s.shape[1]
rows.append(np.hstack(row))
w = max(r.shape[1] for r in rows)
cv2.imwrite(out, np.vstack([cv2.copyMakeBorder(r, 0, 0, 0, w - r.shape[1], cv2.BORDER_CONSTANT) for r in rows]))
print(out)
