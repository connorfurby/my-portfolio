import { fromGarage } from "./tuning"
import { edge as rough, saw, twisted } from "./ladder"
import type { Bit, Free } from "./engine"
import { stance } from "./figures"
import {
  any,
  aside,
  chase,
  clamp,
  clock,
  curve,
  ease,
  facing,
  mph,
  onLake,
  props,
  spray,
  swell,
  wrap,
  type Craft,
  type End,
  type P2,
  type V3,
  type World,
} from "./vessel"
import { jetpack, parcel, propeller } from "./hulls"
import { dressed, seated } from "./wardrobe"

// A floatplane off the lake, and a jet pack over the rooftops. Both know how
// tall everything is, so a roof is somewhere to land or somewhere to hit.
const { sin, cos, tan, abs, hypot, min, max, PI, round, exp, floor, atan2 } =
  Math
const FOAM = 0xe8f6ff
const ring = (r: number, ink: number, glow = 0.9): Bit[] =>
  Array.from({ length: 24 }, (_, i): Bit => {
    const a = (i / 24) * PI * 2,
      s = r * 0.24
    return [cos(a) * r, sin(a) * r - s / 2, 0, s, s, 0.5, ink, glow]
  })
const over = (w: World) => (x: number, z: number) =>
  max(0, w.engine.height(x, z)) + (w.tops?.tall(x, z) ?? 0)

