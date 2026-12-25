import type { Arm } from "./arms"
import type { Bit, Limb } from "./engine"
import { armRank, did, type Deed } from "./mastery"
import { owns, upped } from "./purse"

// Everything that isn't a blaster: what is bolted onto one, what is thrown,
// eaten and worn, and what somebody can pick up along the way.
const { max, min, abs } = Math
const ink = 0x1a1433,
  steel = 0x8f88a0,
  pale = 0xe8e4ee,
  red = 0xc5203a,
  cream = 0xfff1e2,
  gold = 0xffd04a,
  wood = 0x8a5238
// ------------------------------------------------------ bolted onto a blaster
export type Slot = "sight" | "barrel" | "mag" | "grip" | "load" | "charm"
export type Reticle = "post" | "dot" | "ring" | "scope"
type Spot = {
  // Where things go on this one: the top of it, its business end, its underside.
  top: number
  end: number
  front: number
  under: number
}
export type Fitting = {
  id: string
  slot: Slot
  name: string
  line: string
  // What has to be done with the blaster it goes on, and how many times. Loads
  // come with its rank instead.
  deed?: Deed
  goal: number
  // What it does to the numbers.
  does(a: Arm): Partial<Arm>
  bits(s: Spot): Bit[]
  reticle?: Reticle
}
export const slots: { id: Slot; name: string; plain: string }[] = [
  { id: "sight", name: "Sight", plain: "Post and notch" },
  { id: "barrel", name: "Barrel", plain: "As it came" },
  { id: "mag", name: "Magazine", plain: "As it came" },
  { id: "grip", name: "Grip", plain: "As it came" },
  { id: "load", name: "Load", plain: "Plain" },
  { id: "charm", name: "Charm", plain: "Nothing" },
]
export const fittings: Fitting[] = [
  {
    id: "dot",
    slot: "sight",
    name: "Red dot",
    line: "A clear window and one dot",
    deed: "aimed",
    goal: 40,
    reticle: "dot",
    does: (a) => ({ fov: a.fov * 0.9 }),
    bits: ({ top }) => [
      [0, top, 0.16, 0.1, 0.05, 0.26, ink],
      [-0.075, top + 0.05, 0.2, 0.025, 0.18, 0.05, ink],
      [0.075, top + 0.05, 0.2, 0.025, 0.18, 0.05, ink],
      [0, top + 0.22, 0.2, 0.175, 0.025, 0.05, ink],
      [0, top + 0.07, 0.08, 0.05, 0.05, 0.06, 0xff4a62, 1],
    ],
  },
  {
    id: "ring",
    slot: "sight",
    name: "Ring sight",
    line: "A wide ring for quick things up close",
    deed: "near",
    goal: 40,
    reticle: "ring",
    does: (a) => ({ fov: a.fov * 0.94, loose: a.loose * 0.85 }),
    bits: ({ top }) => [
      [0, top, 0.14, 0.14, 0.06, 0.36, steel],
      [-0.1, top + 0.06, 0.22, 0.03, 0.2, 0.1, steel],
      [0.1, top + 0.06, 0.22, 0.03, 0.2, 0.1, steel],
      [0, top + 0.25, 0.22, 0.23, 0.03, 0.1, steel],
    ],
  },
  {
    id: "scope",
    slot: "sight",
    name: "Long scope",
    line: "Four times closer. Slower to look around",
    deed: "far",
    goal: 30,
    reticle: "scope",
    does: (a) => ({ fov: 17, far: a.far * 1.2, loose: a.loose * 0.8 }),
    bits: ({ top }) => [
      [0, top, 0.04, 0.05, 0.08, 0.06, ink],
      [0, top, 0.36, 0.05, 0.08, 0.06, ink],
      [0, top + 0.08, 0.2, 0.13, 0.13, 0.62, ink],
      [0, top + 0.055, 0.54, 0.18, 0.18, 0.14, ink],
      [0, top + 0.075, 0.615, 0.13, 0.13, 0.01, 0x9fe8f0, 1],
      [0.09, top + 0.12, 0.2, 0.06, 0.06, 0.06, gold],
    ],
  },
  {
    id: "long",
    slot: "barrel",
    name: "Long barrel",
    line: "Reaches further and stays together",
    deed: "far",
    goal: 60,
    does: (a) => ({
      far: a.far * 1.3,
      loose: a.loose * 0.68,
      kick: a.kick * 1.1,
      hurt: a.hurt * 1.05,
    }),
    bits: ({ end, front }) => [
      [0, end - 0.05, front + 0.24, 0.1, 0.1, 0.5, steel],
      [0, end - 0.075, front + 0.46, 0.15, 0.15, 0.08, ink],
    ],
  },
  {
    id: "wide",
    slot: "barrel",
    name: "Funnel",
    line: "More of it, all over the place",
    deed: "many",
    goal: 8,
    does: (a) => ({
      hurt: a.hurt * 1.18,
      loose: a.loose * 1.5,
      far: a.far * 0.85,
      blast: a.blast ? a.blast * 1.2 : undefined,
    }),
    bits: ({ end, front }) => [
      [0, end - 0.09, front + 0.06, 0.18, 0.18, 0.12, gold],
      [0, end - 0.14, front + 0.16, 0.28, 0.28, 0.1, gold],
      [0, end - 0.1, front + 0.215, 0.2, 0.2, 0.01, ink],
    ],
  },
  {
    id: "fins",
    slot: "barrel",
    name: "Cooling fins",
    line: "Shoots a little faster",
    deed: "streak",
    goal: 25,
    does: (a) => ({ rate: a.rate * 1.14, kick: a.kick * 1.05 }),
    bits: ({ end, front }) =>
      [0, 1, 2, 3].map((i): Bit => [
        0,
        end - 0.12,
        front - 0.36 + i * 0.1,
        0.24,
        0.24,
        0.035,
        i % 2 ? pale : 0x9fe8f0,
        i % 2 ? 0 : 0.6,
      ]),
  },
  {
    id: "big",
    slot: "mag",
    name: "Big jug",
    line: "Half again as much, and slower to swap",
    deed: "zaps",
    goal: 150,
    does: (a) => ({ mag: Math.ceil(a.mag * 1.5), load: a.load * 1.15 }),
    bits: ({ under }) => [
      [0, under - 0.34, 0.34, 0.24, 0.36, 0.3, 0x7ab8ff, 0.5],
      [0, under - 0.36, 0.34, 0.26, 0.06, 0.32, pale],
      [0, under, 0.34, 0.16, 0.06, 0.2, pale],
    ],
  },
  {
    id: "quick",
    slot: "mag",
    name: "Quick clip",
    line: "Reloads a third faster",
    deed: "crisp",
    goal: 12,
    does: (a) => ({ load: a.load * 0.67 }),
    bits: ({ under }) => [
      [-0.05, under - 0.24, 0.32, 0.08, 0.26, 0.18, red],
      [0.05, under - 0.2, 0.32, 0.08, 0.26, 0.18, cream],
      [0, under - 0.28, 0.32, 0.22, 0.05, 0.2, red],
    ],
  },
  {
    id: "fore",
    slot: "grip",
    name: "Front handle",
    line: "Two hands. Kicks far less",
    deed: "hip",
    goal: 80,
    does: (a) => ({ kick: a.kick * 0.55, loose: a.loose * 0.9 }),
    bits: ({ under, front }) => [
      [0, under - 0.3, front * 0.62, 0.1, 0.32, 0.12, wood],
      [0, under - 0.32, front * 0.62, 0.12, 0.05, 0.14, ink],
    ],
  },
  {
    id: "strap",
    slot: "grip",
    name: "Team strap",
    line: "Swaps and aims quicker",
    deed: "slide",
    goal: 15,
    does: (a) => ({ kick: a.kick * 0.85 }),
    bits: ({ under }) => [
      [0.09, under - 0.1, 0, 0.03, 0.08, 0.8, red],
      [0.09, under - 0.2, -0.3, 0.03, 0.12, 0.12, red],
      [0.1, under - 0.08, 0.1, 0.03, 0.04, 0.5, cream],
    ],
  },
  {
    id: "heat",
    slot: "sight",
    name: "Heat sight",
    line: "Whatever you look at glows for everybody, and takes 15% more",
    deed: "boss",
    goal: 3,
    reticle: "ring",
    does: (a) => ({ fov: a.fov * 0.72, loose: a.loose * 0.9, tag: 0.15 }),
    bits: ({ top }) => [
      [0, top, 0.14, 0.16, 0.2, 0.34, ink],
      [0, top + 0.04, 0.315, 0.12, 0.12, 0.01, 0xff7a3a, 1],
      [0, top + 0.2, 0.1, 0.06, 0.04, 0.12, 0xff7a3a, 0.6],
    ],
  },
  {
    id: "choke",
    slot: "barrel",
    name: "Choke",
    line: "Keeps it all in one place. Reaches a little less",
    deed: "weak",
    goal: 40,
    does: (a) => ({ loose: a.loose * 0.42, far: a.far * 0.92 }),
    bits: ({ end, front }) => [
      [0, end - 0.08, front + 0.08, 0.16, 0.16, 0.2, steel],
      [0, end - 0.06, front + 0.2, 0.1, 0.1, 0.06, red],
    ],
  },
  {
    id: "split",
    slot: "barrel",
    name: "Splitter",
    line: "Two for every one, each three fifths as strong",
    deed: "zaps",
    goal: 400,
    does: (a) => ({
      many: (a.many ?? 1) * 2,
      hurt: a.hurt * 0.6,
      loose: Math.max(a.loose * 1.35, 0.018),
    }),
    bits: ({ end, front }) =>
      [-1, 1].flatMap((s): Bit[] => [
        [s * 0.07, end - 0.06, front + 0.12, 0.08, 0.1, 0.3, steel],
        [s * 0.07, end - 0.07, front + 0.27, 0.1, 0.12, 0.05, gold, 0.4],
      ]),
  },
  {
    id: "feed",
    slot: "mag",
    name: "Lucky clip",
    line: "A hit on a weak spot puts two back",
    deed: "weak",
    goal: 90,
    does: () => ({ feed: 2 }),
    bits: ({ under }) => [
      [0, under - 0.26, 0.32, 0.14, 0.28, 0.2, gold, 0.4],
      [0, under - 0.18, 0.43, 0.08, 0.1, 0.02, red, 0.6],
    ],
  },
  {
    id: "drum",
    slot: "mag",
    name: "Bass drum",
    line: "More than twice as much. Slow to swap, and you feel it",
    deed: "waves",
    goal: 40,
    does: (a) => ({
      mag: Math.ceil(a.mag * 2.2),
      load: a.load * 1.45,
      heavy: 0.07,
    }),
    bits: ({ under }) => [
      [0, under - 0.36, 0.32, 0.2, 0.4, 0.4, red],
      [0, under - 0.4, 0.32, 0.22, 0.06, 0.42, cream],
      [0, under - 0.02, 0.32, 0.22, 0.06, 0.42, cream],
      [0.11, under - 0.26, 0.32, 0.02, 0.2, 0.2, cream, 0.3],
    ],
  },
  {
    id: "beam",
    slot: "grip",
    name: "Red pointer",
    line: "Far steadier when you aren’t aiming",
    deed: "hip",
    goal: 200,
    does: () => ({ hip: 0.5 }),
    bits: ({ under, front }) => [
      [0, under - 0.12, front * 0.7, 0.09, 0.1, 0.24, ink],
      [0, under - 0.09, front * 0.7 + 0.125, 0.04, 0.04, 0.01, 0xff3a4a, 1],
    ],
  },
  {
    id: "wings",
    slot: "grip",
    name: "Drumline grip",
    line: "Shots from a jump or a slide are steady, and hit 20% harder",
    deed: "air",
    goal: 30,
    does: () => ({ stunt: 0.2 }),
    bits: ({ under, front }) => [
      [0, under - 0.22, front * 0.55, 0.12, 0.24, 0.1, cream],
      [0.07, under - 0.14, front * 0.55, 0.04, 0.14, 0.2, red],
      [-0.07, under - 0.14, front * 0.55, 0.04, 0.14, 0.2, red],
    ],
  },
  {
    id: "hot",
    slot: "load",
    name: "Hot loads",
    line: "Sets them smoldering for three seconds",
    goal: 4,
    does: () => ({ burn: 0.3 }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0xff7a3a, 0.9],
    ],
  },
  {
    id: "cold",
    slot: "load",
    name: "Cold loads",
    line: "Slows them. A long burst freezes them stiff",
    goal: 7,
    does: () => ({ chill: 1 }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0x8fe8ff, 0.9],
    ],
  },
  {
    id: "static",
    slot: "load",
    name: "Static loads",
    line: "Every sixth hit jumps to the two nearest",
    goal: 13,
    does: () => ({ jolt: 6 }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0xc49aff, 0.9],
    ],
  },
  {
    id: "drill",
    slot: "load",
    name: "Drill loads",
    line: "Straight through armor and bubbles, and one more behind",
    goal: 16,
    does: (a) => ({
      drill: 1,
      through: a.kind === "ray" ? (a.through ?? 1) + 1 : a.through,
    }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0x7ee0a0, 0.9],
    ],
  },
  {
    id: "pop",
    slot: "load",
    name: "Pop loads",
    line: "Whatever it finishes goes off, and takes its friends along",
    goal: 19,
    does: () => ({ pop: 1 }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0xff5f78, 0.9],
    ],
  },
  {
    id: "keen",
    slot: "sight",
    name: "Birding glass",
    line: "Weak spots hurt two fifths more",
    deed: "weak",
    goal: 150,
    reticle: "dot",
    does: (a) => ({ fov: a.fov * 0.8, crit: 0.4 }),
    bits: ({ top }) => [
      [-0.07, top + 0.04, 0.18, 0.12, 0.13, 0.4, 0x3f7a50],
      [0.07, top + 0.04, 0.18, 0.12, 0.13, 0.4, 0x3f7a50],
      [-0.07, top + 0.06, 0.385, 0.09, 0.09, 0.01, 0x9fe8f0, 1],
      [0.07, top + 0.06, 0.385, 0.09, 0.09, 0.01, 0x9fe8f0, 1],
    ],
  },
  {
    id: "beat",
    slot: "barrel",
    name: "Metronome",
    line: "Every fifth shot is free, and more than twice as strong",
    deed: "streak",
    goal: 40,
    does: () => ({ beat: 5 }),
    bits: ({ end, front }) => [
      [0, end - 0.1, front + 0.08, 0.16, 0.2, 0.16, wood],
      [0, end - 0.02, front + 0.17, 0.03, 0.2, 0.02, gold, 0.6],
      [0, end + 0.1, front + 0.17, 0.08, 0.06, 0.03, red, 0.6],
    ],
  },
  {
    id: "bank",
    slot: "barrel",
    name: "Bank shot",
    line: "Goes on to one more. Straight shooters only",
    deed: "many",
    goal: 20,
    does: (a) =>
      a.kind === "ray"
        ? { bounce: (a.bounce ?? 0) + 1 }
        : { hurt: a.hurt * 1.1 },
    bits: ({ end, front }) => [
      [0, end - 0.1, front + 0.1, 0.24, 0.2, 0.05, 0x54b86a],
      [0, end - 0.04, front + 0.13, 0.1, 0.1, 0.02, 0x7eff9a, 1],
    ],
  },
  {
    id: "sun",
    slot: "mag",
    name: "Solar panel",
    line: "Fills itself back up while you aren’t shooting",
    deed: "waves",
    goal: 60,
    does: () => ({ sun: 0.14 }),
    bits: ({ under }) => [
      [0.16, under + 0.06, 0.2, 0.03, 0.26, 0.44, 0x2a3f8a, 0.4],
      [0.18, under + 0.18, 0.2, 0.01, 0.02, 0.44, pale],
      [0.18, under + 0.06, 0.2, 0.01, 0.26, 0.02, pale],
    ],
  },
  {
    id: "stand",
    slot: "grip",
    name: "Folding stool",
    line: "Stand still and it hits 15% harder, twice as steady",
    deed: "aimed",
    goal: 120,
    does: () => ({ still: true }),
    bits: ({ under, front }) => [
      [-0.12, under - 0.34, front * 0.7, 0.03, 0.36, 0.03, steel],
      [0.12, under - 0.34, front * 0.7, 0.03, 0.36, 0.03, steel],
      [0, under - 0.04, front * 0.7, 0.28, 0.05, 0.08, ink],
    ],
  },
  {
    id: "soup",
    slot: "load",
    name: "Comfort loads",
    line: "A little of every hit comes back to you as health",
    goal: 10,
    does: () => ({ drain: 0.035 }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0xffa8c8, 0.9],
    ],
  },
  {
    id: "tackle",
    slot: "load",
    name: "Linebacker loads",
    line: "Every hit moves them back a step",
    goal: 22,
    does: (a) => ({ shove: (a.shove ?? 0) + (a.rate > 8 ? 0.12 : 0.5) }),
    bits: ({ under }) => [
      [0.1, under + 0.02, 0.2, 0.04, 0.1, 0.16, 0xffd04a, 0.9],
    ],
  },
  {
    id: "wedge",
    slot: "charm",
    name: "Cheese wedge",
    line: "Hangs off the side and does nothing at all",
    deed: "waves",
    goal: 5,
    does: () => ({}),
    bits: ({ under }) => [
      [0.15, under - 0.04, 0.2, 0.02, 0.1, 0.02, ink],
      [0.15, under - 0.16, 0.2, 0.05, 0.12, 0.18, 0xffc53a, 0.2],
      [0.15, under - 0.1, 0.24, 0.055, 0.04, 0.05, 0xd89a1a],
    ],
  },
  {
    id: "goosey",
    slot: "charm",
    name: "Little goose",
    line: "Looks the way you’re going",
    deed: "flying",
    goal: 25,
    does: () => ({}),
    bits: ({ under }) => [
      [0.15, under - 0.04, 0.2, 0.02, 0.1, 0.02, ink],
      [0.15, under - 0.14, 0.18, 0.07, 0.09, 0.16, wood],
      [0.15, under - 0.08, 0.27, 0.04, 0.12, 0.04, ink],
      [0.15, under + 0.03, 0.3, 0.045, 0.045, 0.1, ink],
    ],
  },
  {
    id: "flag",
    slot: "charm",
    name: "Pennant",
    line: "Red and white, on a stick",
    deed: "waves",
    goal: 20,
    does: () => ({}),
    bits: ({ top }) => [
      [0.11, top - 0.1, -0.12, 0.02, 0.46, 0.02, steel],
      [0.11, top + 0.2, -0.24, 0.02, 0.14, 0.24, red],
      [0.11, top + 0.24, -0.4, 0.02, 0.07, 0.1, cream],
    ],
  },
  {
    id: "chairlet",
    slot: "charm",
    name: "Tiny sunburst chair",
    line: "Somebody very small is saving it",
    deed: "zaps",
    goal: 250,
    does: () => ({}),
    bits: ({ under }) => [
      [0.15, under - 0.04, 0.2, 0.02, 0.1, 0.02, ink],
      [0.15, under - 0.14, 0.2, 0.05, 0.03, 0.14, 0x54b86a, 0.3],
      [0.15, under - 0.12, 0.13, 0.05, 0.15, 0.03, 0x54b86a, 0.3],
      [0.15, under - 0.06, 0.12, 0.1, 0.05, 0.03, 0x54b86a, 0.3],
      [0.15, under - 0.22, 0.2, 0.05, 0.09, 0.02, 0x3f8a50],
    ],
  },
  {
    id: "globe",
    slot: "charm",
    name: "Snow globe",
    line: "It’s always snowing on Bascom Hill in there",
    deed: "far",
    goal: 90,
    does: () => ({}),
    bits: ({ under }) => [
      [0.15, under - 0.04, 0.2, 0.02, 0.1, 0.02, ink],
      [0.15, under - 0.17, 0.2, 0.13, 0.13, 0.13, 0xbfeeff, 0.7],
      [0.15, under - 0.2, 0.2, 0.15, 0.05, 0.15, wood],
      [0.15, under - 0.12, 0.2, 0.05, 0.06, 0.05, cream, 0.6],
    ],
  },
  {
    id: "ball",
    slot: "charm",
    name: "Disco ball",
    line: "Turns every fight into the last song of the night",
    deed: "boss",
    goal: 12,
    does: () => ({}),
    bits: ({ under }) => [
      [0.15, under - 0.04, 0.2, 0.02, 0.1, 0.02, ink],
      [0.15, under - 0.18, 0.2, 0.16, 0.16, 0.16, pale, 0.9],
      [0.15, under - 0.13, 0.2, 0.18, 0.04, 0.18, 0xff8ad8, 1],
      [0.15, under - 0.2, 0.2, 0.12, 0.03, 0.17, 0x8fe8ff, 1],
    ],
  },
]
const FIT = "madison-arm-fit"
export type Fitted = Partial<Record<Slot, string>>
export function fitted(): Record<string, Fitted> {
  try {
    return JSON.parse(localStorage.getItem(FIT) ?? "{}") ?? {}
  } catch {
    return {}
  }
}
export function fit(arm: string, slot: Slot, id: string | undefined) {
  const all = fitted()
  all[arm] = { ...all[arm], [slot]: id }
  try {
    localStorage.setItem(FIT, JSON.stringify(all))
  } catch {}
}
// Won by what has been done with that one blaster, and only on that one.
export const hasFitting = (arm: string, id: string) => {
  const f = fittings.find((v) => v.id === id)
  return (
    !!f &&
    (f.deed
      ? did(arm, f.deed) >= f.goal || owns(`fit:${arm}.${id}`)
      : armRank(arm) >= f.goal)
  )
}
export const asked = fittings.flatMap((f) =>
  f.deed ? [{ id: f.id, deed: f.deed, goal: f.goal }] : [],
)
// Some have a sight, or half a sight, on them already.
const native: Record<string, Reticle> = {
  rail: "scope",
  rifle: "ring",
  confetti: "ring",
  curds: "ring",
  big: "dot",
  muskie: "scope",
  beacon: "scope",
  auger: "ring",
  harp: "ring",
  sprinkler: "ring",
  hose: "ring",
  clicker: "dot",
  comet: "dot",
}
export const partsOf = (on: Fitted | undefined) =>
  fittings.filter((f) => on?.[f.slot] === f.id)
