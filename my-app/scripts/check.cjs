const fs = require("node:fs")
const assert = require("node:assert/strict")
const React = require("react"),
  { renderToStaticMarkup } = require("react-dom/server")
const html = fs.readFileSync("Portfolio.html", "utf8")
const source = html.slice(
  html.indexOf("const pages={}, cache={}"),
  html.indexOf("const root=ReactDOM.createRoot"),
)
assert(source.includes('pages["case"]'))
const load = new Function(
  "React",
  "LucideReact",
  "Motion",
  "location",
  source + ";return require",
)(React, require("lucide-react"), require("framer-motion"), { hash: "" })
const render = (id, props) =>
  renderToStaticMarkup(React.createElement(load(id).default, props))
const home = render("page"),
  nav = render("Navigation")
for (const { slug } of load("stories").stories) {
  assert(home.includes('href="#/work/' + slug + '"'))
  assert(render("case", { params: { slug } }).includes("Interactive demo"))
  assert(fs.existsSync(".next/server/app/work/" + slug + ".html"))
}
for (const [, hash] of load("stories").links)
  assert(home.includes('id="' + hash + '"'))
for (const [, file] of (home + nav).matchAll(
  /(?:href|poster|src)="(public\/[^"]+)"/g,
))
  assert(fs.existsSync(file), file)
assert(nav.includes("public/ConnorFurbySoftwareResume.pdf"))
assert.equal(home.match(/preload="none"/g).length, 2)
assert(!home.includes("/api/"))
assert(fs.statSync("public/madison.png").size < 200000)
assert.equal(
  render("Blueprint", { seed: 42 }),
  render("Blueprint", { seed: 42 }),
)
assert.notEqual(
  render("Blueprint", { seed: 42 }),
  render("Blueprint", { seed: 179 }),
)
console.log(
  "All route, media, poster budget and deterministic scene checks passed.",
)
assert(home.includes("public/imgs/shore.jpg"))
assert(home.includes("public/imgs/tide.png"))
assert(home.includes('aria-label="Coast rendering"'))
assert.equal((home.match(/class="tile tile-/g) || []).length, 6)
assert(home.includes('class="locomotive"'))
const { fireworks } = load("Fireworks")
const pixels = []
const ctx = {
  clearRect() {
    pixels.length = 0
  },
  fillRect(x, y) {
    assert(Number.isFinite(x) && Number.isFinite(y))
    pixels.push([x, y])
  },
}
const shots = [0, 1, 2].map((kind) => ({ x: 720, y: 120, start: 0, kind }))
fireworks(ctx, shots, 90)
const rising = pixels.length
assert(rising > 0)
fireworks(ctx, shots, 540)
assert(pixels.length > rising)
fireworks(ctx, [], 2000)
assert.equal(pixels.length, 0)
console.log("Coast assets, sprites, train and firework frames passed.")
const { renderer, W, H } = load("isthmus")
const paint = renderer()
const scene = new Uint32Array(W * H)
let first
for (let i = 0; i <= 24; i++) {
  paint(scene, 0.55 + (i * Math.PI) / 12, 0.46, 0)
  const count = scene.reduce((sum, v) => sum + (v ? 1 : 0), 0)
  assert(count > 68000 && count < 130000, "Unexpected city coverage at " + i)
  assert(!scene.slice(0, W).some(Boolean), "Clipped roof at " + i)
  assert(!scene.slice(-W).some(Boolean), "Clipped lake at " + i)
  if (!i) first = scene.slice()
  if (i === 12) assert.notDeepEqual(scene, first)
  if (i === 24)
    assert(scene.reduce((n, v, k) => n + (v !== first[k] ? 1 : 0), 0) < 40)
}
assert(home.includes("Spin Madison"))
assert.equal(home.match(/class="signalLine"/g).length, 3)
assert.equal(home.match(/class="letterRun"/g).length, 6)
assert(html.includes("data:font/woff2;base64,"))
console.log("Orbit bounds, full rotation, headings and local fonts passed.")
