"use client"
import { useRef, useState } from "react"
import type { Guest, Prop } from "./engine"
import { count } from "./count"
import { flight } from "./flight"
import * as m from "./models"
import { useStage } from "./stage"
import Stage from "./StageFrame"
import { current, setTheme } from "./themes"
import { nameOf, town } from "./town"
import { loadGround, type Ground } from "./walk"

// Bascom Hill, two teams, two and a half minutes a round. Anybody else on the
// site who joins is in the same fight. When there aren't enough people, the
// regulars fill in.
const { sin, cos, max, min, hypot, atan2, PI, exp, abs, random } = Math
const BOX = { x0: -1606, x1: -1392, z0: -112, z1: -34 },
  bases: [number, number][] = [
    [-1420, -72],
    [-1582, -72],
  ],
  covers: [number, number, number][] = [
    [-1446, -88, 0.2],
    [-1446, -56, -0.2],
    [-1488, -72, 0],
    [-1514, -90, 0.1],
    [-1514, -54, -0.1],
    [-1556, -84, 0],
    [-1556, -60, 0],
  ]
type Player = {
  id: string
  team: 0 | 1
  x: number
  z: number
  y: number
  yaw: number
  // Where they are headed, and what they are up to, for the ones without a
  // person behind them.
  to: [number, number]
  think: number
  load: number
  down: number
  pace: number
  bot: boolean
  heard: number
}
type Ball = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  by: string
  team: 0 | 1
  prop: Prop
  life: number
}
const G = 17
export default function Fight({ leave }: { leave: () => void }) {
  const [ground, land] = useState<Ground | null>(null),
    [team, side] = useState<0 | 1>(0),
    [score, tally] = useState([0, 0]),
    [left, clock] = useState(150),
    [people, crowd] = useState(0),
    [note, tell] = useState(""),
    [mine, own] = useState({ out: 0, hit: 0 }),
    [over, end] = useState<number[] | null>(null),
    toss = useRef(() => {}),
    asked = useRef(false)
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
        forts = covers.map(([x, z, a]) => {
          const p = engine.make(m.fort(x > -1500 ? 0xc5203a : 0x3f72b8))
          p.at(x, ground!.low(x, z) ?? engine.height(x, z), z, PI / 2 + a)
          return p
        }),
        players = new Map<string, Player>(),
        balls: Ball[] = [],
        seen = new Set<string>(),
        // Hits taken since the round began, by who threw them.
        took: Record<string, number> = {}
      let botScore = [0, 0],
        real = [0, 0],
        round = -1,
        ends = Date.now() + 150_000,
        thrown = 0,
        sent: number[][] = [],
        alive = true,
        timer = 0,
        yaw = -PI / 2,
        pitch = 0.08,
        load = 0,
        shake = 0,
        shown = 0
      const height = (x: number, z: number) =>
        ground!.low(x, z) ?? engine.height(x, z)
      const spawn = (p: Player) => {
        const [x, z] = bases[p.team]
        p.x = x + (random() - 0.5) * 12
        p.z = z + (random() - 0.5) * 40
        p.y = height(p.x, p.z)
      }
      const blocked = (x: number, y: number, z: number) =>
        covers.some(([u, w, a]) => {
          const dx = x - u,
            dz = z - w,
            c = cos(PI / 2 + a),
            s = sin(PI / 2 + a)
          return (
            abs(dx * c - dz * s) < 4.9 &&
            abs(dx * s + dz * c) < 0.7 &&
            y < height(u, w) + 1.9
          )
        })
      const player = (id: string, team: 0 | 1, bot: boolean): Player => {
        const p: Player = {
          id,
          team,
          x: 0,
          y: 0,
          z: 0,
          yaw: team ? PI / 2 : -PI / 2,
          to: [0, 0],
          think: 0,
          load: random() * 3,
          down: 0,
          pace: 0,
          bot,
          heard: Date.now(),
        }
        spawn(p)
        p.to = [p.x, p.z]
        players.set(id, p)
        return p
      }
      const me = player(id, 0, false)
      function hurl(
        p: Player,
        a: number,
        up: number,
        power: number,
        own = true,
      ) {
        const ball: Ball = {
          x: p.x + sin(a) * 0.7,
          y: p.y + 2,
          z: p.z + cos(a) * 0.7,
          vx: sin(a) * cos(up) * power,
          vy: sin(up) * power,
          vz: cos(a) * cos(up) * power,
          by: p.id,
          team: p.team,
          prop: engine.make(m.snowball),
          life: 4,
        }
        balls.push(ball)
        if (own && p.id === id) {
          thrown++
          sent.push([thrown, ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz])
          sent = sent.slice(-4)
        }
      }
      toss.current = () => {
        if (load > 0 || me.down > 0) return
        load = 0.55
        flight.sfx("snow")
        hurl(me, yaw, 0.2 - pitch * 0.9, 30)
      }
      async function beat() {
        clearTimeout(timer)
        const others = Array.from(players.values()).filter(
          (p) => !p.bot && p.id !== id,
        )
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
          if (r.ok && alive) {
            const got = await r.json()
            if (got.team !== me.team) {
              me.team = got.team
              yaw = me.team ? PI / 2 : -PI / 2
              side(got.team)
              spawn(me)
            }
            ends = Date.now() + got.left
            if (got.round !== round) {
              if (round >= 0) {
                end([real[0] + botScore[0], real[1] + botScore[1]])
                setTimeout(() => end(null), 7000)
              }
              round = got.round
              botScore = [0, 0]
              Object.keys(took).forEach((k) => delete took[k])
              own({ out: 0, hit: 0 })
            }
            real = got.score
            ;(
              got.others as {
                id: string
                team: 0 | 1
                at: number[]
                throws: number[][]
              }[]
            ).forEach((o) => {
              const p = players.get(o.id) ?? player(o.id, o.team, false)
              p.heard = Date.now()
              p.team = o.team
              p.to = [o.at[0], o.at[2]]
              p.yaw = o.at[3]
              o.throws.forEach(([n, x, y, z, vx, vy, vz]) => {
                const key = o.id + n
                if (seen.has(key)) return
                seen.add(key)
                hurl(p, 0, 0, 0, false)
                Object.assign(balls[balls.length - 1], { x, y, z, vx, vy, vz })
              })
            })
            players.forEach((p) => {
              if (!p.bot && p.id !== id && Date.now() - p.heard > 6000)
                players.delete(p.id)
            })
          }
        } catch {}
        // Five a side, people first.
        for (const t of [0, 1] as const) {
          const list = Array.from(players.values()).filter((p) => p.team === t),
            bots = list.filter((p) => p.bot)
          for (let n = list.length; n < 5; n++)
            player(
              "b0" + t + n + Math.floor(random() * 1e8).toString(16),
              t,
              true,
            )
          for (let n = list.length; n > 5 && bots.length; n--)
            players.delete(bots.pop()!.id)
        }
        crowd(others.length)
        if (alive) timer = window.setTimeout(beat, others.length ? 700 : 2500)
      }
      void beat()
      count("/snowball")
      // It takes snow.
      if (bare) setTheme("winter", false, false)
      const hit = (p: Player, by: string, team: 0 | 1) => {
        p.down = 1.6
        flight.sfx("splash")
        if (p.id === id) {
          took[by] = (took[by] ?? 0) + 1
          shake = 1
          own((s) => ({ ...s, out: s.out + 1 }))
          tell((by.startsWith("b0") ? "A regular" : nameOf(by)) + " got you")
          if (by.startsWith("b0")) botScore[team]++
        } else if (p.bot) {
          botScore[team]++
          if (by === id) {
            own((s) => ({ ...s, hit: s.hit + 1 }))
            tell("Got one")
          }
        } else if (by === id) {
          own((s) => ({ ...s, hit: s.hit + 1 }))
          tell("You got " + nameOf(p.id))
        }
        setTimeout(() => tell(""), 1800)
      }
      return {
        key(k) {
          if (k === " " || k === "e") {
            toss.current()
            return true
          }
        },
        tap: () => toss.current(),
        frame(dt, time) {
          const s = kit.steer(),
            d = kit.drag()
          yaw -= d.x * 0.0052
          pitch = max(-0.55, min(0.5, pitch + d.y * 0.0036))
          load -= dt
          shake *= exp(-dt * 3)
          const step = (p: Player, dx: number, dz: number) => {
            const x = max(BOX.x0, min(BOX.x1, p.x + dx)),
              z = max(BOX.z0, min(BOX.z1, p.z + dz)),
              h = ground!.floor(x, z, p.y + 0.3)
            if (h === null || blocked(x, h, z)) return false
            p.x = x
            p.z = z
            p.y = h
            return true
          }
          const move = (p: Player, a: number, speed: number) => {
            const dx = sin(a) * speed * dt,
              dz = cos(a) * speed * dt
            return step(p, dx, dz) || step(p, dx, 0) || step(p, 0, dz)
          }
          players.forEach((p) => {
            if (p.down > 0) {
              p.down -= dt
              p.pace = 0
              if (p.down <= 0 && (p.bot || p.id === id)) spawn(p)
              return
            }
            if (p.id === id) {
              const push = min(1, hypot(s.x, s.y))
              p.pace = push * 7.6
              if (push > 0.1) move(p, yaw - atan2(s.x, s.y), p.pace)
              p.yaw = yaw
              return
            }
            if (!p.bot) {
              const dx = p.to[0] - p.x,
                dz = p.to[1] - p.z,
                k = 1 - exp(-dt * 3)
              p.pace = min(8, hypot(dx, dz) * 2)
              p.x += dx * k
              p.z += dz * k
              p.y = height(p.x, p.z)
              return
            }
            // A regular: runs between covers, looks for somebody, throws a bit
            // ahead of them, and misses about as often as anyone.
            p.think -= dt
            if (p.think < 0) {
              p.think = 1.5 + random() * 3
              const [u, w, a] = covers[Math.floor(random() * covers.length)],
                back = p.team ? -1 : 1
              p.to = [u + back * (1.6 + abs(a)), w + (random() - 0.5) * 7]
            }
            const dx = p.to[0] - p.x,
              dz = p.to[1] - p.z
            p.pace = 0
            if (hypot(dx, dz) > 1) {
              p.pace = 5.2
              if (!move(p, atan2(dx, dz), 5.2)) p.think = min(p.think, 0.2)
              p.yaw = atan2(dx, dz)
            }
            p.load -= dt
            if (p.load < 0) {
              let foe: Player | null = null,
                near = 52
              players.forEach((q) => {
                const e = hypot(q.x - p.x, q.z - p.z)
                if (q.team !== p.team && q.down <= 0 && e < near) {
                  near = e
                  foe = q
                }
              })
              p.load = 1.4 + random() * 2.2
              if (foe) {
                const f = foe as Player,
                  fly = near / 25,
                  a =
                    atan2(
                      f.x + sin(f.yaw) * f.pace * fly * 0.6 - p.x,
                      f.z + cos(f.yaw) * f.pace * fly * 0.6 - p.z,
                    ) +
                    (random() - 0.5) * 0.2,
                  up =
                    atan2(f.y - p.y, near) + (G * near) / (2 * 26 * 26) + 0.02
                p.yaw = a
                hurl(p, a, up + (random() - 0.5) * 0.06, 26)
              }
            }
          })
          for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i]
            b.life -= dt
            b.vy -= G * dt
            b.x += b.vx * dt
            b.y += b.vy * dt
            b.z += b.vz * dt
            let gone =
              b.life < 0 || b.y < height(b.x, b.z) || blocked(b.x, b.y, b.z)
            if (!gone)
              players.forEach((p) => {
                if (gone || p.team === b.team || p.down > 0) return
                if (
                  hypot(p.x - b.x, p.z - b.z) < 0.85 &&
                  b.y > p.y &&
                  b.y < p.y + 2.7
                ) {
                  gone = true
                  // Each person decides for themselves whether they were hit.
                  if (p.id === id || p.bot || b.by === id) hit(p, b.by, b.team)
                }
              })
            if (gone) {
              b.prop.drop()
              balls.splice(i, 1)
            } else b.prop.at(b.x, b.y, b.z, time * 6)
          }
          const list: Guest[] = []
          players.forEach((p) => {
            const walk = p.pace > 0.5 ? Math.floor(time * 9 + p.z) % 4 : 0
            list.push({
              x: p.x,
              y: p.y - (p.down > 0 ? 1.5 * min(1, (1.6 - p.down) * 3) : 0),
              z: p.z,
              size: 3.1,
              // One side in red, the other in blue.
              kind: (p.team ? 88 : 100) + walk + (p.team ? 0.27 : 0.3),
              dx: sin(p.yaw),
              dz: cos(p.yaw),
            })
          })
          town.only = list
          const a = yaw + PI - 0.12,
            c = me.down > 0 ? 9 : 5.6
          kit.view({
            eye: [
              me.x + sin(a) * c * cos(pitch) + (random() - 0.5) * shake * 0.3,
              max(
                height(me.x + sin(a) * c, me.z + cos(a) * c) + 0.6,
                me.y + 2.7 + sin(pitch + 0.1) * c,
              ),
              me.z + cos(a) * c * cos(pitch),
            ],
            look: [
              me.x + sin(yaw) * 14,
              me.y + 2.5 - pitch * 14,
              me.z + cos(yaw) * 14,
            ],
            fov: 48,
            room: false,
          })
          const now = Math.floor(time * 5)
          if (now !== shown) {
            shown = now
            tally([real[0] + botScore[0], real[1] + botScore[1]])
            clock(max(0, Math.ceil((ends - Date.now()) / 1000)))
          }
        },
        stop() {
          alive = false
          clearTimeout(timer)
          forts.forEach((f) => f.drop())
          balls.forEach((b) => b.prop.drop())
          town.only = null
          if (bare) setTheme(scene.id, scene.live, false)
          navigator.sendBeacon(
            "/api/fight",
            JSON.stringify({ id, at: [0, 0, 0, 0], gone: true }),
          )
        },
      }
    },
    leave,
  )
  return (
    <Stage
      title={state === "ready" ? "Snowball fight" : "Packing snow"}
      line={
        state === "ready"
          ? `You’re on ${team ? "blue" : "red"}. ${people ? people + (people === 1 ? " other person is" : " other people are") + " in this" : "Just you and the regulars for now"}`
          : undefined
      }
      leave={leave}
      pad
    >
      <div className="versus" aria-label={`Red ${score[0]}, blue ${score[1]}`}>
        <b>{score[0]}</b>
        <span>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
        <b>{score[1]}</b>
      </div>
      <i className="sights" aria-hidden />
      {note && <p className="callout small">{note}</p>}
      {over && (
        <div className="finale" role="status">
          <b>
            {over[0]} to {over[1]}
          </b>
          <p>
            {over[0] === over[1]
              ? "A draw. Nobody is happy."
              : (over[0] > over[1] ? "Red" : "Blue") + " takes the hill."}
          </p>
        </div>
      )}
      <p className="roamHint fades">
        <span className="forKeys">
          WASD to run. Drag to aim. Space or a click to throw.
        </span>
        <span className="forThumbs">
          Left thumb runs. Drag to aim, tap to throw.
        </span>
      </p>
      <p className="myScore">
        {mine.hit} hit, {mine.out} taken
      </p>
      <button className="roamJump" onClick={() => toss.current()}>
        Throw
      </button>
    </Stage>
  )
}