export const reticleOf = (arm: string, on: Fitted | undefined): Reticle =>
  partsOf(on).find((f) => f.reticle)?.reticle ?? native[arm] ?? "post"
export const refit = (a: Arm, on: Fitted | undefined): Arm =>
  partsOf(on).reduce((k, f) => ({ ...k, ...f.does(k) }), a)
// Works out where the ends of any blaster are, so every part fits every one.
export function spotOf(bits: readonly Bit[]): Spot {
  let front = 0,
    end = 0.05,
    top = 0,
    under = 0
  for (const [x, y, z, w, h, d] of bits) {
    if (abs(x) - w / 2 < 0.03 && y > -0.2 && z + d / 2 > front) {
      front = z + d / 2
      end = y + h / 2
    }
    if (abs(x) - w / 2 < 0.05 && z - d / 2 < 0.3 && z + d / 2 > 0.06)
      top = max(top, y + h)
    if (
      abs(x) - w / 2 < 0.05 &&
      y > -0.26 &&
      z - d / 2 < 0.4 &&
      z + d / 2 > 0.2
    )
      under = min(under, y)
  }
  return { top, end, front, under }
}
// How far above the grip somebody looks along it.
export const sightLine = (bits: readonly Bit[], on: Fitted | undefined) => {
  const { top } = spotOf(bits),
    r = partsOf(on).find((f) => f.slot === "sight")?.id
  return (
    top +
    (r === "dot"
      ? 0.13
      : r === "heat"
        ? 0.1
        : r === "ring"
          ? 0.15
          : r
            ? 0.145
            : 0.07)
  )
}
const post = ({ top, front }: Spot): Bit[] => [
  [-0.045, top, 0, 0.03, 0.07, 0.04, ink],
  [0.045, top, 0, 0.03, 0.07, 0.04, ink],
  [0, top, min(front - 0.06, 0.6), 0.02, 0.07, 0.03, 0xfff0be, 0.9],
]
export const dressArm = (
  id: string,
  bits: Bit[],
  on: Fitted | undefined,
): Bit[] => {
  const spot = spotOf(bits),
    parts = partsOf(on)
  return [
    ...bits,
    ...(parts.some((f) => f.slot === "sight") || native[id] ? [] : post(spot)),
    ...parts.flatMap((f) => f.bits(spot)),
  ]
}

