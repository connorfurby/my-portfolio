"use client"
import { useEffect, useRef, useState } from "react"
import { flight } from "./flight"
import { Copy, X } from "./icons"
import { passing } from "./drive"
import { views } from "./places"
import { current } from "./themes"
import { count } from "./count"
import { town } from "./town"

// A picture of this exact moment, stamped and postmarked, with a link that
// brings whoever gets it back to the same spot in the same scene.
type Spot = { place: string; link: string }
const W = 1500,
  H = 1000
function here(): Spot {
  const { leg, p } = flight.spot,
    link = new URL("/", location.origin)
  link.searchParams.set("scene", current.theme.id)
  let place = "Madison"
  if (flight.free) {
    const { eye, look } = flight.free,
      me = town.me ?? {
        x: look[0],
        y: look[1] - 2,
        z: look[2],
      },
      near = views.work
        .concat(views.skills)
        .map((v) => ({ v, d: Math.hypot(v.at[0] - me.x, v.at[1] - me.z) }))
        .sort((a, b) => a.d - b.d)[0]
    if (near.d < 90) place = near.v.name
    link.searchParams.set(
      "spot",
      [
        "walk",
        ...[me.x, me.z, me.y].map((v) => Math.round(v * 10)),
        Math.round(Math.atan2(look[0] - eye[0], look[2] - eye[2]) * 100),
      ].join("_"),
    )
  } else if (leg !== "home") {
    const i = passing(leg, p),
      list = views[leg]
    place =
      leg === "contact"
        ? "Lake Mendota"
        : (i >= 0 && list[i] && !list[i].board && list[i].name) ||
          (leg === "work" ? "State Street" : "Langdon Street")
    link.searchParams.set(
      "spot",
      leg + "-" + Math.round(Math.min(1, Math.max(0, p)) * 1e4),
    )
  }
  return { place, link: link.href }
}
function print(shot: HTMLCanvasElement, card: HTMLCanvasElement, spot: Spot) {
  const c = card.getContext("2d")!,
    css = getComputedStyle(document.body),
    shore = css.getPropertyValue("--font-shore") + ", monospace",
    pixel = css.getPropertyValue("--font-pixel") + ", monospace"
  card.width = W
  card.height = H
  c.imageSmoothingEnabled = false
  c.fillStyle = "#fff4e0"
  c.fillRect(0, 0, W, H)
  // The picture, then a strip of paper under it.
  const m = 36,
    w = W - m * 2,
    h = 756,
    scale = Math.max(w / shot.width, h / shot.height),
    sw = w / scale,
    sh = h / scale
  c.drawImage(
    shot,
    (shot.width - sw) / 2,
    (shot.height - sh) / 2,
    sw,
    sh,
    m,
    m,
    w,
    h,
  )
  // Corners cut the way everything here is.
  c.fillStyle = "#fff4e0"
  for (const [x, y, sx, sy] of [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, m + h, 1, -1],
    [W - m, m + h, -1, -1],
  ]) {
    c.fillRect(Math.min(x, x + sx * 16), Math.min(y, y + sy * 8), 16, 8)
    c.fillRect(Math.min(x, x + sx * 8), Math.min(y, y + sy * 16), 8, 16)
  }
  c.textBaseline = "alphabetic"
  c.fillStyle = "#a3142a"
  c.font = "34px " + pixel
  c.fillText("Greetings from", m + 6, 856)
  c.fillStyle = "#261738"
  let size = 74
  do c.font = size + "px " + shore
  while (c.measureText(spot.place).width > 860 && (size -= 4) > 34)
  c.fillText(spot.place, m + 4, 930)
  c.fillStyle = "#6a5a80"
  c.font = "26px " + pixel
  c.fillText(current.theme.name + ", at connorfurby.com", m + 6, 971)
  // The stamp: the Capitol, with teeth round the edge.
  const x = W - m - 156,
    y = 814
  c.fillStyle = "#e2d3bd"
  c.fillRect(x - 6, y - 6, 162, 168)
  c.fillStyle = "#fff4e0"
  for (let i = 0; i < 12; i++) {
    c.fillRect(x - 6 + i * 14, y - 6, 7, 7)
    c.fillRect(x - 6 + i * 14, y + 155, 7, 7)
    c.fillRect(x - 6, y - 6 + i * 14, 7, 7)
    c.fillRect(x + 149, y - 6 + i * 14, 7, 7)
  }
  c.fillStyle = "#a3142a"
  c.fillRect(x + 10, y + 10, 130, 136)
  const dome = [
    ".......x.......",
    ".......x.......",
    "......xxx......",
    "......xxx......",
    ".....xxxxx.....",
    "....xxxxxxx....",
    "....xxxxxxx....",
    "....x.x.x.x....",
    "....xxxxxxx....",
    "..xxxxxxxxxxx..",
    "xxxxxxxxxxxxxxx",
    "x.x.x.x.x.x.x.x",
    "xxxxxxxxxxxxxxx",
  ]
  c.fillStyle = "#fff4e0"
  dome.forEach((row, j) =>
    row.split("").forEach((v, i) => {
      if (v === "x") c.fillRect(x + 30 + i * 6, y + 26 + j * 6, 6, 6)
    }),
  )
  c.font = "20px " + pixel
  c.textAlign = "center"
  c.fillText("Forever", x + 75, y + 132)
  // The postmark, rolled across the corner of it.
  c.save()
  c.translate(x - 116, y + 76)
  c.rotate(-0.12)
  c.strokeStyle = c.fillStyle = "#4a3a62cc"
  c.lineWidth = 5
  for (const r of [70, 48]) {
    c.beginPath()
    c.arc(0, 0, r, 0, 7)
    c.stroke()
  }
  for (let i = -2; i < 3; i++) {
    c.beginPath()
    for (let u = 0; u <= 130; u += 6)
      c.lineTo(76 + u, i * 21 + Math.sin(u / 12) * 6)
    c.stroke()
  }
  const day = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
  c.font = "24px " + pixel
  c.fillText(day, 0, 0)
  c.fillText(String(new Date().getFullYear()), 0, 25)
  c.font = "19px " + pixel
  "MADISON WIS".split("").forEach((l, i) => {
    c.save()
    c.rotate((i - 5) * 0.31)
    c.fillText(l, 0, -53)
    c.restore()
  })
  c.restore()
  c.textAlign = "left"
}
export default function Postcard({
  on,
  close,
}: {
  on: boolean
  close: () => void
}) {
  const box = useRef<HTMLDialogElement>(null),
    card = useRef<HTMLCanvasElement>(null),
    spot = useRef<Spot>({ place: "Madison", link: "" }),
    file = useRef<File | null>(null),
    [state, set] = useState<"" | "ready" | "failed">(""),
    [copied, copy] = useState(false),
    [sends, can] = useState(false)
  useEffect(() => {
    if (!on) return
    let alive = true
    set("")
    copy(false)
    file.current = null
    const dialog = box.current
    dialog?.showModal()
    dialog?.focus()
    void (async () => {
      await flight.ready()
      const css = getComputedStyle(document.body)
      await Promise.all(
        ["--font-shore", "--font-pixel"].map((f) =>
          document.fonts
            .load("40px " + css.getPropertyValue(f))
            .catch(() => {}),
        ),
      )
      const html = document.documentElement
      for (let i = 0; i < 80 && html.dataset.flight !== "on"; i++)
        await new Promise((done) => setTimeout(done, 100))
      if (!alive) return
      const shot = flight.snap(1428, 756)
      if (!shot) return set("failed")
      spot.current = here()
      print(shot, card.current!, spot.current)
      set("ready")
      count("/postcard")
      card.current!.toBlob((blob) => {
        if (!blob || !alive) return
        const name =
          "madison-" +
          spot.current.place.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
          ".png"
        file.current = new File([blob], name, { type: "image/png" })
        can(!!navigator.canShare?.({ files: [file.current] }))
      }, "image/png")
    })()
    return () => {
      alive = false
      dialog?.close()
    }
  }, [on])
  function save() {
    if (!file.current) return
    const a = document.createElement("a")
    a.href = URL.createObjectURL(file.current)
    a.download = file.current.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  return (
    <dialog
      className="eggBook mailer"
      ref={box}
      tabIndex={-1}
      aria-label="Postcard"
      onClose={() => on && close()}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <header>
        <h2>
          Postcard
          <small>
            {state === "failed"
              ? "There’s no city on screen to take a picture of."
              : "The link on it brings people back to this exact spot."}
          </small>
        </h2>
        <button aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <div className="cardWrap" data-ready={state === "ready"}>
        <canvas
          ref={card}
          width={W}
          height={H}
          role="img"
          aria-label={"A postcard from " + spot.current.place}
        />
      </div>
      <div className="cardKeys">
        {sends && (
          <button
            className="main"
            onClick={() =>
              navigator
                .share({
                  files: [file.current!],
                  title: "Greetings from " + spot.current.place,
                  text: spot.current.link,
                })
                .catch(() => {})
            }
          >
            Send it
          </button>
        )}
        <button
          className={sends ? "" : "main"}
          disabled={state !== "ready"}
          onClick={save}
        >
          Save the picture
        </button>
        <button
          disabled={state !== "ready"}
          onClick={() =>
            navigator.clipboard
              .writeText(spot.current.link)
              .then(() => copy(true))
              .catch(() => {
                prompt("Copy this link", spot.current.link)
              })
          }
        >
          <Copy size={18} /> {copied ? "Link copied" : "Copy the link"}
        </button>
      </div>
    </dialog>
  )
}
