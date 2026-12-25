import { angling } from "./angling"
import { frame, type Field, type Sport } from "./play"
import { earn } from "./purse"
import { mine } from "./wardrobe"

// Fishing from wherever somebody is standing: the same rod, the same fish and
// the same argument about line as on the pier, in the city's own controls.
export function cast(w: Field): Sport {
  const f = frame(48),
    k = w.hands,
    from = w.from ?? { x: -1560, y: 0.66, z: -372, yaw: Math.PI, boat: false }
  let hits = 0,
    baits_ = 0,
    said = "",
    until = 0,
    clock = 0
  const craft = angling({
    engine: w.engine,
    tops: null,
    look: mine(),
    mode: "here-free",
    here: from,
    paid: (n, what) => earn("fishing", Math.min(120, n), what),
    sfx: (s) => w.sound(s),
    shout: (text) => w.shout(text),
    say(text) {
      said = text
      until = clock + 4
    },
  })
  return {
    frame(dt, now) {
      clock += dt
      hits = k.hits
      baits_ = k.hits2
      const v = craft.frame(dt, now, {
          x: k.x,
          y: k.y,
          down: (q) => q === " " && k.main,
          hit: (q) => (q === " " ? hits > 0 : q === "e" && baits_ > 0),
        }),
        s = craft.shown()
      f.eye = v.eye
      f.look = v.look
      f.fov = v.fov
      f.big = s.big
      f.small = clock < until ? said : (s.goal ?? s.rows?.find(Boolean) ?? "")
      f.bar = s.bar ?? -1
      f.lo = s.good?.[0] ?? 0
      f.hi = s.good?.[1] ?? 1
      f.main =
        s.goal === "Now!"
          ? "Strike"
          : s.bar !== undefined && s.good && s.good[0] < 0.5
            ? "Reel"
            : s.goal?.startsWith("Hold")
              ? "Cast"
              : "Twitch"
      f.second = /^(Cast|Twitch)$/.test(f.main) ? "Change bait" : ""
      return f
    },
    drop: () => craft.drop(),
  }
}