// ------------------------------------------------------------------- thrown
export type TossId = "foam" | "freeze" | "magnet" | "bounce" | "decoy"
export type Toss = {
  id: TossId
  name: string
  line: string
  // Nought for the ones everybody starts with.
  price: number
  level: number
  // Scrap at the supply stop, how many fit, and how hard it is thrown.
  cost: number
  most: number
  speed: number
  ink: number
  bits: Bit[]
}
export const tosses: Toss[] = [
  {
    id: "freeze",
    name: "Giant snowball",
    line: "Freezes everything near where it lands",
    price: 0,
    level: 1,
    cost: 35,
    most: 3,
    speed: 21,
    ink: 0xffffff,
    bits: [
      [0, 0, 0, 0.5, 0.5, 0.5, 0xffffff, 0.3],
      [0, 0.06, 0, 0.62, 0.38, 0.38, 0xe4f2fc, 0.3],
      [0, 0.06, 0, 0.38, 0.38, 0.62, 0xe4f2fc, 0.3],
    ],
  },
  {
    id: "foam",
    name: "Sticky foam",
    line: "Sticks to whatever it hits, holds it still, then bursts",
    price: 0,
    level: 1,
    cost: 45,
    most: 3,
    speed: 26,
    ink: 0xff8ab0,
    bits: [
      [0, 0, 0, 0.36, 0.5, 0.36, 0xff8ab0, 0.4],
      [0, 0.5, 0, 0.16, 0.12, 0.16, pale],
      [0, 0.16, 0, 0.4, 0.14, 0.4, cream, 0.3],
    ],
  },
  {
    id: "bounce",
    name: "Superball",
    line: "Bounces six times and hits hard every time",
    price: 260,
    level: 4,
    cost: 45,
    most: 3,
    speed: 24,
    ink: 0x7eff9a,
    bits: [
      [0, 0, 0, 0.44, 0.44, 0.44, 0x4ac06a, 0.6],
      [0, 0.16, 0, 0.48, 0.12, 0.48, 0xffd04a, 0.6],
    ],
  },
  {
    id: "magnet",
    name: "Engine Hall magnet",
    line: "Drags them into a pile, saucers too, then snaps shut",
    price: 340,
    level: 6,
    cost: 60,
    most: 2,
    speed: 22,
    ink: 0xff5f78,
    bits: [
      [-0.18, 0, 0, 0.16, 0.44, 0.16, red, 0.2],
      [0.18, 0, 0, 0.16, 0.44, 0.16, red, 0.2],
      [0, 0.4, 0, 0.52, 0.18, 0.16, red, 0.2],
      [-0.18, -0.1, 0, 0.17, 0.12, 0.17, pale, 0.5],
      [0.18, -0.1, 0, 0.17, 0.12, 0.17, pale, 0.5],
    ],
  },
  {
    id: "decoy",
    name: "Cardboard Bucky",
    line: "They can’t tell the difference. For about nine seconds",
    price: 420,
    level: 8,
    cost: 60,
    most: 2,
    speed: 16,
    ink: 0xffd04a,
    bits: [
      [0, 0, 0, 0.5, 0.5, 0.12, red],
      [0, 0.12, 0.07, 0.24, 0.24, 0.02, cream, 0.4],
    ],
  },
]
export const tossOf = (id: TossId) => tosses.find((t) => t.id === id)!
export const hasToss = (t: Toss) => !t.price || owns("toss:" + t.id)
// What stands there once it has unfolded.
export const cutout: Bit[] = [
  [0, 0, -0.3, 0.9, 0.1, 0.9, wood],
  [0, 0.1, 0, 1.1, 1.3, 0.1, red],
  [0, 0.5, 0.06, 0.5, 0.5, 0.02, cream, 0.4],
  [0, 1.4, 0, 1.2, 1, 0.1, 0x4a3230],
  [0, 1.45, 0.06, 0.3, 0.9, 0.02, 0xf4e6d6],
  [-0.4, 1.5, 0.06, 0.2, 0.6, 0.02, 0xf4e6d6],
  [0.4, 1.5, 0.06, 0.2, 0.6, 0.02, 0xf4e6d6],
  [-0.22, 1.9, 0.08, 0.14, 0.16, 0.02, ink],
  [0.22, 1.9, 0.08, 0.14, 0.16, 0.02, ink],
  [-0.4, 2.36, 0, 0.24, 0.22, 0.1, 0x4a3230],
  [0.4, 2.36, 0, 0.24, 0.22, 0.1, 0x4a3230],
  [0, 0.4, -0.3, 0.1, 1.6, 0.1, wood, 0, 0, 0.3],
]
// -------------------------------------------------------------------- eaten
export type SnackId = "brat" | "curds" | "custard" | "shield"
export type Snack = {
  id: SnackId
  name: string
  line: string
  cost: number
  most: number
  secs: number
  ink: number
  bits: Bit[]
}
export const snacks: Snack[] = [
  {
    id: "brat",
    name: "Brat",
    line: "60 health",
    cost: 40,
    most: 3,
    secs: 1.1,
    ink: 0xe0803a,
    bits: [
      [0, 0, 0, 0.44, 0.2, 1.1, 0xe8b070, 0.3],
      [0, 0.16, 0, 0.24, 0.2, 1.3, 0x9a4a2a, 0.3],
      [0, 0.34, 0, 0.08, 0.06, 0.9, gold, 0.9],
    ],
  },
  {
    id: "curds",
    name: "Cheese curds",
    line: "25 health, and every blaster is full again",
    cost: 35,
    most: 3,
    secs: 0.8,
    ink: 0xffc53a,
    bits: [
      [0, 0, 0, 0.8, 0.5, 0.6, red, 0.2],
      [0, 0.1, 0.31, 0.5, 0.24, 0.02, cream, 0.6],
      [-0.2, 0.46, 0.1, 0.28, 0.24, 0.26, 0xffc53a, 0.5],
      [0.16, 0.48, -0.1, 0.3, 0.24, 0.28, 0xffd76a, 0.5],
      [0.1, 0.6, 0.12, 0.22, 0.2, 0.22, 0xffc53a, 0.5],
    ],
  },
  {
    id: "custard",
    name: "Frozen custard",
    line: "20 health. Quick feet and a quick trigger for ten seconds",
    cost: 45,
    most: 2,
    secs: 0.8,
    ink: 0xfff0be,
    bits: [
      [0, 0, 0, 0.3, 0.6, 0.3, 0xd89a5a, 0.3],
      [0, 0.56, 0, 0.6, 0.34, 0.6, 0xfff0be, 0.5],
      [0, 0.86, 0, 0.4, 0.26, 0.4, 0xfff6dc, 0.5],
      [0, 1.08, 0, 0.16, 0.16, 0.16, red, 0.6],
    ],
  },
  {
    id: "shield",
    name: "Puffy vest",
    line: "50 armor, on top of your health",
    cost: 50,
    most: 2,
    secs: 0.9,
    ink: 0x7ab8ff,
    bits: [
      [0, 0, 0, 0.8, 0.9, 0.4, 0x4a90e2, 0.4],
      [0, 0.26, 0, 0.84, 0.06, 0.44, 0x2f62a8, 0.4],
      [0, 0.56, 0, 0.84, 0.06, 0.44, 0x2f62a8, 0.4],
      [0, 0, 0.21, 0.08, 0.9, 0.02, pale, 0.6],
    ],
  },
]
export const snackOf = (id: SnackId) => snacks.find((s) => s.id === id)!