// --------------------------------------------------------------- floatplane
const tour: V3[] = [
  [-1230, 60, -640],
  [-860, 78, -520],
  [-470, 92, -300],
  [-205, 96, -120],
  [10, 140, 10],
  [70, 120, 260],
  [-190, 84, 520],
  [-560, 74, 610],
  [-1035, 92, 500],
  [-1560, 88, 520],
  [-2040, 82, 560],
  [-2322, 74, 500],
  [-2360, 84, 180],
  [-2120, 92, -80],
  [-1780, 104, -170],
  [-1500, 84, -190],
  [-1290, 58, -330],
  [-1180, 34, -560],
]
const drops: { at: P2; name: string }[] = [
  { at: [-1240, -230], name: "the Terrace" },
  { at: [-1500, -70], name: "Bascom Hill" },
  { at: [-1210, -60], name: "Library Mall" },
  { at: [-2322, 521], name: "Camp Randall" },
  { at: [-1959, 279], name: "Union South" },
  { at: [-1017, 523], name: "the Kohl Center" },
  { at: [1, -60], name: "the Capitol" },
  { at: [-2560, -330], name: "Kronshage" },
]
export function flying(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    top = over(w),
    mail = w.mode === "mail",
    free = w.mode === "free",
    limit = free ? 1e9 : mail ? 270 - rough(90) : 0,
    me = kit.make([...fromGarage("plane"), ...seated(w.look, 0, 1.95, 1.2)]),
    prop = kit.make(propeller),
    dull =
      mail || free
        ? []
        : tour.map(([x, y, z], i) => {
            const a = tour[max(0, i - 1)],
              b = tour[min(tour.length - 1, i + 1)],
              yaw = atan2(b[0] - a[0], b[2] - a[2]),
              h = max(y, top(x, z) + 16),
              r =
                (i === 0 || i === tour.length - 1 ? 13 : 10.5) *
                (1 - rough(0.34)) *
                (twisted("small") ? 0.85 : 1),
              p = kit.make(ring(r, 0xfff1e2, 0.4)),
              lit = kit.make(ring(r, 0xffd04a, 1))
            p.at(x, h, z, yaw)
            lit.at(x, h, z, yaw)
            return { x, y: h, z, yaw, r, p, lit, got: 0 }
          }),
    rings = dull,
    spots = mail
      ? drops.map((d) => {
          const y = top(...d.at) + 0.3,
            a = kit.make(target(4, 0xffd04a)),
            b = kit.make(target(9, 0xc5203a))
          a.at(d.at[0], y, d.at[1])
          b.at(d.at[0], y, d.at[1])
          return { ...d, y, a, b, got: 0 }
        })
      : [],
    sacks: {
      p: ReturnType<typeof kit.make>
      x: number
      y: number
      z: number
      vx: number
      vy: number
      vz: number
    }[] = [],
    wet = spray(e, 520, 0.03),
    eye = chase(4.2),
    path = curve(
      tour.map((p): P2 => [p[0], p[2]]),
      8,
    )
  // What the wind does to a falling sack.
  const blown = Math.random() * PI * 2,
    gust = mail && !free ? rough(5) + (twisted("wind") ? 3 : 0) : 0,
    gale: P2 = [sin(blown) * gust, cos(blown) * gust]
  let x = -1700,
    y = 0.4,
    z = -760,
    yaw = PI / 2 + 0.1,
    pitch = 0,
    roll = 0,
    v = 0,
    throttle = 0.65,
    sink = 0,
    blades = 0,
    t = 0,
    afloat = true,
    flew = false,
    next = 0,
    score = 0,
    streak = 0,
    left = 14,
    hurt = 0,
    stall = 0,
    ended: End | null = null,
    settle = 0,
    hint = 0
  const back = () => {
    // Picked up and set back on the course, a bit wiser.
    const g = rings[max(0, next - 1)]
    if (g && next) {
      x = g.x
      y = g.y + 6
      z = g.z
      yaw = g.yaw
    } else {
      y = top(x, z) + 60
    }
    v = 34
    pitch = roll = sink = 0
    throttle = 0.7
    hurt = 0
    afloat = false
  }
  return {
    at: () => ({ x, z, yaw }),
    line: () => (rings.length ? path : []),
    dots: () =>
      spots
        .filter((s) => !s.got)
        .map((s) => ({ x: s.at[0], z: s.at[1], ink: "#ffd04a" })),
    end: () => ended,
    frame(dt, now, k): Free {
      if (!ended) t += dt
      const go = !ended && !hurt
      if (hurt) {
        hurt += dt
        if (hurt > 1.6 && !(rings.length && next >= rings.length)) back()
      }
      if (k.down("shift") || k.down("go")) throttle = clamp(throttle + dt * 0.7)
      if (k.down("c") || k.down("q")) throttle = clamp(throttle - dt * 0.7)
      const sx = go ? k.x : 0,
        sy = go ? k.y : 0,
        ground = top(x, z),
        water = onLake(e, x, z),
        clear = y - (water ? 0 : ground)
      // Pull and slope decide the speed, and the speed decides everything else.
      const thrust = throttle * 15.5,
        drag = v * v * 0.0072 + (afloat ? v * 0.05 : 0)
      v = max(0, v + (thrust - drag - 9.8 * sin(pitch) * (afloat ? 0 : 1)) * dt)
      if (afloat) {
        // On the floats: it steers like a boat until there's enough wind over
        // the wings to pick it up.
        yaw -= sx * clamp(v / 10, 0.15, 1) * 0.75 * dt
        roll = ease(roll, sx * 0.05, 4, dt)
        pitch = ease(pitch, v > 9 ? 0.05 : 0, 3, dt)
        y = 0.35 + swell(x, z, now, v > 16 ? 0.4 : 1)
        if (v > 25 && (sy > 0.1 || v > 31)) {
          afloat = false
          flew = true
          sink = 1.5
          pitch = 0.1
          w.sfx("swish")
          w.shout("Airborne")
        }
        if (
          ended === null &&
          flew &&
          v < 8 &&
          next >= rings.length &&
          rings.length
        )
          settle += dt
      } else {
        const speed = clamp(v / 34, 0, 1.5),
          firm = clamp((v - 10) / 16)
        roll += (sx * 1.02 - roll) * min(1, dt * 2.5 * firm)
        // Hands off, it levels itself and holds its height.
        const wantP = sy * 0.62 + (sy ? 0 : clamp(-sink * 0.03, -0.12, 0.12))
        pitch += (wantP - pitch) * min(1, dt * 1.9 * firm)
        yaw -= (sin(roll) * 9.8 * 1.95 * dt) / max(17, v)
        // Too slow and the wing lets go: the nose drops whatever is asked of it.
        const lost = clamp((19 - v) / 9)
        if (lost > 0.1) {
          stall += dt
          pitch = ease(pitch, -0.5, lost * 2.4, dt)
          if (stall > 0.25 && now - hint > 3) {
            hint = now
            w.shout("Stall. Nose down, more throttle")
            w.sfx("horn")
          }
        } else stall = 0
        // Ground effect: the last few metres over the water feel like a cushion.
        const cushion = clear < 5 ? (1 - clear / 5) * 1.6 : 0
        const climb =
          v * sin(pitch) -
          lost * 9 -
          (1 - cos(roll)) * 5 * (1 - min(1, speed * 0.5)) +
          cushion
        sink = ease(sink, climb, 3.2, dt)
        y += sink * dt
        if (y > 420) y = ease(y, 420, 2, dt)
        const under = water ? 0.4 : ground + 0.6
        if (y <= under && hurt) y = under
        else if (y <= under) {
          if (water && sink > -5.4 && abs(roll) < 0.42 && pitch > -0.22) {
            const soft = sink > -1.8
            afloat = true
            y = 0.4
            w.sfx("splash")
            for (let i = 0; i < 40; i++)
              wet.add(
                x + any(-2, 2),
                0.2,
                z + any(-2, 2),
                sin(yaw) * v * 0.4 + any(-4, 4),
                any(2, 7),
                cos(yaw) * v * 0.4 + any(-4, 4),
                FOAM,
                any(0.2, 0.6),
                any(0.4, 1.2),
              )
            w.shout(soft ? "Butter" : "Down")
            if (next >= rings.length && rings.length) {
              score += soft ? 800 : 400
              throttle = 0
            } else score += soft ? 60 : 0
          } else {
            hurt = 0.001
            streak = 0
            v = 0
            w.sfx("crash")
            w.shout(water ? "That was the lake" : "That was a building")
            for (let i = 0; i < 60; i++)
              wet.add(
                x,
                y + 1,
                z,
                any(-9, 9),
                any(2, 12),
                any(-9, 9),
                [0xffb04a, 0xfff1e2, 0x8f88a0][i % 3],
                any(0.3, 0.8),
                any(0.5, 1.4),
              )
          }
        }
      }
      const ox = x,
        oz = z,
        oy = y
      x += sin(yaw) * cos(pitch) * v * dt
      z += cos(yaw) * cos(pitch) * v * dt
      if (afloat && !onLake(e, x + sin(yaw) * 5, z + cos(yaw) * 5)) {
        x = ox
        z = oz
        v *= exp(-dt * 6)
        yaw -= dt * 0.8
      }
      // The edge of the map turns it round rather than stopping it.
      if (x < -3380 || x > 1450 || z < -1650 || z > 960) {
        yaw += wrap(facing([x, z], [-1100, -200]) - yaw) * min(1, dt * 1.4)
        if (now - hint > 4) {
          hint = now
          w.say("That’s the edge of the map. Bringing it round.")
        }
      }
      const g = rings[next]
      if (g && go) {
        const nx = sin(g.yaw),
          nz = cos(g.yaw),
          a = (ox - g.x) * nx + (oz - g.z) * nz,
          b = (x - g.x) * nx + (z - g.z) * nz,
          d = hypot(x - g.x, z - g.z)
        if (a < 0 && b >= 0 && d < 90) {
          const off = hypot(
              (x - g.x) * nz - (z - g.z) * nx,
              (y + oy) / 2 + 1.5 - g.y,
            ),
            hit = off < g.r + 1.5
          if (hit) {
            streak++
            const got = 100 * min(5, streak) + (off < g.r * 0.35 ? 50 : 0)
            score += got
            w.shout(streak > 1 ? `${streak} in a row ${got}` : String(got))
            w.sfx(streak > 3 ? "all" : "found")
            for (let i = 0; i < 24; i++) {
              const q = (i / 24) * PI * 2
              wet.add(
                g.x + cos(q) * g.r * nz,
                g.y + sin(q) * g.r,
                g.z - cos(q) * g.r * nx,
                cos(q) * 8 * nz,
                sin(q) * 8,
                -cos(q) * 8 * nx,
                0xffd04a,
                0.6,
                0.9,
                4,
              )
            }
          } else {
            streak = 0
            w.sfx("gasp")
          }
          g.p.show(false)
          g.lit.show(false)
          next++
          if (next === rings.length)
            w.say("Last one. Now put it down on the lake, gently.")
        }
      }
      rings.forEach((r, i) => {
        if (i < next) return
        r.lit.show(i === next)
        r.p.show(i !== next && i < next + 5)
      })
      if (
        rings.length &&
        next >= rings.length &&
        !ended &&
        ((afloat && settle > 0.8) || hurt > 1.2)
      ) {
        // Putting it in the lake still counts as down. It just isn't worth much.
        const bonus = hurt ? 0 : max(0, round((210 - t) * 12))
        ended = {
          score: score + bonus,
          text: hurt
            ? "Every ring, and then the lake. The plane is somebody else’s problem."
            : score > 6500
              ? "The tower doesn’t exist, and it’s impressed."
              : "Round the whole isthmus and back on the water in one piece.",
          rows: [
            ["Time", clock(t)],
            ["Time bonus", String(bonus)],
          ],
        }
        w.sfx("roar")
      }
      // The mail. It leaves with the plane's own speed, so it has to go early.
      if (mail && go) {
        if (k.hit(" ") && left > 0 && !afloat) {
          left--
          sacks.push({
            p: kit.make(parcel),
            x,
            y: y - 0.4,
            z,
            vx: sin(yaw) * v * 0.9,
            vy: sink,
            vz: cos(yaw) * v * 0.9,
          })
          w.sfx("toss")
        }
        for (let i = sacks.length - 1; i >= 0; i--) {
          const s = sacks[i]
          s.vy = max(-13, s.vy - 9.8 * dt)
          s.vx *= exp(-dt * 0.42)
          s.vz *= exp(-dt * 0.42)
          s.x += (s.vx + gale[0]) * dt
          s.y += s.vy * dt
          s.z += (s.vz + gale[1]) * dt
          s.p.at(s.x, s.y, s.z, now, sin(now * 3) * 0.2)
          if (s.y > top(s.x, s.z)) continue
          let best: (typeof spots)[number] | null = null,
            d = 1e9
          for (const q of spots) {
            const l = hypot(q.at[0] - s.x, q.at[1] - s.z)
            if (l < d) {
              d = l
              best = q
            }
          }
          if (best && d < 32 - rough(12) && !best.got) {
            best.got = 1
            best.a.show(false)
            best.b.show(false)
            const pts = d < 4 ? 600 : d < 9 ? 400 : 200
            score += pts
            w.shout(
              `${d < 4 ? "Bullseye" : d < 9 ? "On the mat" : "Close enough"} ${pts}`,
            )
            w.sfx(d < 9 ? "roar" : "found")
          } else {
            w.say(`Missed by ${round(d)} meters. Somebody will bring it over.`)
            w.sfx("thud")
          }
          kit.toss(s.p)
          sacks.splice(i, 1)
        }
        if (
          (spots.every((s) => s.got) ||
            t > limit ||
            (!left && !sacks.length)) &&
          !ended
        ) {
          const n = spots.filter((s) => s.got).length,
            bonus =
              n === spots.length ? round(max(0, limit - t) * 6) + left * 50 : 0
          ended = {
            score: score + bonus,
            text:
              n === spots.length
                ? "Every sack, before lunch. Neither snow nor rain nor Van Hise."
                : `${n} of ${spots.length} delivered. The rest are technically outdoors.`,
            rows: [
              ["Delivered", `${n} of ${spots.length}`],
              ["Bonus", String(bonus)],
            ],
          }
          w.sfx("all")
        }
      }
      const shown = hurt ? 0 : 1
      me.show(!!shown)
      prop.show(!!shown)
      me.at(x, y - 0.2, z, yaw, -pitch, roll)
      blades += (6 + throttle * 34) * dt
      {
        const f = 4.05,
          h = 2.35,
          // The nose, carried round by hand the way the airframe is turned.
          cy = cos(-pitch),
          sy = sin(-pitch),
          uy = h * cy * cos(roll) - f * sy,
          uf = h * sy * cos(roll) + f * cy,
          us = -h * sin(roll)
        prop.at(
          x + sin(yaw) * uf + cos(yaw) * us,
          y - 0.2 + uy,
          z + cos(yaw) * uf - sin(yaw) * us,
          yaw,
          -pitch,
          blades,
        )
      }
      if (afloat && v > 3)
        for (const q of [-1.25, 1.25]) {
          const [ax, az] = aside(yaw, q)
          wet.add(
            x + ax - sin(yaw) * 2,
            0.15,
            z + az - cos(yaw) * 2,
            any(-1, 1) + ax * 0.6,
            any(1, 1 + v * 0.16),
            any(-1, 1) + az * 0.6,
            FOAM,
            any(0.16, 0.4),
            any(0.4, 0.9),
          )
        }
      wet.draw(dt, (put) => {
        // Condensation off the wingtips in a hard turn.
        if (abs(roll) > 0.6 && !afloat)
          for (const q of [-5.8, 5.8]) {
            const [ax, az] = aside(yaw, q * cos(roll))
            for (let i = 0; i < 10; i++)
              put(
                x + ax - sin(yaw) * i * 1.1,
                y + 3 + sin(roll) * -q + 0,
                z + az - cos(yaw) * i * 1.1,
                0.18 * (1 - i / 10),
                0xffffff,
                0.6,
              )
          }
        // A shadow on whatever is underneath, which is how height is judged.
        if (!afloat && y - ground < 160) {
          const h = max(0.06, ground + 0.15),
            s = 1.1
          for (let i = -3; i <= 3; i++) {
            put(
              x + sin(yaw) * i * 1.1,
              h,
              z + cos(yaw) * i * 1.1,
              s,
              0x1a1433,
              0,
            )
            const [ax, az] = aside(yaw, i * 1.7)
            put(x + ax, h, z + az, s, 0x1a1433, 0)
          }
        }
      })
      const far = afloat ? 13 : 14 + clamp(v / 50) * 4,
        a = yaw,
        cy = y + 4.6 - sin(pitch) * 9
      const [ey, lk] = eye(
        dt,
        [
          x - sin(a) * far,
          max(1.4, top(x - sin(a) * far, z - cos(a) * far) + 1.5, cy),
          z - cos(a) * far,
        ],
        [x + sin(a) * 14, y + 2 + sin(pitch) * 15, z + cos(a) * 14],
      )
      return {
        eye: ey,
        look: lk,
        fov: 50 + clamp(v / 55) * 12,
        rush: afloat ? 0 : clamp((v - 34) / 24) * 0.8,
        room: false,
        roll: -roll * 0.35,
      }
    },
    shown() {
      const g = rings[next],
        near = spots
          .filter((s) => !s.got)
          .map((s) => ({
            s,
            d: hypot(s.at[0] - x, s.at[1] - z),
            off: abs(wrap(facing([x, z], s.at) - yaw)),
          }))
          // Whatever is near and more or less ahead, not what was just passed.
          .sort((a, b) => a.d * (1 + a.off) - b.d * (1 + b.off))[0],
        // How far a sack goes before it lands, from here.
        carry = near
          ? (v * 0.9 * (1 - exp(-0.42 * dropTime(y - near.s.y)))) / 0.42
          : 0
      return {
        big: free ? mph(v) : score.toLocaleString("en-US"),
        rows: [
          free ? "" : mail ? `${left} sacks, ${clock(limit - t)}` : clock(t),
          free ? "" : mph(v),
          `${round(max(0, y - (onLake(e, x, z) ? 0 : top(x, z))) * 3.28)} ft up`,
        ].filter(Boolean),
        bar: throttle,
        bad: v < 22 && !afloat,
        goal: g
          ? `Ring ${next + 1} of ${rings.length}, ${g.y - y > 8 ? "climb" : g.y - y < -8 ? "descend" : "level"}`
          : rings.length
            ? "Land on the lake"
            : near
              ? `${near.s.name[0].toUpperCase()}${near.s.name.slice(1)}, ${round(near.d)} m${abs(near.d - carry) < 16 && near.off < 0.3 ? ". Drop!" : ""}`
              : undefined,
        to: g ? [g.x, g.z] : near ? near.s.at : null,
      }
    },
    drop() {
      kit.drop()
      wet.drop()
    },
  }
}
const dropTime = (h: number) => {
  const d = max(0, h)
  return d < 8.6 ? Math.sqrt(d / 4.9) : 1.33 + (d - 8.6) / 13
}
function target(r: number, ink: number): Bit[] {
  return Array.from({ length: 26 }, (_, i): Bit => {
    const a = (i / 26) * PI * 2
    return [
      cos(a) * r,
      0,
      sin(a) * r,
      0.8,
      0.4,
      (r * PI * 2) / 26 + 0.1,
      ink,
      0.9,
      a,
    ]
  })
}

