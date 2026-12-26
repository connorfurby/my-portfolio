// Runs in the page before anything else. Keeps note of everybody and everything
// the game puts in the city, and takes pictures from wherever it is told to.
;(() => {
  const st = (window.studio = {
    figs: [],
    props: [],
    cams: null,
    left: 0,
    out: [],
    small: true,
    crowd: false,
    hide: [],
  })
  let real
  const note = (list, thing, move, extra) => {
    const rec = { on: true, ...extra, thing }
    list.push(rec)
    const was = thing[move],
      show = thing.show,
      drop = thing.drop
    rec.was = was
    rec.put = show
    thing[move] = (...a) => {
      rec.p =
        move === "pose"
          ? { ...a[0] }
          : { x: a[0], y: a[1], z: a[2], yaw: a[3] || 0 }
      was(...a)
    }
    thing.show = (v) => {
      rec.on = v
      show(v)
    }
    thing.drop = () => {
      rec.gone = true
      drop()
    }
    return thing
  }
  const hook = (c) => {
    const figure = c.figure,
      make = c.make,
      draw = c.draw,
      resize = c.resize,
      empty = c.empty,
      swarm = c.swarm
    c.swarm = (n) => {
      const w = swarm(n),
        draw = w.draw
      w.draw = (k) => draw(st.dots === false ? 0 : k)
      return w
    }
    // The set for a picture: people, things and bits of light, all measured
    // from one spot, across, up and ahead.
    let own = []
    const build = (job, h, g) => {
      const r = [-g[1], g[0]],
        turn = Math.atan2(g[0], g[1]),
        k = window.kit,
        base = h.y,
        put = (a, b, up = 0) => {
          const x = h.x + r[0] * a + g[0] * b,
            z = h.z + r[1] * a + g[1] * b,
            y = job.flat ? base : (c.foot(x, z) ?? base)
          return [x, y + up, z]
        },
        look = (l) =>
          Array.isArray(l) ? l : k.wardrobe.dressed(k.wardrobe.whole(l || {}))
      let lit = 0
      const dots = swarm(900)
      own.push(dots)
      const S = {
        k,
        put,
        turn,
        h,
        // `face` is in degrees: 0 looks ahead, 180 back at where they came from.
        who(l, a, b, o = {}) {
          const f = figure(look(l)),
            [x, y, z] = put(a, b, o.up || 0)
          own.push(f)
          f.pose({
            x,
            y,
            z,
            yaw: turn + ((o.face || 0) * Math.PI) / 180,
            pitch: o.pitch || 0,
            roll: o.roll || 0,
            size: o.size || 0.9,
            swing: o.swing || [0, 0, 0.1, -0.1, 0, 0],
            side: o.side || [0, 0, -0.08, 0.08, 0, 0],
            flex: o.flex,
            floor: put(a, b)[1],
          })
          return f
        },
        thing(bits, a, b, o = {}) {
          const p = make(bits, "bright"),
            [x, y, z] = put(a, b, o.up || 0)
          own.push(p)
          p.at(
            x,
            y,
            z,
            turn + ((o.face || 0) * Math.PI) / 180,
            o.pitch || 0,
            o.roll || 0,
            o.size || 1,
          )
          return p
        },
        // Somebody with a blaster up, facing a way, and maybe a shot leaving it.
        gun(l, arm, a, b, o = {}) {
          const size = o.size || 0.9,
            q = ((o.face || 0) * Math.PI) / 180,
            tip = o.tip || 0
          S.who(l, a, b, {
            swing: [0, tip * 0.4, 1.45 + tip, 1.5 + tip, 0.35, -0.35],
            side: [0, 0, 0.06, -0.42, -0.06, 0.06],
            flex: 0.15,
            ...o,
          })
          const fx = Math.sin(q),
            fz = Math.cos(q),
            u = a - fx * 0.78 * size + fz * 0.3 * size,
            w = b + fz * 0.78 * size + fx * 0.3 * size,
            bits = k.arms.armOf(arm).bits,
            under = put(u, w)[1] - put(a, b)[1]
          const here = {
            up: (o.up || 0) + (1.5 + tip * 0.6) * size - under,
            face: o.face || 0,
            pitch: -tip,
            size: o.big || 1.25,
          }
          S.thing(bits, u, w, here)
          if (o.fire) {
            const ink = o.ink || k.arms.armOf(arm).ink
            for (let i = 0; i < 26; i++) {
              const d = 1.1 + i * (o.gap || 0.3)
              S.dot(
                u - fx * d,
                here.up + under + 0.1 + d * Math.tan(tip) + put(a, b)[1] - base,
                w + fz * d,
                i < 2 ? 0.34 : 0.13,
                i < 2 ? 0xffffff : ink,
              )
            }
          }
        },
        // Up is from the spot itself, not from the ground there.
        dot(a, up, b, size, ink, glow = 1) {
          const [x, , z] = put(a, b)
          dots.set(lit++, x, base + up, z, size, ink, glow)
          dots.draw(lit)
        },
        burst(a, up, b, n, wide, size, inks, glow = 1) {
          for (let i = 0; i < n; i++) {
            const v = (i * 2.399) % 6.283,
              t = Math.acos(1 - (2 * (i + 0.5)) / n),
              q = wide * (0.45 + 0.55 * ((i * 0.618) % 1))
            S.dot(
              a + Math.sin(t) * Math.cos(v) * q,
              up + Math.cos(t) * q,
              b + Math.sin(t) * Math.sin(v) * q,
              size * (0.6 + ((i * 0.37) % 1) * 0.8),
              inks[i % inks.length],
              glow,
            )
          }
        },
        // Whoever the game drew, held another way.
        pose(o) {
          const f = st.figs.find((v) => v.p === h)
          if (f) f.was({ ...h, ...o })
        },
        hide(test) {
          for (const v of [...st.figs, ...st.props])
            if (v.on && !v.gone && v.p && test(v)) v.put(false)
        },
        // Takes away whoever the game has playing.
        off() {
          S.hide((v) => v.p === h)
        },
        // And small things near them: a ball, a bat.
        clear(size, far) {
          S.hide(
            (v) => v.bits < size && Math.hypot(v.p.x - h.x, v.p.z - h.z) < far,
          )
        },
        alone() {
          S.hide(() => true)
          st.dots = false
        },
      }
      job.scene(S)
    }
    let size = [832, 468]
    c.figure = (limbs) => {
      const reds = JSON.stringify(limbs).split("12918842").length
      return note(st.figs, figure(limbs), "pose", { reds, n: st.figs.length })
    }
    c.make = (bits, ...r) => {
      const made = note(st.props, make(bits, ...r), "at", {
        bits: bits.length,
        n: st.props.length,
        raw: bits,
      })
      // Money lying about is nobody's idea of a portrait.
      if (JSON.stringify(bits) === JSON.stringify(window.kit.loose.curd)) {
        made.show(false)
        made.show = () => {}
      }
      return made
    }
    c.resize = (w, h) => {
      size = [w, h]
      resize(...(st.small ? [w / 3, h / 3] : size))
    }
    c.empty = (b, m) =>
      empty(st.crowd ? b : [-1e5, 1e5, -1e5, 1e5], (st.mown = m))
    st.play = (small) => {
      st.small = small
      c.resize(...size)
    }
    const shift = (p, v, r, g) =>
      v
        ? [
            p[0] + r[0] * v[0] + g[0] * v[2],
            p[1] + v[1],
            p[2] + r[1] * v[0] + g[1] * v[2],
          ]
        : p
    c.draw = (s) => {
      if (!st.crowd) empty([-1e5, 1e5, -1e5, 1e5], st.mown)
      if (st.quiet) c.traffic(false)
      if (!st.cams || st.left <= 0 || !s.free) return draw(s)
      st.left--
      while (c.sharpen());
      resize(...size)
      const { eye, look } = s.free,
        l = Math.hypot(look[0] - eye[0], look[2] - eye[2]) || 1,
        f = [(look[0] - eye[0]) / l, (look[2] - eye[2]) / l],
        live = [...st.figs, ...st.props].filter((v) => v.on && !v.gone && v.p),
        shots = []
      for (const cam of st.cams) {
        // Whoever is nearest the middle of the game's own picture, unless told.
        let h = { x: eye[0], y: eye[1], z: eye[2] },
          best = 1e9
        const pool =
          cam.prop !== undefined
            ? st.props.filter((v) => v.n === cam.prop || cam.prop === "big")
            : cam.fig !== undefined
              ? st.figs.filter((v) => v.n === cam.fig)
              : st.figs
        for (const v of pool) {
          if (!v.on || v.gone || !v.p || v.p.y < -80) continue
          if (cam.prop === "big" && v.bits < 14) continue
          const u = v.p.x - eye[0],
            w = v.p.z - eye[2],
            far = u * f[0] + w * f[1],
            off = Math.abs(u * f[1] - w * f[0]),
            score = off * 3 + Math.abs(far) - (v.reds || 0) * 0.5
          if (far > -2 && score < best) {
            best = score
            h = v.p
          }
        }
        if (st.job?.base) {
          const b =
            typeof st.job.base === "function"
              ? st.job.base(window.kit)
              : st.job.base
          h = {
            x: b[0],
            z: b[1],
            y: b[3] ?? c.foot(b[0], b[1]) ?? 0,
            yaw: (b[2] * Math.PI) / 180,
          }
          cam.own = true
        }
        // Across, up and ahead of them: ahead as the game looks at it, or as
        // they are facing.
        let g = f
        if (cam.own) g = [Math.sin(h.yaw || 0), Math.cos(h.yaw || 0)]
        const r = [-g[1], g[0]],
          L = cam.lift ?? 1,
          at = (v) => [
            h.x + r[0] * v[0] + g[0] * v[2],
            h.y * L + v[1],
            h.z + r[1] * v[0] + g[1] * v[2],
          ]
        if (st.job?.scene && !st.built) {
          st.built = true
          build(st.job, h, g)
        }
        const free = cam.game
          ? {
              ...s.free,
              eye: shift(eye, cam.eyeBy, r, g),
              look: shift(look, cam.lookBy, r, g),
              ...cam.game,
            }
          : {
              ...s.free,
              eye: cam.eye ? cam.eye : at(cam.from),
              look: cam.look ? cam.look : at(cam.to),
              fov: cam.fov || 40,
              roll: cam.roll || 0,
              on: cam.eye ? undefined : at([0, 1.2, 0]),
              set: true,
            }
        // Out of the hillside.
        if (st.job?.base && !st.job.flat) {
          const under = (c.foot(free.eye[0], free.eye[2]) ?? -99) + 0.5
          free.eye[1] = Math.max(free.eye[1], under)
        }
        for (let i = 0; i < 2; i++) draw({ ...s, free })
        shots.push(
          document
            .querySelector("canvas.flyover")
            .toDataURL("image/webp", 0.97),
        )
        st.last = {
          hero: h,
          eye: free.eye,
          look: free.look,
          game: { eye, look },
        }
      }
      st.out.push(...shots)
      if (st.left <= 0) {
        for (const v of own) v.drop()
        own = []
        st.built = false
      }
      resize(...(st.small ? [size[0] / 3, size[1] / 3] : size))
      draw(s)
    }
    st.list = () =>
      [...st.figs, ...st.props]
        .filter((v) => v.on && !v.gone && v.p && v.p.y > -80)
        .map((v) => [
          v.bits ? "prop" : "fig",
          v.n,
          v.bits || v.reds,
          ...[v.p.x, v.p.y, v.p.z, v.p.yaw].map((q) => +(+q).toFixed(2)),
        ])
    return c
  }
  Object.defineProperty(window, "city", {
    get: () => real,
    set: (c) => (real = hook(c)),
  })
})()