// --------------------------------------------------------------------- worn
export type GearId = "vest" | "boots" | "pack" | "mitts" | "beacon" | "tools"
export type Gear = {
  id: GearId
  name: string
  line: (level: number) => string
  prices: number[]
}
const g3 = (n: number, l: number) => n * max(0, l)
export const gears: Gear[] = [
  {
    id: "vest",
    name: "Padded vest",
    line: (l) => `Start every wave with ${g3(20, l) || 20} armor`,
    prices: [180, 360, 640],
  },
  {
    id: "boots",
    name: "Trail boots",
    line: (l) => `Run ${g3(4, l) || 4}% faster and dash sooner`,
    prices: [160, 320, 560],
  },
  {
    id: "pack",
    name: "Day pack",
    line: (l) => `Room for ${l || 1} more of each snack and grenade`,
    prices: [220, 460],
  },
  {
    id: "mitts",
    name: "Fingerless gloves",
    line: (l) => `Reload and swap ${g3(8, l) || 8}% faster`,
    prices: [160, 320, 560],
  },
  {
    id: "beacon",
    name: "Better beacon",
    line: (l) => `The landmark’s shield is ${g3(12, l) || 12}% stronger`,
    prices: [200, 400, 700],
  },
  {
    id: "tools",
    name: "Toolbox",
    line: (l) => `Start with ${g3(50, l) || 50} more scrap`,
    prices: [140, 280, 480],
  },
]
export const gearLevel = (id: GearId) =>
  min(gears.find((g) => g.id === id)!.prices.length, upped("gear." + id))
