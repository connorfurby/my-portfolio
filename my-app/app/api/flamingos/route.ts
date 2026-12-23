import { timingSafeEqual } from "node:crypto"
import { allowed, body, change, clean, fine, read, say } from "@/lib/shared"

// The guestbook. Every note waits for Connor before anybody else can see it.
export const dynamic = "force-dynamic"
type Note = {
  id: string
  name: string
  text: string
  x: number
  z: number
  day: string
  up: boolean
}
const MOST = 240
// Needs a GUESTBOOK_KEY set on the project. Without one, notes only ever wait.
function owner(request: Request) {
  const key = process.env.GUESTBOOK_KEY ?? "",
    given = request.headers.get("x-guestbook-key") ?? ""
  if (key.length < 8 || given.length !== key.length) return false
  return timingSafeEqual(Buffer.from(key), Buffer.from(given))
}
export async function GET(request: Request) {
  try {
    const list = await read<Note[]>("flamingos", [])
    if (request.headers.has("x-guestbook-key")) {
      if (!(await allowed(request, "owner", 30, 600)) || !owner(request))
        return say({ error: "That isn’t the key" }, 401)
      return say({ notes: list })
    }
    return say(
      {
        notes: list
          .filter((n) => n.up)
          .map(({ id, name, text, x, z, day }) => ({
            id,
            name,
            text,
            x,
            z,
            day,
          })),
      },
      200,
      20,
    )
  } catch {
    return say({ error: "The hill didn’t load" }, 503)
  }
}
export async function POST(request: Request) {
  const v = await body(request, 900),
    name = clean(v?.name, 24),
    text = clean(v?.text, 120),
    x = Number(v?.x),
    z = Number(v?.z)
  if (!name || !text) return say({ error: "Add your name and a note" }, 400)
  if (!fine(name) || !fine(text))
    return say({ error: "Keep it friendly, and leave out links" }, 400)
  if (!(x > -1610 && x < -1380 && z > -120 && z < -24))
    return say({ error: "Flamingos only go on Bascom Hill" }, 400)
  if (!(await allowed(request, "flamingo", 3, 3600)))
    return say({ error: "Three an hour is plenty. Come back later" }, 429)
  try {
    const list = await change<Note[]>(
      "flamingos",
      [],
      (was) => {
        if (was.filter((n) => !n.up).length >= 100) return null
        was.push({
          id: crypto.randomUUID().slice(0, 8),
          name,
          text,
          x: Math.round(x * 10) / 10,
          z: Math.round(z * 10) / 10,
          day: new Date().toISOString().slice(0, 10),
          up: false,
        })
        // The oldest approved ones make room once the hill is full.
        while (was.length > MOST)
          was.splice(
            was.findIndex((n) => n.up),
            1,
          )
        return was
      },
      true,
    )
    return list
      ? say({ ok: true })
      : say({ error: "The hill is full for today" }, 429)
  } catch {
    return say({ error: "It wouldn’t stay up. Try again" }, 503)
  }
}
// Approves a note, or takes one down.
export async function PATCH(request: Request) {
  if (!(await allowed(request, "owner", 200, 600)) || !owner(request))
    return say({ error: "That isn’t the key" }, 401)
  const v = await body(request, 200)
  if (typeof v?.id !== "string" || typeof v.up !== "boolean")
    return say({ error: "Bad request" }, 400)
  const { id, up } = v
  const notes = await change<Note[]>(
    "flamingos",
    [],
    (was) =>
      up
        ? was.map((n) => (n.id === id ? { ...n, up: true } : n))
        : was.filter((n) => n.id !== id),
    true,
  )
  return say({ notes })
}
