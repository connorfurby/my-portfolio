import type { Kit } from "./avenue"

// Paper on the campus kiosks. Read all of them and somebody notices.
type P2 = [number, number]
export const flyers: { at: P2; turn: number; tint: number; text: string }[] = [
  {
    at: [-1196, -36],
    turn: 0,
    tint: 0xffcf4a,
    text: "LOST: one semicolon. Last seen at the end of line 42. Family is worried. Program will not compile without it.",
  },
  {
    at: [-1222, -112],
    turn: 0.6,
    tint: 0xfb829c,
    text: "FREE COUCH. Free because of the couch. You’ll need three friends and no sense of smell.",
  },
  {
    at: [-1404, -86],
    turn: 1.2,
    tint: 0x7addd6,
    text: "STUDY GROUP, Tuesdays, top of Bascom Hill. If you arrive out of breath you’re in the right place.",
  },
  {
    at: [-1586, -92],
    turn: 1.6,
    tint: 0x8fd46a,
    text: "HAVE YOU SEEN THIS SQUIRREL? Answers to nothing. Took a whole bagel. Do not approach with a bagel.",
  },
  {
    at: [-1240, -219],
    turn: 0,
    tint: 0xffa04a,
    text: "OPEN MIC on the Terrace. All acts welcome. The ducks have asked for no more ukulele.",
  },
  {
    at: [-1392, 128],
    turn: 0,
    tint: 0xb89aff,
    text: "TUTOR AVAILABLE for organic chemistry. I passed it. I don’t know how. We can find out together.",
  },
  {
    at: [-1846, 128],
    turn: 0.4,
    tint: 0x7addd6,
    text: "HACKATHON THIS WEEKEND. 24 hours, free pizza, one working outlet per table. Bring a power strip and make friends.",
  },
  {
    at: [-1922, 262],
    turn: 1.57,
    tint: 0xfb829c,
    text: "BOWLING LEAGUE needs a fourth. Skill not required. Matching shirts are.",
  },
  {
    at: [-2286, -214],
    turn: 0,
    tint: 0x8fd46a,
    text: "BIRD WALK, 6 a.m. Yes, in the morning. The herons don’t do afternoons.",
  },
  {
    at: [-2300, 408],
    turn: 0,
    tint: 0xffcf4a,
    text: "TAILGATE POTLUCK. We have eleven people bringing chips. Please, somebody, bring anything else.",
  },
  {
    at: [-1078, 482],
    turn: 0.3,
    tint: 0xffa04a,
    text: "ROOMMATE WANTED. Quiet, clean, okay with a Zamboni-shaped alarm clock that goes off at seven.",
  },
  {
    at: [-146, -26],
    turn: 0.8,
    tint: 0xb89aff,
    text: "FARMERS’ MARKET TIP: walk the square with the crowd, never against it. This isn’t a rule. It’s physics.",
  },
]
export function buildKiosks(k: Kit) {
  const { box, ring, height, PLAIN, LIGHT } = k,
    INK = 0x2f3a34,
    papers = [0xfff6ec, 0xffcf4a, 0xfb829c, 0x7addd6, 0x8fd46a, 0xb89aff]
  flyers.forEach((f, n) => {
    const [x, z] = f.at
    k.place(x, z, f.turn, height(x, z) + 0.1)
    // An eight-sided drum on a stone foot, under a little copper hat.
    ring(0, 0, 0, 0.95, 0.9, 0.3, 0xa89888, 0xa89888, 8)
    ring(0, 0.3, 0, 0.62, 0.62, 2, INK, INK, 8)
    ring(0, 2.3, 0, 0.98, 0.9, 0.16, 0x3f6a5a, 0x3f6a5a, 8)
    ring(0, 2.46, 0, 0.9, 0.1, 0.5, 0x4f8a72, 0x4f8a72, 8)
    box(0, 2.9, 0, 0.12, 0.3, 0.12, 0xd8b04a)
    // Layers of paper, the readable one in front.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3,
        w = 0.32 + ((i * 7 + n) % 3) * 0.06,
        y = 0.55 + ((i * 5 + n * 3) % 4) * 0.36,
        c = papers[(i + n) % 6]
      if (Math.cos(a) < -0.75) continue
      box(
        Math.sin(a) * 0.6,
        y,
        Math.cos(a) * 0.6,
        w,
        0.46,
        w,
        c,
        c,
        PLAIN,
        0.45,
      )
    }
    box(0, 0.95, -0.62, 0.74, 0.98, 0.1, f.tint, f.tint, PLAIN, 0.6)
    for (let i = 0; i < 4; i++)
      box(0, 1.66 - i * 0.18, -0.68, i ? 0.5 : 0.6, i ? 0.05 : 0.12, 0.03, INK)
    box(0, 1.9, -0.68, 0.08, 0.08, 0.05, 0xc5203a, 0xc5203a)
    box(0, 2.24, -0.7, 0.7, 0.05, 0.1, 0xffe5aa, 0xffe5aa, LIGHT, 1)
    k.reset()
  })
}
