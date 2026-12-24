// Builds the city off the main thread so the page keeps scrolling meanwhile.
import { buildCampus, terrain, type MapData } from "./campus"
import { levelRoads } from "./level"
import { beds } from "./rails"
import { paintGround, readPaved, readStreets } from "./streets"

const post = self as unknown as {
  postMessage: (data: unknown, transfer: Transferable[]) => void
}
type Job =
  | {
      data: ArrayBuffer
      map: MapData
      tidy: Int32Array | null
      streets: ArrayBuffer
    }
  | { streets: ArrayBuffer; cover: MapData; paved: ArrayBuffer | null }
self.onmessage = ({ data: job }: MessageEvent<Job>) => {
  if ("data" in job) {
    job.map.ways = readStreets(job.streets)
    job.map.level = levelRoads([...job.map.ways, ...beds()], terrain(job.map))
  }
  const city: Record<string, unknown> =
    "data" in job
      ? {
          ...buildCampus(job.data, job.map, job.tidy),
          level: job.map.level,
        }
      : {
          ...paintGround(
            readStreets(job.streets),
            job.cover,
            readPaved(job.paved),
          ),
        }
  delete city.height
  post.postMessage(
    city,
    Object.values(city).flatMap((v) =>
      ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : [],
    ),
  )
}
