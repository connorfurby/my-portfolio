// Builds the city off the main thread so the page keeps scrolling meanwhile.
import { buildCampus, type MapData } from "./campus"

const post = self as unknown as {
  postMessage: (data: unknown, transfer: Transferable[]) => void
}
self.onmessage = (e: MessageEvent<{ data: ArrayBuffer; map: MapData }>) => {
  const city: Record<string, unknown> = buildCampus(e.data.data, e.data.map)
  delete city.height
  post.postMessage(
    city,
    Object.values(city).flatMap((v) =>
      ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : [],
    ),
  )
}
