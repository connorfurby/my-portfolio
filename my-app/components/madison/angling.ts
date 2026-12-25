import { edge as rough, saw, twisted } from "./ladder"
import type { Bit, Free, Prop } from "./engine"
import { stance } from "./figures"
import {
  any,
  chase,
  clamp,
  clock,
  ease,
  mix,
  props,
  spray,
  swell,
  wrap,
  type Craft,
  type End,
  type P2,
  type World,
} from "./vessel"
import { dressed } from "./wardrobe"

// Fishing. Wind up, let go, work the lure, and strike when the float goes under
// and not before. After that it is an argument about line.
const { sin, cos, abs, min, max, PI, atan2, hypot, round, random, exp } = Math
export type Fish = {
  id: string
  name: string
  // Pounds, and how common it is.
  low: number
  high: number
  often: number
  // How hard it pulls and how long for.
  fight: number
  wild: number
  // Metres from the bank it likes, and how much it likes a moving lure.
  far: [number, number]
  chase: number
  ink: number
  belly: number
  mark?: number
  said: string
}
// Everything here really does live in Lake Mendota.
export const fish: Fish[] = [
  {
    id: "bluegill",
    name: "Bluegill",
    low: 0.2,
    high: 1.1,
    often: 9,
    fight: 0.35,
    wild: 1.3,
    far: [4, 20],
    chase: 0.3,
    ink: 0x3f6a9a,
    belly: 0xf09a4a,
    said: "Small, blue and furious about it.",
  },
  {
    id: "perch",
    name: "Yellow perch",
    low: 0.3,
    high: 1.6,
    often: 8,
    fight: 0.4,
    wild: 1,
    far: [8, 34],
    chase: 0.35,
    ink: 0xe0b83a,
    belly: 0xfff0c0,
    mark: 0x3f5a30,
    said: "Friday night, in other words.",
  },
  {
    id: "bass",
    name: "Smallmouth bass",
    low: 1,
    high: 6,
    often: 5,
    fight: 0.62,
    wild: 1.5,
    far: [6, 26],
    chase: 0.8,
    ink: 0x7a6a3a,
    belly: 0xe8dcb0,
    mark: 0x4a3f24,
    said: "Jumped twice. Told everybody.",
  },
  {
    id: "walleye",
    name: "Walleye",
    low: 1.5,
    high: 9,
    often: 3.4,
    fight: 0.6,
    wild: 0.8,
    far: [18, 46],
    chase: 0.55,
    ink: 0x9a8a3a,
    belly: 0xfff6e0,
    mark: 0x4a4a28,
    said: "Those eyes. It saw you first.",
  },
  {
    id: "pike",
    name: "Northern pike",
    low: 3,
    high: 17,
    often: 2.4,
    fight: 0.82,
    wild: 1.2,
    far: [12, 40],
    chase: 1,
    ink: 0x4a7a4a,
    belly: 0xf0f0d0,
    mark: 0xd8e0a0,
    said: "Mostly teeth. Mind your fingers.",
  },
  {
    id: "drum",
    name: "Freshwater drum",
    low: 2,
    high: 14,
    often: 2,
    fight: 0.7,
    wild: 0.5,
    far: [20, 50],
    chase: 0.2,
    ink: 0x9aa4b4,
    belly: 0xf4f6fa,
    said: "It grunts. That is not a figure of speech.",
  },
  {
    id: "muskie",
    name: "Muskie",
    low: 12,
    high: 38,
    often: 0.3,
    fight: 1,
    wild: 1.35,
    far: [26, 60],
    chase: 1.1,
    ink: 0x7a8a5a,
    belly: 0xf4eed0,
    mark: 0x3f4a34,
    said: "The fish of ten thousand casts. You did it in fewer.",
  },
  {
    id: "sturgeon",
    name: "Lake sturgeon",
    low: 30,
    high: 90,
    often: 0.07,
    fight: 1.1,
    wild: 0.35,
    far: [34, 70],
    chase: 0.1,
    ink: 0x6a6472,
    belly: 0xd8d0d8,
    mark: 0x4a4454,
    said: "Older than you are. Straight back in, with an apology.",
  },
]
const junk = [
  "A boot",
  "Somebody’s phone, still ringing",
  "A Terrace chair",
  "A traffic cone",
  "One flip-flop",
]
export const model = (f: Fish): Bit[] => {
  const bits: Bit[] = [
    [0, 0, 0, 0.16, 0.34, 0.9, f.ink],
    [0, -0.05, 0.02, 0.17, 0.14, 0.86, f.belly],
    [0, 0.03, 0.54, 0.14, 0.24, 0.24, f.ink],
    [0, 0.06, 0.7, 0.1, 0.13, 0.12, f.belly],
    [0, 0.05, -0.55, 0.09, 0.2, 0.26, f.ink],
    [0, -0.08, -0.75, 0.05, 0.46, 0.18, f.belly],
    [0, 0.32, 0.05, 0.04, 0.16, 0.4, f.belly],
    [0.08, 0.14, 0.56, 0.03, 0.07, 0.07, 0x1a1433],
    [-0.08, 0.14, 0.56, 0.03, 0.07, 0.07, 0x1a1433],
  ]
  if (f.mark)
    for (let i = 0; i < 4; i++)
      bits.push([0, 0.1, -0.33 + i * 0.22, 0.175, 0.2, 0.06, f.mark])
  return bits
}
const LOG = "madison-catches"
export const catches = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(LOG) ?? "{}") ?? {}
  } catch {
    return {}
  }
}
const float_: Bit[] = [
  [0, -0.14, 0, 0.3, 0.24, 0.3, 0xfff6ec, 0.4],
  [0, 0.1, 0, 0.3, 0.18, 0.3, 0xff4a3a, 0.8],
  [0, 0.28, 0, 0.06, 0.34, 0.06, 0xffd04a, 1],
]
const rowboat: Bit[] = [
  [0, -0.2, 0, 1.3, 0.2, 3.4, 0x6a4632],
  [0.68, -0.1, 0, 0.12, 0.6, 3.5, 0x3f8a5a],
  [-0.68, -0.1, 0, 0.12, 0.6, 3.5, 0x3f8a5a],
  [0, -0.1, -1.75, 1.36, 0.6, 0.12, 0x3f8a5a],
  [0, -0.1, 1.85, 1.0, 0.62, 0.5, 0x3f8a5a],
  [0, -0.02, 2.2, 0.6, 0.56, 0.36, 0x3f8a5a],
  [0, 0.22, -0.9, 1.3, 0.1, 0.34, 0xa8683f],
  [0, 0.22, 0.8, 1.3, 0.1, 0.34, 0xa8683f],
  [0.35, 0, -1.3, 0.4, 0.34, 0.5, 0xc5203a],
  [0.35, 0.34, -1.3, 0.42, 0.06, 0.52, 0xfff6ec],
]
const pier: Bit[] = [
  ...Array.from({ length: 12 }, (_, i): Bit => [
    0,
    0.52,
    -8.6 + i * 0.9,
    2.4,
    0.14,
    0.84,
    i % 3 ? 0xb88a5a : 0xa87a4c,
  ]),
  ...[-8, -4, 0, 1].flatMap((z): Bit[] =>
    [-1.1, 1.1].map((x): Bit => [x, -1.4, z, 0.2, 2.4, 0.2, 0x6a4a34]),
  ),
  [0.85, 0.66, -0.7, 0.5, 0.5, 0.5, 0x3a7ac0],
  [0.85, 1.16, -0.7, 0.54, 0.08, 0.54, 0xfff6ec],
  [-0.9, 0.66, -1.4, 0.36, 0.4, 0.36, 0xd8d0c0],
]
// Where they stand and which way the water is.
const SPOTS: Record<string, { at: P2; yaw: number; boat?: boolean }> = {
  pier: { at: [-1560, -372], yaw: PI },
  boat: { at: [-1500, -900], yaw: PI * 0.8, boat: true },
  bay: { at: [-2620, -560], yaw: -PI * 0.75, boat: true },
}
type Phase = "aim" | "wind" | "fly" | "wait" | "nibble" | "fight" | "show"
export function angling(w: World): Craft {
  const { engine: e } = w,
    here = w.here,
    free = !!here || w.mode.endsWith("free"),
    spot = here
      ? { at: [here.x, here.z] as P2, yaw: here.yaw, boat: here.boat }
      : (SPOTS[w.mode.split("-")[0]] ?? SPOTS.pier),
    kit = props(e),
    body = e.figure(dressed({ ...w.look, hand: "none" })),
    bob = kit.make(float_),
    wet = spray(e, 420),
    eye = chase(4),
    log = catches(),
    // Further out there is more of everything big.
    deep = spot.boat ? 22 : 0
  const X = spot.at[0]
  let Z = spot.at[1]
  // The pier's end has to be over water, wherever the shore turns out to be.
  if (!spot.boat && !here)
    for (let i = 0; i < 40 && e.height(X, Z - 3) > -0.6; i++) Z -= 3
  const stand = kit.make(spot.boat ? rowboat : pier),
    HIGH = spot.boat ? 0.05 : here ? here.y : 0.66
  // They brought their own ground to stand on.
  stand.show(!here || !!spot.boat)
  let yaw = spot.yaw,
    phase: Phase = "aim",
    t = 0,
    left = free ? 0 : 180 - rough(60),
    power = 0,
    // The float: where it is and how it got there.
    fx = 0,
    fz = 0,
    fy = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    moved = 0,
    due = 0,
    dips = 0,
    dip = 0,
    on: Fish | null = null,
    weight = 0,
    tire = 0,
    tension = 0.4,
    slack = 0,
    over_ = 0,
    veer = 0,
    veerFor = 0,
    leap = 0,
    trophy: Prop | null = null,
    held: { name: string; line: string; fresh: boolean } | null = null,
    score = 0,
    caught = 0,
    biggest = 0,
    bigName = "",
    bend = 0,
    over: End | null = null
  const to = (p: Phase) => {
    phase = p
    t = 0
  }
  const dist = () => hypot(fx - X, fz - Z)
  const pick = (): Fish | null => {
    const r = dist() + deep
    let sum = 0
    const odds = fish.map((f) => {
      const near = clamp(1 - max(f.far[0] - r, r - f.far[1], 0) / 14),
        o = f.often * near * (1 + f.chase * min(2, moved * 0.25))
      sum += o
      return o
    })
    let n = random() * (sum + 0.9)
    for (let i = 0; i < fish.length; i++) if ((n -= odds[i]) < 0) return fish[i]
    return null
  }
  const show = (f: Fish | null) => {
    trophy = kit.make(
      f
        ? model(f)
        : [
            [0, 0, 0, 0.24, 0.2, 0.6, 0x4a3a30],
            [0, 0.2, -0.16, 0.24, 0.4, 0.28, 0x4a3a30],
            [0, -0.05, 0, 0.27, 0.07, 0.64, 0x2a2440],
          ],
    )
    if (f) {
      const lb = weight.toFixed(1),
        was = log[f.id] ?? 0,
        fresh = weight > was
      caught++
      saw(true, 2)
      const got = round((20 + weight ** 0.75 * 30 + f.fight * 60) / 5) * 5
      score += got
      w.paid?.(round(got / 12), `${f.name}, ${lb} lb`)
      if (weight > biggest) {
        biggest = weight
        bigName = f.name
      }
      if (fresh) {
        log[f.id] = round(weight * 10) / 10
        try {
          localStorage.setItem(LOG, JSON.stringify(log))
        } catch {}
      }
      held = {
        name: `${f.name}, ${lb} lb`,
        line: !was
          ? `First one. ${f.said}`
          : fresh
            ? "Your biggest yet."
            : f.said,
        fresh: !was,
      }
      w.sfx(f.fight > 0.8 || !was ? "all" : "found")
      w.shout(`${held.name}  +${got}`)
      w.say(held.line)
    } else {
      const what = junk[Math.floor(random() * junk.length)]
      held = { name: what, line: "", fresh: false }
      score += 5
      w.sfx("coin")
      w.shout(what)
    }
    to("show")
  }
  const lose = (why: string) => {
    saw(false)
    on = null
    w.sfx("gasp")
    w.shout(why)
    to("aim")
  }
  const plop = (n: number, hard: number) => {
    for (let i = 0; i < n; i++)
      wet.add(
        fx,
        0.15,
        fz,
        any(-1, 1) * hard,
        any(1, 2) * hard,
        any(-1, 1) * hard,
        0xe8f6ff,
        any(0.1, 0.26),
        0.6,
      )
  }
  return {
    at: () => ({ x: X, z: Z, yaw }),
    dots: () =>
      phase === "aim" || phase === "wind" || phase === "show"
        ? []
        : [{ x: fx, z: fz, ink: "#ff4a3a" }],
    end: () => over,
    frame(dt, now, k): Free {
      t += dt
      if (free) left += dt
      else if (!over) left -= dt
      const live = !over,
        press = live && k.hit(" "),
        hold = live && k.down(" ")
      if (phase === "aim" || phase === "wind") yaw -= k.x * dt * 1.1
      const [sx, sz] = [sin(yaw), cos(yaw)],
        // The end of the rod.
        tip: [number, number, number] = [
          X + sx * (1.9 - bend * 0.3) + cos(yaw) * -0.35,
          HIGH + 2.7 - bend * 1.1,
          Z + sz * (1.9 - bend * 0.3) + sin(yaw) * 0.35,
        ]
      if (phase === "aim") {
        fx = tip[0] + sx * 0.1
        fz = tip[2] + sz * 0.1
        fy = tip[1] - 0.8 + sin(now * 2) * 0.05
        bend = ease(bend, 0.05, 6, dt)
        if (hold && t > 0.25) to("wind")
      } else if (phase === "wind") {
        // Up and back down again: the top is only there for a moment.
        power = 0.5 - 0.5 * cos(min(t, 9) * 2.3)
        bend = ease(bend, -0.35 * power, 9, dt)
        fx = tip[0] - sx * 0.6
        fz = tip[2] - sz * 0.6
        fy = tip[1] - 0.5
        if (!hold) {
          const v = 7 + power * 17
          vx = sx * v
          vz = sz * v
          vy = 6 + power * 5
          moved = 0
          w.sfx("swish")
          to("fly")
        }
      } else if (phase === "fly") {
        bend = ease(bend, 0.3 * exp(-t * 5), 12, dt)
        vy -= 13 * dt
        fx += vx * dt
        fz += vz * dt
        fy += vy * dt
        if (fy <= 0) {
          fy = 0
          plop(14, 1.6)
          w.sfx("splash")
          if (e.height(fx, fz) > -0.3) {
            w.shout("That’s the shore")
            to("aim")
          } else {
            due = any(2.4, 7.5)
            dips = 0
            to("wait")
          }
        }
      } else if (phase === "wait" || phase === "nibble") {
        const r = dist()
        // Reeling it in a little at a time makes it look alive.
        if (hold && t > 0.3) {
          const step = min(r - 2, 3.4 * dt)
          fx -= ((fx - X) / r) * step
          fz -= ((fz - Z) / r) * step
          moved += step
          bend = ease(bend, 0.16, 6, dt)
          due -= dt * 0.35
          if (random() < dt * 14) plop(1, 0.7)
        } else bend = ease(bend, 0.04, 6, dt)
        if (r < 3.2) {
          to("aim")
        } else if (phase === "wait") {
          dip = ease(dip, 0, 8, dt)
          if (t > due) {
            on = pick()
            weight = on
              ? on.low +
                (on.high - on.low) * random() ** 2.2 * (spot.boat ? 1.1 : 1)
              : 0
            dips = Math.floor(any(0, 3.4))
            to("nibble")
          }
        } else {
          // A nudge or two, and then it goes.
          const each = 0.55,
            real = dips * each
          if (t < real) {
            dip = max(0, sin((t % each) * 11)) * 0.12
            if (press) lose("Too soon")
          } else {
            if (dip < 0.3) {
              w.sfx("grab")
              plop(8, 1)
            }
            dip = ease(dip, 0.55, 20, dt)
            if (press) {
              if (!on) show(null)
              else {
                tire = 1
                tension = 0.45
                slack = over_ = leap = 0
                w.shout("Fish on")
                w.sfx("horn")
                to("fight")
              }
            } else if (t > real + 1.25 - rough(0.65) + (on ? 0 : 0.4)) {
              w.shout("It let go")
              due = any(2, 5)
              on = null
              to("wait")
            }
          }
        }
        fy = -dip
      } else if (phase === "fight" && on) {
        const f = on,
          r = dist()
        veerFor -= dt
        if (veerFor <= 0) {
          veerFor = any(0.7, 2.2) / f.wild
          veer = random() < 0.25 ? 0 : any(-1, 1)
        }
        const heft =
            f.fight *
            (1 + rough(0.35)) *
            (twisted("heavy") ? 1.2 : 1) *
            (0.75 + 0.5 * clamp(weight / f.high)),
          run = tire * heft * (0.55 + 0.45 * sin(now * 1.7 * f.wild + weight)),
          // Leaning against the way it is going takes the strain off.
          against = clamp(-k.x * veer, -1, 1),
          want = 0.16 + run * 0.72 + (hold ? 0.4 : -0.12) - against * 0.24
        tension = ease(tension, clamp(want, 0, 1.15), 3.2, dt)
        const pull = hold
          ? (1 - run * 0.55) * 4.6 * (1 - max(0, tension - 0.8) * 2)
          : 0
        const away = run * (hold ? 1.6 : 4.2),
          ux = (fx - X) / r,
          uz = (fz - Z) / r
        fx += (ux * (away - pull) + uz * veer * 2.6 * tire) * dt
        fz += (uz * (away - pull) - ux * veer * 2.6 * tire) * dt
        if (e.height(fx, fz) > -0.3) {
          fx -= uz * veer * 5 * dt
          fz += ux * veer * 5 * dt
        }
        tire = max(
          0.12,
          tire -
            (dt * (0.045 + tension * 0.05 + max(0, against) * 0.04)) / heft,
        )
        // A jump: ease off, or it throws the hook.
        if (
          !leap &&
          f.wild > 1 &&
          tire > 0.3 &&
          random() < dt * 0.14 * f.wild
        ) {
          leap = 0.001
          plop(16, 2.4)
          w.sfx("splash")
          w.shout("It’s jumping. Ease off")
        }
        if (leap) {
          leap += dt
          if (leap > 0.35 && leap < 0.7 && hold) over_ += dt * 1.5
          if (leap > 1) {
            leap = 0
            plop(12, 2)
          }
        }
        fy = leap ? sin(min(1, leap) * PI) * 1.5 : -0.3
        bend = ease(bend, 0.25 + tension * 0.75, 8, dt)
        over_ = tension > 0.93 ? over_ + dt : max(0, over_ - dt * 0.8)
        slack = tension < 0.12 ? slack + dt : max(0, slack - dt)
        yaw += wrap(atan2(fx - X, fz - Z) - yaw) * (1 - exp(-2.4 * dt))
        if (random() < dt * 9 * tire) plop(2, 1)
        if (over_ > 0.9) {
          w.sfx("crash")
          lose(leap ? "It threw the hook" : "Line broke")
        } else if (slack > 1.6) lose("It slipped the hook")
        else if (r > 85) lose("Took all the line")
        else if (r < 3.4) show(f)
      } else if (phase === "show") {
        bend = ease(bend, 0.05, 5, dt)
        const s = on ? 0.6 + min(2.6, weight ** 0.42 * 0.42) : 0.9
        trophy?.at(
          X + sx * 1,
          HIGH + 1.25 + s * 0.08,
          Z + sz * 1,
          yaw + PI / 2 + sin(now * 1.6) * 0.25,
          sin(now * 9) * 0.09 * exp(-t * 0.5),
          0,
          s,
        )
        fy = -4
        if (t > 3.2 || (press && t > 0.8)) {
          if (trophy) kit.toss(trophy)
          trophy = null
          on = null
          held = null
          to("aim")
        }
      }
      if (
        !free &&
        left <= 0 &&
        !over &&
        phase !== "fight" &&
        phase !== "show"
      ) {
        w.sfx("all")
        const kinds = Object.keys(log).filter((id) =>
          fish.some((f) => f.id === id),
        ).length
        over = {
          score,
          text: caught
            ? caught > 5
              ? "All of them went back. All of them will remember you."
              : "Everything went back in, a little wiser."
            : "They call it fishing and not catching for a reason.",
          rows: [
            ["Caught", String(caught)],
            [
              "Biggest",
              biggest ? `${bigName}, ${biggest.toFixed(1)} lb` : "Not today",
            ],
            ["Kinds in your log", `${kinds} of ${fish.length}`],
          ],
        }
      }
      const rock = spot.boat ? swell(X, Z, now, 0.7) : 0
      stand.at(
        X,
        rock,
        Z,
        spot.boat ? spot.yaw : PI,
        spot.boat ? sin(now * 1.1) * 0.03 : 0,
        spot.boat ? sin(now * 0.9) * 0.05 : 0,
      )
      const st = stance(
        { beat: 0, pace: 0, hold: 0.82, duck: phase === "fight" ? 0.35 : 0 },
        now,
      )
      if (phase === "wind" && st.swing) st.swing[2] += power * 1.5
      body.pose({
        x: X,
        y: HIGH + rock,
        z: Z,
        yaw: yaw,
        pitch: phase === "fight" ? -0.16 - tension * 0.12 : 0,
        floor: spot.boat ? 0 : HIGH,
        ...st,
      })
      bob.show(phase !== "show" && phase !== "fight")
      bob.at(
        fx,
        phase === "wait" || phase === "nibble"
          ? fy + swell(fx, fz, now, 0.6)
          : fy,
        fz,
        now * 0.3,
        sin(now * 2) * 0.12,
        0,
        // Small and a long way off, so it is drawn larger the further it is.
        1 + dist() * 0.035,
      )
      wet.draw(dt, (put) => {
        // The rod, then the line, which hangs until something is on it.
        const hx = X + sx * 0.45 - cos(yaw) * 0.3,
          hz = Z + sz * 0.45 + sin(yaw) * 0.3,
          hy = HIGH + rock + 1.12
        for (let i = 0; i <= 18; i++) {
          const f = i / 18,
            c = f * f * bend
          put(
            mix(hx, tip[0], f),
            mix(hy, HIGH + 2.7, f) - c * 1.1,
            mix(hz, tip[2], f),
            0.1 - f * 0.05,
            i < 4 ? 0x2a2440 : 0xe07a3a,
            0.4,
          )
        }
        if (phase !== "show") {
          const n = min(90, 12 + round(dist() * 2)),
            sag = phase === "fight" ? 0.1 + (1 - tension) * 0.7 : 1.3
          for (let i = 1; i < n; i++) {
            const f = i / n
            put(
              mix(tip[0], fx, f),
              max(0.03, mix(tip[1], fy, f) - sin(f * PI) * sag),
              mix(tip[2], fz, f),
              0.045 + f * dist() * 0.0016,
              tension > 0.85 && phase === "fight" ? 0xff7a5a : 0xfff6ec,
              0.9,
            )
          }
        }
        if (phase === "fight" && on) {
          // A shape in the water, or right out of it.
          const s = 0.5 + min(1.6, weight * 0.05)
          for (let i = 0; i < 5; i++)
            put(
              fx + sx * (i - 2) * 0.3 * s,
              leap ? fy + sin(i * 0.8) * 0.3 : 0.02,
              fz + sz * (i - 2) * 0.3 * s,
              (0.5 - abs(i - 2) * 0.1) * s,
              leap ? on.ink : 0x24507c,
              leap ? 0.4 : 0.1,
            )
        }
        // Where a cast this hard would come down.
        if (phase === "wind") {
          const v = 7 + power * 17,
            up = 6 + power * 5,
            air = (up + Math.sqrt(up * up + 26 * (HIGH + 2.2))) / 13,
            r = v * air
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2 + now
            put(
              X + sx * r + cos(a) * 1.6,
              0.12,
              Z + sz * r + sin(a) * 1.6,
              0.3,
              power > 0.9 ? 0x7ee0a0 : 0xffd04a,
              1,
            )
          }
        }
      })
      const far = phase === "aim" || phase === "wind" || phase === "show",
        ahead = far ? 9 : min(26, dist() * 0.75),
        back = phase === "show" ? -4.4 : 4.6,
        ex = X - sx * back - cos(yaw) * (phase === "show" ? 1 : 1.5),
        ez = Z - sz * back + sin(yaw) * (phase === "show" ? 1 : 1.5)
      const [ey, lk] = eye(
        dt,
        [ex, HIGH + 2.9 + (far ? 0 : 0.5), ez],
        phase === "show"
          ? [X + sx * 0.5, HIGH + 1.3, Z + sz * 0.5]
          : [X + sx * ahead, far ? HIGH + 1.2 : 0.4, Z + sz * ahead],
        phase === "show" ? 0.8 : 1,
      )
      return {
        eye: ey,
        look: lk,
        fov: phase === "fight" ? 44 : 48,
        room: false,
        on: [X, HIGH + 1.4, Z],
      }
    },
    shown: () => ({
      big: free ? String(score) : clock(left),
      rows: [
        free ? "" : `${score.toLocaleString("en-US")} points`,
        caught ? `${caught} caught` : "",
        phase === "fight" ? `${round(dist())} m of line out` : "",
      ],
      bar:
        phase === "wind"
          ? power
          : phase === "fight"
            ? min(1, tension)
            : undefined,
      good:
        phase === "wind"
          ? [0.9, 1]
          : phase === "fight"
            ? [0.2, 0.86]
            : undefined,
      bad: phase === "fight" && (tension > 0.86 || tension < 0.14),
      goal:
        phase === "aim"
          ? "Hold to wind up, let go to cast"
          : phase === "wait"
            ? "Tap and hold to twitch it in. Wait for the float"
            : phase === "nibble"
              ? dip > 0.3
                ? "Now!"
                : "Not yet…"
              : phase === "fight"
                ? tension > 0.86
                  ? "Too tight. Let go"
                  : tension < 0.14
                    ? "Too loose. Reel"
                    : abs(veer) > 0.35
                      ? `It’s going ${veer > 0 ? "left" : "right"}. Lean the other way`
                      : "Reel while it rests"
                : undefined,
      to: null,
    }),
    drop() {
      kit.drop()
      body.drop()
      wet.drop()
    },
  }
}
