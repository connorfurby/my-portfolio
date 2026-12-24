import type { Pose } from "./engine"

// Things to do with your arms and legs. Each one is a pose at a moment, laid
// over however somebody would otherwise be standing.
const { sin, cos, abs, floor, min, max, PI } = Math
export type Mood = {
  id: string
  name: string
  price: number
  line: string
  // How long it goes on, or nothing to keep going until they walk off.
  long?: number
  // Whether anybody nearby will want to join in.
  catching?: boolean
  // t is seconds since it began. Right arm, left arm, right leg, left leg are
  // the last four of each list.
  at(t: number): Partial<Pick<Pose, "swing" | "side">> & {
    lift?: number
    turn?: number
    pitch?: number
    roll?: number
  }
}
const beat = (t: number, bpm: number) => (t * bpm * PI) / 60
export const moods: Mood[] = [
  {
    id: "wave",
    name: "Wave",
    price: 0,
    line: "Hello, over there.",
    long: 1.6,
    at: (t) => ({
      swing: [0, 0, 2.9, 0, 0, 0],
      side: [0, 0, 0.2 + sin(t * 11) * 0.35, 0.06, 0, 0],
    }),
  },
  {
    id: "sit",
    name: "Sit down",
    price: 0,
    line: "The ground is right there.",
    at: (t) => ({
      lift: -0.72 * min(1, t * 4),
      swing: [0, sin(t * 1.3) * 0.05, 0.5, 0.5, 1.5, 1.5],
      side: [0, 0, -0.2, 0.2, -0.16, 0.16],
    }),
  },
  {
    id: "dance",
    name: "Dance",
    price: 90,
    line: "Works with any song. Ask the jukebox.",
    catching: true,
    at: (t) => {
      const b = beat(t, 118)
      return {
        lift: abs(sin(b)) * 0.12,
        turn: sin(b / 2) * 0.35,
        roll: sin(b) * 0.09,
        swing: [
          0,
          sin(b * 2) * 0.1,
          1.5 + sin(b) * 0.9,
          1.5 - sin(b) * 0.9,
          sin(b) * 0.4,
          -sin(b) * 0.4,
        ],
        side: [0, 0, -0.4, 0.4, -0.12, 0.12],
      }
    },
  },
  {
    id: "jump",
    name: "Jump around",
    price: 120,
    line: "End of the third quarter, anywhere.",
    catching: true,
    at: (t) => {
      const b = beat(t, 107)
      return {
        lift: abs(sin(b)) * 0.95,
        turn: sin(b / 4) * 0.5,
        swing: [
          0,
          -0.12,
          2.9 + sin(b) * 0.3,
          2.9 - sin(b) * 0.3,
          0.45 * abs(sin(b)),
          -0.35 * abs(sin(b)),
        ],
        side: [0, 0, 0.3, -0.3, 0, 0],
      }
    },
  },
  {
    id: "bow",
    name: "Take a bow",
    price: 60,
    line: "Thank you, thank you.",
    long: 2.4,
    at: (t) => {
      const k = sin(min(1, t / 2.4) * PI)
      return {
        pitch: k * 0.85,
        swing: [0, k * -0.2, -0.7 * k, 1.1 * k, k * 0.85, k * 0.85],
        side: [0, 0, -0.5 * k, 0, 0, 0],
      }
    },
  },
  {
    id: "cheer",
    name: "Big cheer",
    price: 70,
    line: "Both arms. Go on.",
    long: 3,
    catching: true,
    at: (t) => ({
      lift: abs(sin(t * 6)) * 0.35,
      swing: [0, 0.16, 3, 3, 0, 0],
      side: [0, 0, 0.35 + sin(t * 12) * 0.2, -0.35 - sin(t * 12) * 0.2, 0, 0],
    }),
  },
  {
    id: "robot",
    name: "The robot",
    price: 160,
    line: "Eight frames a second, as intended.",
    catching: true,
    at: (t) => {
      const k = floor(t * 3),
        a = [0, 1.57, 1.57, 0][k % 4],
        b = [1.57, 1.57, 0, 0][k % 4]
      return {
        turn: [0, 0.5, 0, -0.5][floor(k / 2) % 4],
        swing: [0, 0, a, b, 0, 0],
        side: [0, 0, k % 2 ? -0.7 : 0, k % 3 ? 0.7 : 0, 0, 0],
        lift: k % 2 ? -0.03 : 0,
      }
    },
  },
  {
    id: "angel",
    name: "Snow angel",
    price: 140,
    line: "Best in January. Allowed in July.",
    at: (t) => ({
      pitch: -(PI / 2) * min(1, t * 3),
      lift: 0.34,
      swing: [0, 0, 0, 0, 0, 0],
      side: [
        0,
        0,
        -1.2 + cos(t * 5) * 1.1,
        1.2 - cos(t * 5) * 1.1,
        -0.35 + cos(t * 5) * 0.3,
        0.35 - cos(t * 5) * 0.3,
      ],
    }),
  },
  {
    id: "spin",
    name: "Twirl",
    price: 80,
    line: "For coats that deserve it.",
    long: 2.2,
    at: (t) => {
      const k = min(1, t / 2.2)
      return {
        turn: k * k * (3 - 2 * k) * PI * 4,
        lift: sin(k * PI) * 0.18,
        swing: [0, 0, 0.1, 0.1, 0.1, -0.1],
        side: [0, 0, -1.4 * sin(k * PI), 1.4 * sin(k * PI), 0, 0],
      }
    },
  },
  {
    id: "flex",
    name: "Flex",
    price: 70,
    line: "You climbed Bascom Hill. You earned it.",
    long: 2.6,
    at: (t) => ({
      swing: [0, 0.05, 0, 0, 0, 0],
      side: [
        0,
        sin(t * 5) * 0.12,
        -2.1 - abs(sin(t * 5)) * 0.25,
        2.1 + abs(sin(t * 5)) * 0.25,
        -0.12,
        0.12,
      ],
      lift: max(0, sin(t * 5)) * 0.04,
    }),
  },
]
export const moodOf = (id: string) => moods.find((m) => m.id === id)
