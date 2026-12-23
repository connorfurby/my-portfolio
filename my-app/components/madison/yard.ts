import type { Bit, Engine } from "./engine"
import { flamingo } from "./models"

// Things visitors leave in the city: one shared wall on Library Mall, and a
// flock of flamingos on Bascom Hill.
export const WALL = { x: -1229, z: -50, w: 15, h: 7.5, low: 0.9 }
export const MW = 128,
  MH = 64
// Sixteen paints. The first is the bare wall.
export const paints = [
  "#e9dcd0",
  "#ffffff",
  "#1a1433",
  "#6c6488",
  "#c5203a",
  "#fb829c",
  "#ff9a4a",
  "#ffd04a",
  "#7ec850",
  "#2f8060",
  "#7addd6",
  "#4a90e2",
  "#2c4a8c",
  "#8f6bd8",
  "#8a5238",
  "#ffbe96",
]
export const paintNames =
  "Bare wall,White,Ink,Slate,Badger red,Pink,Orange,Yellow,Lime,Pine,Mint,Sky,Navy,Violet,Brown,Peach".split(
    ",",
  )
export type Note = {
  id: string
  name: string
  text: string
  x: number
  z: number
  day: string
}
export const yard = {
  wall: "",
  notes: [] as Note[],
  sheet: null as HTMLCanvasElement | null,
  fresh: () => {},
  replant: () => {},
}
const rgb = paints.map((p) =>
  [1, 3, 5].map((i) => parseInt(p.slice(i, i + 2), 16)),
)
export function drawWall(
  sheet: HTMLCanvasElement,
  wall: string,
  invite = false,
) {
  sheet.width = MW
  sheet.height = MH
  const c = sheet.getContext("2d")!,
    img = c.createImageData(MW, MH)
  for (let i = 0; i < MW * MH; i++) {
    const [r, g, b] = rgb[parseInt(wall[i] ?? "0", 16) || 0],
      // The plaster shows wherever nobody has painted.
      bare = !wall[i] || wall[i] === "0" ? (((i * 7919) % 23) % 5) * 2 : 0
    img.data.set([r - bare, g - bare, b - bare, 255], i * 4)
  }
  c.putImageData(img, 0, 0)
  // Until somebody starts, it asks.
  if (!/[1-9a-f]/.test(wall) && invite) {
    c.fillStyle = paints[3]
    c.font = "bold 16px monospace"
    c.textAlign = "center"
    c.fillText("PAINT ME", MW / 2, 38)
  }
}
export async function loadWall() {
  const r = await fetch("/api/mural")
  if (!r.ok) throw Error()
  yard.wall = (await r.json()).wall
  yard.fresh()
}
export async function loadNotes() {
  const r = await fetch("/api/flamingos")
  if (!r.ok) throw Error()
  yard.notes = (await r.json()).notes
  yard.replant()
}
export const flock = (
  notes: { id: string; x: number; z: number }[],
  height: Engine["height"],
): Bit[] =>
  notes.flatMap((n) => {
    const a = ((parseInt(n.id.slice(0, 4), 36) || 7) * 0.7) % (Math.PI * 2),
      co = Math.cos(a),
      si = Math.sin(a),
      y = height(n.x, n.z)
    return flamingo.map(([x, by, z, w, h, d, ink, glow = 0]): Bit => {
      const s = 1.35
      return [
        n.x + (x * co - z * si) * s,
        y + by * s,
        n.z + (x * si + z * co) * s,
        w * s,
        h * s,
        d * s,
        ink,
        glow,
        a,
      ]
    })
  })
// Hangs the wall and plants the birds. Runs once the city is up.
export function furnish(engine: Engine) {
  const { x, z, w, h, low } = WALL,
    y = engine.height(x, z),
    brick = 0x7a4a4a,
    frame = engine.make([
      [0, -0.6, -0.42, w + 1.2, low + h + 1, 0.7, brick],
      [0, low + h + 0.4, -0.42, w + 1.8, 0.45, 1.1, 0xd8c2a0],
      [-w / 2 - 0.9, -0.6, -0.3, 0.9, low + h + 1.6, 1.2, 0x5a3640],
      [w / 2 + 0.9, -0.6, -0.3, 0.9, low + h + 1.6, 1.2, 0x5a3640],
      [-5, 0, 1.2, 0.5, 0.55, 0.5, 0xc5203a],
      [-4.2, 0, 1.4, 0.5, 0.55, 0.5, 0x4a90e2],
      [-4.7, 0, 1.9, 0.5, 0.55, 0.5, 0xffd04a],
      [5.4, 0, 1.3, 1.6, 0.12, 0.9, 0xd8c2a0],
      ...[-5, 0, 5].map((u): Bit => [
        u,
        low + h + 0.9,
        0.35,
        0.7,
        0.35,
        0.9,
        0xfff0be,
        0.9,
      ]),
    ])
  frame.at(x, y, z)
  const sheet = (yard.sheet = document.createElement("canvas"))
  drawWall(sheet, "", true)
  const picture = engine.panel(sheet, w, h, true)
  picture.at(x, y + low + h / 2, z)
  yard.fresh = () => {
    drawWall(sheet, yard.wall, true)
    picture.fresh()
  }
  let birds: ReturnType<Engine["make"]> | null = null
  yard.replant = () => {
    birds?.drop()
    birds = yard.notes.length
      ? engine.make(flock(yard.notes, engine.height))
      : null
  }
  loadWall().catch(() => {})
  loadNotes().catch(() => {})
}
// Whether somebody on foot would be walking through the wall.
export const walled = (x: number, z: number) =>
  Math.abs(x - WALL.x) < WALL.w / 2 + 1.6 &&
  z > WALL.z - 1.1 &&
  z < WALL.z + 0.55
