import { edge, saw, twisted } from "./ladder"
import { airNow, openAir } from "./openair"
import { outdoors, STAND } from "./outdoors"
import { aim, bag, clamp, dust, ease, frame, mix, wrap } from "./play"
import type { Field, Sport } from "./play"
import { rares, snap } from "./wildbook"
import type { One } from "./wildlife"

// A photo safari from the stand on Curtis Prairie. One roll of film. Hold to
// bring the camera up and in, let go to take the picture. The animals are the
// ones who really live there, and anybody new goes in the book.
const { sin, cos, hypot, min, max, PI, floor, tan, atan2, acos } = Math
type Shot = { list: One[]; fill: number; middle: number; o: One }
type Ask = { text: string; ok(s: Shot): boolean }
const up = (o: One) => o.state === "fly" || o.at === "a"
const asks: Ask[] = [
  { text: "a bird", ok: (s) => s.o.b.set === "birds" },
  { text: "somebody in the air", ok: (s) => up(s.o) },
  { text: "somebody furry", ok: (s) => s.o.b.set === "mammals" },
  { text: "two in one picture", ok: (s) => s.list.length > 1 },
  { text: "a butterfly or a moth", ok: (s) => s.o.b.set === "wings" },
  { text: "somebody with six legs", ok: (s) => s.o.b.set === "bugs" },
  { text: "a real close-up", ok: (s) => s.fill > 0.55 },
  { text: "somebody uncommon", ok: (s) => s.o.b.rare > 1 },
  { text: "somebody on the move", ok: (s) => up(s.o) || s.o.pace > 0.3 },
  {
    text: "a frog, a turtle or a snake",
    ok: (s) => s.o.b.set === "cold",
  },
  { text: "one dead center", ok: (s) => s.middle > 0.86 },
]
export function safari(w: Field): Sport {
  const { engine: e, hands: k } = w,
    kit = bag(e),
    f = frame(50),
    room = outdoors.prairie.room(),
    [OX, OY, OZ] = room.place!,
    X = OX + STAND[0],
    Y = OY + STAND[1] + 1.6,
    Z = OZ + STAND[2],
    // The place is usually up and running already. If they came straight here,
    // it isn't yet.
    mine = airNow()
      ? null
      : openAir(e, room, { offer() {}, sound() {}, flash() {} }),
    air = mine ?? airNow()!,
    bits = kit.keep(dust(e, 60, 60)),
    // How much of the frame somebody should take up.
    tight = 0.13 - edge(0.035) - (twisted("small") ? 0.03 : 0),
    got = new Map<string, number>()
  air.fauna.crowd(20)
  let film = 12,
    left = twisted("quick") ? 95 : 140,
    yaw = PI,
    pitch = -0.12,
    zoom = 0,
    held = false,
    armed = false,
    score = 0,
    taken = 0,
    streak = 0,
    best = 0,
    bestName = "",
    kept = 0,
    over = 0,
    flash = 0,
    ask = asks[floor(Math.random() * 3)],
    said = "",
    saying = 0
  const fresh = () => {
    // Something that somebody out there can actually answer.
    const about = air.fauna.all(),
      open = asks.filter(
        (a) =>
          a !== ask &&
          about.some(
            (o) => a.ok({ o, list: [o, o], fill: 0.6, middle: 0.9 }) === true,
          ),
      )
    ask = open[floor(Math.random() * open.length)] ?? asks[0]
  }
  const size = (o: One) => max(0.34, o.size * 1.15)
  const look = (lens: number) => {
    const lx = sin(yaw) * cos(pitch),
      ly = sin(pitch),
      lz = cos(yaw) * cos(pitch),
      half = (lens * PI) / 360,
      wide = half * max(0.62, k.aspect)
    const list = air.fauna
      .all()
      .map((o) => {
        const dx = o.x - X,
          dy = o.y + 0.4 * o.size - Y,
          dz = o.z - Z,
          l = hypot(dx, dy, dz)
        return {
          o,
          off: acos(clamp((dx * lx + dy * ly + dz * lz) / l, -1, 1)),
          fill: size(o) / (2 * l * tan(half)),
        }
      })
      .filter((v) => v.off < min(half, wide) * 0.95)
      .sort((a, b) => a.off - b.off)
    return { list, half: min(half, wide), lx, ly, lz }
  }
  const take = (lens: number) => {
    film--
    taken++
    flash = 1
    w.sound("click")
    const { list, half } = look(lens),
      first = list[0]
    if (!first) {
      streak = 0
      saw(false)
      w.shout("Very nice grass", true)
      return
    }
    const { o } = first,
      fill = first.fill,
      middle = 1 - first.off / half,
      // Best at about a third of the frame, and worse either way.
      sized = clamp(1 - Math.abs(Math.log(fill / 0.42)) / 1.9),
      good = clamp(sized * 0.62 + middle * 0.38 + (up(o) ? 0.08 : 0)),
      seen = got.get(o.b.id) ?? 0,
      base = [0, 16, 24, 38, 62, 100][o.b.rare],
      shot: Shot = { o, list: list.map((v) => v.o), fill, middle },
      hit = ask.ok(shot) && good > 0.3
    got.set(o.b.id, seen + 1)
    streak = good > 0.5 ? streak + 1 : 0
    saw(good > 0.5)
    const worth =
      floor(
        (base * (0.25 + good * 1.15) * (o.gold ? 3 : 1)) / (seen ? 2.5 : 1),
      ) + min(20, max(0, streak - 1) * 5)
    score += worth + (hit ? 40 : 0)
    if (worth > best) {
      best = worth
      bestName = o.b.name
    }
    const n = snap(o.b, good > 0.74 ? 3 : good > 0.45 ? 2 : 1, o.gold)
    w.sound(n.fresh || hit ? "found" : "coin")
    w.shout(
      `${hit ? "Just what they asked for" : good > 0.82 ? "Cover shot" : good > 0.6 ? "Lovely" : good > 0.35 ? "That’ll do" : "Bit blurry"} +${worth + (hit ? 40 : 0)}`,
    )
    said = `${n.fresh ? "New: " : ""}${o.b.name}${rares[o.b.rare].name && o.b.rare > 1 ? ", " + rares[o.b.rare].name.toLowerCase() : ""}`
    saying = 3
    if (hit) {
      kept++
      if (w.endless) film += 2
      fresh()
    }
  }
  w.shout("Twelve pictures")
  return {
    frame(dt, time) {
      if (over) over += dt
      else if (!w.endless) left -= dt
      air.frame({ x: X, y: OY, z: Z, pace: 0 }, yaw, dt, time, true)
      if (!over && (film <= 0 || left <= 0) && flash < 0.3) {
        over = 0.01
        w.sound("bells")
        w.done({
          score,
          text:
            kept > 5
              ? "The magazine wants all of them. They’re asking about a calendar."
              : score > 300
                ? "That’s a good roll. The deer came out especially well."
                : score > 120
                  ? "A few keepers, and some very honest pictures of grass."
                  : "The prairie won this one. It’s had practice.",
          rows: [
            ["Pictures", String(taken)],
            ["Kinds", String(got.size)],
            ["Requests", String(kept)],
            ["Best", bestName || "None"],
          ],
        })
      }
      // Up to the eye, and further in for as long as it is held.
      const on = k.main && !over
      if (on && !held) armed = true
      zoom = on ? min(1, zoom + dt / (zoom < 0.2 ? 0.7 : 2)) : zoom
      const lens = mix(50, k.aspect < 1 ? 6 : 5, 1 - (1 - zoom) ** 2.2)
      if (!on && held && armed) {
        armed = false
        if (zoom > 0.12) take(lens)
      }
      held = on
      if (!on) zoom = ease(zoom, 0, 6, dt)
      const slow = mix(1, 0.2, clamp(zoom * 1.4))
      yaw = wrap(yaw - k.x * 1.7 * slow * dt - k.dx * 2.3 * slow)
      pitch = clamp(
        pitch + k.y * 1.1 * slow * dt - k.dy * 1.6 * slow,
        -0.9,
        0.9,
      )
      // Nobody's hands are that good. It leans toward whoever it is nearly on.
      if (on) {
        const o = look(lens).list[0]
        if (o && o.off < 0.16) {
          const at = o.o,
            q = 1 - Math.exp(-dt * 1.5)
          yaw = wrap(yaw + wrap(atan2(at.x - X, at.z - Z) - yaw) * q)
          pitch +=
            (atan2(at.y + 0.4 * at.size - Y, hypot(at.x - X, at.z - Z)) -
              pitch) *
            q
        }
      }
      const sway = 0.0012 + zoom * 0.0016 + edge(0.002),
        sx = sin(time * 1.2) * sway,
        sy = cos(time * 1.9) * sway,
        { list, lx, ly, lz } = look(lens),
        first = list[0]
      flash = max(0, flash - dt * 3)
      saying -= dt
      bits.draw(dt, -1e9, (put) => {
        if (zoom < 0.1) return
        // Four corners round whoever it is on, or round nothing.
        const o = first?.o,
          far = o ? hypot(o.x - X, o.y - Y, o.z - Z) : 12,
          half = (tan((lens * PI) / 360) * far) / 2.4,
          cx = X + lx * far,
          cy = Y + ly * far,
          cz = Z + lz * far,
          ok = first && Math.abs(first.fill - 0.42) < tight + 0.12,
          ink = flash > 0 ? 0xffffff : ok ? 0x7fe0a0 : 0xffd04a,
          s = half * 0.05
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            for (let i = 0; i < 5; i++)
              for (const flip of [0, 1]) {
                const u = a * half * (flip ? 1 : 1 - i * 0.08),
                  v = b * half * (flip ? 1 - i * 0.08 : 1)
                put(
                  cx - cos(yaw) * u - sin(yaw) * sin(pitch) * v,
                  cy + cos(pitch) * v,
                  cz + sin(yaw) * u - cos(yaw) * sin(pitch) * v,
                  s,
                  ink,
                  1,
                )
              }
      })
      aim(
        f,
        X,
        Y,
        Z,
        X + (lx + cos(yaw) * sx) * 20,
        Y + (ly + sy) * 20,
        Z + (lz - sin(yaw) * sx) * 20,
      )
      f.fov = lens
      f.away = true
      f.big = String(score)
      // Which way the nearest one is, when there is nobody in view.
      let where = ""
      if (!first && !on) {
        const near = air.fauna
          .all()
          .slice()
          .sort((a, b) => hypot(a.x - X, a.z - Z) - hypot(b.x - X, b.z - Z))[0]
        if (near) {
          const off = wrap(atan2(near.x - X, near.z - Z) - yaw)
          where =
            off > 0 ? ". Something to the left" : ". Something to the right"
        }
      }
      f.small = over
        ? film > 0
          ? "Out of light"
          : "Out of film"
        : saying > 0
          ? said
          : `${film} left · wanted: ${ask.text}${where}`
      f.bar = on && first ? clamp(first.fill / 0.84) : -1
      f.lo = clamp(0.5 - tight)
      f.hi = clamp(0.5 + tight)
      f.main = over ? "" : "Camera"
      f.score = score
      return f
    },
    drop() {
      air.fauna.crowd(14)
      mine?.drop()
      kit.drop()
    },
  }
}
