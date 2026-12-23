"use client"
import { useRef, useState } from "react"
import { count } from "./count"
import type { Free } from "./engine"
import { flight } from "./flight"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { looks, town } from "./town"

// A camera with no strings attached: fly it, change the lens, pick a finish,
// put somebody in the picture, and keep the result.
const { sin, cos, max, min, PI, exp } = Math
const lenses: [string, number][] = [
  ["16", 74],
  ["24", 54],
  ["35", 38],
  ["50", 27],
  ["85", 16],
  ["135", 10],
]
const shapes: [string, number][] = [
  ["3:2", 3 / 2],
  ["1:1", 1],
  ["4:5", 4 / 5],
  ["16:9", 16 / 9],
  ["9:16", 9 / 16],
]
// Safari can't filter a canvas, so this does the same sums by hand.
function develop(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  css: string,
) {
  const img = c.getImageData(0, 0, w, h),
    d = img.data,
    steps = Array.from(css.matchAll(/(\w+)\(([\d.]+)\)/g)).map(
      (m): [string, number] => [m[1], Number(m[2])],
    )
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i],
      g = d[i + 1],
      b = d[i + 2]
    for (let k = 0; k < steps.length; k++) {
      const kind = steps[k][0],
        v = steps[k][1]
      if (kind === "contrast") {
        r = (r - 128) * v + 128
        g = (g - 128) * v + 128
        b = (b - 128) * v + 128
      } else if (kind === "brightness") {
        r *= v
        g *= v
        b *= v
      } else {
        const l = 0.213 * r + 0.715 * g + 0.072 * b,
          s = kind === "saturate" ? v : 1 - v,
          warm = kind === "sepia" ? 1 : 0
        r = l * (1 - s) * (1 + warm * 0.2) + r * s
        g = l * (1 - s) * (1 + warm * 0.03) + g * s
        b = l * (1 - s) * (1 - warm * 0.18) + b * s
      }
    }
    d[i] = r
    d[i + 1] = g
    d[i + 2] = b
  }
  c.putImageData(img, 0, 0)
}
type Film = {
  name: string
  css: string
  tint?: [string, GlobalCompositeOperation, number]
}
const films: Film[] = [
  { name: "As is", css: "none" },
  {
    name: "Matinee",
    css: "contrast(1.15) saturate(1.25)",
    tint: ["#ffb03c", "soft-light", 0.28],
  },
  { name: "Newsprint", css: "grayscale(1) contrast(1.35)" },
  {
    name: "Cyanotype",
    css: "grayscale(1) contrast(1.1) brightness(1.1)",
    tint: ["#1d4fa0", "screen", 0.75],
  },
  {
    name: "Cardinal",
    css: "grayscale(1) contrast(1.25)",
    tint: ["#c5203a", "multiply", 0.85],
  },
  {
    name: "Old roll",
    css: "sepia(0.55) contrast(0.92) brightness(1.08)",
    tint: ["#fb829c", "soft-light", 0.3],
  },
]
const poses = ["Nobody", "Walking", "Waving", "Mid-air"]
export default function PhotoMode({ leave }: { leave: () => void }) {
  const [lens, twist] = useState(1),
    [shape, crop] = useState(() => (innerWidth < innerHeight ? 2 : 0)),
    [film, load] = useState(0),
    [roll, lean] = useState(0),
    [dark, dim] = useState(-1),
    [pose, stand] = useState(0),
    [who, wear] = useState(0),
    [tab, open] = useState<"" | "lens" | "film" | "who" | "light">(() =>
      innerWidth < 700 ? "" : "lens",
    ),
    [clip, rec] = useState(0),
    [bare, hide] = useState(false),
    now = useRef({ lens, roll, dark, pose, who }),
    from = useRef(town.last)
  now.current = { lens, roll, dark, pose, who }
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        at = from.current
      count("/photo")
      // Starts wherever they were standing, or with a good view of the hill.
      let x = at ? at.x - sin(at.yaw) * 9 : -1392,
        z = at ? at.z - cos(at.yaw) * 9 : -66,
        yaw = at ? at.yaw : -PI / 2,
        tilt = -0.02,
        fov = 54,
        y = engine.height(x, z) + 3.4,
        spot: [number, number] | null = null,
        fall = 0
      return {
        key(k) {
          if (k === "h") {
            hide((v) => !v)
            return true
          }
          if (k === "enter") {
            void shoot()
            return true
          }
        },
        frame(dt, time) {
          const { lens, roll, dark, pose, who } = now.current,
            d = kit.drag(),
            s = kit.steer(),
            k = fov / 54,
            speed = (kit.held.has("shift") ? 60 : 16) * dt
          yaw -= d.x * 0.0042 * k
          tilt = max(-1.35, min(1.35, tilt + d.y * 0.0036 * k))
          fov +=
            (lenses[lens][1] * (innerWidth < innerHeight ? 0.75 : 1) - fov) *
            (1 - exp(-dt * 8))
          const f = sin(yaw),
            g = cos(yaw)
          x += (f * s.y - g * s.x) * speed
          z += (g * s.y + f * s.x) * speed
          const up =
            Number(kit.held.has("e") || kit.held.has(" ")) -
            Number(kit.held.has("q")) +
            kit.zoom() * 6
          y += up * speed + sin(tilt) * s.y * speed * -1
          y = max(engine.height(x, z) + 1, min(900, y))
          if (pose) {
            if (!spot) spot = [x + f * 9 - g * 1.2, z + g * 9 + f * 1.2]
            fall = pose === 3 ? 1.2 + sin(time * 0.7) * 0.05 : 0
            const face =
              Math.atan2(x - spot[0], z - spot[1]) + (pose === 1 ? 1.1 : 0)
            town.me = {
              id: "1000",
              x: spot[0],
              y: max(0.2, engine.height(...spot)) + fall,
              z: spot[1],
              dx: sin(face),
              dz: cos(face),
              pace: pose === 1 ? 5 : pose === 3 ? 9 : 0,
              look: who,
              waves: 0,
              hop:
                pose === 2
                  ? performance.now() / 1000 - ((time * 0.5) % 1.4)
                  : -9,
            }
          } else {
            town.me = null
            spot = null
          }
          const view: Free = {
            eye: [x, y, z],
            look: [
              x + f * cos(tilt) * 20,
              y - sin(tilt) * 20,
              z + g * cos(tilt) * 20,
            ],
            fov,
            room: false,
            roll: (roll * PI) / 180,
          }
          if (dark >= 0) view.night = dark
          kit.view(view)
        },
        stop() {
          town.me = null
        },
      }
    },
    leave,
  )
  // The same finish on the screen, in the picture and in the clip.
  function finish(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    art: CanvasImageSource,
    aw: number,
    ah: number,
  ) {
    const f = films[film],
      k = Math.max(w / aw, h / ah)
    c.imageSmoothingEnabled = false
    c.filter = f.css
    c.drawImage(art, (w - aw * k) / 2, (h - ah * k) / 2, aw * k, ah * k)
    c.filter = "none"
    if (!("filter" in CanvasRenderingContext2D.prototype) && f.css !== "none")
      develop(c, w, h, f.css)
    if (f.tint) {
      c.globalCompositeOperation = f.tint[1]
      c.globalAlpha = f.tint[2]
      c.fillStyle = f.tint[0]
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
      c.globalCompositeOperation = "source-over"
    }
  }
  const save = async (blob: Blob, name: string) => {
    const file = new File([blob], name, { type: blob.type })
    if (
      matchMedia("(hover: none)").matches &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        return await navigator.share({ files: [file] })
      } catch {
        return
      }
    }
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 9000)
  }
  async function shoot() {
    const r = shapes[shape][1],
      w = Math.round(r >= 1 ? 2160 : 2160 * r),
      h = Math.round(w / r),
      shot = flight.snap(Math.round(w / 2), Math.round(h / 2))
    if (!shot) return
    flight.sfx("tap")
    document
      .querySelector(".shutter")
      ?.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 260,
        easing: "steps(4)",
      })
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    finish(c.getContext("2d")!, w, h, shot, shot.width, shot.height)
    count("/photo/taken")
    c.toBlob((b) => b && void save(b, "madison.png"), "image/png")
  }
  const canFilm = typeof window !== "undefined" && "MediaRecorder" in window
  async function filming() {
    if (clip) return
    const kind = [
      "video/mp4;codecs=avc1.42E01E",
      "video/webm;codecs=vp9",
      "video/webm",
    ].find((t) => MediaRecorder.isTypeSupported(t))
    if (!kind) return
    const r = shapes[shape][1],
      w = Math.round((r >= 1 ? 1280 : 1280 * r) / 2) * 2,
      h = Math.round(w / r / 2) * 2,
      sheet = document.createElement("canvas"),
      c = sheet.getContext("2d")!
    sheet.width = w
    sheet.height = h
    const film = new MediaRecorder(sheet.captureStream(30), {
        mimeType: kind,
        videoBitsPerSecond: 12e6,
      }),
      parts: Blob[] = []
    film.ondataavailable = (e) => e.data.size && parts.push(e.data)
    film.onstop = () => {
      rec(0)
      const mp4 = kind.startsWith("video/mp4")
      void save(
        new Blob(parts, { type: mp4 ? "video/mp4" : "video/webm" }),
        "madison." + (mp4 ? "mp4" : "webm"),
      )
    }
    // Copies each frame as it's drawn, while it's still in the canvas.
    const began = performance.now()
    const copy = () => {
      const art = flight.canvas()
      if (art) finish(c, w, h, art, art.width, art.height)
      const left = 6 - (performance.now() - began) / 1000
      rec(Math.max(1, Math.ceil(left)))
      if (left <= 0) {
        flight.after.delete(copy)
        film.stop()
      }
    }
    count("/photo/clip")
    flight.after.add(copy)
    film.start()
  }
  const f = films[film],
    pick = (id: typeof tab, name: string) => (
      <button
        aria-pressed={tab === id}
        onClick={() => open(tab === id ? "" : id)}
      >
        {name}
      </button>
    )
  return (
    <Stage
      title={bare ? "" : state === "ready" ? "Photo mode" : "Loading film"}
      line={bare ? "" : clip ? `Rolling, ${clip}` : undefined}
      leave={leave}
      pad={!bare}
    >
      <style>{`html[data-roam] .flyover{filter:${f.css}}`}</style>
      <div
        className="finder"
        aria-hidden
        style={{ "--shape": shapes[shape][1] } as React.CSSProperties}
      >
        <i
          style={
            f.tint
              ? {
                  background: f.tint[0],
                  mixBlendMode: f.tint[1] as "screen",
                  opacity: f.tint[2],
                }
              : undefined
          }
        />
      </div>
      <div className="shutter" aria-hidden />
      {!bare && (
        <div className="slate camera">
          {tab === "lens" && (
            <>
              <div className="chips">
                {lenses.map(([mm], i) => (
                  <button
                    key={mm}
                    aria-pressed={i === lens}
                    onClick={() => twist(i)}
                  >
                    {mm} mm
                  </button>
                ))}
              </div>
              <div className="chips">
                {shapes.map(([name], i) => (
                  <button
                    key={name}
                    aria-pressed={i === shape}
                    onClick={() => crop(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <label className="wind">
                <span>Tilt</span>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  value={roll}
                  aria-label="Tilt"
                  onChange={(e) => lean(Number(e.target.value))}
                />
              </label>
            </>
          )}
          {tab === "film" && (
            <div className="chips">
              {films.map(({ name }, i) => (
                <button
                  key={name}
                  aria-pressed={i === film}
                  onClick={() => load(i)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {tab === "light" && (
            <label className="wind">
              <span>Day</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={dark < 0 ? 0 : dark}
                aria-label="How dark it is"
                onChange={(e) => dim(Number(e.target.value))}
              />
              <span>Night</span>
            </label>
          )}
          {tab === "who" && (
            <>
              <div className="chips">
                {poses.map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={i === pose}
                    onClick={() => stand(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              {pose > 0 && (
                <div className="chips">
                  {looks.map((l, i) => (
                    <button
                      key={l.id}
                      aria-pressed={i === who}
                      onClick={() => wear(i)}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="chips cameraKeys">
            {pick("lens", "Lens")}
            {pick("film", "Film")}
            {pick("light", "Light")}
            {pick("who", "Subject")}
            <button className="main" onClick={() => void shoot()}>
              Take it
            </button>
            {canFilm && (
              <button disabled={!!clip} onClick={() => void filming()}>
                {clip ? clip + "s" : "Film 6s"}
              </button>
            )}
          </div>
        </div>
      )}
      {!bare && (
        <p className="roamHint fades forKeys">
          WASD to fly, E and Q for up and down, H hides all this, Enter takes
          the picture.
        </p>
      )}
    </Stage>
  )
}
