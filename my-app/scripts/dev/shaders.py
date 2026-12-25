"""Does every shader link? A broken one doesn't stop the page, it only leaves
something out, so this asks the graphics driver about each. Needs run.sh first."""
from playwright.sync_api import sync_playwright
JOBS = [("dusk", ""), ("winter", ""), ("storm", ""), ("dusk", "roam:at-zoo"), ("dusk", "tag:range"), ("dusk", "drive:stadium"), ("dusk", "craft:angle"), ("dusk", "roam:dive"), ("dusk", "defend:story"), ("dusk", "royale")]
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for theme, event in JOBS:
        c = b.new_context()
        g = c.new_page()
        g.add_init_script("localStorage.setItem('madison-theme','%s')" % theme)
        g.add_init_script("""const P = WebGL2RenderingContext.prototype, link = P.linkProgram; window.linked = 0; window.bad = []
          P.linkProgram = function (p) { link.call(this, p); linked++; if (!this.getProgramParameter(p, this.LINK_STATUS)) bad.push(this.getProgramInfoLog(p) + this.getAttachedShaders(p).map((s) => (this.getShaderInfoLog(s) || '') + this.getShaderSource(s).slice(-500)).join('\\n---\\n')) }""")
        g.goto("http://localhost:3111/?spot=walk_-13300_-600_50_-160")
        g.wait_for_function("() => window.city", timeout=90000)
        g.wait_for_timeout(6000)
        if event:
            g.evaluate("d => dispatchEvent(new CustomEvent('explore', { detail: d }))", event)
            g.wait_for_timeout(9000)
        n, errors = g.evaluate("() => [linked, bad]")
        bad += len(errors)
        print(theme, event or "walking", n, "programs,", len(errors), "broken")
        for e in errors: print(e[:300])
        c.close()
print("all link" if not bad else f"{bad} broken")