export type Worn = Record<GearId, number>
export const worn = (): Worn => ({
  vest: gearLevel("vest"),
  boots: gearLevel("boots"),
  pack: gearLevel("pack"),
  mitts: gearLevel("mitts"),
  beacon: gearLevel("beacon"),
  tools: gearLevel("tools"),
})
// All of it can be seen on whoever bought it.
export function wearing(body: Limb[], w: Worn): Limb[] {
  if (body.length !== 6) return body
  const more: Bit[][] = [[], [], [], [], [], []]
  if (w.vest) {
    const c = [0, 0x4a90e2, 0xd6963e, red][w.vest]
    more[0].push(
      [0, 0.98, 0, 0.92, 0.66, 0.6, c],
      [0, 1.12, 0, 0.94, 0.05, 0.62, ink],
      [0, 1.38, 0, 0.94, 0.05, 0.62, ink],
      [0, 0.98, 0.31, 0.06, 0.66, 0.02, pale],
    )
  }
  if (w.pack)
    more[0].push(
      [0, 0.92, -0.46, 0.66, 0.84, 0.34, 0x3f7a50],
      [0, 0.98, -0.66, 0.46, 0.34, 0.1, 0x2f5a3c],
      ...((w.pack > 1
        ? [[0, 1.74, -0.46, 0.8, 0.24, 0.24, 0xd6963e]]
        : []) as Bit[]),
    )
  if (w.tools)
    more[0].push(
      [0, 0.8, 0, 0.88, 0.14, 0.56, wood],
      [0.4, 0.62, 0.1, 0.12, 0.26, 0.16, steel],
      ...((w.tools > 1
        ? [[-0.4, 0.6, 0.1, 0.12, 0.28, 0.12, gold]]
        : []) as Bit[]),
    )
  for (const s of [0, 1]) {
    const x = s ? 0.53 : -0.53,
      q = s ? 0.21 : -0.21
    if (w.mitts)
      more[2 + s].push([
        x,
        0.94,
        0,
        0.27,
        0.2,
        0.32,
        [0, ink, red, gold][w.mitts],
      ])
    if (w.boots)
      more[4 + s].push(
        [q, 0, 0.07, 0.4, 0.34, 0.58, [0, wood, 0x5a4a94, red][w.boots]],
        [q, 0.3, 0, 0.38, 0.08, 0.42, cream],
      )
  }
  return body.map((l, i) => ({ at: l.at, bits: [...l.bits, ...more[i]] }))
}

