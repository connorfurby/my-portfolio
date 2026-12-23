import { allowed, body, change, read, say } from "@/lib/shared"

// One wall, 128 by 64, sixteen paints. Kept as one hex digit for each pixel.
export const dynamic = "force-dynamic"
const W = 128,
  H = 64,
  bare = "0".repeat(W * H)
export async function GET() {
  try {
    return say({ wall: await read("mural", bare) }, 200, 4)
  } catch {
    return say({ error: "The wall didn’t load" }, 503)
  }
}
export async function POST(request: Request) {
  const v = await body(request, 6000),
    dabs = v?.dabs
  if (!Array.isArray(dabs) || !dabs.length || dabs.length > 400)
    return say({ error: "Bad paint" }, 400)
  for (let i = 0; i < dabs.length; i++) {
    const [at, ink] = Array.isArray(dabs[i]) ? dabs[i] : []
    if (
      !Number.isInteger(at) ||
      at < 0 ||
      at >= W * H ||
      !Number.isInteger(ink) ||
      ink < 0 ||
      ink > 15
    )
      return say({ error: "Bad paint" }, 400)
  }
  if (!(await allowed(request, "paint", 40, 600)))
    return say({ error: "Your brush needs ten minutes to dry" }, 429)
  try {
    const wall = await change("mural", bare, (was) => {
      const px = was.split("")
      ;(dabs as [number, number][]).forEach(
        ([at, ink]) => (px[at] = ink.toString(16)),
      )
      return px.join("")
    })
    return say({ wall })
  } catch {
    return say({ error: "That didn’t stick. Try again" }, 503)
  }
}
