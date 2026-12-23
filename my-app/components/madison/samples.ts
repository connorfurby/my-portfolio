// Every sound in the city: short recordings cut by scripts/sound/city.py and
// kept in public/audio. A file is only fetched once the camera gets near
// something that needs it.
export type Ctx = AudioContext
export type Out = AudioNode
// A bed runs until it is stopped. A hit happens once, at a given time.
export type Bed = (c: Ctx, out: Out) => () => void
export type Hit = (c: Ctx, out: Out, at: number) => void
const { random, floor, pow, sin, PI } = Math
export const pick = <T>(list: readonly T[]) =>
  list[floor(random() * list.length)]

// Loops carry a quarter second of themselves before the start and after the
// end, so the seam never lands on the silence an mp3 adds.
const ROLL = 0.25
const kept = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer>>>()
function load(c: Ctx, name: string) {
  let mine = kept.get(c)
  if (!mine) kept.set(c, (mine = new Map()))
  let file = mine.get(name)
  if (!file) {
    file = fetch(`/audio/${name}.mp3`)
      .then((r) => {
        if (!r.ok) throw new Error(name)
        return r.arrayBuffer()
      })
      .then((b) => c.decodeAudioData(b))
    mine.set(name, file)
    // Try again another time if the network dropped it.
    file.catch(() => mine.delete(name))
  }
  return file
}
export const ready = (c: Ctx) =>
  ["tap1", "tap2", "open1", "theme1", "found1", "whoosh1", "whoosh2"].forEach(
    (n) => load(c, `city/${n}`).catch(() => {}),
  )
export function loop(
  c: Ctx,
  out: Out,
  name: string,
  long: number,
  // Seconds in to start from, or anywhere if left out.
  {
    from = random() * long,
    ready,
    each,
  }: {
    from?: number
    ready?: (at: number) => void
    each?: (node: AudioBufferSourceNode) => void
  } = {},
) {
  let node: AudioBufferSourceNode | null = null,
    done = false
  load(c, name)
    .then((buffer) => {
      if (done) return
      node = c.createBufferSource()
      node.buffer = buffer
      node.loop = true
      node.loopStart = ROLL
      node.loopEnd = ROLL + long
      node.connect(out)
      node.start(0, ROLL + from)
      each?.(node)
      ready?.(c.currentTime)
    })
    .catch(() => {})
  return () => {
    done = true
    node?.stop()
    node?.disconnect()
  }
}
const bed =
  (name: string, long: number): Bed =>
  (c, out) =>
    loop(c, out, `city/${name}`, long)
// One of a few takes, never at quite the same pitch twice.
const shot = (
  name: string,
  takes: number,
  level: number,
  drift: number,
  // How long to wait for the file before letting it go.
  late = 0.6,
): Hit => {
  let before = 0
  return (c, out, at) => {
    let n = 1 + floor(random() * takes)
    if (n === before) n = (n % takes) + 1
    before = n
    one(
      c,
      out,
      at,
      name + n,
      level * (0.8 + random() * 0.2),
      1 + (random() * 2 - 1) * drift,
      late,
    )
  }
}
function one(
  c: Ctx,
  out: Out,
  at: number,
  name: string,
  level: number,
  rate: number,
  late = 0.6,
) {
  load(c, `city/${name}`)
    .then((buffer) => {
      // Too late to be worth hearing.
      if (c.currentTime > at + late) return
      const node = c.createBufferSource(),
        g = c.createGain()
      node.buffer = buffer
      node.playbackRate.value = rate
      g.gain.value = level
      node.connect(g).connect(out)
      node.start(Math.max(at, c.currentTime))
      node.onended = () => g.disconnect()
    })
    .catch(() => {})
}
// Has the big moments ready before the snap, since they can't be late.
export const suitUp = (c: Ctx) =>
  "touchdown1,erupt1,gasp1,pass1,grab1,grab2,snap1,pile1,pile2,pads1,pads2,pads3,pads4,pads5,pads6,cleat1,cleat2,cleat3,cleat4,hut1,hut2,hut3,hut4,whistle1,horn1,shell1,shell2,shell3,shell4,all1"
    .split(",")
    .forEach((n) => load(c, `city/${n}`).catch(() => {}))

// ----------------------------------------------------------------------- beds
export const wind = bed("wind", 20)
export const waves = bed("waves", 22)
export const rain = bed("rain", 16)
export const street = bed("street", 18)
export const crickets = bed("crickets", 16)
export const birds = bed("birds", 22)
export const night = bed("night", 18)
export const fountain = bed("fountain", 16)
export const chatter = bed("chatter", 20)
export const cafe = bed("cafe", 20)
export const bar = bed("bar", 18)
export const library = bed("library", 20)
export const sizzle = bed("sizzle", 16)
export const fan = bed("fan", 11)
export const gym = bed("gym", 16)
export const harbor = bed("harbor", 20)
export const site = bed("site", 20)
export const stadium = bed("stadium", 15.5)
export const roar = bed("roar", 17)
export const rink = bed("rink", 16)
export const pool = bed("pool", 16)
export const bubbling = bed("bubbling", 4.2)
export const drumline = bed("drumline", 15.2381)
export const party = bed("party", 15.4839)
export const trio = bed("trio", 19.4595)
export const busker = bed("busker", 18.4615)

