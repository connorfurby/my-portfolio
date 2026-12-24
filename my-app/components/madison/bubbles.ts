import type { Engine } from "./engine"

// A few words over somebody's head, for as long as it takes to read them.
type Up = {
  el: HTMLParagraphElement
  at: () => readonly [number, number, number] | null
  from: number
  long: number
  key: string
}
const MOST = 4
export function bubbles(host: HTMLElement) {
  const box = document.createElement("div")
  box.className = "chatter"
  // Read out by nobody: it's background noise, and there is a lot of it.
  box.setAttribute("aria-hidden", "true")
  host.append(box)
  let up: Up[] = [],
    now = 0
  const away = (b: Up) => b.el.remove()
  return {
    // Anything new from the same person takes the place of what they said.
    say(key: string, text: string, at: Up["at"], loud = false) {
      up = up.filter((b) => b.key !== key || (away(b), false))
      while (up.length >= MOST) away(up.shift()!)
      const el = document.createElement("p")
      el.textContent = text
      if (loud) el.dataset.loud = "true"
      el.hidden = true
      box.append(el)
      up.push({
        el,
        at,
        key,
        from: now,
        long: Math.min(6, 1.7 + text.length * 0.055),
      })
    },
    has: (key: string) => up.some((b) => b.key === key),
    busy: () => up.length,
    step(engine: Engine, time: number) {
      now = time
      up = up.filter((b) => {
        const p = time - b.from < b.long ? b.at() : null
        if (!p) return (away(b), false)
        const [x, y, far] = engine.spot(p[0], p[1], p[2], true),
          seen =
            far > 0.6 && far < 42 && x > 0.02 && x < 0.98 && y > 0.06 && y < 0.9
        if (b.el.hidden === seen) b.el.hidden = !seen
        if (seen) {
          // Kept on the screen, whoever it belongs to.
          const w = Math.min(0.46, 118 / innerWidth),
            u = Math.max(w, Math.min(1 - w, x))
          b.el.style.translate = `calc(${(u * 100).toFixed(2)}vw - 50%) calc(${(y * 100).toFixed(2)}lvh - 100%)`
          b.el.style.setProperty(
            "--tail",
            (Math.max(-100, Math.min(100, (x - u) * innerWidth)) | 0) + "px",
          )
        }
        return true
      })
    },
    clear() {
      up.forEach(away)
      up = []
    },
    drop() {
      up = []
      box.remove()
    },
  }
}
export type Bubbles = ReturnType<typeof bubbles>
