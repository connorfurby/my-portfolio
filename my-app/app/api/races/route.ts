import { heats } from "@/components/madison/heats"
import { allowed, body, change, clean, fine, read, say } from "@/lib/shared"

// The last ten runs of each course, to race against, and the ten fastest.
export const dynamic = "force-dynamic"
const courses = {
  state: 22,
  drive: 26,
  regatta: 24,
  mall: 16,
  avenue: 24,
  langdon: 24,
  square: 20,
  cross: 40,
  karts: 26,
  // Nothing goes 50 metres a second round a corner.
  ...Object.fromEntries(heats.map((c) => [c.id, c.long / 50])),
} as Record<
  string,
  // Nobody honest is quicker than this, in seconds.
  number
>
type Run = { name: string; time: number; path: string; day: string }
type Book = Record<string, { last: Run[]; best: Omit<Run, "path">[] }>
export async function GET() {
  try {
    return say({ book: await read<Book>("races", {}) }, 200, 10)
  } catch {
    return say({ error: "No times right now" }, 503)
  }
}
export async function POST(request: Request) {
  const v = await body(request, 14000),
    course = String(v?.course),
    time = Number(v?.time),
    path = v?.path,
    name = clean(v?.name, 18) || "Somebody"
  if (
    !(course in courses) ||
    !(time > courses[course] && time < 600) ||
    typeof path !== "string" ||
    !/^[-0-9a-z,.]+$/.test(path) ||
    path.length > 12000
  )
    return say({ error: "Bad run" }, 400)
  if (!fine(name)) return say({ error: "Pick another name" }, 400)
  if (!(await allowed(request, "race", 12, 600)))
    return say({ error: "Take a breather" }, 429)
  try {
    const run = {
        name,
        time: Math.round(time * 100) / 100,
        path,
        day: new Date().toISOString().slice(0, 10),
      },
      book = await change<Book>("races", {}, (was) => {
        const c = was[course] ?? { last: [], best: [] }
        c.last = [run, ...c.last].slice(0, 10)
        c.best = [...c.best, { name: run.name, time: run.time, day: run.day }]
          .sort((a, b) => a.time - b.time)
          .slice(0, 10)
        was[course] = c
        return was
      })
    return say({ book })
  } catch {
    return say({ error: "The clock jammed" }, 503)
  }
}
