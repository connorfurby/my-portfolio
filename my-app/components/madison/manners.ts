// Good manners: nobody walks through anybody else. Everyone near the camera
// keeps their own space, leans to the right of whoever is coming the other way,
// steps round people who are standing still, and stays out of walls and from
// under cars. It works on where each person was about to be drawn, so it holds
// for every crowd in town, whoever put it there.
import { clear, solid } from "./solid"
const { hypot, min, max, floor, exp, abs, sqrt } = Math

// How much room a person takes up, and how far ahead they look.
export const ROOM = 1.25
const LOOK = 3.4,
  CELL = 3.4,
  SLOTS = 4096,
  slot = (i: number, j: number) => ((i * 73856093) ^ (j * 19349663)) & 4095

// Spreads out people who never move. Each is x, y, z and whether they have to
// stay put. Moves x and z in place.
export function spread(at: Float32Array, fixed: Uint8Array, rounds = 14) {
  const n = fixed.length,
    head = new Int32Array(SLOTS),
    next = new Int32Array(n)
  for (let r = 0; r < rounds; r++) {
    head.fill(-1)
    for (let i = 0; i < n; i++) {
      const k = slot(floor(at[i * 3] / CELL), floor(at[i * 3 + 2] / CELL))
      next[i] = head[k]
      head[k] = i
    }
    let moved = 0
    for (let i = 0; i < n; i++) {
      if (fixed[i]) continue
      const ci = floor(at[i * 3] / CELL),
        cj = floor(at[i * 3 + 2] / CELL)
      let px = 0,
        pz = 0
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (let j = head[slot(ci + a, cj + b)]; j >= 0; j = next[j]) {
            if (j === i || abs(at[j * 3 + 1] - at[i * 3 + 1]) > 1.6) continue
            let dx = at[i * 3] - at[j * 3],
              dz = at[i * 3 + 2] - at[j * 3 + 2],
              d = hypot(dx, dz)
            if (d >= ROOM) continue
            if (d < 0.01) {
              dx = ((i * 0.618) % 1) - 0.5
              dz = ((i * 0.377) % 1) - 0.5
              d = hypot(dx, dz) || 1
            }
            const k = ((ROOM - min(d, ROOM)) / d) * (fixed[j] ? 1.02 : 0.54)
            px += dx * k
            pz += dz * k
          }
      if (!px && !pz) continue
      const l = hypot(px, pz),
        k = min(1, 0.7 / l),
        x = at[i * 3] + px * k,
        z = at[i * 3 + 2] + pz * k
      // Not out through a wall, though.
      if (solid.at(x, z) && !solid.at(at[i * 3], at[i * 3 + 2])) continue
      at[i * 3] = x
      at[i * 3 + 2] = z
      moved = max(moved, l)
    }
    if (moved < 0.03) break
  }
}