// ----------------------------------------------------------------- jet pack
type Pad = { at: P2; name: string }
const routes: Record<string, Pad[]> = {
  mail: [
    { at: [-1127, -75], name: "Memorial Library" },
    { at: [-1267, -53], name: "the Historical Society" },
    { at: [-1255, -189], name: "Memorial Union" },
    { at: [-1423, -127], name: "Science Hall" },
    { at: [-1457, -131], name: "the Education Building" },
    { at: [-1639, -91], name: "Bascom Hall" },
    { at: [-1749, -15], name: "Van Hise" },
    { at: [-1811, 187], name: "Morgridge Hall" },
    { at: [-1959, 279], name: "Union South" },
    { at: [-2305, 423], name: "Camp Randall" },
  ],
  dome: [
    { at: [-999, 103], name: "Lucky" },
    { at: [-1101, 115], name: "Vilas Hall" },
    { at: [-1187, 91], name: "the Chazen" },
    { at: [-1127, -75], name: "Memorial Library" },
    { at: [-880, -44], name: "State Street" },
    { at: [-660, 24], name: "Gilman and State" },
    { at: [-460, -40], name: "the 400 block" },
    { at: [-309, 51], name: "Overture" },
    { at: [-150, 60], name: "the Square" },
    { at: [1, -31], name: "the Capitol" },
  ],
}
export function jetting(w: World): Craft {
  const { engine: e } = w,
    kit = props(e),
    top = over(w),
    free = w.mode === "free",
    // Nudged onto the flattest, highest bit of roof nearby.
    pads = (routes[free ? "" : w.mode] ?? (free ? [] : routes.mail)).map(
      (p) => {
        let best = p.at,
          most = -1e9
        for (let u = -14; u <= 14; u += 2)
          for (let v = -14; v <= 14; v += 2) {
            const h = top(p.at[0] + u, p.at[1] + v)
            let flat = 0
            for (const [a, b] of [
              [3, 0],
              [-3, 0],
              [0, 3],
              [0, -3],
            ])
              flat += abs(top(p.at[0] + u + a, p.at[1] + v + b) - h)
            const s = min(h, 30) * 0.2 - flat * 2 - hypot(u, v) * 0.25
            if (s > most) {
              most = s
              best = [p.at[0] + u, p.at[1] + v]
            }
          }
        const y = top(...best),
          mark = kit.make(target(3.2, 0xffd04a)),
          beam = kit.make([
            [0, 0, 0, 0.5, 46, 0.5, 0xffd04a, 1],
            [0, 46, 0, 2.6, 2.6, 2.6, 0xffd04a, 1],
          ])
        mark.at(best[0], y + 0.1, best[1])
        beam.at(best[0], y + 3.2, best[1])
        return { ...p, at: best, y, mark, beam }
      },
    ),
    me = e.figure(dressed({ ...w.look, hand: "none" })),
    pack = kit.make(fromGarage("jetpack", jetpack, 0xc5203a)),
    jets = spray(e, 620),
    eye = chase(6),
    start: P2 = w.mode === "dome" ? [-960, -14] : [-1204, -84],
    // Coins strung between the roofs, over the top of whatever is in the way.
    coins: { x: number; y: number; z: number; got: number }[] = []
  {
    let from: [number, number, number] = [start[0], top(...start) + 2, start[1]]
    for (const p of pads) {
      const to: [number, number, number] = [p.at[0], p.y + 2, p.at[1]],
        n = clamp(round(hypot(to[0] - from[0], to[2] - from[2]) / 14), 3, 14)
      let peak = max(from[1], to[1])
      for (let i = 0; i <= 20; i++)
        peak = max(
          peak,
          top(
            from[0] + ((to[0] - from[0]) * i) / 20,
            from[2] + ((to[2] - from[2]) * i) / 20,
          ) + 4,
        )
      for (let i = 1; i < n; i++) {
        const f = i / n
        coins.push({
          x: from[0] + (to[0] - from[0]) * f,
          y: max(
            from[1] +
              (to[1] - from[1]) * f +
              sin(f * PI) * (peak - max(from[1], to[1]) + 5),
            top(
              from[0] + (to[0] - from[0]) * f,
              from[2] + (to[2] - from[2]) * f,
            ) + 2.4,
          ),
          z: from[2] + (to[2] - from[2]) * f,
          got: 0,
        })
      }
      from = to
    }
  }
  // Off the ground from the first frame, clear of whoever is standing around.
  let [x, z] = start,
    y = top(x, z) + 9,
    vx = 0,
    vy = 5,
    vz = 0,
    yaw = pads[0] ? facing(start, pads[0].at) : -PI / 2,
    fuel = 1,
    on = false,
    beat = 0,
    burn = 0,
    next = 0,
    t = free ? 0 : 70 - rough(18),
    score = 0,
    picked = 0,
    dazed = 0,
    turn = 0,
    rest = 0,
    ended: End | null = null
  return {
    at: () => ({ x, z, yaw }),
    line: () =>
      next < pads.length
        ? [[x, z], ...pads.slice(next).map((p) => [...p.at])]
        : [],
    dots: () =>
      pads.slice(next).map((p) => ({ x: p.at[0], z: p.at[1], ink: "#ffd04a" })),
    end: () => ended,
    frame(dt, now, k): Free {
      if (!ended) t += free ? dt : -dt
      dazed = max(0, dazed - dt)
      const go = !ended && !dazed,
        want = go && k.down(" ") && fuel > 0.01,
        dash = go && k.down("shift") && fuel > 0.05
      // A tank that empties in about four seconds and fills in one, but only
      // standing on something.
      fuel = clamp(
        fuel +
          (want ? -dt / (4.4 - rough(0.9) - (twisted("heavy") ? 0.5 : 0)) : 0) +
          (dash ? -dt / 3.4 : 0) +
          (on ? dt * 1.1 : want || dash ? 0 : dt * 0.1),
      )
      burn = ease(burn, want ? 1 : 0, want ? 9 : 6, dt)
      turn = ease(turn, go ? k.x : 0, 7, dt)
      yaw -= turn * 2.3 * dt
      const fx = sin(yaw),
        fz = cos(yaw),
        most = on ? 7.5 : dash ? 24 : 15,
        push = go ? k.y : 0,
        [ax, az] = aside(yaw, 1)
      const grip = on ? 9 : 1.5
      vx = ease(
        vx,
        fx * push * most + ax * turn * (on ? 0 : 2.4) + (dash ? fx * 9 : 0),
        grip,
        dt,
      )
      vz = ease(
        vz,
        fz * push * most + az * turn * (on ? 0 : 2.4) + (dash ? fz * 9 : 0),
        grip,
        dt,
      )
      vy += (burn * 25 - 13.4) * dt
      vy = clamp(vy, -30, 13)
      // Falls gently for a moment after the jets cut, so a landing can be aimed.
      const floorAt = (u: number, v: number) => top(u, v)
      for (const [dx, dz] of [
        [vx * dt, 0],
        [0, vz * dt],
      ] as P2[]) {
        const h = floorAt(
          x + dx + Math.sign(dx) * 0.5,
          z + dz + Math.sign(dz) * 0.5,
        )
        if (h > y + 0.7) {
          // A ledge within reach gets climbed. A wall doesn't.
          if (h < y + 2.2 && want) {
            vy = max(vy, 5)
            continue
          }
          if (dx) vx *= -0.25
          else vz *= -0.25
          continue
        }
        x += dx
        z += dz
      }
      x = clamp(x, -3300, 1300)
      z = clamp(z, -960, 940)
      const wet = onLake(e, x, z),
        under = floorAt(x, z)
      y += vy * dt
      if (y <= under) {
        if (!on && vy < -15) {
          dazed = 0.9
          w.shout("Oof")
          w.sfx("thud")
        } else if (!on && vy < -3) w.sfx("step")
        y = under
        vy = 0
        if (!on && wet) {
          w.sfx("splash")
          dazed = 1
          w.shout("Splash")
          vy = 15
          fuel = 0.6
          for (let i = 0; i < 30; i++)
            jets.add(
              x,
              0.2,
              z,
              any(-5, 5),
              any(2, 8),
              any(-5, 5),
              FOAM,
              any(0.2, 0.5),
              any(0.4, 1),
            )
        }
        on = true
      } else if (y > under + 0.25) on = false
      for (const c of coins) {
        if (c.got || hypot(c.x - x, c.z - z) > 2.6 || abs(c.y - y - 1.2) > 2.8)
          continue
        c.got = 1
        picked++
        score += 25
        fuel = min(1, fuel + 0.1)
        w.sfx("pennies")
        for (let i = 0; i < 6; i++)
          jets.add(
            c.x,
            c.y,
            c.z,
            any(-3, 3),
            any(1, 4),
            any(-3, 3),
            0xffd04a,
            0.2,
            0.5,
          )
      }
      const p = pads[next]
      if (
        p &&
        go &&
        hypot(p.at[0] - x, p.at[1] - z) < 4.4 &&
        abs(y - p.y) < 2.4 &&
        on
      ) {
        const soft = hypot(p.at[0] - x, p.at[1] - z) < 1.8
        next++
        score += soft ? 300 : 200
        t += 15 - rough(5)
        saw(true)
        w.sfx("found")
        w.shout(soft ? "Dead center" : "Delivered")
        p.mark.show(false)
        p.beam.show(false)
        if (next >= pads.length) {
          const bonus = round(max(0, t) * 15)
          ended = {
            score: score + bonus,
            text:
              w.mode === "dome"
                ? "Top of the Capitol, by the scenic route."
                : "Ten rooftops, no ladders.",
            rows: [
              ["Time left", clock(t)],
              ["Coins", `${picked} of ${coins.length}`],
            ],
          }
          w.sfx("roar")
        }
      }
      if (!free && t <= 0 && !ended) {
        ended = {
          score,
          text: `${next} of ${pads.length} roofs before the clock ran out.`,
          rows: [["Coins", `${picked} of ${coins.length}`]],
        }
        w.sfx("horn")
      }
      pads.forEach((q, i) => {
        q.mark.show(i === next)
        q.beam.show(i === next)
        if (i === next)
          q.beam.at(q.at[0], q.y + 3.4 + sin(now * 3) * 0.4, q.at[1], now * 1.4)
      })
      const speed = hypot(vx, vz),
        tilt = on ? 0 : clamp(speed / 24) * 0.75 * (push < 0 ? -1 : 1)
      beat += speed * dt * 1.7
      rest = ease(rest, on ? 0 : 1, 8, dt)
      const bank = on ? 0 : turn * 0.3
      me.pose({
        x,
        y,
        z,
        yaw,
        pitch: tilt + (dazed ? 0.9 : 0),
        roll: bank,
        floor: under,
        ...stance(
          {
            beat,
            pace: on ? min(1.2, speed / 5) : 0,
            air: rest * 0.45,
            wave: ended && now % 2 > 1 ? 1 : 0,
          } as Parameters<typeof stance>[0],
          now,
        ),
      })
      pack.at(x, y, z, yaw, tilt + (dazed ? 0.9 : 0), bank)
      if (burn > 0.15 || dash)
        for (const q of [-0.22, 0.22]) {
          const [bx, bz] = aside(yaw, q)
          for (let i = 0; i < 2; i++)
            jets.add(
              x + bx - fx * 0.45,
              y + 0.6,
              z + bz - fz * 0.45,
              vx * 0.5 - fx * (dash ? 9 : 1) + any(-0.6, 0.6),
              -7 * burn + any(-1.5, 0.5),
              vz * 0.5 - fz * (dash ? 9 : 1) + any(-0.6, 0.6),
              [0xfff4c8, 0xffb04a, 0xff6a3c, 0xb8a8c8][floor(any(0, 3.99))],
              any(0.14, 0.32),
              any(0.16, 0.5),
              0,
            )
        }
      jets.draw(dt, (put) => {
        for (const c of coins) {
          if (c.got || abs(c.x - x) > 130 || abs(c.z - z) > 130) continue
          const s = 0.44 + 0.1 * sin(now * 5 + c.x)
          put(c.x, c.y, c.z, s, 0xffd04a, 1)
          put(c.x, c.y, c.z + 0.12, s * 0.6, 0xfff4c8, 1)
        }
        // Where they'd come down if the jets cut out now.
        if (!on) {
          const h = under + 0.1
          for (let i = 0; i < 10; i++) {
            const a = i * 0.628
            put(
              x + cos(a) * 0.9,
              h,
              z + sin(a) * 0.9,
              0.2,
              y - under > 24 ? 0xff5a5a : 0xffffff,
              0.9,
            )
          }
        }
      })
      const back = 6.2 + (on ? 0 : 1.6),
        look = turn * -0.12
      const [ey, lk] = eye(
        dt,
        [
          x - sin(yaw + look) * back,
          max(
            top(x - fx * back, z - fz * back) + 0.8,
            y + 3 + (on ? 0 : clamp(-vy * 0.12, -1, 3)),
          ),
          z - cos(yaw + look) * back,
        ],
        [x + fx * 5, y + 1.4 + clamp(vy * 0.08, -2.4, 1), z + fz * 5],
      )
      return {
        eye: ey,
        look: lk,
        fov: 54 + (dash ? 9 : 0),
        room: false,
        roll: -bank * 0.25,
      }
    },
    shown() {
      const p = pads[next],
        d = p ? hypot(p.at[0] - x, p.at[1] - z) : 0
      return {
        big: free
          ? `${round((y - max(0, e.height(x, z))) * 3.28)} ft`
          : clock(t),
        rows: [
          free ? "" : `${score.toLocaleString("en-US")} points`,
          free ? mph(hypot(vx, vz)) : `${next} of ${pads.length} roofs`,
        ].filter(Boolean),
        bar: fuel,
        bad: fuel < 0.25,
        goal: p
          ? `${p.name[0].toUpperCase()}${p.name.slice(1)}, ${round(d)} m`
          : undefined,
        to: p?.at ?? null,
      }
    },
    drop() {
      kit.drop()
      me.drop()
      jets.drop()
    },
  }
}
void tan
