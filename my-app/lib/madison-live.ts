// The real Madison: where the buses are, and how the Badgers are doing.

// ----------------------------------------------------------------- the buses
// Metro Transit publishes GTFS Realtime, which is protobuf. Only a few fields
// matter here, so this reads just those instead of pulling in a library.
type Field = { no: number; type: number; value: number; bytes?: Uint8Array }
function* fields(buf: Uint8Array): Generator<Field> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  let i = 0
  const varint = () => {
    let v = 0,
      shift = 1
    for (;;) {
      if (i >= buf.length) throw Error("Cut short")
      const b = buf[i++]
      v += (b & 127) * shift
      if (b < 128) return v
      shift *= 128
    }
  }
  while (i < buf.length) {
    const tag = varint(),
      no = Math.floor(tag / 8),
      type = tag % 8
    if (type === 0) yield { no, type, value: varint() }
    else if (type === 5) {
      yield { no, type, value: view.getFloat32(i, true) }
      i += 4
    } else if (type === 1) {
      yield { no, type, value: view.getFloat64(i, true) }
      i += 8
    } else if (type === 2) {
      const size = varint()
      if (i + size > buf.length) throw Error("Cut short")
      yield { no, type, value: size, bytes: buf.subarray(i, i + size) }
      i += size
    } else throw Error("Unknown field")
  }
}
const words = new TextDecoder()
export type Bus = {
  id: string
  route: string
  // Metres east and south of the Capitol.
  x: number
  z: number
  // Degrees clockwise from north, when the bus says.
  way: number | null
  at: number
}
export const CAPITOL = { lat: 43.0747, lon: -89.3841 }
export const toMap = (lat: number, lon: number): [number, number] => [
  (lon - CAPITOL.lon) * 111320 * Math.cos((CAPITOL.lat * Math.PI) / 180),
  (CAPITOL.lat - lat) * 111132,
]
export function readBuses(feed: Uint8Array): Bus[] {
  const list: Bus[] = []
  Array.from(fields(feed)).forEach((entity) => {
    if (entity.no !== 2 || !entity.bytes) return
    const bus: Partial<Bus> & { lat?: number; lon?: number } = {
      route: "",
      way: null,
      at: 0,
    }
    Array.from(fields(entity.bytes)).forEach((f) => {
      if (f.no === 1 && f.bytes) bus.id = words.decode(f.bytes)
      if (f.no !== 4 || !f.bytes) return
      Array.from(fields(f.bytes)).forEach((v) => {
        if (v.no === 5) bus.at = v.value
        if (v.no === 1 && v.bytes)
          Array.from(fields(v.bytes)).forEach((t) => {
            if (t.no === 5 && t.bytes) bus.route = words.decode(t.bytes)
          })
        if (v.no === 2 && v.bytes)
          Array.from(fields(v.bytes)).forEach((p) => {
            if (p.no === 1) bus.lat = p.value
            if (p.no === 2) bus.lon = p.value
            if (p.no === 3) bus.way = p.value
          })
      })
    })
    if (!bus.id || bus.lat === undefined || bus.lon === undefined) return
    const [x, z] = toMap(bus.lat, bus.lon)
    list.push({
      id: bus.id,
      route: bus.route ?? "",
      x: Math.round(x * 10) / 10,
      z: Math.round(z * 10) / 10,
      way: bus.way ?? null,
      at: bus.at ?? 0,
    })
  })
  return list
}
const FEED = "https://metromap.cityofmadison.com/gtfsrt/vehicles"
export async function buses(): Promise<Bus[] | null> {
  try {
    const r = await fetch(FEED, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    })
    if (!r.ok) return null
    return readBuses(new Uint8Array(await r.arrayBuffer()))
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- the Badgers
export type Game = {
  // Before, during or after.
  state: "pre" | "in" | "post"
  them: string
  home: boolean
  date: string
  us: string | null
  they: string | null
  won: boolean | null
  // The clock, or "Final".
  note: string
  bowl: string
}
/* eslint-disable @typescript-eslint/no-explicit-any */
const WISCONSIN = "275"
export function readGame(event: any): Game | null {
  const c = event?.competitions?.[0],
    sides: any[] = c?.competitors ?? [],
    us = sides.find((s) => String(s?.team?.id ?? s?.id) === WISCONSIN),
    them = sides.find((s) => s !== us)
  if (!us || !them) return null
  const status = c.status ?? event.status,
    state = status?.type?.state
  if (!["pre", "in", "post"].includes(state)) return null
  const score = (s: any) => {
    const v = s?.score?.displayValue ?? s?.score
    return typeof v === "string" || typeof v === "number" ? String(v) : null
  }
  return {
    state,
    them: String(
      them.team?.shortDisplayName ?? them.team?.displayName ?? "TBD",
    ).slice(0, 40),
    home: us.homeAway === "home" && !c.neutralSite,
    date: String(event.date ?? c.date),
    us: state === "pre" ? null : score(us),
    they: state === "pre" ? null : score(them),
    won: state === "post" ? !!us.winner : null,
    note: String(status?.type?.shortDetail ?? "").slice(0, 40),
    bowl: String(c.notes?.[0]?.headline ?? "").slice(0, 60),
  }
}
// The one being played, or else the next one and the last one.
export async function badgers(): Promise<{
  last: Game | null
  next: Game | null
} | null> {
  const root =
    "https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams/" +
    WISCONSIN +
    "/schedule"
  try {
    const got = await Promise.all(
      ["?seasontype=2", "?seasontype=3"].map(async (q) => {
        const r = await fetch(root + q, {
          cache: "no-store",
          signal: AbortSignal.timeout(6000),
        })
        return r.ok ? (((await r.json()) as any).events ?? []) : []
      }),
    )
    const games = got
      .flat()
      .map(readGame)
      .filter((g): g is Game => !!g)
      .sort((a, b) => a.date.localeCompare(b.date))
    if (!games.length) return null
    return {
      last: games.filter((g) => g.state === "post").pop() ?? null,
      next: games.find((g) => g.state !== "post") ?? null,
    }
  } catch {
    return null
  }
}
