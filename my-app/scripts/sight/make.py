"""Works out what can be seen from along both rides, for components/madison/sight.ts.

Run it after changing any building, from the app folder:
    python3 scripts/sight/make.py path/to/esbuild
It needs playwright. Writes public/map/sight.bin.gz.
"""
import base64, functools, gzip, http.server, os, re, subprocess, sys, tempfile, threading
import numpy as np
from playwright.sync_api import sync_playwright

ROWS = {"work": 420, "skills": 760}
app, here = os.getcwd(), os.path.dirname(os.path.abspath(__file__))
esbuild = os.path.abspath(sys.argv[1])
tmp = tempfile.mkdtemp()
def bundle(code, name, out):
    entry = os.path.join(app, ".sight-entry.ts")
    open(entry, "w").write(code)
    try:
        subprocess.check_call([esbuild, entry, "--bundle", "--format=iife", f"--global-name={name}", f"--outfile={tmp}/{out}", "--log-level=error"])
    finally:
        os.remove(entry)
bundle('export * from "./components/madison/engine"', "E", "e.js")
bundle('export { buildCampus } from "./components/madison/campus"\nexport * as cells from "./components/madison/cells"\nexport { unpack } from "./components/madison/sight"', "B", "b.js")
# The real engine sets up each shot, then stops before drawing it.
s = open(f"{tmp}/e.js").read()
aim = "aim(lens, false, sx, sy);"
assert s.count(aim) == 1
s = s.replace(aim, aim + "if(window.BAKE){window.VP=lens;window.PX=uniforms.uPx.value;window.EYE=uniforms.uEye.value;window.WALLED=walled;return}")
s, n = re.subn(r"if \(watery && !walled\)", "if (!window.BAKE && watery && !walled)", s)
assert n == 1
open(f"{tmp}/e.js", "w").write(s)
open(f"{tmp}/index.html", "w").write("<canvas id=c></canvas><canvas id=d></canvas><script src=e.js></script><script src=b.js></script><script src=page.js></script>")
os.symlink(f"{here}/page.js", f"{tmp}/page.js")
os.symlink(f"{app}/public/map", f"{tmp}/map")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=tmp))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page()
    g.on("pageerror", lambda e: print("ERR", e))
    g.goto(f"http://127.0.0.1:{srv.server_port}/")
    cells = g.evaluate("setup()")
    head = g.evaluate("head()")
    legs = []
    for leg, count in ROWS.items():
        parts = []
        for i in range(0, count, 20):
            parts.append(base64.b64decode(g.evaluate(f"rows('{leg}',{count},{i},{min(count, i + 20)})")))
            print(leg, i, "of", count, flush=True)
        m = np.frombuffer(b"".join(parts), np.uint8).reshape(count, -1)
        wide = m.copy()
        for step in (1, 2):
            wide[step:] |= m[:-step]
            wide[:-step] |= m[step:]
        legs.append(wide)
    b.close()
m = np.vstack(legs)
print("cells", cells, "seen on average", np.unpackbits(m, axis=1).sum(1).mean())
diff = m.copy()
diff[1:] ^= m[:-1]
raw = np.array([head[0], cells, *ROWS.values(), *head[1:]], "<i4").tobytes() + diff.tobytes()
out = gzip.compress(raw, 9, mtime=0)
open("public/map/sight.bin.gz", "wb").write(out)
print(len(raw), "->", len(out))
