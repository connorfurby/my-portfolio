"use client"
import { useEffect, useRef, useState } from "react"
import { X } from "./icons"
import {
  chosen,
  clear,
  flip,
  isRemix,
  kinds,
  onTwist,
  remix,
  setSky,
  skies,
  takeRemix,
  toll,
  twists,
  type TwistId,
} from "./twists"

// Other ways to play the same game, as pictures: one sky, and as many twists as
// anybody can stand. The city behind changes as they are pressed.
type Dab = [x: number, y: number, w: number, h: number, ink: string]
const Picture = ({ dabs, w, h }: { dabs: Dab[]; w: number; h: number }) => (
  <svg
    viewBox={`0 0 ${w} ${h}`}
    shapeRendering="crispEdges"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden
  >
    {dabs.map(([x, y, w, h, ink], i) => (
      <rect key={i} x={x} y={y} width={w} height={h} fill={ink} />
    ))}
  </svg>
)
// The Capitol, a street of roofs and the ground, under any sky: 32 by 18.
const town = (wall: string, roof: string, ground: string): Dab[] => [
  [15, 4, 1, 2, roof],
  [14, 6, 3, 1, wall],
  [13, 7, 5, 2, wall],
  [12, 9, 7, 1, roof],
  [10, 10, 11, 5, wall],
  [12, 11, 1, 4, roof],
  [15, 11, 1, 4, roof],
  [18, 11, 1, 4, roof],
  [2, 11, 6, 4, roof],
  [23, 10, 7, 5, roof],
  [0, 15, 32, 3, ground],
]
const bands = (...inks: string[]): Dab[] =>
  inks.map((ink, i) => [
    0,
    Math.floor((i * 18) / inks.length),
    32,
    Math.ceil(18 / inks.length) + 1,
    ink,
  ])
const dots = (ink: string, list: number[], tall = 1): Dab[] =>
  list.map((k) => [k % 32, Math.floor(k / 32), 1, tall, ink])
