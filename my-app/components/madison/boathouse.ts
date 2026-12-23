import type { Kit } from "./avenue"

// The crew's boathouse on the Lakeshore Path: racks of shells behind three wide
// doors, a balcony over the water, and a floating dock with two eights on it.
export const HOUSE: [number, number] = [-2415, -418]
export function buildBoathouse(k: Kit) {
  const { box, gable, quad, height, letters, PLAIN, LIGHT } = k,
    STONE = 0xb49a80,
    WOOD = 0x8a5a40,
    PALE = 0xe6d8c4,
    ROOF = 0x4f6a62,
    RED = 0xc5203a,
    WHITE = 0xfff4e4,
    INK = 0x2a2440,
    [x, z] = HOUSE
  k.place(x, z, 0, height(x, z) + 0.15)
  box(0, -3, 0, 25, 6.6, 11, STONE, 0xa08a72)
  box(0, 3.6, 0, 25.6, 0.3, 11.6, PALE)
  box(0, 3.9, 0, 24, 3.2, 10, WOOD, 0x7a4c36)
  gable(0, 7.1, 0, 26.4, 4, 12.4, ROOF, true, WOOD)
  // Three cross gables on the lake side.
  for (const u of [-8, 0, 8]) {
    gable(u, 6.6, -3.4, 6.6, 3, 7.4, ROOF, false, PALE)
    box(u, 7, -7.05, 1.3, 1.1, 0.12, 0xffe0a0, 0xffe0a0, LIGHT, 0.7)
    // A bay: the door rolled up, dark inside, shells on racks end-on.
    box(u, 0.1, -5.46, 6.2, 3.2, 0.2, INK)
    box(u, 3, -5.6, 6.4, 0.5, 0.3, RED)
    for (let r = 0; r < 3; r++)
      for (const q of [-1.9, -0.65, 0.65, 1.9]) {
        box(u + q, 0.5 + r * 0.86, -5.66, 0.9, 0.3, 0.5, WHITE, RED, PLAIN, 0.3)
        box(u + q, 0.44 + r * 0.86, -5.6, 1.1, 0.06, 0.4, 0x6a6480)
      }
    // Upstairs, glass onto the balcony.
    for (const q of [-1.7, 0, 1.7])
      box(u + q, 4.3, -5.06, 1.4, 2, 0.1, 0xffd9a0, 0xffd9a0, LIGHT, 0.6)
  }
  box(0, 3.75, -6.6, 24, 0.24, 2.6, 0xa87a58)
  box(0, 4.9, -7.8, 24, 0.12, 0.12, WHITE)
  for (let i = 0; i < 25; i++) box(-12 + i, 3.9, -7.8, 0.08, 1, 0.08, WHITE)
  for (const u of [-12, -4, 4, 12]) box(u, -1, -7.6, 0.4, 4.8, 0.4, WOOD)
  // The path side: a door, windows and the name. Letters face north, so turn.
  box(0, 0, 5.56, 3, 2.9, 0.2, INK)
  for (const u of [-0.7, 0.7])
    box(u, 0.2, 5.7, 1.1, 2.4, 0.08, 0xffd9a0, 0xffd9a0, LIGHT, 0.75)
  box(0, 3, 6.4, 5, 0.24, 2, PALE)
  for (const u of [-2.2, 2.2]) box(u, 0, 7.1, 0.26, 3, 0.26, WOOD)
  for (const u of [-9.4, -6.2, 6.2, 9.4]) {
    box(u, 0.9, 5.56, 1.8, 1.7, 0.12, 0xffe0a0, 0xffe0a0, LIGHT, 0.55)
    box(u, 4.5, 5.06, 1.8, 1.6, 0.12, 0xffe0a0, 0xffe0a0, LIGHT, 0.55)
  }
  // Crossed oars over the door.
  for (const s of [-1, 1]) {
    quad(
      [s * -2.4, 4.4, 5.12],
      [s * -2.2, 4.3, 5.12],
      [s * 2.4, 6.4, 5.12],
      [s * 2.2, 6.5, 5.12],
      0xe0b078,
      PLAIN,
      0.4,
    )
    box(s * 2.5, 6.3, 5.14, 0.8, 0.5, 0.06, RED, RED, PLAIN, 0.5)
  }
  k.reset()
  k.place(x, z, Math.PI, height(x, z) + 0.15)
  box(0, 3.3, -7.5, 9.4, 1.1, 0.2, RED, RED, PLAIN, 0.4)
  letters("PORTER BOATHOUSE", 0, 3.86, -7.64, 0.135, WHITE, 0, LIGHT)
  k.reset()
  // The dock floats, so it is measured from the lake.
  k.place(x, z - 14, 0, 0.4)
  box(0, -0.4, 2.6, 5, 0.5, 9, 0xb08a68, 0xc49a74)
  box(0, -0.4, -4, 26, 0.5, 4.4, 0xb08a68, 0xc49a74)
  for (let i = 0; i < 13; i++)
    box(-12 + i * 2, 0.1, -4, 0.06, 0.04, 4.3, 0x8a6a4c)
  for (const u of [-12.6, -6, 6, 12.6]) {
    box(u, -1.4, -6, 0.3, 2.4, 0.3, WOOD)
    box(u, 1, -6, 0.36, 0.12, 0.36, WHITE)
  }
  // Two eights alongside: long, thin and very white, oars out.
  for (const [v, c] of [
    [-7.4, RED],
    [-9.6, 0x2f4a80],
  ]) {
    box(0, -0.3, v, 19, 0.34, 0.62, WHITE, WHITE, PLAIN, 0.35)
    box(0, 0.04, v, 13, 0.06, 0.4, c, c)
    for (const s of [-1, 1])
      box(s * 10.2, -0.26, v, 1.6, 0.24, 0.3, WHITE, WHITE, PLAIN, 0.35)
    for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1
      box(-5.6 + i * 1.6, 0.1, v + s * 1, 0.08, 0.08, 1.6, 0xe0b078)
      box(-5.6 + i * 1.6, 0.02, v + s * 1.9, 0.34, 0.1, 0.5, RED, RED)
    }
  }
  // Oars standing in a rack, and a launch with a megaphone in it.
  for (let i = 0; i < 9; i++) {
    box(-11 + i * 0.4, 0.1, 5.4, 0.08, 3.4, 0.08, 0xe0b078)
    box(-11 + i * 0.4, 3.2, 5.4, 0.26, 0.7, 0.08, RED, RED, PLAIN, 0.4)
  }
  box(9.4, -0.3, -1, 4, 0.6, 1.6, 0x8a8ca0, 0x6a6c80)
  box(11, 0.3, -1, 0.5, 0.7, 0.5, INK)
  box(8.6, 0.3, -1, 0.4, 0.4, 0.6, 0xffcf4a, 0xffcf4a)
  k.reset()
}