// ----------------------------------------------------------------------- hits
export const step = shot("step", 5, 0.5, 0.12)
export const snowstep = shot("snowstep", 4, 0.7, 0.1)
export const bird = shot("bird", 6, 0.5, 0.12)
export const gull = shot("gull", 4, 0.6, 0.08)
export const crow = shot("crow", 3, 0.5, 0.1)
export const owl = shot("owl", 2, 0.8, 0.04)
export const dog = shot("dog", 3, 0.35, 0.08)
export const drip = shot("drip", 1, 0.6, 0.35)
export const frog = shot("frog", 2, 0.7, 0.15)
export const splash = shot("splash", 4, 0.9, 0.15)
export const chimes = shot("chime", 3, 2.4, 0.06)
export const thunder = shot("thunder", 3, 1.1, 0.1)
export const shell = shot("shell", 4, 1, 0.15)
export const church = shot("church", 1, 1, 0)
export const jets = shot("jets", 1, 1.2, 0)
export const espresso = shot("espresso", 1, 1, 0.05)
export const clink = shot("clink", 3, 0.5, 0.12)
export const door = shot("door", 2, 0.7, 0.08)
export const tap = shot("tap", 2, 0.5, 0.04)
export const open = shot("open", 1, 1.1, 0)
export const theme = shot("theme", 1, 0.7, 0)
export const bells = shot("bells", 3, 0.9, 0)
export const ding = shot("ding", 1, 0.7, 0)
export const found = shot("found", 1, 1, 0)
export const all = shot("all", 1, 1, 0)
// Game day
export const fourth = shot("fourth", 1, 1, 0)
export const touchdown = shot("touchdown", 1, 1, 0, 4)
const count =
  (n: number): Hit =>
  (c, out, at) =>
    one(c, out, at, `hut${n}`, 0.9, 1)
export const down = count(1)
export const set = count(2)
export const hut: Hit = (c, out, at) => {
  count(3)(c, out, at)
  count(4)(c, out, at + 0.42)
}
export const snap = shot("snap", 1, 1, 0.05)
export const pads = shot("pads", 6, 1, 0.1)
export const pile = shot("pile", 2, 1, 0.06)
export const pass = shot("pass", 1, 1, 0.04)
export const grab = shot("grab", 2, 1, 0.04)
export const cleat = shot("cleat", 4, 1, 0.15)
export const gasp = shot("gasp", 1, 1, 0.03)
export const erupt = shot("erupt", 1, 1, 0.02, 3)
export const horn = shot("horn", 1, 1, 0)
export const chant = shot("chant", 1, 1, 0.02)
export const fanfare = shot("all", 1, 1, 0)
export const cheer = shot("cheer", 3, 1.1, 0.12)
export const clap = shot("clap", 1, 1.2, 0.08)
export const bounce = shot("bounce", 3, 1, 0.08)
export const racket = shot("racket", 3, 0.9, 0.08)
export const kick = shot("kick", 2, 1, 0.1)
export const puck = shot("puck", 2, 0.9, 0.1)
export const plates = shot("plates", 3, 0.7, 0.1)
export const bowling = shot("bowl", 2, 1, 0.06)
export const bikeBell = shot("bikebell", 2, 5, 0.03)
export const whistle = shot("whistle", 1, 1, 0.03)
export const loon = shot("loon", 2, 1.1, 0.03)
export const hen = shot("hen", 3, 0.9, 0.1)
export const key = shot("key", 5, 0.5, 0.1)
export const skate = shot("skate", 4, 1, 0.15)
export const whoosh = shot("whoosh", 2, 1, 0.12)
export const glide = shot("glide", 1, 1, 0.05)
export const typing: Hit = (c, out, at) => {
  for (let i = 0; i < 7; i++) key(c, out, at + i * 0.09 + random() * 0.05)
}
// A few seconds of a bed, for something that was tapped.
export const riff =
  (from: Bed, long: number): Hit =>
  (c, out, at) => {
    const g = c.createGain()
    g.gain.setValueAtTime(1.4, at)
    g.gain.setTargetAtTime(0, at + long - 1, 0.35)
    g.connect(out)
    const stop = from(c, g)
    setTimeout(
      () => {
        stop()
        g.disconnect()
      },
      (long + 1.5) * 1000,
    )
  }
// Tires on the road, and a diesel under them if it is a bus.
export function motor(c: Ctx, out: Out, bus: boolean) {
  const nodes: AudioBufferSourceNode[] = [],
    base = 0.92 + random() * 0.16,
    each = (n: AudioBufferSourceNode) => {
      n.playbackRate.value = base
      nodes.push(n)
    },
    stops = [loop(c, out, "city/tires", 12, { each })]
  if (bus) stops.push(loop(c, out, "city/diesel", 12, { each }))
  return {
    bend(k: number, at: number) {
      for (const n of nodes)
        n.playbackRate.setTargetAtTime(base * pow(2, k), at, 0.12)
    },
    stop: () => stops.forEach((s) => s()),
  }
}
// A room for things to happen in. `long` is how many seconds it rings.
export function space(c: Ctx, long = 1.9) {
  const n = Math.floor(c.sampleRate * long),
    b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    let soft = 0
    for (let i = 0; i < n; i++) {
      const k = i / n
      soft += (random() * 2 - 1 - soft) * (0.75 - k * 0.55)
      d[i] = soft * pow(1 - k, 2.6) * (i < 400 ? sin((i / 400) * (PI / 2)) : 1)
    }
  }
  const r = c.createConvolver()
  r.buffer = b
  return r
}
