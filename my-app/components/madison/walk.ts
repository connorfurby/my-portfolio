// Where somebody can stand. scripts/walk worked it out from the city itself:
// half-metre columns, each with the floors that can be reached on foot. Tiles
// are thirty-two columns on a side, one for each storey that has any floor.
const CELL = 0.5,
  T = 32,
  EACH = T * T + (T * T) / 8,
  // How high one step is.
  STEP = 0.62
export type Ground = {
  // The floor underfoot at a point, for somebody whose feet are at y. Null when
  // there is nowhere to stand.
  floor(x: number, z: number, y: number): number | null
  // The first floor up from the ground.
  low(x: number, z: number): number | null
  // How high a camera could be there, from a point at height y. Null when there
  // is a wall in the way.
  over(x: number, z: number, y: number): number | null
}
let loading: Promise<Ground> | null = null
export const loadGround = (root = "/map/") =>
  (loading ??= load(root).catch((e) => {
    loading = null
    throw e
  }))
async function load(root: string): Promise<Ground> {
  const from = await fetch(root + "walk.bin.gz")
  if (!from.ok) throw Error("No walk map")
  const raw = new Uint8Array(await from.arrayBuffer()),
    // Some servers unpack it on the way.
    data =
      raw[0] === 0x1f && raw[1] === 0x8b
        ? await new Response(
            new Blob([raw])
              .stream()
              .pipeThrough(new DecompressionStream("gzip")),
          ).arrayBuffer()
        : raw.buffer,
    [x0, z0, wide, n] = Array.from(new Int32Array(data, 0, 4)),
    ids = new Int32Array(data, 16, n * 2),
    shorts = new Int16Array(data, 16, n * 4),
    cells = new Uint8Array(data, 16 + n * 8),
    tiles = new Map<number, number[]>()
  for (let i = 0; i < n; i++) {
    let was = 0
    for (let k = i * EACH; k < i * EACH + T * T; k++)
      was = cells[k] = (cells[k] + was) & 255
    const id = ids[i * 2],
      list = tiles.get(id)
    if (list) list.push(i)
    else tiles.set(id, [i])
  }
  // Every value stored for one column.
  function column(
    x: number,
    z: number,
    tell: (v: number, h: number, snug: boolean) => void,
  ) {
    const i = Math.floor((x - x0) / CELL),
      j = Math.floor((z - z0) / CELL)
    if (i < 0 || j < 0) return
    const list = tiles.get(Math.floor(j / T) * wide + Math.floor(i / T))
    if (!list) return
    const at = (j % T) * T + (i % T)
    for (let k = 0; k < list.length; k++) {
      const from = list[k] * EACH,
        v = cells[from + at]
      tell(
        v,
        (shorts[list[k] * 4 + 2] + v - 2) / 10,
        !!((cells[from + T * T + (at >> 3)] >> (at & 7)) & 1),
      )
    }
  }
  return {
    floor(x, z, y) {
      let best: number | null = null
      column(x, z, (v, h) => {
        if (v > 1 && h <= y + STEP && (best === null || h > best)) best = h
      })
      return best
    },
    low(x, z) {
      let best: number | null = null
      column(x, z, (v, h) => {
        if (v > 1 && (best === null || h < best)) best = h
      })
      return best
    },
    over(x, z, y) {
      let first = -1,
        most: number | null = null
      column(x, z, (v, h, snug) => {
        if (first < 0) first = v
        // Nothing hangs within head height of a floor.
        if (v > 1 && y > h + 0.2 && y < h + 6) most = snug ? h + 1.95 : 1e9
      })
      return most ?? (first === 1 || first < 0 ? 1e9 : null)
    },
  }
}