const skyArt: Record<string, Dab[]> = {
  "": [
    ...bands("#3a3266", "#4a3f7c", "#5a4e92"),
    ...town("#cbbfe4", "#8f82b8", "#2c2452"),
  ],
  sun: [
    ...bands("#4aa3e8", "#6cbcf0", "#9ad8f6"),
    [25, 2, 4, 4, "#ffe07a"],
    [4, 3, 6, 1, "#fff6ec"],
    [6, 2, 3, 1, "#fff6ec"],
    ...town("#fff0d8", "#e0a878", "#58b04c"),
  ],
  night: [
    ...bands("#120e30", "#1c1848", "#2a2464"),
    [3, 3, 9, 1, "#5af0b0"],
    [8, 4, 10, 1, "#3ac8a0"],
    [18, 2, 9, 1, "#8a7af0"],
    ...dots("#fff6ec", [30, 45, 70, 156, 200, 250]),
    ...town("#8a80b8", "#4a4280", "#1a2a3c"),
    [24, 11, 1, 1, "#ffd04a"],
    [27, 12, 1, 1, "#ffd04a"],
    [4, 12, 1, 1, "#ffd04a"],
  ],
  snow: [
    ...bands("#a8bcd8", "#c0d0e4", "#d8e4f0"),
    ...town("#e8e0ec", "#a898b8", "#ffffff"),
    [2, 10, 6, 1, "#ffffff"],
    [23, 9, 7, 1, "#ffffff"],
    ...dots("#ffffff", [35, 50, 77, 106, 134, 165, 188, 230, 262, 300, 341]),
  ],
  fog: [
    ...bands("#a8a0b0", "#b8b0bc", "#c8c0c8"),
    ...town("#b0a8b8", "#9a92a4", "#a0a898"),
    [0, 8, 18, 2, "#d0c8d0"],
    [12, 11, 20, 2, "#d8d0d4"],
    [0, 14, 24, 2, "#d0c8d0"],
  ],
  storm: [
    ...bands("#2a2840", "#3a3a58", "#4c5070"),
    [2, 1, 12, 3, "#5c5c78"],
    [16, 0, 14, 4, "#54546e"],
    [25, 4, 2, 3, "#ffe07a"],
    [24, 6, 2, 3, "#ffe07a"],
    [23, 8, 1, 2, "#ffe07a"],
    ...town("#8a88a4", "#565470", "#2c4a40"),
    ...dots("#a8c8f0", [135, 172, 201, 230, 268, 299, 333], 2),
  ],
  dark: [
    ...bands("#180c20", "#38182c", "#7a3428"),
    [21, 1, 7, 7, "#ffb050"],
    [22, 2, 5, 5, "#100818"],
    ...town("#6a4a5a", "#38283e", "#1c1420"),
  ],
  mars: [
    ...bands("#a84a30", "#c86a40", "#e09058"),
    [5, 2, 2, 2, "#ffd8b0"],
    ...town("#f0b080", "#8a3a28", "#b0502c"),
    [3, 16, 5, 1, "#8a3a28"],
    [20, 16, 6, 1, "#8a3a28"],
  ],
}
// Twists, 12 by 12. A letter is an ink.
const inks: Record<string, string> = {
  w: "#fff6ec",
  y: "#ffd04a",
  r: "#ff6a5a",
  b: "#7ab8ff",
  g: "#7ae08a",
  p: "#b89cff",
  k: "#5a4e92",
  s: "#f0b088",
}
const drawn: Record<TwistId, string> = {
  fast: "............/............/yy...yy...../.yy...yy..../..yy...yy.../...yy...yy../...yy...yy../..yy...yy.../.yy...yy..../yy...yy...../............/............",
  rubber:
    "...wwwwww.../..w......w../.w...r....w./w....r.....w/w....r.....w/w....rrr...w/.w........w./..w......w../...wwwwww.../............/b..bb..bb..b/.bb..bb..bb.",
  slow: "............/....ggg...../...gkgkg..../..ggggggg.../..gkgkgkg.gg/.ggggggggggg/.gggggggggwg/.kkkkkkkkgg./..gg...gg.../..gg...gg.../............/............",
  mirror:
    ".....ww...../..b..ww..p../.bb..ww..pp./bbbb.ww.pppp/.bb..ww..pp./..b..ww..p../.....ww...../..b..ww..p../..bb.ww.pp../..bbbwwppp../.....ww...../.....ww.....",
  flip: "ggggggggggg./...rr..bb.../...rr..bb.../..rrrr.bb.../...rr..bb.../............/....yy....../....yy....../..yyyyyy..../...yyyy...../....yy....../............",
  quake:
    "............/..kkk..kkk../..kwk..kwk../..kkkr.kkk../..kwk.rkwk../..kkkr.kkk../wwwww.wwwwww/ssss.rssssss/sssss.rsssss/ssss.rssssss/sssss.ssssss/............",
  blink:
    "......yy..../.....yy...../....yy....../...yy......./..yyyyyy..../.....yy...../....yy....../...yy......./..yy......../..y........./............/kkkkkkkkkkkk",
  tunnel:
    "kkkkkkkkkkkk/kkkkkyykkkkk/kkkyyyyyykkk/kkyywwwwyykk/kkyww..wwykk/kyww....wwyk/kyww....wwyk/kkyww..wwykk/kkyywwwwyykk/kkkyyyyyykkk/kkkkkyykkkkk/kkkkkkkkkkkk",
  tv: "..w......w../...w....w.../....w..w..../kkkkkkkkkkkk/kwwwwwwwwk.k/k........kyk/kwwwwwwwwk.k/k........kyk/kwwwwwwwwk.k/kkkkkkkkkkkk/..k......k../............",
  box: "............/.kkkkkkkkkk./.kwbbbbbbwk./.kbbbbbbbbk./.kkkkkkkkkk./...k....k.../..k......k../.ggggggggggg/ggwggggggwgg/gggggwwggggg/ggwggggggwgg/............",
  heads:
    "..kkkkkkkk../..kssssssk../..ssssssss../..skssssks../..ssssssss../..ssrrrrss../..ssssssss../.....rr...../....rrrr..../....rrrr..../.....kk...../....k..k....",
  tiny: "......w...../......w...../.....www..../......w...../............/......s...../......r...../......k...../gggggggggggg/.g..g..g..g./............/............",
  giant:
    ".....ss...../.....ss...../....rrrr..../...rrrrrr.../..s.rrrr.s../..s.rrrr.s../....kkkk..../....k..k..../.kk.k..k.kk./.kw.k..k.wk./.kk.k..k.kk./gggggggggggg",
}
const glyphs = Object.fromEntries(
  Object.entries(drawn).map(([id, rows]) => [
    id,
    rows
      .split("/")
      .flatMap((row, y) =>
        row
          .split("")
          .flatMap((c, x): Dab[] => (inks[c] ? [[x, y, 1, 1, inks[c]]] : [])),
      ),
  ]),
) as Record<TwistId, Dab[]>
const share = (v: number) =>
  v ? `${v > 0 ? "+" : "−"}${Math.round(Math.abs(v) * 100)}%` : ""
