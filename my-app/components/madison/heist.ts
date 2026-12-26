import { fromGarage } from "./tuning"
import type { Bit } from "./engine"
import { muscle } from "./autos"
import { byways, type Byways } from "./byways"
import { den, type Den } from "./den"
import { edge, saw } from "./ladder"
import { cruiser, person as sat } from "./models"
import {
  any,
  cheer,
  clamp,
  ease,
  wrap,
  type Field,
  type P2,
  type Sport,
} from "./play"
import {
  beam,
  drive,
  folk,
  lit,
  notice,
  paint,
  probe,
  rig,
  romp,
  type Npc,
  type Rig,
} from "./romp"
import { pickUp } from "./satchel"
import { lootOf, type Valuable } from "./valuables"

// Two games, one after the other. Inside: quiet, from above, past guards, cameras and
// lights on a timer, to whatever's in the cases and the safe. Outside: loud, in a fast
// car, with everybody after you. What's still in the bag at the hideout goes in the
// collection. Nobody robbed here exists.
const { sin, cos, hypot, atan2, max, min, abs, floor, ceil, random, PI } = Math
export type Mark_ = {
  name: string
  plan: number
  flip: boolean
  wall: number
  floor: [number, number]
  cap: number
}
export const marks: Record<string, Mark_> = {
  pelham: {
    name: "the Pelham house",
    plan: 0,
    flip: false,
    wall: 0x8a5a48,
    floor: [0x6a4a3a, 0x644436],
    cap: 0x2e2034,
  },
  gilt: {
    name: "the Gilded Goose",
    plan: 1,
    flip: false,
    wall: 0x4a7a78,
    floor: [0x7a7a8a, 0x727284],
    cap: 0x2a2648,
  },
  quill: {
    name: "Professor Quill’s",
    plan: 2,
    flip: false,
    wall: 0x5a6a48,
    floor: [0x5a4438, 0x543e34],
    cap: 0x2c2438,
  },
  vane: {
    name: "the Vane mansion",
    plan: 3,
    flip: false,
    wall: 0x7a3a4a,
    floor: [0x7a6a5a, 0x40384a],
    cap: 0x30182a,
  },
  trust: {
    name: "Curd & Trust",
    plan: 1,
    flip: true,
    wall: 0x8a8478,
    floor: [0x5a6a6a, 0x546464],
    cap: 0x302a40,
  },
  museum: {
    name: "the museum",
    plan: 3,
    flip: true,
    wall: 0xb0a898,
    floor: [0x7a7a80, 0x72727a],
    cap: 0x362c44,
  },
  commodore: {
    name: "the Commodore’s",
    plan: 0,
    flip: true,
    wall: 0x3a5a8a,
    floor: [0x8a6a48, 0x826242],
    cap: 0x2e2440,
  },
  auction: {
    name: "the auction house",
    plan: 2,
    flip: true,
    wall: 0x6a4a8a,
    floor: [0x4a4a5a, 0x444456],
    cap: 0x241a3a,
  },
}
// `E` way in and out, `C` a case, `V` the safe, `G` where somebody walks, `L` lights that
// come and go, `K` a camera, `t` and `b` furniture.
const PLANS = [
  [
    "###################",
    "#V..#.....t.....C.#",
    "#...#.G...t...#####",
    "#.C.#.........L...#",
    "###.###.#######.C.#",
    "#.....#.#..K..#...#",
    "#.tt..L.....G.#.t.#",
    "#.tt..#.#.....#...#",
    "#.G...#.#..C..#.G.#",
    "####.##.#######.###",
    "#.........L.......#",
    "#.C.bb......bb..C.#",
    "#########E#########",
  ],
  [
    "###################",
    "#C.b.C.#.V.#.C.b.C#",
    "#......#...#......#",
    "#.G....L.K.L....G.#",
    "#......#...#......#",
    "####.####.####.####",
    "#......L...L......#",
    "#.tttt.......tttt.#",
    "#.C....G.t......C.#",
    "#.tttt...t...tttt.#",
    "#........G........#",
    "#...b.........b...#",
    "#########E#########",
  ],
  [
    "###################",
    "#bbbbbb.C.#..K...V#",
    "#.......G.#.......#",
    "#.bbbbbb..L..tt...#",
    "#.........#..tt.C.#",
    "#.bbbbbb..#...G...#",
    "#.G.......####.####",
    "#.bbbbbb..#.......#",
    "#C........L...C.t.#",
    "#######.###.....t.#",
    "#.....L...#.G...t.#",
    "#.tt.....G...b.b.C#",
    "#########E#########",
  ],
  [
    "###################",
    "#C...#...V...#...C#",
    "#..t.#.......#.t..#",
    "#....L..tt.G.L....#",
    "#.G..#..tt...#..G.#",
    "#....#...K...#....#",
    "##.#####.L.#####.##",
    "#.................#",
    "#.t.C.t..G..t.C.t.#",
    "#.................#",
    "###.#####.#####.###",
    "#....G..b.b..G....#",
    "#########E#########",
  ],
]
const HIDE: [string, number, number][] = [
  ["the garage on Mifflin", -638, 434],
  ["the garage on Mills", -1625, 155],
  ["the garage on Wilson", 143, 322],
  ["the garage on Gorham", -753, 123],
  ["the garage on Bassett", -753, 283],
  ["the garage on Charter", -1755, 252],
  ["the garage on Dayton", -1106, 424],
  ["the garage on Regent", -1088, 783],
  ["the garage on Pinckney", -460, -297],
  ["the garage on Lake", -1072, -164],
  ["the garage on Breese", -2419, 157],
  ["the garage on Washington", -480, 463],
]
export const squad: Bit[] = [
  ...paint(paint(cruiser, 0xc5203a, 0x1e2440), 0xf4e4c8, 0xf4f4ff).filter(
    (b) => b[1] < 3,
  ),
  [0, 1.1, -0.3, 1.8, 0.7, 2, 0xf4f4ff, 0.2],
  [0, 1.24, -0.3, 1.86, 0.44, 1.6, 0x8fb0e0, 0.3],
  [0, 1.8, -0.3, 1.7, 0.1, 1.9, 0xf4f4ff, 0.2],
]
void sat
export function robbing(w: Field): Sport {
  const { hands: k, engine: e } = w,
    key = w.turf && marks[w.turf] ? w.turf : "pelham",
    mark = marks[key],
    raw = PLANS[mark.plan],
    plan = mark.flip ? raw.map((r) => r.split("").reverse().join("")) : raw,
    d: Den = den(w, plan, {
      cell: 2,
      high: 1.15,
      floor: mark.floor,
      wall: mark.wall,
      cap: mark.cap,
      low: { t: [0.8, 0x7a5236], b: [0.95, 0x5a3a5a] },
    }),
    door = d.find("E")[0],
    inside = romp(w, {
      at: [door[0], door[1] - 2],
      yaw: PI,
      room: true,
      ground: d.ground,
      run: 4.7,
      sprint: 7.2,
      far: 5.4,
      up: 11,
      fov: 52,
      wide: 0.32,
      jump: 0,
    }),
    level = edge(),
    // What's out tonight. The better it is, the later it turns up.
    all = lootOf(key),
    odds = (v: Valuable) =>
      (v.rare === 1
        ? 1
        : v.rare === 2
          ? 0.8
          : v.rare === 3
            ? 0.4 + level * 0.4
            : v.rare === 4
              ? 0.1 + level * 0.5
              : level * 0.55) *
      (0.5 + random()),
    out = [...all].sort((a, b) => odds(b) - odds(a)),
    cases = d.find("C").sort(() => random() - 0.5),
    vault = d.find("V")[0],
    n = min(cases.length, 5),
    tonight = out.slice(0, n + 1).sort((a, b) => a.rare - b.rare),
    // The best of it's in the safe.
    goods = tonight.map((v, i) => {
      const at = i === tonight.length - 1 ? vault : cases[i],
        safe = i === tonight.length - 1
      return {
        v,
        at,
        safe,
        got: 0,
        prop: inside.kit.make(v.bits()),
        stand: inside.kit.make(
          safe
            ? [
                [0, 0, 0, 1.3, 1.5, 1.1, 0x4a4e66, 0.2],
                [0, 0.2, 0.56, 1, 1.1, 0.08, 0x6a7090, 0.3],
                [0, 0.6, 0.62, 0.4, 0.4, 0.08, 0xffd04a, 0.6],
              ]
            : [
                [0, 0, 0, 0.9, 0.8, 0.9, 0x3a2a44, 0.15],
                [0, 0.8, 0, 1, 0.08, 1, 0xffe08a, 0.3],
              ],
        ),
      }
    }),
    guards = folk(
      inside,
      2 + floor(edge(2.9)),
      d
        .find("G")
        .sort(() => random() - 0.5)
        .filter((p) => hypot(p[0] - door[0], p[1] - door[1]) > 7)
        .map(([x, z]): [number, number, number] => [x, d.y, z]),
    ),
    posts = d.find("G").concat(d.find("L"), cases),
    paths = guards.list.map(() => [] as P2[]),
    cams = d.find("K").map(
      ([x, z]) =>
        ({
          x,
          y: d.y,
          z,
          yaw: 0,
          n: 0,
          seed: random() * 6,
        }) as unknown as Npc,
    ),
    eyes = cams.map(() =>
      inside.kit.make([
        [0, 0, 0, 0.3, 1.5, 0.3, 0x3a3450],
        [0, 1.5, 0.1, 0.5, 0.4, 0.8, 0x6a7090, 0.2],
        [0, 1.6, 0.5, 0.2, 0.2, 0.1, 0xff4a4a, 1],
      ]),
    ),
    wires = d.find("L").map(([x, z], i) => ({
      x,
      z,
      across: d.tile(x - 2, z) === "#" || d.tile(x + 2, z) === "#",
      t: i * 0.9,
    })),
    // -------------------------------------------------------------- the street
    street = w.home ?? w.spot ?? ([-872, -120] as P2)
  goods.forEach((g) => g.stand.at(g.at[0], d.y, g.at[1]))
  type Cop = {
    c: Rig
    prop: ReturnType<typeof inside.kit.make>
    stuck: number
    spin: number
    late: number
    gone: number
  }
  let roads: Byways | null = null,
    line: P2[] = [],
    ask = 0,
    act: "in" | "out" = "in",
    r = inside,
    t = 0,
    over = 0,
    alarm = 0,
    seen = 0,
    dial = 0,
    tumblers = 0,
    slip = 0,
    hits = 0,
    car: Rig | null = null,
    carBody: Cop["prop"] | null = null,
    cops: Cop[] = [],
    hide = HIDE[0],
    boost = 1,
    slicks = 3,
    bust = 0,
    lost = 0,
    dents = 0,
    wrecks = 0,
    far0 = 1,
    fade = 0
  const spills: { x: number; y: number; z: number; t: number }[] = [],
    bag = () => goods.filter((g) => g.got >= 1)
  void byways()
    .then((b) => (roads = b))
    .catch(() => {})
  w.shout("In and out")
  const end = (text: string, won: boolean) => {
    if (over) return
    over = 0.01
    const got = won ? bag() : [],
      worth = got.reduce(
        (s, g) => s + [0, 60, 110, 190, 330, 600][g.v.rare],
        0,
      ),
      quiet = won && !seen ? 150 : 0,
      quick = won ? max(0, floor(220 - t) * 2) : 0
    // One card at a time, so each gets looked at.
    got.forEach((g, i) => setTimeout(() => pickUp(g.v.id), 500 + i * 1500))
    w.sound(won ? "all" : "bells")
    w.done({
      score: worth + quiet + quick,
      text,
      rows: [
        [
          "Got away with",
          won
            ? got.length
              ? got.map((g) => g.v.name).join(", ")
              : "Nothing"
            : "Nothing",
        ],
        ["Seen", seen ? `${seen} time${seen > 1 ? "s" : ""}` : "Never"],
        ["Cruisers lost", String(wrecks)],
      ],
    })
  }
  const ring = (why: string) => {
    if (!alarm) {
      w.sound("alarm")
      w.shout(why, true)
      saw(false, 2)
    }
    alarm = max(alarm, 0.01)
    seen++
  }
  // From the back door to the front seat.
  const leave = () => {
    act = "out"
    inside.drop()
    d.drop()
    r = romp(w, {
      at: street,
      yaw: 0,
      body: null,
      jump: 0,
      far: 9.4,
      up: 4.2,
      fov: 66,
    })
    r.f.main = r.f.second = ""
    // Somewhere to go that's worth the drive.
    const open = HIDE.filter((h) => {
      const q = hypot(h[1] - street[0], h[2] - street[1])
      return q > 330 && q < 800
    })
    hide = open[floor(random() * open.length)] ?? HIDE[0]
    far0 = hypot(hide[1] - street[0], hide[2] - street[1])
    // Pointing down whichever way is longest.
    let best = 0,
      yaw = 0
    for (let a = 0; a < 6.28; a += 0.2) {
      let q = 0
      while (
        q < 60 &&
        r.ground.low(r.me.x + sin(a) * q, r.me.z + cos(a) * q) !== null
      )
        q += 2
      const v =
        q + cos(wrap(a - atan2(hide[1] - street[0], hide[2] - street[1]))) * 16
      if (v > best) {
        best = v
        yaw = a
      }
    }
    const road = roads?.near(r.me.x, r.me.z)
    if (road && r.ground.low(road[0], road[1]) !== null) {
      r.me.x = road[0]
      r.me.z = road[1]
      r.me.y = r.ground.low(road[0], road[1])!
      const first = roads!.way([road[0], road[1]], [hide[1], hide[2]])
      if (first[3]) yaw = atan2(first[3][0] - road[0], first[3][1] - road[1])
    }
    car = rig(r, yaw)
    r.cam = yaw
    carBody = r.kit.make(
      fromGarage(
        "muscle",
        muscle,
        undefined,
        paint(muscle, muscle[0][6], 0x2a2440),
      ),
    )
    e.traffic?.(false)
    e.empty([
      street[0] - 900,
      street[0] + 900,
      street[1] - 900,
      street[1] + 900,
    ])
    const many = (alarm ? 3 : 2) + floor(edge(2.9))
    cops = Array.from({ length: many }, (_, i) => {
      const c = rig(r, yaw),
        a = yaw + PI + (i - (many - 1) / 2) * 0.7,
        s =
          r.open(
            r.me.x + sin(a) * (26 + i * 9),
            r.me.z + cos(a) * (26 + i * 9),
            26,
          ) ?? r.start
      c.x = s[0]
      c.y = s[1]
      c.z = s[2]
      return {
        c,
        prop: r.kit.make(squad),
        stuck: 0,
        spin: 0,
        late: 0.6 + i * 0.7,
        gone: 0,
      }
    })
    fade = 1
    w.sound("siren")
    w.shout(`Get to ${hide[0]}`)
  }
  const indoors = (dt: number, time: number) => {
    const { me, f, bits } = inside,
      near = goods.find((g) => g.got < 1 && inside.far(...g.at) < 1.9),
      busy = !!near && k.main,
      home = inside.far(...door) < 1.7,
      crouch = k.second
    inside.step(dt, time, crouch ? 0.5 : busy ? 0 : 1, !!over)
    me.duck = ease(me.duck, crouch ? 1 : 0, 10, dt)
    slip = max(0, slip - dt)
    // ------------------------------------------------------------- the goods
    if (near && !over) {
      if (near.safe) {
        dial += dt
        const p = 0.5 + 0.5 * sin(dial * (2.1 + tumblers * 0.6 + edge(1.4)))
        f.bar = p
        const mid = [0.72, 0.3, 0.58][tumblers],
          wide = 0.2 - edge(0.08)
        f.lo = mid - wide / 2
        f.hi = mid + wide / 2
        if (k.hits && slip <= 0) {
          if (p > f.lo && p < f.hi) {
            tumblers++
            w.sound("click")
            saw(true)
            if (tumblers >= 3) {
              near.got = 1
              w.sound("found")
              w.shout(near.v.name)
              cheer(bits, near.at[0], d.y + 1.5, near.at[1], 24)
            }
          } else {
            slip = 0.5
            tumblers = max(0, tumblers - 1)
            w.sound("clang")
            w.shout("They’ll have heard that", true)
            // Whoever's closest comes to see.
            const q = [...guards.list].sort(
              (a, b) =>
                hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z),
            )[0]
            if (q) {
              const i = guards.list.indexOf(q)
              paths[i] = d.way([q.x, q.z], [me.x, me.z]).slice(1)
              q.mood = "hear"
            }
          }
        }
      } else {
        if (k.main) near.got = min(1, near.got + dt / (1 + near.v.rare * 0.14))
        f.bar = near.got
        f.lo = 0.95
        f.hi = 1
        if (near.got >= 1) {
          w.sound("grab")
          w.shout(near.v.name)
          saw(true, near.v.rare)
          cheer(bits, near.at[0], d.y + 1.5, near.at[1], 14)
        }
      }
    } else f.bar = -1
    // ------------------------------------------------------------- the staff
    let worst = 0
    guards.list.forEach((q, i) => {
      const hot = q.mood === "chase"
      if (!over)
        q.n = notice(
          inside,
          q,
          dt,
          6.6 + edge(2.4),
          0.5,
          crouch ? 0.62 : me.go > 5.4 ? 1.35 : 1,
        )
      worst = max(worst, q.n)
      if (q.n >= 1 && !hot && !over) {
        q.mood = "chase"
        q.wait = 5
        ring("“Hey!” There goes the alarm")
      }
      if (hot) {
        if (q.n < 0.4) q.wait -= dt
        else q.wait = 5
        if (q.wait < 0) {
          q.mood = ""
          paths[i] = []
        } else if (!paths[i].length || random() < dt * 4)
          paths[i] = d.way([q.x, q.z], [me.x, me.z]).slice(1)
        if (inside.far(q.x, q.z) < 1 && !over && me.stun <= 0) {
          hits++
          saw(false, 3)
          w.sound("thud")
          inside.knock(q.x, q.z, 9)
          // They've got your coat. It takes them a moment to notice you're not in it.
          for (const g of guards.list) {
            g.mood = ""
            g.n = -2.4
            g.wait = 1.5
          }
          paths.forEach((p) => (p.length = 0))
          // Whatever was picked up last gets dropped.
          const g = bag().pop()
          if (g) {
            g.got = 0
            if (g.safe) tumblers = 2
          }
          if (hits >= 3)
            end(
              "They got you in the front hall. You’ve been asked not to come back.",
              false,
            )
          else w.shout(g ? `You dropped ${g.v.name}` : "Shook them off", true)
        }
      }
      if (!paths[i].length) {
        if (q.mood === "hear") q.mood = ""
        const to = posts[floor(random() * posts.length)]
        paths[i] = d.way([q.x, q.z], to).slice(1)
        q.wait = any(0.5, 2)
      }
      const to = paths[i][0]
      if (!hot && q.wait > 0 && q.mood === "") {
        q.wait -= dt
        q.yaw += sin(time * 1.3 + q.seed) * dt * 1.1
        q.pace *= 0.9
      } else if (
        to &&
        guards.go(
          q,
          to[0],
          to[1],
          hot ? 3.9 + edge(1.3) : q.mood === "hear" ? 2.7 : 1.6 + edge(0.5),
          dt,
          0.35,
        )
      )
        paths[i].shift()
      guards.draw(q, time, { hold: hot ? 0 : 0.7 })
    })
    cams.forEach((q, i) => {
      q.yaw = sin(time * 0.55 + q.seed) * 1.5 + (i ? PI : 0)
      q.n = notice(inside, q, dt, 7.5, 0.34, crouch ? 0.8 : 1)
      worst = max(worst, q.n)
      eyes[i].at(q.x, q.y, q.z, q.yaw)
      if (q.n >= 1 && !over) {
        q.n = 0
        ring("Smile for the camera")
      }
    })
    const on = (v: (typeof wires)[0]) => (time + v.t) % 3.2 < 1.75 + edge(0.4)
    for (const v of wires) {
      const dx = abs(me.x - v.x),
        dz = abs(me.z - v.z)
      if (
        on(v) &&
        (v.across ? dz < 0.24 && dx < 1 : dx < 0.24 && dz < 1) &&
        !over &&
        slip <= 0
      ) {
        slip = 1.5
        w.sound("zapper")
        ring("Tripped the lights")
      }
    }
    if (alarm && !over) {
      alarm += dt
      if (floor(alarm * 1.4) !== floor((alarm - dt) * 1.4)) w.sound("beacon")
      if (alarm > 40)
        end(
          "You stayed too long. There was a line of them outside, being very polite.",
          false,
        )
    }
    for (const g of goods) {
      if (g.got >= 1) g.prop.at(me.x, -40, me.z)
      else
        g.prop.at(
          g.at[0],
          d.y + (g.safe ? 1.55 : 0.88),
          g.at[1],
          g.safe ? 0 : time * 0.7,
          0,
          0,
          g.safe ? 0.6 : 0.8,
        )
    }
    if (home && k.hits && !near && !over) {
      if (bag().length) leave()
      else {
        w.shout("Nothing in the bag yet", true)
        w.sound("tock")
      }
    }
    if (act === "out") return
    bits.draw(dt, -1e9, (put) => {
      for (const q of guards.list) {
        beam(inside, put, q, 6.8, 0.5, lit(q.n))
        if (q.n > 0.1)
          for (let i = 0; i < ceil(q.n * 5); i++)
            put(q.x, q.y + 2.3 + i * 0.16, q.z, 0.14, lit(q.n), 1)
      }
      for (const q of cams)
        beam(inside, put, q, 7, 0.34, q.n > 0.2 ? 0xff4a3a : 0xff9a8a)
      for (const v of wires) {
        const live = on(v),
          soon = !live && (time + v.t) % 3.2 > 2.7
        for (let i = 0; i < 12; i++) {
          const u = (i / 11 - 0.5) * 1.9
          put(
            v.x + (v.across ? u : 0),
            d.y + 0.35,
            v.z + (v.across ? 0 : u),
            live ? 0.1 : 0.05,
            live ? 0xff3a5a : soon ? 0xffb03a : 0x5a3a4a,
            live ? 1 : 0.5,
          )
          if (live)
            put(
              v.x + (v.across ? u : 0),
              d.y + 0.85,
              v.z + (v.across ? 0 : u),
              0.1,
              0xff3a5a,
              1,
            )
        }
      }
      for (const g of goods)
        if (g.got < 1)
          inside.ring(
            put,
            g.at[0],
            g.at[1],
            d.y,
            g.safe ? 1.3 : 0.9,
            g.safe
              ? 0x7addd6
              : [0, 0xcfc8de, 0x8ad8a0, 0x7ab8ff, 0xc89aff, 0xffc83a][g.v.rare],
            time,
            14,
          )
      const full = bag().length
      if (full)
        inside.point(
          put,
          door[0],
          door[1],
          d.y,
          time,
          alarm ? 0xff5a4a : 0x7ce0a0,
        )
    })
    const left = goods
        .filter((g) => g.got < 1)
        .sort((a, b) => inside.far(...a.at) - inside.far(...b.at))[0],
      goal =
        left && !(alarm && bag().length) && bag().length < 4 ? left.at : door,
      line = d.way([me.x, me.z], goal),
      nx =
        line.find((p, i) => i > 0 && hypot(p[0] - me.x, p[1] - me.z) > 0.6) ??
        goal
    probe.to = near && !home ? null : { x: nx[0], z: nx[1] }
    probe.bad = guards.list
    probe.n = near
      ? near.safe
        ? f.bar > f.lo && f.bar < f.hi
          ? 2
          : 1
        : 3
      : home && bag().length
        ? 4
        : 0
    f.big = `${bag().length}/${goods.length}`
    f.small = over
      ? ""
      : near
        ? `${near.v.name}${near.safe ? `, tumbler ${min(3, tumblers + 1)} of 3` : ""}`
        : alarm
          ? `Alarm’s on. ${ceil(max(0, 40 - alarm))}s to get out`
          : home && bag().length
            ? "Out the back whenever you’re ready"
            : `Inside ${mark.name}. ${"♥".repeat(3 - hits)}`
    f.main = over
      ? ""
      : near
        ? near.safe
          ? "Turn"
          : "Take it"
        : home && bag().length
          ? "Leave"
          : ""
    f.second = over ? "" : "Creep"
    if (!near && worst > 0.05) {
      f.bar = worst
      f.lo = 0
      f.hi = 0.01
    }
  }
  const outside = (dt: number, time: number) => {
    const { me, f, bits } = r,
      c = car!
    fade = max(0, fade - dt)
    // ------------------------------------------------------------- your car
    const nitro = k.main && boost > 0.03 && !over
    boost = clamp(boost + (nitro ? -dt / 2.6 : dt / 11))
    const hit = drive(
      r,
      c,
      dt,
      {
        top: 27 + (nitro ? 11 : 0),
        gas: 13 + (nitro ? 16 : 0),
        turn: 1.75,
        grip: 4.2,
        drag: 0.3,
        long: 2.3,
        wide: 0.95,
        hold: !!over || fade > 0.6,
      },
      k,
    )
    if (hit > 9) {
      dents++
      r.jolt(min(1, hit * 0.04))
      w.sound("crash")
    }
    if (k.hits2 && slicks > 0 && !over) {
      slicks--
      const x = c.x - sin(c.yaw) * 3.6,
        z = c.z - cos(c.yaw) * 3.6
      spills.push({ x, y: r.ground.low(x, z) ?? c.y, z, t: 0 })
      w.sound("splat")
    }
    spills.forEach((s) => (s.t += dt))
    // The way there, by road, worked out again whenever you stop following it.
    ask -= dt
    let step = 0,
      off = 1e9
    line.forEach((p, i) => {
      const q = hypot(p[0] - c.x, p[1] - c.z)
      if (q < off) {
        off = q
        step = i
      }
    })
    if (roads && ask <= 0 && (!line.length || off > 22)) {
      ask = 0.7
      line = roads.way([c.x, c.z], [hide[1], hide[2]])
      step = 0
    }
    // ------------------------------------------------------------- theirs
    let near = 1e9
    for (const q of cops) {
      q.late -= dt
      const p = q.c,
        dx = c.x - p.x,
        dz = c.z - p.z,
        gap = hypot(dx, dz)
      near = min(near, gap)
      if (q.late > 0 || over) {
        q.prop.at(p.x, p.y, p.z, p.yaw)
        continue
      }
      if (q.spin > 0) {
        q.spin -= dt
        p.yaw += dt * 9
        p.v *= 1 - dt * 2
      }
      // Heads for where you're going to be, a bit round whichever side is its own.
      const lead = clamp(gap / 26, 0, 1.1),
        i = cops.indexOf(q),
        ax =
          c.x +
          sin(c.yaw) * c.v * lead +
          cos(c.yaw) * (i % 2 ? 4 : -4) * clamp(gap / 14),
        az =
          c.z +
          cos(c.yaw) * c.v * lead -
          sin(c.yaw) * (i % 2 ? 4 : -4) * clamp(gap / 14)
      let want = atan2(ax - p.x, az - p.z)
      // Feels ahead for a wall, and goes round the side with more room.
      const room = (a: number) => {
        let s = 3
        while (
          s < 17 &&
          r.ground.floor(
            p.x + sin(a) * s,
            p.z + cos(a) * s,
            p.y + 0.5 + s * 0.3,
          ) !== null
        )
          s += 2
        return s
      }
      if (room(p.yaw + clamp(wrap(want - p.yaw), -0.5, 0.5)) < 15) {
        let b = -1
        for (const o of [-1.1, -0.7, -0.35, 0, 0.35, 0.7, 1.1]) {
          const v = room(p.yaw + o) - abs(wrap(p.yaw + o - want)) * 3
          if (v > b) {
            b = v
            want = p.yaw + o
          }
        }
      }
      const save = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, go: me.go },
        view = r.cam,
        bump = drive(
          r,
          p,
          dt,
          {
            top: 23.5 + edge(5) + (gap > 70 ? 7 : 0),
            gas: 11 + edge(4),
            turn: 1.9,
            grip: 4.5,
            drag: 0.3,
            long: 2.3,
            wide: 0.95,
            hold: q.spin > 0,
          },
          {
            x: clamp(-wrap(want - p.yaw) * 2.4, -1, 1),
            y: abs(wrap(want - p.yaw)) > 1.2 ? 0.35 : 1,
          },
        )
      // Steering theirs moved what everybody else thinks is you.
      Object.assign(me, save)
      r.cam = view
      if (bump > 13) q.spin = max(q.spin, 0.5)
      q.stuck = abs(p.v) < 2.5 ? q.stuck + dt : 0
      q.gone = gap > 80 ? q.gone + dt : 0
      if (q.stuck > 2.2 || q.gone > 2.4) {
        // Comes round the block instead: up behind, or waiting down the road.
        const cut = line[step + 10],
          fresh =
            cut && q.gone > 2.4 && random() < 0.45 + edge(0.3)
              ? ([cut[0], cut[1]] as P2)
              : null,
          a = c.yaw + PI + any(-0.7, 0.7),
          s = fresh
            ? r.open(fresh[0], fresh[1], 8)
            : r.open(c.x + sin(a) * 52, c.z + cos(a) * 52, 22)
        if (s) {
          p.x = s[0]
          p.y = s[1]
          p.z = s[2]
          p.yaw = atan2(c.x - s[0], c.z - s[2])
          p.v = fresh ? 4 : 22
        }
        q.gone = 0
        if (q.stuck > 2.2) {
          wrecks++
          q.late = 1.6
        }
        q.stuck = 0
      }
      for (const s of spills)
        if (s.t > 0.3 && q.spin <= 0 && hypot(s.x - p.x, s.z - p.z) < 2.9) {
          q.spin = 2.4
          saw(true, 2)
          w.sound("skid")
          w.shout("Curds on the road")
        }
      for (const o of cops) {
        const u = p.x - o.c.x,
          v = p.z - o.c.z,
          l = hypot(u, v)
        if (o !== q && l < 3.4 && l > 0.01) {
          p.x += (u / l) * dt * 5
          p.z += (v / l) * dt * 5
        }
      }
      // Paint gets traded.
      if (gap < 3.1 && gap > 0.01) {
        const push = 3.1 - gap
        c.x += (dx / gap) * push * 0.5
        c.z += (dz / gap) * push * 0.5
        p.x -= (dx / gap) * push * 0.5
        p.z -= (dz / gap) * push * 0.5
        if (abs(c.v - p.v) > 4 && random() < dt * 9) {
          w.sound("thud")
          r.jolt(0.3)
          c.slip += any(-3, 3)
          p.v *= 0.8
          for (let j = 0; j < 6; j++)
            bits.add(
              (c.x + p.x) / 2,
              c.y + 0.8,
              (c.z + p.z) / 2,
              any(-4, 4),
              any(1, 4),
              any(-4, 4),
              0xffd04a,
              0.12,
              0.5,
            )
        }
      }
      q.prop.at(p.x, p.y, p.z, p.yaw, p.pitch, p.roll)
    }
    if (floor(time / 2.6) !== floor((time - dt) / 2.6) && near < 90 && !over)
      w.sound("siren")
    // ------------------------------------------------------------- caught, or not
    const boxed = near < 6.5 && abs(c.v) < 5
    bust = clamp(bust + (boxed ? dt / (3.8 - edge(1.4)) : -dt * 0.6))
    lost = near > 46 ? lost + dt : 0
    const home = hypot(hide[1] - c.x, hide[2] - c.z)
    if (!over && fade <= 0) {
      if (bust >= 1)
        end(
          "Boxed in. They’ve taken it all back, and they want the car washed.",
          false,
        )
      else if (home < 13 && near > 13) {
        cheer(bits, c.x, c.y + 3, c.z, 60)
        end(
          seen
            ? "The garage door came down just in time. You can hear them going up and down the street."
            : "Nobody knows it’s gone yet. That’s how you do it.",
          true,
        )
      } else if (t > 420)
        end("Out of gas, on the shoulder, with the lights on.", false)
    }
    carBody!.at(c.x, c.y, c.z, c.yaw, c.pitch, c.roll)
    if (nitro && dt)
      for (let i = 0; i < 2; i++)
        bits.add(
          c.x - sin(c.yaw) * 2.5 + cos(c.yaw) * (i ? 0.5 : -0.5),
          c.y + 0.4,
          c.z - cos(c.yaw) * 2.5 - sin(c.yaw) * (i ? 0.5 : -0.5),
          -sin(c.yaw) * 6,
          0.6,
          -cos(c.yaw) * 6,
          i ? 0x7addd6 : 0xffb03a,
          0.34,
          0.34,
        )
    if (abs(c.slip) > 3 && dt)
      bits.add(
        c.x - sin(c.yaw) * 1.6,
        c.y + 0.2,
        c.z - cos(c.yaw) * 1.6,
        any(-1, 1),
        1,
        any(-1, 1),
        0xe8e4f0,
        0.6,
        0.6,
        -0.5,
      )
    r.look(dt, 9.4 + abs(c.v) * 0.12, 4.2, 4)
    f.fov = ease(f.fov, 66 + (nitro ? 12 : 0), 5, dt)
    bits.draw(dt, -1e9, (put) => {
      r.point(
        put,
        hide[1],
        hide[2],
        r.ground.low(hide[1], hide[2]) ?? c.y,
        time,
        0x7ce0a0,
      )
      r.ring(
        put,
        hide[1],
        hide[2],
        r.ground.low(hide[1], hide[2]) ?? c.y,
        12,
        0x7ce0a0,
        time * 0.3,
        34,
      )
      // Chevrons down the road, running the way to go.
      line.slice(step + 1, step + 15).forEach(([x, z], i) => {
        const n = line[step + i + 2]
        if (!n) return
        const a = atan2(n[0] - x, n[1] - z),
          y = (r.ground.low(x, z) ?? c.y) + 0.12,
          hot = (i + 40 - (floor(time * 9) % 40)) % 5 === 0
        for (const s of [-2, -1, 0, 1, 2])
          put(
            x + cos(a) * s * 0.42 - sin(a) * abs(s) * 0.42,
            y,
            z - sin(a) * s * 0.42 - cos(a) * abs(s) * 0.42,
            hot ? 0.42 : 0.3,
            hot ? 0xffffff : 0x7ce0a0,
            1,
          )
      })
      cops.forEach((q, i) => {
        const on = floor(time * 7 + i) % 2,
          p = q.c
        for (const s of [-1, 1])
          put(
            p.x + cos(p.yaw) * 0.45 * s,
            p.y + 2,
            p.z - sin(p.yaw) * 0.45 * s,
            on === (s > 0 ? 1 : 0) ? 0.44 : 0.24,
            s > 0 ? 0xff3a4a : 0x4a7aff,
            1,
          )
        // Where they are, when you can't see them.
        const g = hypot(p.x - c.x, p.z - c.z)
        if (g > 14 && g < 120 && q.late <= 0) {
          const a = atan2(p.x - c.x, p.z - c.z)
          put(
            c.x + sin(a) * 4.6,
            c.y + 0.3,
            c.z + cos(a) * 4.6,
            0.34 * clamp(1.3 - g / 120),
            on ? 0xff3a4a : 0x4a7aff,
            1,
          )
        }
      })
      for (const s of spills)
        for (let i = 0; i < 16; i++)
          put(
            s.x + sin(i * 2.4) * (0.4 + (i % 5) * 0.42),
            s.y + 0.1,
            s.z + cos(i * 2.4) * (0.4 + (i % 5) * 0.42),
            0.34,
            i % 2 ? 0xffb03a : 0xffd77a,
            0.5,
          )
    })
    const ahead = line[min(line.length - 1, step + 2)]
    probe.to = ahead ? { x: ahead[0], z: ahead[1] } : { x: hide[1], z: hide[2] }
    probe.yaw = c.yaw
    probe.me = me
    probe.n = near < 12 ? 6 : 5
    f.big = `${floor(home)} m`
    f.small = over
      ? ""
      : boxed
        ? "They’ve got you boxed in. Move"
        : home < 40 && near <= 13
          ? "Shake them off first"
          : `${hide[0][0].toUpperCase() + hide[0].slice(1)}. ${near > 46 ? "You’ve lost them" : `${floor(near)} m behind`}`
    f.main = over ? "" : "Nitro"
    f.second = over || !slicks ? "" : `Curds, ${slicks}`
    f.bar = bust > 0.02 ? bust : boost
    f.lo = bust > 0.02 ? 0 : 0.03
    f.hi = bust > 0.02 ? 0.01 : 1
    void [dents, far0, lost]
  }
  return {
    frame(dt, time) {
      if (!over) t += dt
      if (act === "in") indoors(dt, time)
      if (act === "out") outside(dt, time)
      return r.f
    },
    drop() {
      e.traffic?.(true)
      e.empty(null)
      if (act === "in") d.drop()
      r.drop()
    },
  }
}
