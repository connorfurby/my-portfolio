// Builds the city off the main thread so the page keeps scrolling meanwhile.
import { buildCampus, type MapData } from "./campus"
import { paintGround, readStreets } from "./streets"

const post = self as unknown as {
  postMessage: (data: unknown, transfer: Transferable[]) => void
}
type Job =
  | { data: ArrayBuffer; map: MapData; tidy: Int32Array | null }
  | { streets: ArrayBuffer; cover: MapData }
self.onmessage = ({ data: job }: MessageEvent<Job>) => {
  const city: Record<string, unknown> =
    "data" in job
      ? { ...buildCampus(job.data, job.map, job.tidy) }
      : { ...paintGround(readStreets(job.streets), job.cover) }
  delete city.height
  post.postMessage(
    city,
    Object.values(city).flatMap((v) =>
      ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : [],
    ),
  )
}