const nameOf = (id: TwistId) => twists.find((t) => t.id === id)!.name

export default function ChangeUp({
  sport,
  wet,
}: {
  sport: boolean
  wet: boolean
}) {
  const [, again] = useState(0),
    [open, set] = useState(false),
    box = useRef<HTMLDialogElement>(null),
    now = chosen(),
    today = remix(sport, wet),
    taken = isRemix(sport, wet),
    more = toll(),
    sky = skies.find((s) => s.id === now.sky)!,
    any = !!now.sky || now.on.length > 0
  useEffect(() => onTwist(() => again((n) => n + 1)), [])
  useEffect(() => {
    if (open) box.current?.showModal()
  }, [open])
  const pay = !!more && (
    <em data-less={more < 0 || undefined}>{share(more)} curds</em>
  )
  return (
    <section className="remixer">
      <h3>Change it up</h3>
      <button
        className="remixDay"
        aria-pressed={taken}
        onClick={() => takeRemix(sport, wet)}
      >
        <Picture dabs={skyArt[today.sky]} w={32} h={18} />
        <span>
          <b>Today’s remix</b>
          <small>
            {skies.find((s) => s.id === today.sky)!.name},{" "}
            {today.on.map((t) => nameOf(t).toLowerCase()).join(" and ")}
          </small>
        </span>
      </button>
      <button className="remixOpen" onClick={() => set(true)}>
        {any ? (
          <span className="remixOn">
            {[now.sky && sky.name, ...now.on.map(nameOf)]
              .filter(Boolean)
              .join(", ")}
          </span>
        ) : (
          <span>Pick your own twists</span>
        )}
        {pay}
      </button>
      {open && (
        <dialog
          className="remixBox"
          ref={box}
          aria-label="Change it up"
          onClose={(e) => {
            e.stopPropagation()
            set(false)
          }}
          onClick={(e) => e.target === box.current && box.current.close()}
        >
          <div className="remixSheet">
            <header>
              <h2>Change it up</h2>
              <p>Harder ways to play pay more curds.</p>
              <button
                className="remixShut"
                onClick={() => box.current?.close()}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </header>
            <div className="remixRoll">
              <button
                className="remixDay"
                aria-pressed={taken}
                onClick={() => takeRemix(sport, wet)}
              >
                <span className="remixTrio">
                  <Picture dabs={skyArt[today.sky]} w={32} h={18} />
                  {today.on.map((t) => (
                    <Picture key={t} dabs={glyphs[t]} w={12} h={12} />
                  ))}
                </span>
                <span>
                  <b>Today’s remix</b>
                  <small>
                    The same three for everybody, until midnight. Pays 50% extra
                  </small>
                </span>
              </button>
              <h3>Sky</h3>
              <div className="remixSkies" role="group" aria-label="Sky">
                {skies
                  .filter((s) => !wet || !s.dry)
                  .map((s) => (
                    <button
                      key={s.id}
                      aria-pressed={now.sky === s.id}
                      onClick={() => setSky(s.id)}
                    >
                      <Picture dabs={skyArt[s.id]} w={32} h={18} />
                      <b>{s.name}</b>
                      <em>{share(s.worth)}</em>
                    </button>
                  ))}
              </div>
              {kinds.map(([kind, title]) => {
                const list = twists.filter(
                  (t) => t.kind === kind && (sport || !t.sport),
                )
                return (
                  list.length > 0 && (
                    <div key={kind}>
                      <h3>{title}</h3>
                      <div
                        className="remixTwists"
                        role="group"
                        aria-label={title}
                      >
                        {list.map((t) => (
                          <button
                            key={t.id}
                            aria-pressed={now.on.includes(t.id)}
                            onClick={() => flip(t.id)}
                          >
                            <Picture dabs={glyphs[t.id]} w={12} h={12} />
                            <span>
                              <b>{t.name}</b>
                              <small>{t.line}</small>
                            </span>
                            <em data-less={t.worth < 0 || undefined}>
                              {share(t.worth)}
                            </em>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                )
              })}
            </div>
            <footer>
              <p aria-live="polite">{pay || "Nothing changed"}</p>
              <button disabled={!any} onClick={clear}>
                Clear all
              </button>
              <button
                className="remixDone"
                onClick={() => box.current?.close()}
              >
                Done
              </button>
            </footer>
          </div>
        </dialog>
      )}
    </section>
  )
}
