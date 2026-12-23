"use client"
import { useEffect, useRef, useState } from "react"
import { count } from "./count"
import type { Bit, Free } from "./engine"
import { flight } from "./flight"
import { Copy, RotateCcw } from "./icons"
import { flamingo } from "./models"
import { ground } from "./ray"
import { useStage } from "./stage"
import Stage from "./StageFrame"

// A town of your own on a raft in the middle of Lake Mendota. Twelve lots by
// twelve, and the whole thing travels in a link.
const N = 12,
  LOT = 11,
  AT: [number, number] = [-1000, -760],
  DECK = 1.6
const { sin, cos, max, min, exp, floor } = Math
const lit = 0xffe9a8,
  brick = 0x9c4a4a,
  stone = 0xe2d2c0,
  slate = 0x4a4470,
  dark = 0x2c2a4e
// Walls with rows of lit windows.
const block = (
  w: number,
  d: number,
  h: number,
  tone: number,
  roof = slate,
): Bit[] => {
  const out: Bit[] = [
    [0, 0, 0, w, h, d, tone],
    [0, h, 0, w + 0.5, 0.5, d + 0.5, roof],
  ]
  const nx = floor((w - 1) / 1.9),
    nz = floor((d - 1) / 1.9)
  for (let y = 1; y < h - 1.4; y += 2.3)
    for (const s of [-1, 1]) {
      for (let i = 0; i < nx; i++)
        out.push([
          (i - (nx - 1) / 2) * 1.9,
          y,
          (s * d) / 2,
          1,
          1.3,
          0.16,
          (i * 3 + y * 7 + s) % 5 > 1.4 ? lit : dark,
          (i * 3 + y * 7 + s) % 5 > 1.4 ? 0.9 : 0,
        ])
      for (let i = 0; i < nz; i++)
        out.push([
          (s * w) / 2,
          y,
          (i - (nz - 1) / 2) * 1.9,
          0.16,
          1.3,
          1,
          (i * 5 + y * 3 + s) % 5 > 1.8 ? lit : dark,
          (i * 5 + y * 3 + s) % 5 > 1.8 ? 0.9 : 0,
        ])
    }
  return out
}
const tree = (x: number, z: number, s = 1, leaf = 0x3f8f5c): Bit[] => [
  [x, 0, z, 0.5 * s, 2 * s, 0.5 * s, 0x6a4434],
  [x, 1.7 * s, z, 2.8 * s, 1.5 * s, 2.8 * s, leaf],
  [x, 3 * s, z, 1.9 * s, 1.2 * s, 1.9 * s, leaf],
]
const lawn: Bit = [0, 0, 0, LOT - 0.3, 0.14, LOT - 0.3, 0x3f7a50]
const plaza: Bit = [0, 0, 0, LOT - 0.3, 0.16, LOT - 0.3, 0x8a7a94]
export type Piece = {
  id: string
  name: string
  bits: Bit[]
  people: number
  joy: number
}
export const pieces: Piece[] = [
  {
    id: "road",
    name: "Street",
    people: 0,
    joy: 0,
    bits: [
      [0, 0, 0, LOT, 0.12, LOT, 0x3a3458],
      ...[-3.6, 0, 3.6].map((z): Bit => [
        0,
        0.13,
        z,
        0.3,
        0.03,
        1.8,
        0xffd04a,
        0.3,
      ]),
    ],
  },
  {
    id: "house",
    name: "House",
    people: 4,
    joy: 1,
    bits: [
      lawn,
      ...block(5.6, 5, 4.6, 0xd8a078, brick),
      [0, 5, 0, 4.4, 0.9, 5.3, brick],
      [0, 5.8, 0, 2.6, 0.9, 5.3, brick],
      [0, 6.6, 0, 1, 0.7, 5.3, brick],
      [1.7, 5.4, 1.2, 0.7, 2.4, 0.7, 0x5a3640],
      [0, 0, 2.6, 1.1, 2.1, 0.2, 0x5a3640],
      ...tree(-4, 3.6, 0.8),
    ],
  },
  {
    id: "flats",
    name: "Apartments",
    people: 40,
    joy: 0,
    bits: [
      plaza,
      ...block(8, 7.6, 15, brick),
      [0, 0, 4, 2.6, 2.4, 0.6, stone],
      [2, 15.5, 1, 2, 1.6, 2, slate],
    ],
  },
  {
    id: "tower",
    name: "Tower",
    people: 110,
    joy: -1,
    bits: [
      plaza,
      ...block(7.4, 7.4, 34, 0x5f6fa8),
      [0, 34.5, 0, 3, 2.4, 3, slate],
      [0, 36.8, 0, 0.3, 5, 0.3, 0x8f88a0],
      [0, 41.6, 0, 0.7, 0.7, 0.7, 0xff5454, 1],
    ],
  },
  {
    id: "hall",
    name: "Lecture hall",
    people: 2,
    joy: 2,
    bits: [
      lawn,
      ...block(9, 6.6, 7.6, stone, 0x8a5238),
      ...[-3.2, -1.1, 1.1, 3.2].map((x): Bit => [
        x,
        0,
        4.3,
        0.7,
        6,
        0.7,
        0xfff1e2,
      ]),
      [0, 6, 4.1, 8.4, 0.9, 1.6, 0xfff1e2],
      [0, 7, 4.1, 5, 0.8, 1.4, 0xfff1e2],
      [0, 0, 4.6, 8.6, 0.5, 1.6, stone],
    ],
  },
  {
    id: "dome",
    name: "Capitol",
    people: 0,
    joy: 9,
    bits: [
      plaza,
      ...block(8.4, 8.4, 6, 0xfff1e2),
      [0, 6.4, 0, 5.4, 3.6, 5.4, 0xfff1e2],
      ...Array.from({ length: 6 }, (_, i): Bit => {
        const r = 4.8 * cos((i / 6) * 1.45)
        return [0, 10 + i * 0.8, 0, r, 0.85, r, 0xf2e4d4]
      }),
      [0, 14.8, 0, 0.9, 1.6, 0.9, 0xfff1e2],
      [0, 16.4, 0, 0.4, 1.4, 0.4, 0xffd04a, 0.8],
    ],
  },
  {
    id: "shop",
    name: "Coffee shop",
    people: 1,
    joy: 3,
    bits: [
      plaza,
      ...block(8, 6, 4.6, 0x8f5a70),
      [0, 2.8, 3.8, 7.6, 0.4, 1.7, 0xc5203a],
      ...[-3, -1, 1, 3].map((x): Bit => [
        x,
        2.82,
        3.8,
        0.9,
        0.42,
        1.72,
        0xfff1e2,
      ]),
      [0, 0.4, 3.04, 6, 2, 0.2, lit, 1],
      ...[-2.6, 2.4].flatMap((x): Bit[] => [
        [x, 0.1, 4.7, 0.3, 1, 0.3, dark],
        [x, 1.05, 4.7, 1.3, 0.14, 1.3, 0xfff1e2],
      ]),
    ],
  },
  {
    id: "stage",
    name: "Stadium",
    people: 0,
    joy: 8,
    bits: [
      [0, 0, 0, LOT - 0.4, 0.16, LOT - 0.4, 0x3f8f5c],
      ...[1, 2, 3, 4].flatMap((k): Bit[] => {
        const r = 3.2 + k * 0.5
        return [
          [-r, 0, 0, 0.55, k * 1.1, 9.4, k % 2 ? 0xc5203a : 0xfff1e2],
          [r, 0, 0, 0.55, k * 1.1, 9.4, k % 2 ? 0xc5203a : 0xfff1e2],
        ]
      }),
      [0, 0, -4.8, 6, 5.4, 0.6, dark],
      [0, 2.4, -4.45, 5, 2.4, 0.1, 0xffb03c, 1],
      ...[-3, -1, 1, 3].map((z): Bit => [
        0,
        0.17,
        z,
        5.4,
        0.03,
        0.2,
        0xffffff,
        0.5,
      ]),
    ],
  },
  {
    id: "park",
    name: "Park",
    people: 0,
    joy: 4,
    bits: [
      lawn,
      ...tree(-3, -3, 1.2),
      ...tree(3, -2.4, 1),
      ...tree(-2.6, 3, 0.9, 0xd0693e),
      ...tree(3, 3.4, 1.1),
      [0, 0.14, 0, 1.2, 0.06, LOT - 0.4, 0xc9a98e],
      [1.5, 0.14, 0, 0.6, 0.6, 1.9, 0x8a5238],
    ],
  },
  {
    id: "pond",
    name: "Pond",
    people: 0,
    joy: 3,
    bits: [
      lawn,
      [0, 0.05, 0, 8, 0.14, 6, 0x4a90e2, 0.2],
      [0, 0.05, 0, 6, 0.14, 8, 0x4a90e2, 0.2],
      [1.5, 0.2, 1, 0.8, 0.5, 0.5, 0xffffff],
      [1.9, 0.6, 1, 0.3, 0.5, 0.3, 0x2c2a4e],
      ...tree(-4, -4, 0.8),
    ],
  },
  {
    id: "carillon",
    name: "Bell tower",
    people: 0,
    joy: 5,
    bits: [
      lawn,
      [0, 0, 0, 3.6, 17, 3.6, stone],
      [0, 17, 0, 4.2, 0.6, 4.2, 0xfff1e2],
      ...[-1.4, 1.4].flatMap((x): Bit[] =>
        [-1.4, 1.4].map((z): Bit => [x, 17.6, z, 0.8, 3.6, 0.8, stone]),
      ),
      [0, 18.4, 0, 1.3, 1.5, 1.3, 0xffb03c, 0.7],
      [0, 21.2, 0, 4.2, 0.6, 4.2, 0xfff1e2],
      ...tree(3.8, 3.4, 0.8),
    ],
  },
  {
    id: "birds",
    name: "Flamingos",
    people: 0,
    joy: 5,
    bits: [
      lawn,
      ...[
        [-3, -2.6],
        [0.4, -3.6],
        [3.4, -1],
        [-1.6, 0.8],
        [1.8, 2.6],
        [-3.6, 3.6],
      ].flatMap(([x, z], i) =>
        flamingo.map(([a, b, c, w, h, d, ink]): Bit =>
          i % 2
            ? [
                x + a * 1.6,
                b * 1.6 + 0.14,
                z + c * 1.6,
                w * 1.6,
                h * 1.6,
                d * 1.6,
                ink,
              ]
            : [
                x + c * 1.6,
                b * 1.6 + 0.14,
                z + a * 1.6,
                d * 1.6,
                h * 1.6,
                w * 1.6,
                ink,
              ],
        ),
      ),
    ],
  },
]
const digits =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-"
type Cell = { k: number; turn: number } | null
// One letter a lot, with runs of empty ones squeezed.
const pack = (town: Cell[]) =>
  town
    .map((c) => (c ? digits[c.k * 4 + c.turn] : "."))
    .join("")
    .replace(/\.+$/, "")
    .replace(/\.{3,}/g, (m) => "~" + m.length + "~")
