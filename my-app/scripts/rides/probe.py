# Drives every vehicle round the real city in a headless browser and prints
# anything odd the camera did. From the app folder, with public/ served at
# PORT (python3 -m http.server from a folder that has h.html and map/ in it):
#     python3 scripts/rides/probe.py SITE_FOLDER PORT [seconds] [ride,ride] [sheet.png]
import base64, json, subprocess, sys, collections
from playwright.sync_api import sync_playwright

site, port = sys.argv[1:3]
secs = float(sys.argv[3]) if len(sys.argv) > 3 else 20
only = sys.argv[4].split(",") if len(sys.argv) > 4 and sys.argv[4] else None
sheet = sys.argv[5] if len(sys.argv) > 5 else None
subprocess.run(["/tmp/t/node_modules/.bin/esbuild", "scripts/rides/probe.ts", "--bundle",
    "--format=iife", "--global-name=P", "--jsx=automatic",
    f"--outfile={site}/probe.js", "--log-level=error"], check=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport=dict(width=640, height=360))
    g.set_default_timeout(580000)
    g.on("pageerror", lambda e: print("ERR", str(e)[:400]))
    g.goto(f"http://localhost:{port}/h.html")
    g.add_script_tag(url="/probe.js")
    g.evaluate("P.start()")
    if sheet:
        names = only or g.evaluate("P.tools.rides")
        url = g.evaluate("l=>P.sheet(l,7)", names)
        open(sheet, "wb").write(base64.b64decode(url.split(",")[1]))
    if secs > 0:
        print("shores", json.dumps(g.evaluate("P.shores()")))
        for w in g.evaluate("P.wheelies()"): print("wheelie", json.dumps(w))
        rides, bad, sums = only or g.evaluate("P.tools.rides"), [], collections.Counter()
        for r in rides:
            for q in g.evaluate("([s,r])=>P.all(s,[r])", [secs, r]):
                sums["runs"] += 1
                for k in ("near", "inside", "low", "jumps"): sums[k + "_frames"] += q[k]
                stuck = q["far"] < 6 and q["look"] == "behind"
                sums["stuck"] += stuck
                if q["near"] or q["inside"] > 12 or q["low"] or q["jumps"] or q["odd"] or stuck: bad.append(q)
        print(dict(sums))
        for q in sorted(bad, key=lambda q: -q["inside"] - 40 * q["jumps"])[:14]: print({k: (round(v, 1) if isinstance(v, float) else v) for k, v in q.items()})
        print("bad runs:", len(bad), "(a frame or two each, unless listed above)")
        for q in [q for q in bad if q['low'] or q['odd'] or (q['far'] < 6 and q['look'] == 'behind')][:30]:
            if q["low"] or q["odd"] or (q["far"] < 6 and q["look"] == "behind"):
                print("low" if q["low"] else "stuck", q["ride"], q["look"], q["where"], q["low"], round(q["far"], 1), q["odd"])
