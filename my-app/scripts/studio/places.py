"""Pictures of the open-air places, from anywhere in them. Needs run.sh first.

    python3 scripts/studio/places.py sheet.png zoo "name|before|x,y,z,lx,ly,lz|fov" ... [-w]

`before` is a bit of script to set the scene ("air.drive(4, 50)"), and the camera is
in metres from the middle of the place. -w writes public/imgs/explore/<name>.webp."""
import sys, base64, cv2, numpy as np
from playwright.sync_api import sync_playwright
PLACES = dict(zoo=(-2130, 14.6, 1800), prairie=(-3431, 30, 3780), point=(-2592, 2.6, -1604))
write = "-w" in sys.argv
out, room, *jobs = [a for a in sys.argv[1:] if a != "-w"]
X, Y, Z = PLACES[room]
rows = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport=dict(width=832, height=468), device_scale_factor=2)
    c.add_init_script("localStorage.setItem('madison-theme','%s')" % ("fall" if room == "prairie" and "fall" in out else "summer"))
    g = c.new_page()
    g.on("pageerror", lambda e: print("ERR", str(e)[:300]))
    g.goto("http://localhost:3111/")
    g.wait_for_function("() => window.city", timeout=90000)
    g.wait_for_timeout(4000)
    g.evaluate("d => dispatchEvent(new CustomEvent('explore', { detail: d }))", "roam:at-" + room)
    g.wait_for_timeout(6000)
    g.keyboard.press("e")
    g.wait_for_function("() => window.air", timeout=60000)
    g.wait_for_timeout(9000)
    print("animals", g.evaluate("() => air.fauna.here().length"))
    for job in jobs:
        name, before, at, fov = (job.split("|") + ["46"])[:4]
        if before:
            g.evaluate("s => { (0, eval)(s) }", before)
            g.wait_for_timeout(2500)
        v = [float(q) for q in at.split(",")]
        v = [v[0] + X, v[1] + Y, v[2] + Z, v[3] + X, v[4] + Y, v[5] + Z]
        d = g.evaluate("""([v, fov]) => {
          while (city.sharpen()); city.resize(832, 468)
          const s = { leg: 'roam', p: 0, view: [-1, 3], night: 0, px: 0, py: 0, match: null, free: { eye: v.slice(0, 3), look: v.slice(3, 6), fov, room: false } }
          for (let i = 0; i < 4; i++) city.draw({ ...s, time: 5 + i * .03 })
          return document.querySelector('canvas.flyover').toDataURL('image/jpeg', .95) }""", [v, float(fov)])
        i = cv2.imdecode(np.frombuffer(base64.b64decode(d.split(",")[1]), np.uint8), 1)
        if write:
            for w, h, q, sub in ((1664, 936, 80, "b/"), (832, 468, 84, ""), (416, 234, 82, "s/")):
                cv2.imwrite(f"public/imgs/explore/{sub}{name}.webp", cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, q])
        i = cv2.resize(i, (832, 468), interpolation=cv2.INTER_AREA)
        cv2.putText(i, name + " " + at, (8, 460), 0, .5, (0, 0, 255), 2)
        rows.append(i)
while len(rows) % 2: rows.append(rows[0] * 0)
cv2.imwrite(out, np.vstack([np.hstack(rows[i:i + 2]) for i in range(0, len(rows), 2)]))