const unpack = (s: string): Cell[] | null => {
  if (!/^[\w.~-]{1,400}$/.test(s)) return null
  const flat = s.replace(/~(\d{1,3})~/g, (_, n) =>
      ".".repeat(min(N * N, Number(n))),
    ),
    out: Cell[] = Array(N * N).fill(null)
  for (let i = 0; i < min(N * N, flat.length); i++) {
    const v = digits.indexOf(flat[i]),
      k = v >> 2
    if (v >= 0 && pieces[k]) out[i] = { k, turn: v & 3 }
  }
  return out
}
const starter = () => {
  const t: Cell[] = Array(N * N).fill(null)
  for (let i = 0; i < N; i++) {
    t[5 * N + i] = { k: 0, turn: 1 }
    if (i > 5) t[i * N + 5] = { k: 0, turn: 0 }
  }
  t[4 * N + 5] = { k: 5, turn: 0 }
  return t
}
const SAVE = "madison-town"
export default function Builder({
  start,
  leave,
}: {
  start: string
  leave: () => void
}) {
  const [town, set] = useState<Cell[]>(() => {
      const sent = start && unpack(start)
      if (sent) return sent
      try {
        return unpack(localStorage.getItem(SAVE) ?? "") ?? starter()
      } catch {
        return starter()
      }
    }),
    [tool, pick] = useState(1),
    [turn, face] = useState(0),
    [note, tell] = useState(
      start ? "Somebody built this and sent it to you. Change anything." : "",
    ),
    past = useRef<Cell[][]>([]),
    now = useRef({ town, tool, turn })
  now.current = { town, tool, turn }
  useEffect(() => count("/builder"), [])
  useEffect(() => {
    try {
      localStorage.setItem(SAVE, pack(town))
    } catch {}
  }, [town])
  const put = (i: number, turned: number) => {
    past.current = [...past.current.slice(-30), town]
    const next = town.slice()
    next[i] = tool < 0 ? null : { k: tool, turn: turned }
    set(next)
    flight.sfx(tool < 0 ? "snow" : "bricks")
  }
  const place = (i: number) => {
    const was = town[i]
    if (tool < 0) return was && put(i, 0)
    if (was?.k === tool) {
      const t = (was.turn + 1) % 4
      face(t)
      return put(i, t)
    }
    put(i, turn)
  }
  const act = useRef(place)
  act.current = place
  const state = useStage(
    true,
    (kit) => {
      const { engine } = kit,
        half = (N * LOT) / 2,
        raft = engine.make([
          [0, -2.4, 0, N * LOT + 5, 4, N * LOT + 5, 0x6a4a5c],
          [0, DECK - 0.35, 0, N * LOT + 6, 0.36, N * LOT + 6, 0xb58a6e],
          [0, DECK - 0.02, 0, N * LOT, 0.05, N * LOT, 0x37604c],
          ...[-1, 1].flatMap((x) =>
            [-1, 1].map((z): Bit => [
              x * (half + 1.6),
              DECK,
              z * (half + 1.6),
              0.6,
              4.4,
              0.6,
              0x3a2f45,
            ]),
          ),
          ...[-1, 1].flatMap((x) =>
            [-1, 1].map((z): Bit => [
              x * (half + 1.6),
              DECK + 4.3,
              z * (half + 1.6),
              1.1,
              1,
              1.1,
              0xfff0be,
              1,
            ]),
          ),
        ]),
        cursor = engine.make([
          [-LOT / 2, 0, 0, 0.35, 0.3, LOT, 0xffd04a, 1],
          [LOT / 2, 0, 0, 0.35, 0.3, LOT, 0xffd04a, 1],
          [0, 0, -LOT / 2, LOT, 0.3, 0.35, 0xffd04a, 1],
          [0, 0, LOT / 2, LOT, 0.3, 0.35, 0xffd04a, 1],
        ])
      raft.at(AT[0], 0, AT[1])
      let built: ReturnType<typeof engine.make> | null = null,
        shown: Cell[] | null = null,
        yaw = 0.7,
        tilt = 0.72,
        far = 165,
        x = AT[0],
        z = AT[1],
        view: Free = { eye: [0, 0, 0], look: [0, 0, 0], fov: 40, room: false },
        over = -1
      const lot = (u: number, v: number) => {
        const p = ground(engine, view, u, v, DECK)
        if (!p) return -1
        const i = floor((p[0] - AT[0] + half) / LOT),
          j = floor((p[1] - AT[1] + half) / LOT)
        return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i
      }
      const hover = (e: PointerEvent) => {
        over =
          e.pointerType === "mouse" &&
          (e.target as HTMLElement).closest("[data-view]")
            ? lot(e.clientX / innerWidth, e.clientY / innerHeight)
            : -1
      }
      addEventListener("pointermove", hover)
      return {
        key(k) {
          if (k === "r") {
            face((t) => (t + 1) % 4)
            return true
          }
        },
        tap(u, v) {
          const i = lot(u, v)
          if (i >= 0) act.current(i)
        },
        frame(dt, time) {
          const { town } = now.current
          if (town !== shown) {
            shown = town
            built?.drop()
            const bits = town.flatMap((c, i): Bit[] => {
              if (!c) return []
              const cx = ((i % N) + 0.5) * LOT - half,
                cz = (floor(i / N) + 0.5) * LOT - half,
                co = [1, 0, -1, 0][c.turn],
                si = [0, 1, 0, -1][c.turn]
              return pieces[c.k].bits.map(
                ([x, y, z, w, h, d, ink, glow = 0]): Bit => [
                  cx + x * co - z * si,
                  y,
                  cz + x * si + z * co,
                  c.turn % 2 ? d : w,
                  h,
                  c.turn % 2 ? w : d,
                  ink,
                  glow || 0.2,
                ],
              )
            })
            built = bits.length ? engine.make(bits) : null
            built?.at(AT[0], DECK, AT[1])
          }
          const d = kit.drag(),
            s = kit.steer()
          yaw -=
            d.x * 0.005 +
            (Number(kit.held.has("q")) - Number(kit.held.has("e"))) * dt
          tilt = max(0.16, min(1.45, tilt + d.y * 0.004))
          far = max(34, min(320, far * exp(-kit.zoom() * 0.9)))
          x += (sin(yaw) * -s.y + cos(yaw) * s.x) * dt * far * 0.5
          z += (cos(yaw) * -s.y - sin(yaw) * s.x) * dt * far * 0.5
          x = max(AT[0] - half, min(AT[0] + half, x))
          z = max(AT[1] - half, min(AT[1] + half, z))
          const reach = far * (innerWidth < innerHeight ? 1.25 : 1)
          view = {
            eye: [
              x + sin(yaw) * cos(tilt) * reach,
              DECK + sin(tilt) * reach,
              z + cos(yaw) * cos(tilt) * reach,
            ],
            // Leaves the bottom of the picture for the buttons.
            look: [x, DECK - reach * 0.09, z],
            fov: 40,
            room: false,
          }
          kit.view(view)
          cursor.show(over >= 0)
          if (over >= 0)
            cursor.at(
              AT[0] + ((over % N) + 0.5) * LOT - half,
              DECK + 0.2 + sin(time * 5) * 0.1,
              AT[1] + (floor(over / N) + 0.5) * LOT - half,
            )
        },
        stop() {
          removeEventListener("pointermove", hover)
          built?.drop()
          raft.drop()
          cursor.drop()
        },
      }
    },
    leave,
  )
  const people = town.reduce((n, c) => n + (c ? pieces[c.k].people : 0), 0),
    joy = town.reduce((n, c) => n + (c ? pieces[c.k].joy : 0), 0),
    mood = !people
      ? "Nobody lives here yet"
      : joy * 14 > people
        ? "Everybody’s happy"
        : joy * 26 > people
          ? "People like it here"
          : "They want a park"
  async function share() {
    const link = location.origin + "/#build:" + pack(town)
    try {
      if (navigator.share && matchMedia("(hover: none)").matches)
        await navigator.share({
          title: "A town I built on Lake Mendota",
          url: link,
        })
      else {
        await navigator.clipboard.writeText(link)
        tell("Link copied. The whole town is in it.")
      }
    } catch {}
  }
  return (
    <Stage
      title={state === "ready" ? "Your own Madison" : "Launching the raft"}
      line={`${people.toLocaleString("en-US")} people. ${mood}`}
      leave={leave}
      tools={
        <button onClick={() => void share()}>
          <Copy size={18} /> <span>Share</span>
        </button>
      }
    >
      <div className="slate builder">
        <div className="chips scroller">
          <button aria-pressed={tool < 0} onClick={() => pick(-1)}>
            Clear a lot
          </button>
          {pieces.map((p, i) => (
            <button
              key={p.id}
              aria-pressed={i === tool}
              onClick={() => pick(i)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="chips">
          <button onClick={() => face((turn + 1) % 4)}>Turn</button>
          <button
            disabled={!past.current.length}
            onClick={() => {
              const was = past.current.pop()
              if (was) set(was)
            }}
          >
            <RotateCcw size={16} /> Undo
          </button>
          <button
            onClick={() => {
              past.current = [...past.current, town]
              set(Array(N * N).fill(null))
            }}
          >
            Start over
          </button>
          <small role="status">
            {note || "Tap a lot to build. Tap it again to turn it."}
          </small>
        </div>
      </div>
    </Stage>
  )
}
