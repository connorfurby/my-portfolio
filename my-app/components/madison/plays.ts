// The playbook for the quarterback game. Everything is in yards from where a
// man lines up: across, with plus always toward the middle of the field, then
// up it.
export type Route = [number, number][]
export const routes = {
  go: [[-1, 50]],
  slant: [
    [0, 3],
    [16, 13],
    [26, 20],
  ],
  hitch: [
    [0, 7],
    [1, 5],
  ],
  out: [
    [0, 10],
    [-9, 10.5],
    [-14, 11],
  ],
  dig: [
    [0, 13],
    [24, 13.5],
  ],
  curl: [
    [0, 14],
    [2, 10.5],
  ],
  post: [
    [0, 13],
    [14, 42],
  ],
  corner: [
    [0, 12],
    [-12, 27],
  ],
  flat: [
    [-6, 2],
    [-14, 5],
  ],
  drag: [
    [4, 3],
    [34, 5.5],
  ],
  seam: [[1, 45]],
  stick: [
    [0, 6],
    [-3, 6],
  ],
  wheel: [
    [-7, 1],
    [-11, 6],
    [-12, 44],
  ],
  swing: [
    [-6, -1],
    [-14, 3],
  ],
  screen: [
    [-2, -1.5],
    [-6, -1.5],
  ],
  comeback: [
    [0, 17],
    [-4, 13.5],
  ],
  block: [[0, 1]],
} satisfies Record<string, Route>
export type Path = keyof typeof routes
export type Play = {
  name: string
  // What it is for, in a word or two, under its name.
  kind: "Short" | "Middle" | "Deep" | "Run" | "Fake"
  // Wide left, slot left, tight end, wide right, and the back.
  run: [Path, Path, Path, Path, Path]
  // For a handoff: how far across to aim, in yards, and which way.
  hole?: number
}
export const book: Play[] = [
  {
    name: "Slants",
    kind: "Short",
    run: ["slant", "slant", "flat", "slant", "swing"],
  },
  {
    name: "Stick",
    kind: "Short",
    run: ["go", "stick", "stick", "hitch", "flat"],
  },
  {
    name: "Mesh",
    kind: "Short",
    run: ["dig", "drag", "drag", "corner", "wheel"],
  },
  {
    name: "Back screen",
    kind: "Short",
    run: ["go", "seam", "block", "go", "screen"],
  },
  {
    name: "Hitches",
    kind: "Short",
    run: ["hitch", "seam", "seam", "hitch", "swing"],
  },
  {
    name: "Smash",
    kind: "Middle",
    run: ["hitch", "corner", "corner", "hitch", "flat"],
  },
  {
    name: "Levels",
    kind: "Middle",
    run: ["dig", "drag", "dig", "go", "swing"],
  },
  {
    name: "Flood right",
    kind: "Middle",
    run: ["post", "drag", "out", "go", "flat"],
  },
  {
    name: "Curls",
    kind: "Middle",
    run: ["curl", "stick", "curl", "curl", "flat"],
  },
  {
    name: "Comebacks",
    kind: "Middle",
    run: ["comeback", "out", "seam", "comeback", "swing"],
  },
  {
    name: "Verticals",
    kind: "Deep",
    run: ["go", "seam", "seam", "go", "swing"],
  },
  {
    name: "Dagger",
    kind: "Deep",
    run: ["dig", "seam", "drag", "post", "flat"],
  },
  {
    name: "Post and wheel",
    kind: "Deep",
    run: ["post", "wheel", "dig", "go", "block"],
  },
  {
    name: "Mills",
    kind: "Deep",
    run: ["post", "dig", "corner", "comeback", "block"],
  },
  {
    name: "Inside zone",
    kind: "Run",
    run: ["block", "block", "block", "block", "block"],
    hole: 1.5,
  },
  {
    name: "Power sweep",
    kind: "Run",
    run: ["block", "block", "block", "block", "block"],
    hole: 12,
  },
  {
    name: "Counter left",
    kind: "Run",
    run: ["block", "block", "block", "block", "block"],
    hole: -8,
  },
  {
    name: "Fake and go",
    kind: "Fake",
    run: ["go", "dig", "drag", "post", "block"],
  },
  {
    name: "Bootleg",
    kind: "Fake",
    run: ["dig", "drag", "flat", "corner", "block"],
  },
]
// What the other side is in. Shells first: how many stay deep, who is in man,
// and how many come.
export type Look = {
  name: string
  hint: string
  man: boolean
  deep: 0 | 1 | 2 | 3
  come: number
}
export const looks: Look[] = [
  { name: "Two high", hint: "Middle is open", man: false, deep: 2, come: 4 },
  {
    name: "Three deep",
    hint: "Throw underneath",
    man: false,
    deep: 3,
    come: 4,
  },
  { name: "Man", hint: "Beat your man", man: true, deep: 1, come: 5 },
  { name: "Blitz", hint: "Get rid of it", man: true, deep: 0, come: 6 },
]
