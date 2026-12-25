"use client"
import {
  edge,
  grade,
  off,
  saw,
  step as startLevel,
  type Graded,
} from "./ladder"
import { Outcome, Pips } from "./Levels"
import { starred } from "./purse"
import { useRef, useState } from "react"
import type { Bit, Figure, Prop } from "./engine"
import { count } from "./count"
import { flight } from "./flight"
import { earn } from "./purse"
import { bucky, ease, gait, outfit, person, stance, turned } from "./figures"
import { add } from "./best"
import { dressed, mine } from "./wardrobe"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current, setTheme } from "./themes"
import { nameOf, town } from "./town"
import { loadGround, type Ground } from "./walk"

// Bascom Hill, five a side, first to fifteen. Snowballs go where the crosshair
// points, walls of snow stop them until they are worn down, and three hits put
// anybody on their back. The regulars play either way: against one person, or
// filling in around whoever else on the site has joined.
const {
  sin,
  cos,
  max,
  min,
  hypot,
  atan2,
  atan,
  PI,
  exp,
  abs,
  random,
  sqrt,
  floor,
} = Math
const MID = { x: -1500, z: -69 },
  HALF = { x: 50, z: 24 },
  G = 15,
  WIN = 15,
  LONG = 180,
  HP = 3,
  AMMO = 6
type Team = 0 | 1
// Walls: middle, how far they are turned, how long, and how many rows high.
const layout: [number, number, number, number, number][] = [
  [0, 0, 0, 7, 3],
  [0, -15, 0.35, 5, 2],
  [0, 15, -0.35, 5, 2],
]
for (const s of [1, -1])
  layout.push(
    [s * 13, -8, s * 0.15, 5.4, 3],
    [s * 13, 9, -s * 0.15, 5.4, 3],
    [s * 25, 0, 0, 6.4, 3],
    [s * 24, -18, s * 0.3, 4.6, 2],
    [s * 24, 18, -s * 0.3, 4.6, 2],
    [s * 37, -9, 0, 6, 3],
    [s * 37, 10, 0, 6, 3],
  )
const ROW = 0.66
type Wall = {
  x: number
  z: number
  y: number
  a: number
  long: number
  full: number
  rows: number
  worn: number
  prop: Prop
}
const regulars = [
  "Theo",
  "Maya",
  "Dee",
  "Sam",
  "June",
  "Owen",
  "Priya",
  "Nils",
  "Rosa",
]
// How well the other side throws, and how well they get out of the way.
const able = (h: number) => ({
  miss: 0.15 * (1 - h) + 0.02,
  wait: 1.65 - h * 1.1,
  lead: 0.2 + h * 0.85,
  dodge: 0.1 + h * 0.8,
})
// Your own side is always about this good.
const friends = able(0.42)
type Player = {
  id: string
  name: string
  team: Team
  x: number
  z: number
  y: number
  vy: number
  yaw: number
  pace: number
  beat: number
  duck: number
  low: boolean
  hp: number
  hurt: number
  down: number
  safe: number
  ammo: number
  pack: number
  fast: number
  big: number
  // Winding up, 0 to 1, then letting go, 1 to 2.
  arm: number
  outs: number
  hits: number
  bot: boolean
  me: boolean
  body: Figure
  // For the regulars.
  to: [number, number]
  wall: Wall | null
  think: number
  wait: number
  shy: number
  side: number
  // For people on other machines.
  heard: number
  goal: [number, number]
}
type Ball = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  by: Player | null
  name: string
  key: string
  team: Team
  life: number
  size: number
  hurt: number
}
type Speck = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  life: number
  ink: number
}
type Gift = {
  kind: "cocoa" | "jumbo" | "boots"
  x: number
  z: number
  y: number
  back: number
  prop: Prop
}
const ink = 0x1a1433,
  tones = [0xd82a44, 0x3f7fd8] as const
const wallBits = (long: number, rows: number, tone?: number): Bit[] => {
  const n = max(3, Math.round(long / 1.1)),
    w = long / n,
    bits: Bit[] = []
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < n + (r % 2); i++) {
      const half = r % 2 ? 0.5 : 0,
        end = r % 2 && (i === 0 || i === n)
      bits.push([
        -long / 2 + (i + 0.5 - half) * w + (end ? (i ? -w / 4 : w / 4) : 0),
        r * ROW,
        0,
        (end ? w / 2 : w) - 0.05,
        ROW - 0.04,
        1 - r * 0.08,
        [0xf4f8ff, 0xe2edfb, 0xd3e3f8][(i * 5 + r * 3) % 3],
        0.12,
      ])
    }
  // Snow heaped along the foot.
  bits.push([0, -0.3, 0, long + 0.5, 0.44, 1.7, 0xe8f1fd, 0.1])
  if (tone !== undefined)
    bits.push([0, 0.12, 0, long + 0.04, 0.3, 1.04, tone, 0.5])
  return bits
}
const cocoa: Bit[] = [
    [0, 0, 0, 0.7, 0.8, 0.7, 0xc5203a, 0.25],
    [0, 0.78, 0, 0.6, 0.08, 0.6, 0x6a3a2c],
    [-0.1, 0.84, 0.05, 0.22, 0.14, 0.22, 0xffffff, 0.5],
    [0.14, 0.84, -0.1, 0.18, 0.12, 0.18, 0xffffff, 0.5],
    [0.46, 0.2, 0, 0.22, 0.4, 0.14, 0xc5203a, 0.25],
  ],
  jumbo: Bit[] = [
    [0, 0, 0, 1.1, 1.1, 0.8, 0xffffff, 0.4],
    [0, 0, 0, 0.8, 1.1, 1.1, 0xffffff, 0.4],
    [0, 0.15, 0, 1.2, 0.8, 1, 0xe2edfb, 0.4],
  ],
  boots: Bit[] = [-0.25, 0.25].flatMap((x): Bit[] => [
    [x, 0, 0.1, 0.34, 0.26, 0.8, 0xffd04a, 0.6],
    [x, 0.26, -0.12, 0.34, 0.5, 0.36, 0xffd04a, 0.6],
    [x, 0, 0.1, 0.38, 0.08, 0.86, ink],
  ])
// A mark that turns over anything worth picking up.
const disc: Bit[] = [[0, -0.42, 0, 1.6, 0.08, 1.6, 0xffd04a, 0.7]]
type Phase = "pick" | "count" | "play" | "over"
type Tally = {
  name: string
  team: Team
  hits: number
  outs: number
  me: boolean
}