// ------------------------------------------------------------ between waves
export type Perk = {
  id: string
  name: string
  line: string
  most: number
  tag: "Hit harder" | "Last longer" | "Build" | "Get around"
}
export const perks: Perk[] = [
  {
    id: "spice",
    name: "Hot sauce",
    line: "12% more damage",
    most: 6,
    tag: "Hit harder",
  },
  {
    id: "hands",
    name: "Quick hands",
    line: "Reload 18% faster",
    most: 3,
    tag: "Hit harder",
  },
  {
    id: "deep",
    name: "Deep pockets",
    line: "A quarter more in every magazine",
    most: 3,
    tag: "Hit harder",
  },
  {
    id: "sharp",
    name: "Sharp eye",
    line: "Weak spots hurt 30% more",
    most: 4,
    tag: "Hit harder",
  },
  {
    id: "rapid",
    name: "Second coffee",
    line: "Shoot 9% faster",
    most: 4,
    tag: "Hit harder",
  },
  {
    id: "static",
    name: "Static",
    line: "Every eighth hit jumps to two more of them",
    most: 2,
    tag: "Hit harder",
  },
  {
    id: "arm",
    name: "Good arm",
    line: "Grenades reach and hurt a quarter more",
    most: 3,
    tag: "Hit harder",
  },
  {
    id: "last",
    name: "Nothing to lose",
    line: "A third more damage below 40 health",
    most: 1,
    tag: "Hit harder",
  },
  {
    id: "tough",
    name: "Extra layer",
    line: "20 more health",
    most: 4,
    tag: "Last longer",
  },
  {
    id: "patch",
    name: "Elbow patches",
    line: "25 more armor at the start of a wave",
    most: 3,
    tag: "Last longer",
  },
  {
    id: "second",
    name: "Second helping",
    line: "Snacks do half again as much",
    most: 2,
    tag: "Last longer",
  },
  {
    id: "comfort",
    name: "Comfort food",
    line: "Every zap gives 2 health back",
    most: 3,
    tag: "Last longer",
  },
  {
    id: "spare",
    name: "Spare snowball",
    line: "One more of every grenade each wave",
    most: 2,
    tag: "Last longer",
  },
  {
    id: "legs",
    name: "Track legs",
    line: "Run 8% faster and dash sooner",
    most: 3,
    tag: "Get around",
  },
  {
    id: "slip",
    name: "Slip and slide",
    line: "Dashing knocks them over",
    most: 2,
    tag: "Get around",
  },
  {
    id: "streak",
    name: "Hot streak",
    line: "Streaks last longer and add damage",
    most: 2,
    tag: "Get around",
  },
  {
    id: "band",
    name: "Marching band",
    line: "Jump Around fills a third faster",
    most: 2,
    tag: "Get around",
  },
  {
    id: "major",
    name: "Engineering major",
    line: "Whatever you build hits 20% harder",
    most: 4,
    tag: "Build",
  },
  {
    id: "fences",
    name: "Good fences",
    line: "Walls and fog last half as long again",
    most: 2,
    tag: "Build",
  },
  {
    id: "drive",
    name: "Scrap drive",
    line: "A fifth more scrap",
    most: 3,
    tag: "Build",
  },
  {
    id: "crew",
    name: "Volunteer crew",
    line: "Repairs cost half, and the shield mends itself at rest",
    most: 2,
    tag: "Build",
  },
]
export const perkOf = (id: string) => perks.find((p) => p.id === id)!
export type Supply = {
  id: string
  name: string
  line: string
  cost: number
}
// What the cart sells, apart from snacks and grenades.
export const supplies: Supply[] = [
  {
    id: "ammo",
    name: "Refill",
    line: "Every blaster, magazine and spares",
    cost: 25,
  },
  { id: "armor", name: "Fresh padding", line: "50 armor right now", cost: 45 },
  {
    id: "hot",
    name: "Overclock",
    line: "18% more from the one in your hands",
    cost: 110,
  },
  {
    id: "guns",
    name: "Tune the turrets",
    line: "All of them, a quarter stronger",
    cost: 130,
  },
  { id: "again", name: "Three new perks", line: "Deal again", cost: 30 },
]
