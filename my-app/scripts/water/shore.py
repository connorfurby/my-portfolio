"""Walks into the lake and back out again, all along both shores.

    python3 scripts/water/shore.py /tmp/shore.json [how many] [theme]

shore.json is [[x, z, way out to the water], ...]. Needs run.sh first."""
import json, random, sys
from playwright.sync_api import sync_playwright
P = json.load(open(sys.argv[1]))
random.seed(8)
P = random.sample(P, min(len(P), int(sys.argv[2]) if len(sys.argv) > 2 else 40))
theme = sys.argv[3] if len(sys.argv) > 3 else "summer"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport=dict(width=300, height=180))
    g.on("pageerror", lambda e: print("ERR", str(e)[:200]))
    g.add_init_script(f"localStorage.setItem('madison-theme','{theme}')")
    g.goto("http://localhost:3111/?spot=walk_-13300_-600_50_-160")
    g.wait_for_function("() => window.walker && window.city", timeout=90000)
    g.wait_for_timeout(6000)
    bad = 0
    for x, z, a in P:
        r = g.evaluate("""async ([x, z, a]) => {
          const w = walker, wait = (ms) => new Promise((r) => setTimeout(r, ms)),
            until = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return Math.round((performance.now() - t) / 100) / 10; await wait(40) } return null }
          if (w.riding()) return ['still in']
          if (!w.land(x, z)) return ['no land']
          w.turn(w.me.x + Math.sin(a) * 9, w.me.z + Math.cos(a) * 9)
          const at = [w.me.x, w.me.z]
          w.held.add('w')
          const into = await until(() => w.riding(), 9000)
          await wait(1200)
          const far = Math.hypot(w.me.x - at[0], w.me.z - at[1])
          // Round, and back the way they came.
          w.held.delete('w')
          let out = null
          if (into !== null) {
            const t = performance.now()
            while (performance.now() - t < 26000) {
              if (!w.riding()) { out = Math.round((performance.now() - t) / 100) / 10; break }
              const want = Math.atan2(at[0] - w.me.x, at[1] - w.me.z), yaw = Math.atan2(w.me.dx, w.me.dz)
              let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d))
              w.held.delete('a'); w.held.delete('d'); w.held.delete('w')
              if (Math.abs(d) > .25) w.held.add(d > 0 ? 'a' : 'd')
              if (Math.abs(d) < 1) w.held.add('w')
              await wait(60)
            }
            w.held.clear()
            await wait(900)
          }
          return [into, Math.round(far * 10) / 10, out, Math.round(w.me.y * 10) / 10]
        }""", [x, z, a])
        g.evaluate("() => walker.held.clear()")
        ok = len(r) == 4 and r[0] is not None and r[2] is not None and r[3] > 1
        bad += not ok
        print("ok " if ok else "BAD", round(x), round(z), "in after", r[0], "s,", *r[1:])
        if not ok: g.reload(); g.wait_for_function("() => window.walker && window.city", timeout=90000); g.wait_for_timeout(5000)
    print(bad, "bad of", len(P))
