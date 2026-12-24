// Everything the city is made from. This part is small enough to come with the
// page, so the files and the building work start before the engine has arrived.
import type { buildCampus, MapData } from "./campus"
import type { Level } from "./level"
import type { paintGround } from "./streets"
import { reach } from "./progress"
import { loadSight, unpack } from "./sight"

// Reads a picture back as numbers.
async function readable(image: HTMLImageElement): Promise<MapData> {
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = image.width
  canvas.height = image.height
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.drawImage(image, 0, 0)
  return {
    pixels: c.getImageData(0, 0, image.width, image.height).data,
    w: image.width,
    h: image.height,
  }
}
const picture = (src: string) => {
  const image = new Image()
  image.src = src
  return image
}
const bytes = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw Error("Map unavailable")
    return r.arrayBuffer()
  })
async function loadMap(root: string) {
  const image = picture(root + "madison.png"),
    under = picture(root + "cover.png"),
    wide = picture(root + "region.png"),
    // Only the first frame needs this, so nothing waits for it.
    sight = loadSight(root)
  const [data, streets, map, region, cover, packed, paved] = await Promise.all([
    bytes(root + "madison.bin"),
    bytes(root + "streets.bin"),
    readable(image),
    readable(wide),
    readable(under),
    unpack(root + "tidy.bin.gz").catch(() => null),
    unpack(root + "paved.bin.gz").catch(() => null),
  ])
  // Without this the city still stands, with a few windows cut short.
  const tidy = packed && new Int32Array(packed)
  return { data, image, map, wide, region, streets, cover, sight, tidy, paved }
}
type Files = Awaited<ReturnType<typeof loadMap>>
type Town = Omit<ReturnType<typeof buildCampus>, "height"> & { level: Level }
type Ground = ReturnType<typeof paintGround>
export type Head = { files: Files; built: Promise<(Town & Ground) | null> }

// One helper puts up the buildings while another paints the ground.
function hand<T>(job: unknown) {
  return new Promise<T>((done, fail) => {
    const worker = new Worker(new URL("./campus.worker.ts", import.meta.url)),
      late = setTimeout(() => end(), 12000),
      end = (data?: T) => {
        clearTimeout(late)
        worker.terminate()
        if (data) done(data)
        else fail(Error("No help"))
      }
    worker.onmessage = (e) => end(e.data)
    worker.onerror = () => end()
    worker.postMessage(job)
  })
}
let head: Promise<Head> | null = null
export function start(root = "/map/") {
  head ??= loadMap(root).then((files) => {
    const { data, map, streets, cover, tidy, paved } = files
    reach(0.2)
    return {
      files,
      built: Promise.all([
        hand<Town>({ data, map, tidy, streets }),
        hand<Ground>({ streets, cover, paved }),
      ]).then(
        ([town, ground]) => {
          reach(0.62)
          return { ...town, ...ground }
        },
        () => null,
      ),
    }
  })
  // The next city starts from scratch: this one is about to be used up.
  const mine = head
  const clear = () => {
    if (head === mine) head = null
  }
  mine.catch(clear)
  return mine
}
export function used() {
  head = null
}
