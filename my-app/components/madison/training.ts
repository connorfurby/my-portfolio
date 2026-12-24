import { upped } from "./purse"

// What practice buys, on foot. Three goes at each, and it counts everywhere
// they walk.
export type Skill = {
  id: "legs" | "springs" | "air" | "hands"
  name: string
  // What each level does, in order.
  gives: [string, string, string]
  price: [number, number, number]
}
export const skills: Skill[] = [
  {
    id: "legs",
    name: "Hill repeats",
    gives: ["Run 6% faster", "Run 12% faster", "Run 20% faster"],
    price: [120, 280, 600],
  },
  {
    id: "springs",
    name: "Box jumps",
    gives: ["Jump a little higher", "Jump a lot higher", "Clear a parked car"],
    price: [120, 280, 600],
  },
  {
    id: "air",
    name: "Tumbling class",
    gives: ["Flip twice in the air", "Flip three times", "Flip four times"],
    price: [180, 360, 700],
  },
  {
    id: "hands",
    name: "Finger boards",
    gives: [
      "Grip lasts longer on Mt. Mendota",
      "Longer again, and quicker over fences",
      "You barely get tired",
    ],
    price: [120, 280, 600],
  },
]
export const skill = (id: Skill["id"]) => Math.min(3, upped("foot:" + id))
