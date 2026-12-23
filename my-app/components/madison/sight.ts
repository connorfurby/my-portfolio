// Which pieces of the city can be seen from where. The rides follow fixed paths,
// so scripts/sight worked it out once, by drawing every cell in its own colour
// from all along both rides, looking left, right, up and down. Houses hide most
// of the town behind them, so only a tenth or so is ever drawn.
import { STRIDE } from "./cells"

type Table = {
  corners: number
  keys: Int32Array
  legs: Record<string, { first: number; count: number }>
  // One row of bits for each stretch of a ride.
  rows: Uint8Array
  wide: number
}
export async function unpack(url: string): Promise<ArrayBuffer> {
  const from = await fetch(url)
  if (!from.ok) throw Error("Missing " + url)
  // Some servers unpack it on the way, so look before unpacking it again.
  const raw = new Uint8Array(await from.arrayBuffer())
  return raw[0] === 0x1f && raw[1] === 0x8b
    ? new Response(
        new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer()
    : raw.buffer
}
export async function loadSight(root: string): Promise<Table | null> {
  try {
    const data = await unpack(root + "sight.bin.gz"),
      [corners, cells, work, skills] = Array.from(new Int32Array(data, 0, 4)),
      wide = Math.ceil(cells / 8),
      rows = new Uint8Array(data, 16 + cells * 4)
    if (rows.length !== wide * (work + skills)) return null
    // Each row was stored as what changed since the one before.
    for (let i = wide; i < rows.length; i++) rows[i] ^= rows[i - wide]
    return {
      corners,
      keys: new Int32Array(data, 16, cells),
      legs: {
        work: { first: 0, count: work },
        skills: { first: work, count: skills },
      },
      rows,
      wide,
    }
  } catch {
    return null
  }
}

export function sightlines(
  keys: Int32Array,
  cells: Float32Array,
  corners: number,
  loading: Promise<Table | null>,
) {
  const total = cells.length / STRIDE,
    near = keys.length,
    mask = new Uint8Array(total),
    at = new Map<number, number>()
  let table: Table | null = null,
    // Where each cell of the table is in this city, and any it never heard of.
    here = new Int32Array(0),
    fresh: number[] = [],
    row = -1
  const lines = {
    now: null as Uint8Array | null,
    // Finds the stretch of ride this is. Off the rides, or on a screen wider
    // than any it was made for, everything counts as seen.
    look(leg: string, p: number, aspect: number) {
      const ride = table?.legs[leg]
      if (!table || !ride || p < 0 || p > 1 || aspect > 2.3) {
        lines.now = null
        row = -1
        return
      }
      const i =
        ride.first + Math.min(ride.count - 1, Math.floor(p * ride.count))
      lines.now = mask
      if (i === row) return
      row = i
      mask.fill(0)
      for (const id of fresh) mask[id] = 1
      const from = i * table.wide
      for (let k = 0; k < here.length; k++)
        if ((table.rows[from + (k >> 3)] >> (k & 7)) & 1 && here[k] >= 0)
          mask[here[k]] = 1
      // A block is seen when any of its cells is.
      for (let id = 0; id < near; id++) {
        const block = cells[id * STRIDE + STRIDE - 1]
        if (mask[id] && block >= 0) mask[near + block] = 1
      }
    },
  }
  void loading.then((t) => {
    // Made for another city: the model has changed since. Then draw it all.
    if (!t || t.corners !== corners) return
    keys.forEach((key, id) => at.set(key, id))
    here = t.keys.map((key) => at.get(key) ?? -1)
    t.keys.forEach((key) => at.delete(key))
    fresh = Array.from(at.values())
    table = t
  })
  return lines
}
