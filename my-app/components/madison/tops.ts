import { unpack } from "./sight"

// How high the city stands, for anything in the air. scripts/tops works it out:
// two-metre squares, in half metres above the ground or the lake.
const CELL = 2,
  X = -3600,
  Z = -1000,
  WIDE = 2650,
  DEEP = 1050
export type Tops = {
  // Metres of building over a point, nought on open ground.
  tall(x: number, z: number): number
}
let loading: Promise<Tops> | null = null
// What the walking map can't say: whether there is building over a spot at some
// height. Porches and overhangs are open underneath, and no place for a camera
// that is following something out in the open.
let known: Tops | null = null
export const loadTops = () =>
  (loading ??= load().catch((e) => {
    loading = null
    throw e
  }))
async function load(): Promise<Tops> {
  const v = new Uint8Array(await unpack("/map/tops.bin.gz"))
  for (let j = 0; j < DEEP; j++)
    for (let k = j * WIDE + 1; k < (j + 1) * WIDE; k++)
      v[k] = (v[k] + v[k - 1]) & 255
  return (known = topsOf(v))
}
export const topsOf = (v: Uint8Array): Tops => ({
  tall(x, z) {
    const i = Math.floor((x - X) / CELL),
      j = Math.floor((z - Z) / CELL)
    return i < 0 || j < 0 || i >= WIDE || j >= DEEP ? 0 : v[j * WIDE + i] / 2
  },
})
// Metres of building over a point, or nought until the map of them has loaded.
export const tallAt = (x: number, z: number) => known?.tall(x, z) ?? 0
export const knowTops = () => loadTops().then((t) => void (known = t))
export const overhang = (x: number, z: number, up: number) => {
  if (!known) {
    void loadTops()
      .then((t) => (known = t))
      .catch(() => {})
    return false
  }
  const tall = known.tall(x, z)
  return tall > 2.6 && tall > up - 0.4
}
