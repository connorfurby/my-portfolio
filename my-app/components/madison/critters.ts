// Animals and one small robot, drawn in half units from the feet up. The city
// uses them at life size and the page uses them between its sections.
type Dab = (x: number, y: number, w: number, h: number, color: string) => void
export const critters: Record<string, (u: Dab, f: number) => void> = {
  badger(u, f) {
    const s = f ? 2 : -2
    for (const [a, d] of [
      [-15, s],
      [-9, -s],
      [5, s],
      [11, -s],
    ])
      u(a + d, 0, 5, 7, "#231a37")
    u(-20, 6, 34, 13, "#8f88a0")
    u(-17, 19, 28, 4, "#a49db2")
    u(-19, 4, 32, 4, "#302242")
    for (let i = 0; i < 9; i++)
      u(-17 + i * 3.4, 14 + (i % 3) * 2, 1, 4, "#d7cfe6")
    u(-25, 10, 6, 5, "#d7cfe6")
    // A low head: white, with a dark stripe through each eye.
    u(12, 7, 14, 11, "#ffffff")
    u(12, 11, 13, 4, "#231a37")
    u(12, 17, 12, 2, "#231a37")
    u(25, 7, 4, 6, "#ffffff")
    u(28, 9, 2, 3, "#18163c")
    u(20, 12, 2, 2, "#ffffff")
    u(12, 18, 4, 4, "#231a37")
    u(13, 19, 2, 2, "#ffffff")
  },
  squirrel(u, f) {
    u(-6, 0, 5, 3, "#72455f")
    u(5 + f * 2, 0, 4, 3, "#72455f")
    u(-7, 3, 15, 8, "#a3676e")
    u(-4, 2, 10, 3, "#ffdaab")
    u(6, 8 + f, 8, 7, "#a3676e")
    u(7, 15 + f, 2, 3, "#72455f")
    u(11, 11 + f, 1, 2, "#18163c")
    u(-13, 4, 6, 18, "#cc9175")
    u(-15, 14, 6, 10, "#cc9175")
    u(-11, 20, 6, 5, "#ffb284")
    if (f) u(13, 8, 3, 3, "#72455f")
  },
  goose(u, f) {
    u(-2 + f * 3, 0, 2, 8, "#302242")
    u(4 - f * 3, 0, 2, 8, "#302242")
    u(-15, 8, 25, 12, "#cfb0a1")
    u(-13, 12, 18, 6, "#a3676e")
    u(-18, 14, 6, 5, "#231a37")
    u(-15, 8, 7, 4, "#ffffff")
    u(5, 10, 7, 10, "#fee9bd")
    const d = f ? 0 : 1
    u(8 + d, 18, 4, 18, "#18163c")
    u(8 + d, 34, 9, 6, "#18163c")
    u(10 + d, 33, 4, 4, "#ffffff")
    u(17 + d, 35, 4, 2, "#302242")
  },
  robot(u, f) {
    for (const a of [-15, -3, 9]) {
      u(a, 0, 8, 8, "#18163c")
      u(a + 2, 2, 4, 4, "#8a93cc")
    }
    u(-17, 7, 34, 13, "#ffffff")
    u(-17, 7, 34, 3, "#8a93cc")
    u(-15, 20, 30, 4, "#302242")
    u(12, 12, 5, 3, f ? "#fff6c6" : "#ffc531")
    u(-17, 12, 3, 3, "#e0384a")
    u(-13, 24, 1, 30, "#8a93cc")
    u(-12, 46, 10, 8, f ? "#f9772f" : "#ff6d62")
    u(-6, 11, 12, 5, "#7fc0a8")
  },
  turkey(u, f) {
    u(-3 + f * 3, 0, 2, 10, "#b84a41")
    u(4 - f * 3, 0, 2, 10, "#b84a41")
    u(-12, 9, 21, 15, "#4a3040")
    u(-10, 13, 14, 6, "#8c5f4a")
    for (let i = 0; i < 7; i++) {
      u(-24 + i * 2, 14 + i * 2.6, 9, 3, i % 2 ? "#72455f" : "#a3676e")
      u(-26 + i * 2, 14 + i * 2.6, 2, 3, "#ffdaab")
    }
    u(7, 20, 4, 14, "#8a93cc")
    u(7, 32, 7, 6, "#8a93cc")
    u(12, 27, 3, 7, "#e0384a")
    u(14, 33, 3, 2, "#ffc531")
    u(11, 35, 1, 2, "#18163c")
  },
  rabbit(u, f) {
    const h = f * 3
    u(-8, h, 8, 3, "#a37f78")
    u(4 + h, h, 4, 3, "#a37f78")
    u(-9, 3 + h, 17, 9, "#a37f78")
    u(-12, 6 + h, 4, 4, "#ffffff")
    u(5, 9 + h, 8, 7, "#a37f78")
    u(5, 16 + h, 2, 9, "#a37f78")
    u(8, 16 + h, 2, 8, "#ffb4c0")
    u(10, 12 + h, 1, 2, "#18163c")
  },
}
