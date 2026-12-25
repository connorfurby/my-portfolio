import { bodyOf } from "./beasts"
import type { Bit, Engine, Figure, Prop } from "./engine"
import { CAROUSEL, inTheWay, track, TRACK } from "./outdoors"
import { groundOf, placeOf, type Room } from "./rooms"
import { wildlife, type Walker, type Wildlife } from "./wildlife"
import { beastOf } from "./wildbook"

// Whatever moves in a place without a roof: its animals, the zoo's train and
// carousel, and a fire that is always going.
const { sin, cos, PI } = Math
const reds = [0xc5203a, 0xffd04a, 0x3a8ac8, 0x4aa05a]
const engineBits: Bit[] = [
  [0, 0.3, 0, 1.3, 0.5, 2.6, 0xc5203a],
  [0, 0.8, 0.5, 0.9, 0.8, 1.5, 0xc5203a],
  [0, 0.8, -0.8, 1.3, 1.5, 0.9, 0x2f6a4a],
  [0, 2.3, -0.8, 1.6, 0.16, 1.2, 0xffd04a],
  [0, 1.6, 0.9, 0.3, 0.7, 0.3, 0x2a2440],
  [0, 1.0, 1.3, 0.4, 0.4, 0.1, 0xfff0b0, 1.2],
  [0, 0.05, 1.45, 1.1, 0.4, 0.3, 0xffd04a],
]
const car = (ink: number): Bit[] => [
  [0, 0.3, 0, 1.4, 0.3, 2.4, ink],
  [0.66, 0.6, 0, 0.08, 0.5, 2.4, ink],
  [-0.66, 0.6, 0, 0.08, 0.5, 2.4, ink],
  [0, 0.6, -0.5, 1.2, 0.3, 0.5, 0x6a4434],
  [0, 0.6, 0.6, 1.2, 0.3, 0.5, 0x6a4434],
  ...[-1.05, 1.05].flatMap((z): Bit[] =>
    [-0.6, 0.6].map((x) => [x, 0.9, z, 0.07, 1.2, 0.07, 0xfff0d8]),
  ),
  [0, 2.1, 0, 1.7, 0.12, 2.6, 0xfff6ec],
]
const riders = [
  "polar-bear",
  "zoo-badger",
  "red-panda",
  "african-lion",
  "sandhill-crane",
  "crested-porcupine",
  "pygmy-goat",
  "american-flamingo",
]
// The one that is running, for the games that are played in it.
let running: OpenAir | null = null
export const airNow = () => running
export type OpenAir = {
  fauna: Wildlife
  on: "" | "train" | "carousel"
  // Where whoever is on something is sitting, and which way they face.
  seat(): [number, number, number, number] | null
  ride(id: string): void
  off(): [number, number] | null
  rode(): number
  // For a game: how fast the train goes, and how far round it has been.
  drive(v: number, from?: number): void
  gone(): number
  frame(
    me: Walker,
    facing: number,
    dt: number,
    time: number,
    quiet: boolean,
  ): void
  drop(): void
}
export function openAir(
  engine: Engine,
  room: Room,
  host: Parameters<typeof wildlife>[2],
) {
  const [X, Y, Z] = placeOf(room),
    ground = groundOf(room),
    fauna = wildlife(engine, ground, host, { ...room.open!, at: [X, Y, Z] }),
    made: { drop(): void }[] = [],
    keep = <T extends { drop(): void }>(v: T) => (made.push(v), v),
    sparks = keep(engine.swarm(40)),
    out = [0, 0, 0] as number[]
  let cars: Prop[] = [],
    round: { body: Figure; k: number }[] = [],
    hub: Prop | null = null,
    on: "" | "train" | "carousel" = "",
    since = 0,
    // How fast the train goes, when a game is driving it.
    pace = 0,
    far = 30
  if (room.id === "point") engine.fell((x, _, z) => inTheWay(x - X, z - Z))
  if (room.id === "zoo") {
    cars = [engineBits, ...[1, 2, 3].map((i) => car(reds[i]))].map((b) =>
      keep(engine.make(b)),
    )
    round = riders.map((id, i) => ({
      k: i,
      body: keep(engine.figure(bodyOf(beastOf(id)!.look))),
    }))
    hub = keep(
      engine.make([
        [0, 0.3, 0, 1.6, 4.4, 1.6, 0xfff0d8],
        ...Array.from({ length: 8 }, (_, i): Bit => {
          const a = (i / 8) * PI * 2
          return [
            sin(a) * 3.1,
            4.5,
            cos(a) * 3.1,
            4.6,
            0.34,
            6.2,
            reds[i % 4],
            0,
            -a,
          ]
        }),
        [0, 4.8, 0, 5, 0.7, 5, 0xfff6ec],
        [0, 5.5, 0, 2.4, 0.7, 2.4, 0xc5203a],
        [0, 6.2, 0, 0.3, 0.9, 0.3, 0xffd04a, 0.6],
        ...Array.from({ length: 16 }, (_, i): Bit => {
          const a = (i / 16) * PI * 2
          return [
            sin(a) * 5.7,
            4.36,
            cos(a) * 5.7,
            0.2,
            0.2,
            0.2,
            0xffe8a0,
            1.2,
          ]
        }),
        ...riders.map((_, i): Bit => {
          const a = ((i + 0.5) / 8) * PI * 2
          return [sin(a) * 4.3, 0.3, cos(a) * 4.3, 0.09, 4.2, 0.09, 0xffd04a]
        }),
      ]),
    )
  }
  const [mx, mz] = CAROUSEL
  let turn = 0
  // Where whoever is on something is sitting, and which way they face.
  const seat = (): [number, number, number, number] | null => {
    if (on === "train") {
      track(far - 6.2, out)
      return [X + out[0], Y + 0.62, Z + out[1], out[2]]
    }
    if (on === "carousel") {
      const a = turn + (0.5 / 8) * PI * 2
      return [
        X + mx + sin(a) * 4.3,
        Y + 1.35 + sin(turn * 5) * 0.28,
        Z + mz + cos(a) * 4.3,
        a + PI / 2,
      ]
    }
    return null
  }
  const it = {
    fauna,
    seat,
    get on() {
      return on
    },
    ride(id: string) {
      on = id === "train" ? "train" : "carousel"
      since = 0
    },
    // Lets them off, by the thing they were on.
    off(): [number, number] | null {
      if (!on) return null
      const to: [number, number] =
        on === "train"
          ? [X + out[0] * 0.92, Z + out[1] * 0.92]
          : [X + mx, Z + mz + 8]
      on = ""
      return to
    },
    rode: () => since,
    frame(
      me: Walker,
      facing: number,
      dt: number,
      time: number,
      quiet: boolean,
    ) {
      since += dt
      // It waits at the station for a bit every time round.
      const at = ((far % TRACK) + TRACK) % TRACK,
        stop = at > 92 && at < 96
      far += dt * (pace || (stop && on !== "train" ? 0.4 : 4.2))
      turn += dt * (on === "carousel" ? 0.55 : 0.32)
      cars.forEach((c, i) => {
        track(far - i * 2.9, out)
        c.at(X + out[0], Y + 0.02, Z + out[1], out[2])
      })
      hub?.at(X + mx, Y, Z + mz, turn)
      round.forEach(({ body, k }) => {
        const a = turn + ((k + 0.5) / 8) * PI * 2,
          y = Y + 0.62 + sin(turn * 5 + k * 1.7) * 0.28,
          b = beastOf(riders[k])!
        body.pose({
          x: X + mx + sin(a) * 4.3,
          y,
          z: Z + mz + cos(a) * 4.3,
          yaw: a + PI / 2,
          size:
            Math.min(1, 0.95 / b.size) *
            (/crane|flamingo/.test(b.id) ? 0.7 : 1),
          floor: Y + 0.3,
          swing: [0, 0, 0.5, 0.5, -0.5, -0.5],
        })
      })
      let i = 0
      for (const [u, v, w] of room.fires ?? [])
        for (let k = 0; k < 30; k++) {
          const t = (time * (0.7 + (k % 5) * 0.12) + k * 0.37) % 1,
            a = k * 2.4,
            r = (1 - t) * 0.42 * ((k % 3) / 3 + 0.4)
          sparks.set(
            i++,
            X + u + sin(a) * r,
            Y + v + t * (k % 7 ? 1.3 : 3.2),
            Z + w + cos(a) * r,
            (k % 7 ? 0.3 : 0.07) * (1 - t * 0.8),
            t < 0.3 ? 0xfff0a0 : t < 0.6 ? 0xffa83c : 0xe8502a,
            1.4,
          )
        }
      sparks.draw(i)
      fauna.step(me, facing, dt, time, quiet || !!on, false)
    },
    drive(v: number, from?: number) {
      pace = v
      if (from !== undefined) far = from
    },
    gone: () => far,
    drop() {
      if (running === it) running = null
      fauna.drop()
      if (room.id === "point") engine.fell()
      made.forEach((m) => m.drop())
    },
  }
  running = it as OpenAir
  return it as OpenAir
}