export type Cart = {
  x: number
  y: number
  z: number
  yaw: number
  long: number
  wide: number
}
export function manners(most: number) {
  const push = new Float32Array(most * 2),
    // Everyone being looked at this frame.
    who = new Int32Array(1400),
    X = new Float32Array(1400),
    Y = new Float32Array(1400),
    Z = new Float32Array(1400),
    // Which way they are headed, and nothing if they are standing.
    U = new Float32Array(1400),
    V = new Float32Array(1400),
    R = new Float32Array(1400),
    // On the ground, where the walls and planters are.
    G = new Uint8Array(1400),
    head = new Int32Array(SLOTS),
    next = new Int32Array(1400)
  let n = 0
  return {
    push,
    clear: () => push.fill(0),
    begin: () => void (n = 0),
    // Somebody, by number, or below nought for a fixture nobody moves.
    add(
      i: number,
      x: number,
      y: number,
      z: number,
      dx: number,
      dz: number,
      walking: boolean,
      room = 1,
      ground = false,
    ) {
      if (n === 1400) return
      const l = walking ? hypot(dx, dz) || 1 : 1
      who[n] = i
      X[n] = x + (i < 0 ? 0 : push[i * 2])
      Y[n] = y
      Z[n] = z + (i < 0 ? 0 : push[i * 2 + 1])
      U[n] = walking ? dx / l : 0
      V[n] = walking ? dz / l : 0
      R[n] = room
      G[n] = ground ? 1 : 0
      n++
    },
    // Settles everybody, then hands back how far each has to move.
    settle(dt: number, carts: Cart[], jumped: boolean) {
      const rounds = jumped ? 24 : 3,
        ease = exp(-dt * 0.8),
        stride = jumped ? 0.8 : max(0.004, dt * 1.7)
      for (let r = 0; r < rounds; r++) {
        head.fill(-1)
        for (let i = 0; i < n; i++) {
          const k = slot(floor(X[i] / CELL), floor(Z[i] / CELL))
          next[i] = head[k]
          head[k] = i
        }
        for (let i = 0; i < n; i++) {
          if (who[i] < 0) continue
          const ci = floor(X[i] / CELL),
            cj = floor(Z[i] / CELL),
            going = U[i] || V[i]
          let px = 0,
            pz = 0,
            busy = false,
            tight = false
          for (let a = -1; a < 2; a++)
            for (let b = -1; b < 2; b++)
              for (let j = head[slot(ci + a, cj + b)]; j >= 0; j = next[j]) {
                if (j === i || abs(Y[j] - Y[i]) > 1.6) continue
                const dx = X[i] - X[j],
                  dz = Z[i] - Z[j],
                  q = dx * dx + dz * dz
                if (q > LOOK * LOOK) continue
                const d = sqrt(q) || 0.001,
                  room = (ROOM * (R[i] + R[j])) / 2,
                  still = !(U[j] || V[j])
                // Which side they are on. Dead ahead, everyone keeps right.
                const side = going ? -dx * -V[i] + -dz * U[i] : 0,
                  ahead = going ? -dx * U[i] - dz * V[i] : 0
                if (d < room) {
                  busy = true
                  if (d < room * 0.8) tight = true
                  const k = (room - d) * (who[j] < 0 ? 1 : 0.55)
                  let nx = dx / d,
                    nz = dz / d
                  if (going && ahead > 0 && d > room * 0.55) {
                    // Round rather than back.
                    const s = side > -0.12 ? 1 : -1
                    nx = nx * 0.45 + V[i] * s * 0.9
                    nz = nz * 0.45 - U[i] * s * 0.9
                  } else if (d < 0.02) {
                    nx = ((i * 0.618) % 1) - 0.5
                    nz = ((i * 0.377) % 1) - 0.5
                  }
                  px += nx * k
                  pz += nz * k
                } else if (
                  !jumped &&
                  going &&
                  ahead > 0.3 &&
                  abs(side) < room &&
                  (still || U[i] * U[j] + V[i] * V[j] < 0.2)
                ) {
                  // Coming up on somebody: start leaning now.
                  busy = true
                  const s = side > -0.12 ? 1 : -1,
                    k = (room - abs(side)) * 0.12
                  px += V[i] * s * k
                  pz -= U[i] * s * k
                }
              }
          for (const c of carts) {
            if (abs(c.y - Y[i]) > 3) continue
            const dx = X[i] - c.x,
              dz = Z[i] - c.z,
              fx = Math.sin(c.yaw),
              fz = Math.cos(c.yaw),
              on = dx * fx + dz * fz,
              off = dx * fz - dz * fx,
              l = c.long + 0.5,
              w = c.wide + 0.5
            if (abs(on) > l || abs(off) > w) continue
            busy = tight = true
            const s = off > 0 ? 1 : -1
            // Whichever way out is shorter.
            if (l - abs(on) < w - abs(off)) {
              const k = (l - abs(on)) * (on > 0 ? 1 : -1)
              px += fx * k * 3
              pz += fz * k * 3
            } else {
              px += fz * s * (w - abs(off)) * 3
              pz -= fx * s * (w - abs(off)) * 3
            }
          }
          // In a wall, a planter or a trunk: out by the nearest way.
          if (going && G[i] && solid.at(X[i], Z[i])) {
            const [u, v] = clear(X[i], Z[i])
            if (u || v) {
              busy = tight = true
              px = u
              pz = v
            }
          }
          const id = who[i] * 2
          if (px || pz) {
            const l = hypot(px, pz),
              k = min(1, (stride * (tight ? 3 : 1)) / l),
              stuck = solid.at(X[i], Z[i])
            // Along a wall if not away from it.
            for (const [u, v] of [
              [px, pz],
              [px, 0],
              [0, pz],
            ]) {
              const x = X[i] + u * k,
                z = Z[i] + v * k
              if (solid.at(x, z) && !stuck) continue
              push[id] += x - X[i]
              push[id + 1] += z - Z[i]
              X[i] = x
              Z[i] = z
              break
            }
          }
          if (!busy && going && !r) {
            X[i] -= push[id] * (1 - ease)
            Z[i] -= push[id + 1] * (1 - ease)
            push[id] *= ease
            push[id + 1] *= ease
          }
          const far = hypot(push[id], push[id + 1])
          if (far > 3.2) {
            const k = 3.2 / far
            X[i] -= push[id] * (1 - k)
            Z[i] -= push[id + 1] * (1 - k)
            push[id] *= k
            push[id + 1] *= k
          }
        }
      }
    },
  }
}
