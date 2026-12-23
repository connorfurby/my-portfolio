// Builds the city off the main thread so the page keeps scrolling meanwhile.
import { buildCampus, type MapData } from "./campus"
import { paintGround, readStreets } from "./streets"

const post = self as unknown as {
  postMessage: (data: unknown, transfer: Transferable[]) => void
}
type Files = {
  data: ArrayBuffer
  map: MapData
  streets: ArrayBuffer
  cover: MapData
  tidy: Int32Array | null
}
self.onmessage = ({ data: files }: MessageEvent<Files>) => {
  const city: Record<string, unknown> = {
    ...buildCampus(files.data, files.map, files.tidy),
    ...paintGround(readStreets(files.streets), files.cover),
  }
  delete city.height
  post.postMessage(
    city,
    Object.values(city).flatMap((v) =>
      ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : [],
    ),
  )
}