export default function Fight({ leave }: { leave: () => void }) {
  const [ground, land] = useState<Ground | null>(null),
    [phase, turnTo] = useState<Phase>("pick"),
    [team, side] = useState<Team>(0),
    [score, tally] = useState([0, 0]),
    [left, clock] = useState(LONG),
    [people, crowd] = useState(0),
    [online, live] = useState(false),
    [big, shout] = useState(""),
    [feed, news] = useState<{ id: number; text: string; team: Team }[]>([]),
    [end, finish] = useState<{
      score: number[]
      list: Tally[]
      g: Graded | null
    } | null>(null),
    [state_, hud] = useState({
      hp: HP,
      ammo: AMMO,
      pack: false,
      down: 0,
      big: 0,
      fast: false,
      locked: false,
    }),
    [ducked, lower] = useState(false),
    press = useRef<(down: boolean) => void>(() => {}),
    begin = useRef<(online: boolean) => void>(() => {}),
    jump = useRef(() => {}),
    duck = useRef(false),
    radar = useRef<HTMLCanvasElement>(null),
    sights = useRef<HTMLElement>(null),
    pain = useRef<HTMLDivElement>(null),
    asked = useRef(false),
    pick = useRef(() => {})
  if (!asked.current) {
    asked.current = true
    void loadGround().then(land)
  }
  const state = useStage(
    !!ground,
    (kit) => {
      const { engine } = kit,
        scene = { id: current.theme.id, live: current.live },
        bare = !/^(winter|holidays)$/.test(scene.id),
        id = Array.from(crypto.getRandomValues(new Uint8Array(6)))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(""),
        touch = matchMedia("(hover: none)").matches,
        height = (x: number, z: number) =>
          ground!.low(x, z) ?? engine.height(x, z),
        players: Player[] = [],
        balls: Ball[] = [],
        specks: Speck[] = [],
        snow = engine.swarm(900),
        // Hits taken since the round began, by who threw them.
        took: Record<string, number> = {},
        seen = new Set<string>()
      // It takes snow, and it takes room.
      if (bare) setTheme("winter", false, false)
      engine.empty([
        MID.x - HALF.x - 34,
        MID.x + HALF.x + 34,
        MID.z - HALF.z - 10,
        MID.z + HALF.z + 10,
      ])
      // Heights over the pitch, worked out once. Looking them up in the walk map
      // for every snowball in every frame is most of the work otherwise.
      const STEP = 1,
        wide = floor((HALF.x * 2 + 60) / STEP),
        deep = floor((HALF.z * 2 + 40) / STEP),
        [ox, oz] = [MID.x - HALF.x - 30, MID.z - HALF.z - 20],
        lie = new Float32Array(wide * deep)
      for (let j = 0; j < deep; j++)
        for (let i = 0; i < wide; i++)
          lie[j * wide + i] = height(ox + i * STEP, oz + j * STEP)
      const floorAt = (x: number, z: number) => {
        const u = max(0, min(wide - 1.01, (x - ox) / STEP)),
          v = max(0, min(deep - 1.01, (z - oz) / STEP)),
          i = floor(u),
          j = floor(v),
          a = u - i,
          b = v - j,
          k = j * wide + i
        return (
          (lie[k] * (1 - a) + lie[k + 1] * a) * (1 - b) +
          (lie[k + wide] * (1 - a) + lie[k + wide + 1] * a) * b
        )
      }
      const walls: Wall[] = layout.map(([dx, dz, a, long, rows]) => {
        const x = MID.x + dx,
          z = MID.z + dz
        return {
          x,
          z,
          y: floorAt(x, z),
          a: PI / 2 + a,
          long,
          full: rows,
          rows,
          worn: 0,
          prop: null as unknown as Prop,
        }
      })
      const raise = (w: Wall) => {
        w.prop?.drop()
        w.prop = engine.make(
          wallBits(
            w.long,
            w.rows,
            abs(w.x - MID.x) > 30 ? tones[w.x > MID.x ? 0 : 1] : undefined,
          ),
        )
        w.prop.at(w.x, w.y, w.z, w.a)
      }
      walls.forEach(raise)
      // Bunting round the pitch, in the colour of whichever end it is.
      const rope = engine.make(
          (() => {
            const bits: Bit[] = [],
              base = floorAt(MID.x, MID.z)
            for (const s of [1, -1])
              for (let i = 0; i <= 16; i++) {
                const x = -HALF.x - 3 + (i * (HALF.x * 2 + 6)) / 16,
                  z = s * (HALF.z + 1.6),
                  y = floorAt(MID.x + x, MID.z + z) - base,
                  tone = x > 0 ? tones[0] : tones[1]
                bits.push([x, y - 0.3, z, 0.16, 1.7, 0.16, ink])
                if (i < 16)
                  for (let k = 0; k < 5; k++) {
                    const u = x + ((k + 0.5) / 5) * ((HALF.x * 2 + 6) / 16)
                    bits.push([
                      u,
                      floorAt(MID.x + u, MID.z + z) -
                        base +
                        0.95 -
                        sin(((k + 0.5) / 5) * PI) * 0.25,
                      z,
                      0.5,
                      0.4,
                      0.05,
                      k % 2 ? 0xffffff : tone,
                      0.35,
                    ])
                  }
              }
            return bits
          })(),
        ),
        ends = ([1, -1] as const).map((s) => {
          const x = MID.x + s * (HALF.x + 1),
            p = engine.make([
              [0, 0, -7, 0.3, 7, 0.3, ink],
              [0, 0, 7, 0.3, 7, 0.3, ink],
              [0, 5.4, 0, 0.12, 1.7, 14, tones[s > 0 ? 0 : 1], 0.5],
              ...[-4, 0, 4].map((z): Bit => [
                0,
                5.8,
                z,
                0.16,
                0.9,
                2,
                0xffffff,
                0.6,
              ]),
            ])
          p.at(x, floorAt(x, MID.z), MID.z)
          return p
        })
      rope.at(MID.x, floorAt(MID.x, MID.z), MID.z)
      const gifts: Gift[] = (
          [
            ["cocoa", -6, -21],
            ["jumbo", 0, 5.4],
            ["boots", 6, 21],
          ] as const
        ).map(([kind, dx, dz]) => {
          const x = MID.x + dx,
            z = MID.z + dz
          return {
            kind,
            x,
            z,
            y: floorAt(x, z),
            back: 0,
            prop: engine.make([...{ cocoa, jumbo, boots }[kind], ...disc]),
          }
        }),
        hut = engine.make([])
      hut.show(false)
      let now: Phase = "pick",
        net = false,
        t = 0,
        time = LONG,
        points = [0, 0],
        real = [0, 0],
        round = -1,
        ends_ = Date.now() + 150_000,
        thrown = 0,
        sent: number[][] = [],
        alive = true,
        timer = 0,
        yaw = -PI / 2,
        pitch = 0.06,
        shake = 0,
        held = false,
        charge = 0,
        since = 9,
        told = 9,
        calls = 0,
        mark = 0,
        lens = 0,
        painted = 0,
        nearMiss = 0
      const home = (t: Team) => (t ? -1 : 1)
      const wear = (p: { team: Team; me: boolean }, seed: number) => {
        const c = outfit(seed),
          tone = tones[p.team]
        // The visitor keeps their own clothes, in the team's colour.
        if (p.me)
          return dressed({
            ...mine(),
            coat: tone,
            trim: 0xffffff,
            felt: tone,
            hand: "none",
          })
        return p.team === 0 && seed === 7
          ? bucky
          : person({
              ...c,
              coat: tone,
              trim: 0xffffff,
              hat: tone,
              bobble: 0xffffff,
              scarf: undefined,
              pack: undefined,
            })
      }
      const spawn = (p: Player) => {
        p.x = MID.x + home(p.team) * (HALF.x - 5 - random() * 5)
        p.z = MID.z + (random() - 0.5) * 30
        p.y = floorAt(p.x, p.z)
        p.vy = p.duck = p.arm = p.pack = p.down = p.fast = p.big = 0
        p.hp = HP
        p.ammo = AMMO
        p.safe = 2
        p.wall = null
        p.think = random() * 0.6
        p.yaw = home(p.team) > 0 ? -PI / 2 : PI / 2
        p.to = [p.x, p.z]
        if (p.me) {
          yaw = p.yaw
          pitch = 0.06
        }
      }
      const player = (
        id: string,
        team: Team,
        bot: boolean,
        me = false,
        seed = 1 + floor(random() * 999),
        name = nameOf(id),
      ): Player => {
        const p: Player = {
          id,
          name,
          team,
          x: 0,
          y: 0,
          z: 0,
          vy: 0,
          yaw: 0,
          pace: 0,
          beat: random() * 6,
          duck: 0,
          low: false,
          hp: HP,
          hurt: 0,
          down: 0,
          safe: 0,
          ammo: AMMO,
          pack: 0,
          fast: 0,
          big: 0,
          arm: 0,
          outs: 0,
          hits: 0,
          bot,
          me,
          body: engine.figure(wear({ team, me }, seed)),
          to: [0, 0],
          wall: null,
          think: 0,
          wait: 1 + random() * 2,
          shy: 0,
          side: random() < 0.5 ? -1 : 1,
          heard: Date.now(),
          goal: [0, 0],
        }
        spawn(p)
        p.goal = [p.x, p.z]
        players.push(p)
        return p
      }
      const remove = (p: Player) => {
        p.body.drop()
        players.splice(players.indexOf(p), 1)
      }
      let me = player(id, 0, false, true, 1, "You")
      const fill = () => {
        for (const t of [0, 1] as const) {
          const list = players.filter((p) => p.team === t),
            bots = list.filter((p) => p.bot)
          for (let n = list.length; n > 5 && bots.length; n--)
            remove(bots.pop()!)
          for (let n = list.length; n < 5; n++) {
            const used = players.map((p) => p.name),
              free = regulars.filter((r) => !used.includes(r)),
              star = !t && !used.includes("Bucky")
            player(
              "b" + floor(random() * 1e8).toString(16),
              t,
              true,
              false,
              star ? 7 : 20 + floor(random() * 900),
              star ? "Bucky" : (free[floor(random() * free.length)] ?? "Lou"),
            )
          }
        }
      }
      fill()
      // ----------------------------------------------------------- what's solid
      const inside = (
        w: Wall,
        x: number,
        z: number,
        room: number,
      ): [number, number] | null => {
        const dx = x - w.x,
          dz = z - w.z,
          u = dx * cos(w.a) - dz * sin(w.a),
          v = dx * sin(w.a) + dz * cos(w.a)
        return abs(u) < w.long / 2 + room && abs(v) < 0.5 + room ? [u, v] : null
      }
      const stopped = (x: number, y: number, z: number, room = 0.12) =>
        walls.find(
          (w) =>
            w.rows &&
            y < w.y + w.rows * ROW &&
            y > w.y - 1 &&
            inside(w, x, z, room),
        )
      // Whether a straight look from one place to another meets a wall.
      const hidden = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by: number,
        bz: number,
      ) => {
        const n = Math.ceil(hypot(bx - ax, bz - az) / 0.7)
        for (let i = 1; i < n; i++) {
          const k = i / n
          if (
            stopped(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k)
          )
            return true
        }
        return false
      }
      const step = (p: Player, dx: number, dz: number) => {
        const x = max(MID.x - HALF.x, min(MID.x + HALF.x, p.x + dx)),
          z = max(MID.z - HALF.z, min(MID.z + HALF.z, p.z + dz))
        for (const w of walls)
          if (
            w.rows &&
            p.y < w.y + w.rows * ROW - 0.25 &&
            inside(w, x, z, 0.42) &&
            // Already in one, by some accident: let them out.
            !inside(w, p.x, p.z, 0.36)
          )
            return false
        p.x = x
        p.z = z
        return true
      }
      const move = (p: Player, a: number, speed: number, dt: number) => {
        const dx = sin(a) * speed * dt,
          dz = cos(a) * speed * dt
        return step(p, dx, dz) || step(p, dx, 0) || step(p, 0, dz)
      }
      // --------------------------------------------------------------- throwing
      const tall = (p: Player) => 2.75 - p.duck * 1.25
      // The angle that lands a throw of this speed that far off, taking the low
      // road. When it can't get there, as far as it goes.
      const loft = (far: number, up: number, v: number) => {
        const v2 = v * v,
          root = v2 * v2 - G * (G * far * far + 2 * up * v2)
        return root < 0 ? 0.72 : atan((v2 - sqrt(root)) / (G * max(0.5, far)))
      }
      const throwAt = (
        p: Player,
        x: number,
        y: number,
        z: number,
        speed: number,
        size = 0.42,
        hurt = 1,
      ) => {
        const a = p.yaw,
          // Out of the right hand.
          sx = p.x + sin(a) * 0.5 - cos(a) * 0.45,
          sz = p.z + cos(a) * 0.5 + sin(a) * 0.45,
          sy = p.y + tall(p) - 0.45,
          far = hypot(x - sx, z - sz),
          b = atan2(x - sx, z - sz),
          up = loft(far, y - sy, speed),
          ball: Ball = {
            x: sx,
            y: sy,
            z: sz,
            vx: sin(b) * cos(up) * speed,
            vy: sin(up) * speed,
            vz: cos(b) * cos(up) * speed,
            by: p,
            name: p.name,
            key: p.id,
            team: p.team,
            life: 5,
            size,
            hurt,
          }
        balls.push(ball)
        if (p.me) {
          thrown++
          sent.push([thrown, ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz])
          sent = sent.slice(-4)
        }
        return ball
      }
      const puff = (
        x: number,
        y: number,
        z: number,
        n: number,
        hard = 1,
        inks = 0xffffff,
      ) => {
        for (let i = 0; i < n && specks.length < 420; i++) {
          const a = random() * PI * 2,
            v = (1 + random() * 4) * hard
          specks.push({
            x,
            y,
            z,
            vx: cos(a) * v,
            vy: 1 + random() * 4 * hard,
            vz: sin(a) * v,
            size: 0.1 + random() * 0.2,
            life: 0.5 + random() * 0.6,
            ink: inks,
          })
        }
      }
      // Where the crosshair is pointing, and at whom.
      const aim = (): {
        x: number
        y: number
        z: number
        who: Player | null
      } => {
        const [ex, ey, ez] = eye,
          fx = sin(yaw) * cos(pitch),
          fy = -sin(pitch),
          fz = cos(yaw) * cos(pitch)
        let who: Player | null = null,
          near = 70
        for (const p of players) {
          if (p.team === me.team || p.down > 0 || p.safe > 0) continue
          const dx = p.x - ex,
            dy = p.y + tall(p) * 0.62 - ey,
            dz = p.z - ez,
            along = dx * fx + dy * fy + dz * fz
          if (along < 4 || along > near) continue
          const off = hypot(dx - fx * along, dy - fy * along, dz - fz * along)
          if (off < (touch ? 1.5 + along * 0.05 : 0.9 + along * 0.02)) {
            near = along
            who = p
          }
        }
        if (who) {
          const p = who as Player
          return { x: p.x, y: p.y + tall(p) * 0.62, z: p.z, who }
        }
        let d = 5
        for (; d < 60; d += 0.7) {
          const x = ex + fx * d,
            y = ey + fy * d,
            z = ez + fz * d
          if (y < floorAt(x, z) || stopped(x, y, z)) break
        }
        return { x: ex + fx * d, y: ey + fy * d, z: ez + fz * d, who: null }
      }
      let eye: [number, number, number] = [MID.x, 60, MID.z]
      const speedOf = (c: number) => 25 + min(1, c) * 15
      press.current = (down) => {
        if (now !== "play") return
        if (down) {
          if (me.down > 0) return
          if (!me.ammo) return void (me.pack ||= 1.1)
          if (me.pack > 0 || since < 0.28) return
          held = true
          charge = 0
          return
        }
        if (!held) return
        held = false
        if (me.down > 0) return
        const at = aim(),
          full = charge > 0.92,
          large = me.big > 0
        // Leads a runner a little, so a good aim is rewarded.
        const v = speedOf(charge),
          fly = at.who ? hypot(at.x - me.x, at.z - me.z) / v : 0,
          lead = touch ? 0.8 : 0.35
        if (at.who) {
          at.x += sin(at.who.yaw) * at.who.pace * fly * lead
          at.z += cos(at.who.yaw) * at.who.pace * fly * lead
        }
        throwAt(
          me,
          at.x,
          at.y,
          at.z,
          large ? 27 : v,
          large ? 1.1 : full ? 0.52 : 0.42,
          large ? 3 : full ? 2 : 1,
        )
        if (large) me.big--
        me.ammo--
        me.arm = 1
        since = 0
        flight.sfx("toss")
        if (!me.ammo) me.pack = 1.1
      }
      jump.current = () => {
        if (now === "play" && me.down <= 0 && me.y <= floorAt(me.x, me.z) + 0.1)
          me.vy = 6.6
      }
      // --------------------------------------------------------------- the score
      const tell = (text: string, team: Team) => {
        const n = ++calls
        news((f) => [...f.slice(-3), { id: n, text, team }])
        setTimeout(
          () => alive && news((f) => f.filter((v) => v.id !== n)),
          4200,
        )
      }
      let loud = 0
      const cry = (text: string, long = 1200) => {
        shout(text)
        clearTimeout(loud)
        loud = window.setTimeout(() => alive && shout(""), long)
      }
      const hit = (p: Player, b: Ball) => {
        if (p.safe > 0) return
        const hurt = b.hurt
        p.hurt = 0.25
        puff(b.x, b.y, b.z, 16 + hurt * 8, 1 + hurt * 0.3)
        // The ones on other machines keep their own count.
        if (!p.bot && !p.me) {
          if (b.by?.me) told = 0
          return
        }
        p.hp -= hurt
        p.shy = 6
        if (p.me) {
          flight.sfx("gasp")
          shake = 1
          const el = pain.current
          if (el) {
            const from = atan2(-b.vx, -b.vz)
            el.style.setProperty("--from", (yaw - from).toFixed(2) + "rad")
            el.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 900,
              easing: "steps(8)",
            })
          }
        } else if (b.by?.me) {
          flight.sfx("splat")
          told = 0
        }
        if (p.hp > 0) return
        p.down = 3.6
        p.outs++
        p.arm = p.pack = 0
        held = p.me ? false : held
        puff(p.x, p.y + 1, p.z, 40, 1.5)
        points[b.team]++
        if (b.by) b.by.hits++
        tell(
          p.me
            ? `${b.name} got you`
            : b.by?.me
              ? `You got ${p.name}`
              : `${b.name} got ${p.name}`,
          b.team,
        )
        if (p.me) saw(false)
        else if (b.by?.me) saw(true, 2)
        if (p.me) {
          took[b.key] = (took[b.key] ?? 0) + 1
          flight.sfx("thud")
          // Counted by the server, along with everyone else's.
          if (net && b.by && !b.by.bot) points[b.team]--
        } else if (b.by?.me) {
          flight.sfx("coin")
          mark = 0
        }
      }
      const total = () => [points[0] + real[0], points[1] + real[1]]
      function over() {
        now = "over"
        turnTo("over")
        if (document.pointerLockElement) document.exitPointerLock()
        held = false
        const s = total(),
          won = s[me.team] > s[1 - me.team]
        flight.sfx(won ? "roar" : "horn")
        const mine_ = s[me.team],
          lead = mine_ - s[1 - me.team],
          // A win is ten and whatever it was won by. A loss is what they got.
          g = net
            ? null
            : grade("fight", won ? 9 + lead : min(8, floor(mine_ * 0.6)))
        finish({
          g,
          score: s,
          list: players
            .map(({ name, team, hits, outs, me }) => ({
              name,
              team,
              hits,
              outs,
              me,
            }))
            .sort((a, b) => b.hits - b.outs * 0.5 - (a.hits - a.outs * 0.5)),
        })
        if (won) add("snow")
        count("/snowball/" + (won ? "won" : "lost"))
        earn(
          "fight",
          (won ? 70 : 25) + me.hits * 3,
          won ? "Held the hill" : "Snowball fight",
          starred(g),
        )
      }
      function reset() {
        points = [0, 0]
        real = [0, 0]
        Object.keys(took).forEach((k) => delete took[k])
        balls.length = 0
        walls.forEach((w) => {
          w.worn = 0
          if (w.rows !== w.full) {
            w.rows = w.full
            raise(w)
          }
        })
        gifts.forEach((g) => (g.back = 0))
        players.forEach((p) => {
          p.hits = p.outs = 0
          spawn(p)
        })
        finish(null)
        news([])
      }
      begin.current = (on) => {
        if (on) off()
        else startLevel("fight")
        net = on
        live(on)
        players.filter((p) => !p.bot && !p.me).forEach(remove)
        fill()
        reset()
        time = LONG
        t = -3.2
        told = 9
        now = "count"
        turnTo("count")
        clearTimeout(timer)
        round = -1
        if (on) void beat()
        count("/snowball/" + (on ? "together" : "level"))
      }
      pick.current = () => {
        now = "pick"
        turnTo("pick")
        finish(null)
        clearTimeout(timer)
        if (net) gone()
        net = false
        reset()
      }
      const gone = () =>
        navigator.sendBeacon(
          "/api/fight",
          JSON.stringify({ id, at: [0, 0, 0, 0], gone: true }),
        )
      // -------------------------------------------------------- everybody else
      async function beat() {
        clearTimeout(timer)
        const others = players.filter((p) => !p.bot && !p.me)
        try {
          const r = await fetch("/api/fight", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id,
              at: [me.x, me.y, me.z, me.yaw],
              throws: sent,
              hits: took,
            }),
          })
          if (r.ok && alive && net) {
            const got = await r.json()
            if (got.team !== me.team) {
              const was = me
              me = player(id, got.team, false, true, 1, "You")
              remove(was)
              side(got.team)
            }
            ends_ = Date.now() + got.left
            if (got.round !== round) {
              if (round >= 0 && now === "play") over()
              round = got.round
              Object.keys(took).forEach((k) => delete took[k])
            }
            real = got.score
            ;(
              got.others as {
                id: string
                team: Team
                at: number[]
                throws: number[][]
              }[]
            ).forEach((o) => {
              let p = players.find((p) => p.id === o.id)
              if (p && p.team !== o.team) {
                remove(p)
                p = undefined
              }
              if (!p) {
                p = player(o.id, o.team, false)
                p.x = o.at[0]
                p.z = o.at[2]
                o.throws.forEach(([n]) => seen.add(o.id + n))
                tell(p.name + " joined", o.team)
              }
              const q = p
              q.heard = Date.now()
              q.goal = [o.at[0], o.at[2]]
              q.yaw = o.at[3]
              o.throws.forEach(([n, x, y, z, vx, vy, vz]) => {
                if (seen.has(o.id + n)) return
                seen.add(o.id + n)
                q.arm = 1
                balls.push({
                  x,
                  y,
                  z,
                  vx,
                  vy,
                  vz,
                  by: q,
                  name: q.name,
                  key: q.id,
                  team: q.team,
                  life: 5,
                  size: 0.42,
                  hurt: 1,
                })
              })
            })
            players
              .filter((p) => !p.bot && !p.me && Date.now() - p.heard > 6000)
              .forEach(remove)
          }
        } catch {}
        if (!alive || !net) return
        fill()
        crowd(others.length)
        timer = window.setTimeout(beat, others.length ? 600 : 2500)
      }
      // ------------------------------------------------------------ the regulars
      const think = (p: Player, dt: number, clockNow: number) => {
        const l =
            net || p.team === me.team ? friends : able(min(1.15, edge(1))),
          dir = home(p.team)
        p.think -= dt
        p.wait -= dt
        p.shy -= dt
        let foe: Player | null = null,
          near = 58
        for (const q of players) {
          if (q.team === p.team || q.down > 0) continue
          // Whoever is standing up in the open is the easier throw.
          const e =
            hypot(q.x - p.x, q.z - p.z) +
            q.duck * 8 +
            (q.safe > 0 ? 30 : 0) +
            (p.wait < 0.1 &&
            hidden(p.x, p.y + 2.3, p.z, q.x, q.y + tall(q) * 0.7, q.z)
              ? 18
              : 0)
          if (e < near) {
            near = e
            foe = q
          }
        }
        // Somebody's snowball, on its way here.
        if (p.arm <= 0 && random() < l.dodge * dt * 6)
          for (const b of balls) {
            if (b.team === p.team) continue
            const dx = p.x - b.x,
              dz = p.z - b.z,
              d = hypot(dx, dz)
            if (d > 14 || dx * b.vx + dz * b.vz < 0) continue
            if (abs(dx * b.vz - dz * b.vx) / (hypot(b.vx, b.vz) || 1) < 1.1) {
              p.to = [p.x + p.side * 0.4, p.z + p.side * 3.4]
              p.wall = null
              p.side = -p.side
              p.think = 0.6
              break
            }
          }
        if (p.think < 0) {
          p.think = 3.5 + random() * 4
          const hurt = p.hp < HP && p.shy > 0,
            gift = gifts.find(
              (g) =>
                g.back <= 0 &&
                hypot(g.x - p.x, g.z - p.z) < 16 &&
                (g.kind !== "cocoa" || p.hp < HP),
            )
          if (gift && random() < 0.5) {
            p.wall = null
            p.to = [gift.x, gift.z]
          } else {
            // Pushes up a wall at a time, and falls back when it hurts.
            const reach = -14 + random() * 32
            let best: Wall | null = null,
              worth = -1e9
            for (const w of walls) {
              if (!w.rows) continue
              const push = (w.x - MID.x) * -dir,
                want = hurt ? -32 : reach,
                value =
                  -abs(push - want) * 0.7 -
                  hypot(w.x - p.x, w.z - p.z) * 0.5 -
                  players.filter((q) => q !== p && q.wall === w).length * 14 +
                  random() * 16
              if (value > worth) {
                worth = value
                best = w
              }
            }
            p.wall = best
            if (best) {
              const v = (random() - 0.5) * best.long * 0.7
              p.to = [
                best.x + dir * 1.5 + cos(best.a) * v,
                best.z - sin(best.a) * v,
              ]
            }
          }
        }
        const dx = p.to[0] - p.x,
          dz = p.to[1] - p.z,
          far = hypot(dx, dz),
          there = far < 0.6
        let want = 0
        if (!there && p.arm <= 0) {
          want = 5.8
          const a = atan2(dx, dz)
          p.yaw = turned(p.yaw, a, ease(9, dt))
          if (!move(p, a, want, dt)) {
            // Round the end of whatever is in the way.
            if (!move(p, a + p.side * 1.3, want, dt)) p.side = -p.side
            p.think = min(p.think, 1.2)
          }
        }
        p.pace += (want - p.pace) * ease(10, dt)
        p.low = there && !!p.wall && p.wait > 0.35 && p.wall.rows > 1
        if (!foe || p.wait > 0) {
          if (there && foe)
            p.yaw = turned(
              p.yaw,
              atan2((foe as Player).x - p.x, (foe as Player).z - p.z),
              ease(6, dt),
            )
          return
        }
        const f = foe as Player
        if (p.pack > 0) return
        if (!p.ammo) {
          p.pack = 1.4
          p.wait = 1.6
          return
        }
        p.yaw = turned(p.yaw, atan2(f.x - p.x, f.z - p.z), ease(12, dt))
        if (p.arm <= 0) p.arm = 0.01
        if (p.arm < 1) {
          p.arm = min(1, p.arm + dt * 2.6)
          if (p.arm < 1) return
          const v = 27 + random() * 5,
            d = hypot(f.x - p.x, f.z - p.z),
            fly = d / v,
            miss = l.miss * (f.me ? 1.1 : 1) * (0.6 + d / 40),
            q = clockNow < 6 && f.me ? 2 : 1,
            a = random() * PI * 2,
            r = d * miss * random() * q
          throwAt(
            p,
            f.x + sin(f.yaw) * f.pace * fly * l.lead + cos(a) * r,
            f.y + tall(f) * 0.6 + sin(a) * r * 0.5,
            f.z + cos(f.yaw) * f.pace * fly * l.lead + sin(a) * r,
            v,
          )
          p.ammo--
          p.wait = (0.8 + random() * 1.5) * l.wait
          if (hypot(p.x - me.x, p.z - me.z) < 18) flight.sfx("toss")
        }
      }
      return {
        key(k) {
          if (now === "over" || now === "pick") return
          if (k === " ") {
            jump.current()
            return true
          }
          if (k === "r") {
            if (me.ammo < AMMO && me.pack <= 0) me.pack = 1.1
            return true
          }
          if (k === "e") {
            press.current(true)
            setTimeout(() => press.current(false), 60)
            return true
          }
        },
        press: (down) => press.current(down),
        frame(dt, clockTime) {
          const d = kit.drag(),
            s = kit.steer(),
            busy = kit.busy()
          t += dt
          since += dt
          told += dt
          mark += dt
          shake *= exp(-dt * 3.4)
          if (now === "count" || now === "play") {
            const slow = touch ? 0.0062 : 0.0026,
              calm = held ? 0.62 : 1
            yaw -= d.x * slow * calm
            pitch = max(-0.7, min(0.62, pitch + d.y * slow * 0.8 * calm))
          }
          if (now === "count") {
            const n = Math.ceil(-t)
            if (n !== lens) {
              lens = n
              cry(n > 0 ? String(n) : "Snow!", n > 0 ? 900 : 900)
              flight.sfx(n > 0 ? "tap" : "whistle")
            }
            if (t >= 0) {
              now = "play"
              turnTo("play")
            }
          }
          const playing = now === "play" && !busy
          if (playing) {
            if (net) time = max(0, (ends_ - Date.now()) / 1000)
            else time = max(0, time - dt)
          }
          // --------------------------------------------------------- the person
          if (now === "play" || now === "count") {
            const push = busy ? 0 : min(1, hypot(s.x, s.y)),
              low = duck.current || kit.held.has("c"),
              fast =
                (kit.held.has("shift") && !low && s.y > 0 ? 8.6 : 6.4) *
                (me.fast > 0 ? 1.45 : 1) *
                (low ? 0.45 : 1) *
                (me.pack > 0 ? 0.6 : 1) *
                (held ? 0.75 : 1),
              go = me.down > 0 || now === "count" ? 0 : push * fast
            me.low = low
            me.pace += (go - me.pace) * ease(12, dt)
            if (me.down <= 0) me.yaw = turned(me.yaw, yaw, ease(16, dt))
            if (go > 0.2) {
              const a = yaw - atan2(s.x, s.y)
              // Runs along a wall rather than stopping dead against it.
              if (
                !move(me, a, me.pace, dt) &&
                !move(me, a + 1, me.pace * 0.6, dt)
              )
                move(me, a - 1, me.pace * 0.6, dt)
            }
            if (held) charge = min(1.05, charge + dt / 0.75)
          }
          for (const p of players) {
            const g = floorAt(p.x, p.z)
            if (p.down > 0) {
              p.down -= dt
              p.pace = 0
              if (p.down <= 0) spawn(p)
            } else if (now !== "pick" && now !== "over") {
              p.safe -= dt
              p.fast -= dt
              if (p.bot && playing) think(p, dt, LONG - time)
              else if (p.bot) p.pace *= 0.9
            }
            if (!p.bot && !p.me && p.down <= 0) {
              const dx = p.goal[0] - p.x,
                dz = p.goal[1] - p.z,
                k = ease(3.2, dt)
              p.pace = min(8, hypot(dx, dz) * 3)
              p.x += dx * k
              p.z += dz * k
            }
            // On top of a wall counts as ground too.
            const w = walls.find(
                (w) =>
                  w.rows &&
                  p.y > w.y + w.rows * ROW - 0.3 &&
                  inside(w, p.x, p.z, 0.3),
              ),
              under = w ? w.y + w.rows * ROW : g
            p.vy -= 18 * dt
            p.y += p.vy * dt
            if (p.y <= under || (p.vy <= 0 && p.y - under < 0.35)) {
              p.y = under
              p.vy = 0
            }
            const air = p.y > under + 0.15
            p.duck += ((p.low && !air ? 1 : 0) - p.duck) * ease(14, dt)
            p.hurt = max(0, p.hurt - dt)
            // Catching their breath thaws people out.
            p.shy -= p.me ? dt : 0
            if (p.hp < HP && p.shy <= 0 && p.down <= 0) {
              p.hp++
              p.shy = 4
            }
            if (p.pack > 0) {
              p.pack -= dt
              if (p.pack <= 0) p.ammo = AMMO
            }
            if (p.arm >= 1) {
              p.arm += dt * 4
              if (p.arm >= 2) p.arm = 0
            }
            const step_ = floor(p.beat / PI)
            p.beat += p.pace * dt * 1.75
            if (p.me && p.pace > 2 && !air && floor(p.beat / PI) !== step_)
              flight.sfx("snow")
            const pace = p.pace / 5,
              { lean, bob } = gait(p.beat, pace),
              fall = p.down > 0 ? min(1, (3.6 - p.down) * 3.4) : 0,
              cheer = now === "over" && total()[p.team] > total()[1 - p.team]
            p.body.show(
              !(
                p.safe > 0 &&
                p.safe < 1.9 &&
                floor(clockTime * 12) % 3 === 0 &&
                now === "play"
              ),
            )
            p.body.pose({
              x: p.x,
              y:
                p.y -
                p.duck * 0.34 +
                bob +
                fall * 0.25 -
                (p.down > 0 && p.down < 0.5 ? (0.5 - p.down) * 2 : 0) +
                (cheer ? abs(sin(clockTime * 6 + p.beat)) * 0.7 : 0),
              z: p.z,
              yaw: p.yaw,
              pitch: fall * -PI * 0.48 + lean * (1 - fall) - p.hurt * 0.8,
              floor: p.y,
              frost: 0.75 * (1 - max(0, p.hp) / HP),
              ...stance(
                {
                  beat: p.beat,
                  pace,
                  air: air ? 1 : 0,
                  duck: p.duck,
                  arm:
                    p.me && held
                      ? 0.35 + min(1, charge) * 0.6
                      : p.arm || undefined,
                  pack: p.pack > 0 && p.down <= 0 ? 1 : 0,
                  wave: cheer ? 1 : 0,
                },
                clockTime,
              ),
            })
          }
          // --------------------------------------------------------- things lying
          for (const g of gifts) {
            g.back -= dt
            const on = g.back <= 0 && now !== "pick"
            g.prop.show(on)
            if (!on) continue
            g.prop.at(
              g.x,
              g.y + 0.75 + sin(clockTime * 2.4 + g.x) * 0.14,
              g.z,
              clockTime * 1.6,
            )
            if (now !== "play") continue
            for (const p of players) {
              if (
                p.down > 0 ||
                (!p.bot && !p.me) ||
                hypot(p.x - g.x, p.z - g.z) > 1.5
              )
                continue
              g.back = 18
              if (g.kind === "cocoa") p.hp = HP
              else if (g.kind === "jumbo") p.big = 3
              else p.fast = 9
              if (p.me) {
                flight.sfx(g.kind === "cocoa" ? "sip" : "coin")
                cry(
                  g.kind === "cocoa"
                    ? "Cocoa. Good as new"
                    : g.kind === "jumbo"
                      ? "Three big ones"
                      : "Quick boots",
                  1600,
                )
              }
              break
            }
          }
          // ------------------------------------------------------------ snowballs
          let n = 0
          for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i]
            let gone = false
            // Small steps, so a fast one can't pass through anybody.
            const steps = Math.ceil((hypot(b.vx, b.vy, b.vz) * dt) / 0.55)
            b.life -= dt
            for (let k = 0; k < steps && !gone; k++) {
              const h = dt / steps
              b.vy -= G * h
              b.x += b.vx * h
              b.y += b.vy * h
              b.z += b.vz * h
              const w = stopped(b.x, b.y, b.z, 0.05)
              if (w) {
                gone = true
                puff(b.x, b.y, b.z, 12, 0.8)
                w.worn += b.hurt
                if (w.worn >= 7) {
                  w.worn = 0
                  w.rows--
                  puff(w.x, w.y + w.rows * ROW, w.z, 40, 1.4)
                  flight.sfx("thud")
                  if (w.rows) raise(w)
                  else w.prop.show(false)
                }
                break
              }
              for (const p of players)
                if (
                  p.team !== b.team &&
                  p.down <= 0 &&
                  hypot(p.x - b.x, p.z - b.z) < 0.55 + b.size * 0.5 &&
                  b.y > p.y - 0.1 &&
                  b.y < p.y + tall(p) + b.size * 0.4
                ) {
                  gone = true
                  hit(p, b)
                  break
                }
              if (!gone && (b.life < 0 || b.y < floorAt(b.x, b.z))) {
                gone = true
                puff(b.x, b.y + 0.1, b.z, 8, 0.6)
              }
            }
            if (
              !gone &&
              b.team !== me.team &&
              nearMiss <= 0 &&
              hypot(b.x - me.x, b.y - me.y - 2, b.z - me.z) < 1.8
            ) {
              nearMiss = 1
              flight.sfx("swish")
            }
            if (gone) {
              balls.splice(i, 1)
              continue
            }
            snow.set(n++, b.x, b.y, b.z, b.size, 0xffffff, 0.55)
            // A streak in the colour of whoever threw it.
            const v = hypot(b.vx, b.vy, b.vz)
            for (let k = 1; k < 5; k++)
              snow.set(
                n++,
                b.x - (b.vx / v) * k * 0.55,
                b.y - (b.vy / v) * k * 0.55,
                b.z - (b.vz / v) * k * 0.55,
                b.size * (0.75 - k * 0.13),
                k < 3 ? 0xffffff : tones[b.team],
                0.5,
              )
          }
          nearMiss -= dt
          for (let i = specks.length - 1; i >= 0; i--) {
            const p = specks[i]
            p.life -= dt
            if (p.life < 0) {
              specks[i] = specks[specks.length - 1]
              specks.pop()
              continue
            }
            p.vy -= 14 * dt
            p.x += p.vx * dt
            p.y += p.vy * dt
            p.z += p.vz * dt
            const g = floorAt(p.x, p.z)
            if (p.y < g + 0.04) {
              p.y = g + 0.04
              p.vx = p.vz = 0
            }
            snow.set(
              n++,
              p.x,
              p.y,
              p.z,
              p.size * min(1, p.life * 3),
              p.ink,
              0.3,
            )
          }
          // Where a throw would go, while the arm is back.
          const at = now === "play" ? aim() : null
          if (held && at && me.down <= 0) {
            const sx = me.x + sin(me.yaw) * 0.5 - cos(me.yaw) * 0.45,
              sz = me.z + cos(me.yaw) * 0.5 + sin(me.yaw) * 0.45,
              sy = me.y + tall(me) - 0.45,
              v = me.big ? 27 : speedOf(charge),
              b = atan2(at.x - sx, at.z - sz),
              up = loft(hypot(at.x - sx, at.z - sz), at.y - sy, v)
            let [x, y, z, vy] = [sx, sy, sz, sin(up) * v]
            const vx = sin(b) * cos(up) * v,
              vz = cos(b) * cos(up) * v
            for (let i = 0; i < 90; i++) {
              vy -= G * 0.03
              x += vx * 0.03
              y += vy * 0.03
              z += vz * 0.03
              if (y < floorAt(x, z) || stopped(x, y, z)) break
              if (i > 3 && i % 3 === 0)
                snow.set(
                  n++,
                  x,
                  y,
                  z,
                  0.15,
                  charge > 0.92 ? 0xffd04a : 0xffffff,
                  0.9,
                )
            }
            for (let i = 0; i < 10; i++)
              snow.set(
                n++,
                x + cos(i * 0.628 + clockTime * 2) * 0.7,
                max(y, floorAt(x, z) + 0.08),
                z + sin(i * 0.628 + clockTime * 2) * 0.7,
                0.18,
                0xffd04a,
                1,
              )
          }
          snow.draw(n)
          if (sights.current) {
            sights.current.dataset.on = String(!!at?.who)
            sights.current.dataset.hit = told < 0.22 ? "true" : "false"
            sights.current.dataset.out =
              mark < 0.4 && told < 0.5 ? "true" : "false"
            sights.current.style.setProperty(
              "--draw",
              held ? min(1, charge).toFixed(2) : "0",
            )
          }
          // ----------------------------------------------------------- the camera
          if (now === "pick" || now === "over") {
            const a = clockTime * 0.09 + (now === "over" ? 2 : 0),
              r = now === "over" ? 26 : 40
            kit.view({
              eye: [
                MID.x + sin(a) * r,
                floorAt(MID.x, MID.z) + 15,
                MID.z + cos(a) * r * 0.75,
              ],
              look: [MID.x, floorAt(MID.x, MID.z) + 1, MID.z],
              fov: 50,
              room: false,
            })
          } else {
            const dead = me.down > 0,
              back = dead ? 7.5 : held ? 4 : 5.6,
              // Over the right shoulder, so nothing stands in front of the sights.
              out = dead ? 0 : innerWidth < innerHeight ? 0.75 : 1.35,
              px = me.x - cos(yaw) * out,
              pz = me.z + sin(yaw) * out,
              py = me.y + 2.95 - me.duck * 0.8
            let far = back
            for (let q = 0.5; q <= back; q += 0.3)
              if (
                stopped(
                  px - sin(yaw) * cos(pitch) * q,
                  py + sin(pitch) * q,
                  pz - cos(yaw) * cos(pitch) * q,
                  0.3,
                )
              ) {
                far = max(0.6, q - 0.4)
                break
              }
            const ex = px - sin(yaw) * cos(pitch) * far,
              ez = pz - cos(yaw) * cos(pitch) * far
            eye = [
              ex + (random() - 0.5) * shake * 0.25,
              max(floorAt(ex, ez) + 0.5, py + sin(pitch) * far),
              ez + (random() - 0.5) * shake * 0.25,
            ]
            kit.view({
              eye,
              look: [
                eye[0] + sin(yaw) * cos(pitch) * 20,
                eye[1] - sin(pitch) * 20,
                eye[2] + cos(yaw) * cos(pitch) * 20,
              ],
              fov: held ? 52 : 60,
              room: false,
              roll: shake * sin(clockTime * 40) * 0.02,
            })
          }
          // --------------------------------------------------------------- the end
          const [a, b] = total()
          if (now === "play" && !net && (time <= 0 || max(a, b) >= WIN)) over()
          // ------------------------------------------------------------- the words
          if (++painted % 4) return
          tally((v) => (v[0] === a && v[1] === b ? v : [a, b]))
          clock(Math.ceil(time))
          const next = {
            hp: max(0, me.hp),
            ammo: me.ammo,
            pack: me.pack > 0,
            down: max(0, Math.ceil(me.down)),
            big: me.big,
            fast: me.fast > 0,
            locked: kit.locked(),
          }
          hud((v) =>
            (Object.keys(next) as (keyof typeof next)[]).every(
              (k) => v[k] === next[k],
            )
              ? v
              : next,
          )
          const c = radar.current?.getContext("2d")
          if (!c) return
          const W = c.canvas.width,
            H = c.canvas.height,
            // Always drawn with this side at the bottom.
            u = (x: number, z: number): [number, number] => {
              const f = home(me.team)
              return [
                W / 2 + ((z - MID.z) * -f * (W / 2 - 4)) / HALF.z,
                H / 2 + ((x - MID.x) * f * (H / 2 - 4)) / HALF.x,
              ]
            }
          c.clearRect(0, 0, W, H)
          c.fillStyle = "#e8f1fd"
          for (const w of walls) {
            if (!w.rows) continue
            const [x, y] = u(w.x, w.z)
            c.fillRect(x - w.long * 0.75, y - 1, w.long * 1.5, 3)
          }
          for (const g of gifts)
            if (g.back <= 0) {
              const [x, y] = u(g.x, g.z)
              c.fillStyle = "#ffd04a"
              c.fillRect(x - 2, y - 2, 4, 4)
            }
          for (const p of players) {
            if (p.down > 0) continue
            // The other side only shows when they aren't behind something.
            if (
              p.team !== me.team &&
              hidden(me.x, me.y + 2.4, me.z, p.x, p.y + 2, p.z)
            )
              continue
            const [x, y] = u(p.x, p.z)
            c.fillStyle = p.me ? "#ffffff" : p.team ? "#6fa8ff" : "#ff5f78"
            c.fillRect(x - 2.5, y - 2.5, 5, 5)
          }
        },
        stop() {
          alive = false
          clearTimeout(timer)
          clearTimeout(loud)
          walls.forEach((w) => w.prop.drop())
          gifts.forEach((g) => g.prop.drop())
          players.forEach((p) => p.body.drop())
          ;[rope, ...ends].forEach((p) => p.drop())
          snow.drop()
          engine.empty(null)
          town.only = null
          if (bare) setTheme(scene.id, scene.live, false)
          if (net) gone()
        },
      }
    },
    leave,
  )
  const on = phase === "play" || phase === "count",
    won = end && end.score[team] > end.score[1 - team]
  return (
    <Stage
      play={{
        name: "Snowball fight",
        keys: "fight",
        thumbs: "Left thumb runs. Drag to aim. Hold Throw for a harder one.",
        live: phase !== "pick" && phase !== "over" && state === "ready",
      }}
      title={state === "ready" ? "Snowball fight" : "Packing snow"}
      line={
        state !== "ready"
          ? undefined
          : on
            ? online
              ? people
                ? `${people} other ${people === 1 ? "person is" : "people are"} in this one`
                : "Nobody else yet, so the regulars are filling in"
              : `First to ${WIN}. You’re on ${team ? "blue" : "red"}`
            : undefined
      }
      leave={leave}
      pad={on}
    >
      {on && (
        <>
          <div
            className="versus"
            aria-label={`Red ${score[0]}, blue ${score[1]}`}
          >
            <b>{score[0]}</b>
            <span>
              {floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
            <b>{score[1]}</b>
          </div>
          <i className="sights" ref={sights} aria-hidden>
            <b />
          </i>
          <div className="pain" ref={pain} aria-hidden>
            <i />
          </div>
          <div className="chill" data-hp={state_.hp} aria-hidden />
          <canvas
            className="radar"
            ref={radar}
            width={84}
            height={150}
            aria-hidden
          />
          <ul className="feed" aria-live="polite">
            {feed.map((f) => (
              <li key={f.id} data-team={f.team}>
                {f.text}
              </li>
            ))}
          </ul>
          <div
            className="stock"
            aria-label={`${state_.ammo} snowballs, ${state_.hp} hits left`}
          >
            <span data-kind="hp">
              {Array.from({ length: HP }, (_, i) => (
                <i key={i} data-on={i < state_.hp} />
              ))}
            </span>
            <span data-kind="ammo">
              {Array.from({ length: AMMO }, (_, i) => (
                <i
                  key={i}
                  data-on={i < state_.ammo}
                  data-big={i < state_.big}
                />
              ))}
            </span>
            {state_.pack && <em>Packing</em>}
            {state_.fast && <em>Quick boots</em>}
          </div>
          {state_.down > 0 && (
            <p className="callout small">Back up in {state_.down}</p>
          )}
          {big && (
            <p
              className={big.length > 6 ? "callout small" : "callout"}
              key={big}
            >
              {big}
            </p>
          )}
          {!state_.locked && (
            <p className="roamHint forKeys clickIn">
              Click the picture to aim with the mouse
            </p>
          )}
          <button
            className="roamJump throw"
            onPointerDown={() => press.current(true)}
            onPointerUp={() => press.current(false)}
            onPointerCancel={() => press.current(false)}
          >
            Throw
          </button>
          <button className="roamJump second" onClick={() => jump.current()}>
            Jump
          </button>
          <button
            className="roamJump third"
            aria-pressed={ducked}
            onClick={() => {
              duck.current = !duck.current
              lower(duck.current)
            }}
          >
            Duck
          </button>
        </>
      )}
      {phase === "pick" && state === "ready" && (
        <div className="lobby">
          <h2>Snowball fight</h2>
          <p>
            Five a side on Bascom Hill. Three hits puts somebody out, and the
            first side to {WIN} takes it.
          </p>
          <Pips id="fight" />
          <div className="lobbyKeys">
            <button className="main" onClick={() => begin.current(false)}>
              Start
            </button>
          </div>
          <button onClick={() => begin.current(true)}>
            Join whoever else is here
          </button>
          <dl className="forKeys keyList">
            <dt>WASD</dt>
            <dd>run, with Shift to sprint</dd>
            <dt>Mouse</dt>
            <dd>aim, and hold the button to throw harder</dd>
            <dt>C</dt>
            <dd>duck behind a wall</dd>
            <dt>Space</dt>
            <dd>jump</dd>
            <dt>R</dt>
            <dd>pack more snow</dd>
          </dl>
          <p className="forThumbs">
            Left thumb runs. Drag to aim. Hold Throw for a harder one.
          </p>
        </div>
      )}
      {phase === "over" && end && (
        <div className="finale" role="status">
          <b>
            {end.score[0]} to {end.score[1]}
          </b>
          <p>
            {end.score[0] === end.score[1]
              ? "A draw. Nobody is happy."
              : won
                ? "Your side holds the hill."
                : `${team ? "Red" : "Blue"} takes the hill.`}
          </p>
          <Outcome g={end.g} next={() => begin.current(false)} />
          <table className="ranks">
            <thead>
              <tr>
                <th>Player</th>
                <th>Out</th>
                <th>Taken</th>
              </tr>
            </thead>
            <tbody>
              {end.list.slice(0, 6).map((r) => (
                <tr key={r.name + r.team} data-team={r.team} data-me={r.me}>
                  <td>{r.name}</td>
                  <td>{r.hits}</td>
                  <td>{r.outs}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="resultKeys">
            <button className="main" onClick={() => pick.current()}>
              Play again
            </button>
            <button onClick={leave}>Leave</button>
          </div>
        </div>
      )}
    </Stage>
  )
}
