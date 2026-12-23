// Small pictures of the ride, taken along the way. They stand in for the city
// while it is being built, so the first scroll always goes somewhere.
import counts from "./stand.json"

type Leg = keyof typeof counts
const TALL = 288
export function standIn(canvas: HTMLCanvasElement, wake: () => void) {
  const c = canvas.getContext("2d")!,
    got = new Map<string, HTMLImageElement | null>()
  let busy = 0,
    drawn = "",
    upright = canvas.clientWidth < canvas.clientHeight
  const spot = (leg: string, p: number) => {
    const [from, to, n] = counts[leg as Leg],
      at = Math.min(1, Math.max(0, (p - from) / (to - from))) * (n - 1)
    return { at, n }
  }
  const name = (leg: string, i: number) =>
    "/map/ride/" + (upright ? "t" : "w") + "-" + leg + "-" + i + ".webp"
  function want(leg: string, i: number, first: boolean) {
    const src = name(leg, i)
    if (i < 0 || i >= counts[leg as Leg][2] || got.has(src)) return
    if (busy > (first ? 7 : 3)) return
    busy++
    got.set(src, null)
    const image = new Image()
    image.fetchPriority = first ? "high" : "low"
    image.src = src
    image
      .decode()
      .then(() => got.set(src, image))
      .catch(() => {})
      .finally(() => {
        busy--
        wake()
      })
  }
  const has = (leg: string, i: number) => got.get(name(leg, i)) || null
  return {
    // Fetches the pictures around a spot, nearest first.
    fetch(leg: string, p: number) {
      const { at } = spot(leg, p),
        i = Math.floor(at)
      ;[0, 1, 2, -1, 3, 4].forEach((d) => want(leg, i + d, d === 0 || d === 1))
      if (leg === "home") for (let k = 0; k < 4; k++) want("work", k, false)
    },
    // Each picture pushes in a little while the next one comes through.
    draw(leg: string, p: number) {
      const W = canvas.clientWidth || 1,
        H = canvas.clientHeight || 1
      upright = W < H
      const { at, n } = spot(leg, p),
        i = Math.min(n - 1, Math.floor(at)),
        t = at - i,
        next = has(leg, i + 1)
      let here = has(leg, i),
        push = t
      // Still on its way: use the closest one that has arrived.
      for (let d = 1; !here && !next && d < 5; d++) {
        here = has(leg, i - d) ?? has(leg, i + 1 + d)
        push = 1
      }
      if (!here && !next) return !!drawn
      const h = upright ? TALL * 2 : TALL,
        w = Math.max(1, Math.round((h * W) / H)),
        key = [leg, i, t.toFixed(3), !!here, !!next, w, h].join()
      if (key === drawn) return true
      drawn = key
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      const put = (image: HTMLImageElement, zoom: number, alpha: number) => {
        const s = Math.max(w / image.width, h / image.height) * zoom
        c.globalAlpha = alpha
        c.drawImage(
          image,
          (w - image.width * s) / 2,
          (h - image.height * s) / 2,
          image.width * s,
          image.height * s,
        )
      }
      if (here) put(here, 1.05 + push * 0.09, 1)
      // A short crossing, so two streets are never on top of each other for long.
      const k = Math.min(1, Math.max(0, (t - 0.25) / 0.5))
      if (next && (k || !here))
        put(next, 1 + t * 0.05, here ? k * k * (3 - 2 * k) : 1)
      return true
    },
    drop() {
      got.clear()
      drawn = ""
      canvas.width = canvas.height = 1
    },
  }
}
