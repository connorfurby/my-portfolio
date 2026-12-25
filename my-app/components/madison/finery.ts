import type { Bit } from "./engine"
import type { Look } from "./wardrobe"

// The third rack. Same person as wardrobe.ts, facing +z, the top of the head at
// 2.5, eyes at 2.12 and hands at 0.9.
const ink = 0x1a1433,
  white = 0xfff6ec,
  gold = 0xffc53a,
  red = 0xc5203a,
  steel = 0xb0a8be,
  wood = 0x8a5238,
  green = 0x4f9e58,
  sky = 0x7addd6
const shade = (c: number, k: number) =>
  (Math.min(255, ((c >> 16) & 255) * k) << 16) |
  (Math.min(255, ((c >> 8) & 255) * k) << 8) |
  Math.min(255, (c & 255) * k)
const pair = (make: (s: number) => Bit[]) => [-1, 1].flatMap(make)
// On the ends of the lists, never in the middle. See trims.ts.
export const finery = {
  hair: ",afro:Afro,braids:Braids,mullet:Mullet,bob:Bob,spikes:Spikes",
  top: ",varsity:Varsity jacket,bibs:Game bibs,labcoat:Lab coat,hawaiian:Terrace shirt,tank:Tank top,raincoat:Raincoat,tux:Tuxedo,armor:Chest plate",
  legs: ",joggers:Joggers,cargo:Cargo pants,kilt:Kilt,ripped:Ripped jeans",
  hat: ",visor:Visor,sombrero:Straw hat,topper:Top hat,frog:Frog hat,antlers:Antlers,miner:Miner’s lamp,cone:Traffic cone,cake:Birthday cake,brain:Brain jar,saucer:Flying saucer,corn:Corn hat,umbrella:Umbrella hat",
  face: ",round:Round glasses,visorx:Laser visor,clown:Clown face,whiskers:Whiskers,vr:Headset,gas:Bubble helmet",
  back: ",katana:Two swords,rocket:Rocket,koi:Koi flag,quiver:Quiver,lute:Violin case,dragon:Dragon wings,sprout:Giant sunflower,solar:Solar panel",
  hand: ",hammer:Big hammer,wand:Wand,fish:A walleye,plunger:Plunger,mug:Stein,laptop:Laptop,torch:Torch,bouquet:Flowers",
  trail: ",fire:Fire,ghosts:Ghosts,bats:Bats,coins:Coins,leaf:Clover,ice:Ice",
}
export function hairMore(l: Look, under: boolean): Bit[] {
  const h = l.hairs
  switch (l.hair) {
    case "afro":
      return [
        [0, 1.9, -0.14, 1.12, 0.6, 0.72, h],
        ...(under
          ? []
          : ([
              [0, 2.36, -0.04, 1.2, 0.5, 1.04, h],
              [0, 2.86, -0.04, 0.9, 0.16, 0.8, shade(h, 1.12)],
              [0, 2.44, 0.42, 0.8, 0.24, 0.16, h],
            ] as Bit[])),
      ]
    case "braids":
      return pair((s): Bit[] =>
        [0, 1, 2, 3].map((i) => [
          s * 0.42,
          1.74 - i * 0.2,
          0.08,
          0.19 - i * 0.02,
          0.18,
          0.19 - i * 0.02,
          i === 3 ? l.trim : shade(h, i % 2 ? 1.18 : 1),
        ]),
      )
    case "mullet":
      return [
        [0, 1.62, -0.38, 0.7, 0.6, 0.14, h],
        [0, 1.5, -0.42, 0.54, 0.2, 0.12, shade(h, 1.12)],
      ]
    case "bob":
      return [
        ...pair((s): Bit[] => [[s * 0.42, 1.76, 0.02, 0.14, 0.62, 0.56, h]]),
        [0, 1.76, -0.36, 0.86, 0.6, 0.16, h],
        ...(under ? [] : ([[0, 2.3, 0.36, 0.76, 0.2, 0.07, h]] as Bit[])),
      ]
    case "spikes":
      return under
        ? []
        : [-0.3, -0.1, 0.1, 0.3].flatMap((x, i): Bit[] => [
            [x, 2.56, 0.18, 0.14, 0.34 - (i % 2) * 0.1, 0.14, h],
            [x, 2.56, -0.16, 0.14, 0.24 + (i % 2) * 0.12, 0.14, shade(h, 1.15)],
          ])
  }
  return []
}
// What goes on the front of a body, and what colour the sleeves are.
export function topMore(l: Look): {
  bits: Bit[]
  sleeve?: number
  cuff?: number
} {
  const c = l.coat,
    t = l.trim
  switch (l.top) {
    case "varsity":
      return {
        bits: [
          [0, 1.5, 0, 0.83, 0.12, 0.51, t],
          [0, 0.92, 0, 0.83, 0.1, 0.51, t],
          [0, 1, 0.25, 0.05, 0.6, 0.02, white],
          [0.2, 1.24, 0.255, 0.2, 0.24, 0.02, t],
        ],
        sleeve: t,
        cuff: c,
      }
    case "bibs":
      return {
        bits: [
          ...[-0.3, -0.1, 0.1, 0.3].map((x): Bit => [
            x,
            0.86,
            0,
            0.1,
            0.66,
            0.51,
            x === -0.3 || x === 0.1 ? red : white,
          ]),
          ...pair((s): Bit[] => [[s * 0.24, 1.5, 0, 0.12, 0.36, 0.52, red]]),
        ],
      }
    case "labcoat":
      return {
        bits: [
          [0, 0.5, 0, 0.88, 1.32, 0.52, white],
          [0, 0.5, 0.262, 0.1, 1.3, 0.02, c],
          [0.24, 1.3, 0.27, 0.18, 0.18, 0.02, 0xd8d0e4],
          [0.2, 1.42, 0.28, 0.04, 0.12, 0.02, 0x4a90e2],
          [0.27, 1.42, 0.28, 0.04, 0.12, 0.02, red],
        ],
        sleeve: white,
        cuff: 0xd8d0e4,
      }
    case "hawaiian":
      return {
        bits: [
          [-0.24, 1.42, 0.25, 0.16, 0.16, 0.02, 0xf58cb0],
          [0.16, 1.2, 0.25, 0.18, 0.18, 0.02, t],
          [-0.16, 0.98, 0.25, 0.18, 0.18, 0.02, gold],
          [0.28, 1.5, 0.25, 0.12, 0.12, 0.02, green],
          [0.24, 0.92, 0.25, 0.14, 0.14, 0.02, 0xf58cb0],
          [0, 1.66, 0.2, 0.3, 0.14, 0.12, l.skin],
          [-0.2, 1.3, -0.25, 0.2, 0.2, 0.02, t],
          [0.18, 1.02, -0.25, 0.2, 0.2, 0.02, gold],
        ],
        sleeve: l.skin,
        cuff: l.skin,
      }
    case "tank":
      return {
        bits: [
          [0, 1.62, 0, 0.82, 0.24, 0.5, l.skin],
          ...pair((s): Bit[] => [[s * 0.22, 1.58, 0, 0.14, 0.3, 0.52, c]]),
          [0, 1.2, 0.25, 0.3, 0.3, 0.02, t],
        ],
        sleeve: l.skin,
        cuff: l.skin,
      }
    case "raincoat":
      return {
        bits: [
          [0, 0.56, 0, 0.94, 1.24, 0.58, c],
          [0, 1.6, -0.2, 0.76, 0.42, 0.36, shade(c, 0.9)],
          [0, 0.6, 0.292, 0.06, 1.1, 0.02, shade(c, 0.75)],
          ...[0.8, 1.06, 1.32].map((y): Bit => [
            0.08,
            y,
            0.3,
            0.08,
            0.08,
            0.03,
            ink,
          ]),
        ],
        cuff: shade(c, 0.8),
      }
    case "tux":
      return {
        bits: [
          [0, 1.1, 0.25, 0.32, 0.7, 0.02, white],
          [0, 1.62, 0.27, 0.26, 0.1, 0.04, t],
          [0, 1.62, 0.29, 0.07, 0.08, 0.04, shade(t, 0.8)],
          ...pair((s): Bit[] => [
            [s * 0.22, 1.16, 0.26, 0.12, 0.62, 0.03, ink],
          ]),
          [0, 0.72, -0.24, 0.5, 0.5, 0.06, c],
          [0, 0.98, 0.265, 0.36, 0.12, 0.02, t],
        ],
        cuff: white,
      }
    case "armor":
      return {
        bits: [
          [0, 0.98, 0, 0.92, 0.84, 0.6, steel, 0.1],
          [0, 1.22, 0.3, 0.5, 0.44, 0.06, 0xd8d0e4, 0.15],
          [0, 1.3, 0.34, 0.14, 0.26, 0.02, c],
          [0, 1.38, 0.34, 0.26, 0.09, 0.02, c],
          ...pair((s): Bit[] => [
            [s * 0.52, 1.56, 0, 0.36, 0.26, 0.46, 0xd8d0e4, 0.15],
          ]),
        ],
        sleeve: 0x6a6480,
        cuff: steel,
      }
  }
  return { bits: [] }
}
export function legMore(l: Look, x: number): Bit[] {
  const c = l.pants
  switch (l.legs) {
    case "joggers":
      return [
        [x, 0.18, 0, 0.35, 0.1, 0.39, shade(c, 0.75)],
        [x + (x < 0 ? -0.165 : 0.165), 0.24, 0, 0.02, 0.62, 0.1, l.trim],
      ]
    case "cargo":
      return [
        [x + (x < 0 ? -0.18 : 0.18), 0.4, 0, 0.09, 0.26, 0.3, shade(c, 1.15)],
        [x + (x < 0 ? -0.19 : 0.19), 0.6, 0, 0.1, 0.06, 0.32, shade(c, 0.8)],
      ]
    case "ripped":
      return [
        [x, 0.44, 0.17, 0.2, 0.09, 0.04, l.skin],
        [x + 0.03, 0.62, 0.17, 0.13, 0.05, 0.04, l.skin],
      ]
  }
  return []
}
export function hatThird(l: Look): Bit[] {
  const c = l.felt
  switch (l.hat) {
    case "visor":
      return [
        [0, 2.34, 0, 0.8, 0.16, 0.76, c],
        [0, 2.34, 0.52, 0.66, 0.06, 0.36, shade(c, 0.75)],
      ]
    case "sombrero":
      return [
        [0, 2.4, 0, 1.7, 0.08, 1.6, 0xe0b868],
        [0, 2.46, 0, 1.76, 0.08, 1.5, 0xd0a452],
        [0, 2.48, 0, 0.72, 0.42, 0.68, 0xe0b868],
        [0, 2.5, 0, 0.75, 0.1, 0.71, c],
      ]
    case "topper":
      return [
        [0, 2.4, 0, 1.14, 0.08, 1.08, c],
        [0, 2.46, 0, 0.74, 0.78, 0.7, c],
        [0, 2.5, 0, 0.77, 0.14, 0.73, red],
        [0, 3.2, 0, 0.8, 0.07, 0.76, shade(c, 1.25)],
      ]
    case "frog":
      return [
        [0, 2.38, 0, 0.9, 0.34, 0.86, 0x5fae5c],
        [0, 2.42, 0.43, 0.6, 0.06, 0.03, 0x2f6a3a],
        ...pair((s): Bit[] => [
          [s * 0.27, 2.68, 0.2, 0.28, 0.26, 0.28, 0x5fae5c],
          [s * 0.27, 2.74, 0.35, 0.18, 0.16, 0.02, white],
          [s * 0.27, 2.77, 0.365, 0.08, 0.1, 0.02, ink],
        ]),
      ]
    case "antlers":
      return [
        [0, 2.46, 0, 0.8, 0.08, 0.2, wood],
        ...pair((s): Bit[] => [
          [s * 0.3, 2.5, 0, 0.1, 0.5, 0.1, 0xc89a60],
          [s * 0.46, 2.86, 0, 0.32, 0.09, 0.09, 0xc89a60],
          [s * 0.6, 2.9, 0, 0.09, 0.34, 0.09, 0xd8b078],
          [s * 0.42, 2.92, 0, 0.09, 0.22, 0.09, 0xd8b078],
        ]),
      ]
    case "miner":
      return [
        [0, 2.38, 0, 0.88, 0.3, 0.84, c],
        [0, 2.38, 0.06, 0.96, 0.07, 1, shade(c, 0.8)],
        [0, 2.46, 0.44, 0.24, 0.24, 0.12, steel],
        [0, 2.5, 0.51, 0.16, 0.16, 0.04, 0xfff4c0, 1],
      ]
    case "cone":
      return [
        [0, 2.4, 0, 1, 0.08, 1, 0xe8651f],
        [0, 2.48, 0, 0.7, 0.22, 0.7, 0xff7a2a],
        [0, 2.7, 0, 0.54, 0.18, 0.54, white, 0.2],
        [0, 2.88, 0, 0.4, 0.2, 0.4, 0xff7a2a],
        [0, 3.08, 0, 0.24, 0.2, 0.24, 0xff7a2a],
      ]
    case "cake":
      return [
        [0, 2.4, 0, 1, 0.06, 0.96, white],
        [0, 2.46, 0, 0.84, 0.26, 0.8, 0xf58cb0],
        [0, 2.7, 0, 0.88, 0.08, 0.84, white, 0.1],
        ...[-0.24, 0, 0.24].flatMap((x, i): Bit[] => [
          [x, 2.78, 0, 0.07, 0.24, 0.07, [sky, gold, red][i]],
          [x, 3.02, 0, 0.08, 0.1, 0.08, 0xffd04a, 1],
        ]),
      ]
    case "brain":
      return [
        [0, 2.38, 0, 0.84, 0.1, 0.8, steel],
        [0, 2.48, 0, 0.6, 0.34, 0.6, 0xf58cb0, 0.2],
        [0, 2.5, 0, 0.06, 0.36, 0.64, 0xd06a90],
        [0, 2.62, 0, 0.64, 0.05, 0.5, 0xd06a90],
        ...pair((s): Bit[] => [
          [s * 0.38, 2.48, 0, 0.04, 0.44, 0.76, 0xbff0ff, 0.3],
        ]),
        [0, 2.92, 0, 0.8, 0.05, 0.76, 0xbff0ff, 0.4],
      ]
    case "saucer":
      return [
        [0, 2.6, 0, 1.34, 0.14, 1.3, steel, 0.1],
        [0, 2.52, 0, 0.9, 0.1, 0.86, 0x6a6480],
        [0, 2.74, 0, 0.6, 0.26, 0.58, 0xa8ff9a, 0.6],
        ...[0, 1, 2, 3, 4, 5].map((i): Bit => [
          Math.cos(i * 1.047) * 0.58,
          2.57,
          Math.sin(i * 1.047) * 0.56,
          0.12,
          0.1,
          0.12,
          i % 2 ? gold : red,
          1,
        ]),
      ]
    case "corn":
      return [
        [0, 2.4, 0, 0.7, 0.6, 0.66, gold],
        [0, 3, 0, 0.5, 0.24, 0.46, 0xffd96a],
        ...pair((s): Bit[] => [
          [s * 0.4, 2.36, 0, 0.12, 0.6, 0.5, green],
          [s * 0.48, 2.86, 0, 0.1, 0.2, 0.3, shade(green, 1.2)],
        ]),
        ...[2.5, 2.7, 2.9].map((y): Bit => [
          0,
          y,
          0,
          0.72,
          0.04,
          0.68,
          0xd89a2a,
        ]),
      ]
    case "umbrella":
      return [
        [0, 2.42, 0, 0.8, 0.12, 0.76, ink],
        [0, 2.5, 0, 0.06, 0.4, 0.06, steel],
        [0, 2.88, 0, 1.5, 0.08, 0.5, c],
        [0, 2.88, 0, 0.5, 0.081, 1.5, white],
        [0, 2.96, 0, 0.9, 0.08, 0.9, c],
      ]
  }
  return []
}
export function faceThird(l: Look): Bit[] {
  switch (l.face) {
    case "round":
      return [
        ...pair((s): Bit[] => [
          [s * 0.18, 2.06, 0.37, 0.27, 0.03, 0.03, gold],
          [s * 0.18, 2.29, 0.37, 0.27, 0.03, 0.03, gold],
          [s * 0.3, 2.08, 0.37, 0.03, 0.22, 0.03, gold],
          [s * 0.06, 2.08, 0.37, 0.03, 0.22, 0.03, gold],
        ]),
      ]
    case "visorx":
      return [
        [0, 2.06, 0.36, 0.78, 0.24, 0.08, ink],
        [0, 2.14, 0.405, 0.66, 0.08, 0.02, 0xff3a3a, 1],
        ...pair((s): Bit[] => [[s * 0.38, 2.08, 0.1, 0.05, 0.2, 0.56, ink]]),
      ]
    case "clown":
      return [
        [0, 1.88, 0.335, 0.62, 0.52, 0.02, white],
        [-0.17, 2.12, 0.35, 0.12, 0.16, 0.03, ink],
        [0.17, 2.12, 0.35, 0.12, 0.16, 0.03, ink],
        [0, 2.02, 0.38, 0.16, 0.14, 0.1, red, 0.3],
        [0, 1.92, 0.35, 0.36, 0.07, 0.03, red],
      ]
    case "whiskers":
      return [
        [0, 2.03, 0.36, 0.1, 0.08, 0.05, 0xf58cb0],
        ...pair((s): Bit[] => [
          [s * 0.3, 2.02, 0.36, 0.3, 0.02, 0.02, ink],
          [s * 0.3, 1.95, 0.36, 0.26, 0.02, 0.02, ink],
        ]),
      ]
    case "vr":
      return [
        [0, 2.02, 0.42, 0.72, 0.3, 0.2, white],
        [0, 2.06, 0.525, 0.6, 0.2, 0.02, 0x2a2440],
        [-0.16, 2.12, 0.54, 0.1, 0.06, 0.01, sky, 1],
        [0.16, 2.12, 0.54, 0.1, 0.06, 0.01, sky, 1],
        [0, 2.1, 0, 0.78, 0.1, 0.72, 0x6a6480],
      ]
    case "gas":
      return [
        ...pair((s): Bit[] => [
          [s * 0.54, 1.84, 0, 0.05, 0.86, 0.9, 0xbff0ff, 0.25],
        ]),
        [0, 2.7, 0, 1.02, 0.05, 0.96, 0xbff0ff, 0.35],
        [0, 1.78, 0, 1.06, 0.1, 1, steel],
        [0.34, 2.36, 0.5, 0.14, 0.2, 0.02, white, 0.8],
      ]
  }
  return []
}
export function backThird(l: Look): Bit[] {
  const c = l.pack
  switch (l.back) {
    case "katana":
      return pair((s): Bit[] =>
        [0, 1, 2, 3, 4, 5, 6].map((i) => [
          s * (0.5 - i * 0.16),
          0.7 + i * 0.22,
          -0.34 - (s > 0 ? 0.08 : 0),
          0.12,
          0.24,
          0.08,
          i > 4 ? (i === 5 ? gold : ink) : c,
        ]),
      )
    case "rocket":
      return [
        [0, 0.7, -0.5, 0.46, 1.2, 0.44, white],
        [0, 1.9, -0.5, 0.34, 0.24, 0.32, c],
        [0, 2.14, -0.5, 0.18, 0.18, 0.16, c],
        [0, 1.4, -0.73, 0.22, 0.22, 0.03, sky, 0.4],
        ...pair((s): Bit[] => [[s * 0.32, 0.56, -0.5, 0.2, 0.44, 0.12, c]]),
        [0, 0.42, -0.5, 0.26, 0.3, 0.26, 0xff9a4a, 1],
        [0, 0.24, -0.5, 0.14, 0.2, 0.14, gold, 1],
      ]
    case "koi":
      return [
        [0.3, 0.9, -0.34, 0.07, 2.6, 0.07, wood],
        [-0.12, 2.9, -0.4, 0.8, 0.44, 0.1, c],
        [-0.12, 3, -0.4, 0.5, 0.24, 0.12, white],
        [-0.62, 2.84, -0.4, 0.24, 0.56, 0.06, shade(c, 0.8)],
        [0.16, 3.16, -0.34, 0.1, 0.1, 0.04, ink],
      ]
    case "quiver":
      return [
        [0.1, 0.9, -0.38, 0.32, 0.94, 0.28, wood],
        [0.1, 1.76, -0.38, 0.36, 0.1, 0.32, shade(wood, 1.3)],
        ...[-0.02, 0.1, 0.22].flatMap((x, i): Bit[] => [
          [x, 1.84, -0.38, 0.04, 0.4 + i * 0.06, 0.04, 0xd8b48a],
          [x, 2.16 + i * 0.06, -0.38, 0.12, 0.18, 0.04, [red, white, c][i]],
        ]),
      ]
    case "lute":
      return [
        [0, 0.7, -0.4, 0.66, 0.66, 0.26, c],
        [0, 1.36, -0.4, 0.5, 0.34, 0.24, c],
        [0, 1.7, -0.4, 0.26, 0.66, 0.2, c],
        [0, 1, -0.54, 0.7, 0.05, 0.02, gold],
        [0, 1.66, -0.52, 0.3, 0.05, 0.02, gold],
      ]
    case "dragon":
      return pair((s): Bit[] => [
        [s * 0.3, 1.5, -0.32, 0.4, 0.14, 0.1, shade(c, 0.7)],
        [s * 0.66, 1.6, -0.36, 0.5, 0.16, 0.1, shade(c, 0.7)],
        [s * 1.02, 1.8, -0.4, 0.36, 0.18, 0.1, shade(c, 0.7)],
        [s * 0.5, 0.94, -0.34, 0.22, 0.6, 0.05, c],
        [s * 0.78, 0.86, -0.38, 0.22, 0.8, 0.05, shade(c, 1.15)],
        [s * 1.06, 1.06, -0.42, 0.22, 0.78, 0.05, c],
        [s * 1.18, 1.98, -0.4, 0.08, 0.2, 0.08, white],
      ])
    case "sprout":
      return [
        [0, 0.8, -0.36, 0.09, 2, 0.09, green],
        [0.24, 1.5, -0.36, 0.4, 0.1, 0.2, shade(green, 1.2)],
        [-0.24, 1.9, -0.36, 0.4, 0.1, 0.2, shade(green, 1.2)],
        [0, 2.7, -0.36, 0.46, 0.46, 0.14, wood],
        [0, 2.46, -0.4, 0.5, 0.94, 0.08, gold],
        [0, 2.7, -0.4, 0.94, 0.46, 0.08, 0xffd96a],
      ]
    case "solar":
      return [
        [0, 1.1, -0.4, 0.1, 0.9, 0.1, steel],
        [0, 1.4, -0.52, 1.3, 0.9, 0.06, 0x2c4a8c, 0.15],
        ...[-0.32, 0, 0.32].map((x): Bit => [
          x,
          1.4,
          -0.56,
          0.03,
          0.9,
          0.02,
          steel,
        ]),
        ...[1.7, 2].map((y): Bit => [0, y, -0.56, 1.3, 0.03, 0.02, steel]),
      ]
  }
  return []
}
export function handThird(l: Look, x: number): Bit[] {
  switch (l.hand) {
    case "hammer":
      return [
        [x, 0.5, 0.2, 0.09, 1.4, 0.09, wood],
        [x, 1.8, 0.2, 0.36, 0.34, 0.8, steel],
        [x, 1.86, 0.62, 0.4, 0.22, 0.08, 0xd8d0e4],
      ]
    case "wand":
      return [
        [x, 0.8, 0.2, 0.06, 0.56, 0.06, ink],
        [x, 1.34, 0.2, 0.07, 0.1, 0.07, white],
        [x, 1.46, 0.2, 0.22, 0.08, 0.08, gold, 1],
        [x, 1.39, 0.2, 0.08, 0.22, 0.08, gold, 1],
      ]
    case "fish":
      return [
        [x, 0.72, 0.36, 0.14, 0.26, 0.8, 0x8a9a4a],
        [x, 0.7, 0.36, 0.15, 0.1, 0.76, 0xf0e0a8],
        [x, 0.66, -0.12, 0.05, 0.38, 0.2, 0x6a7a3a],
        [x, 0.98, 0.3, 0.04, 0.14, 0.34, 0x6a7a3a],
        [x + 0.075, 0.86, 0.64, 0.01, 0.07, 0.07, white, 0.4],
      ]
    case "plunger":
      return [
        [x, 0.8, 0.2, 0.07, 0.9, 0.07, 0xd8b48a],
        [x, 1.66, 0.2, 0.36, 0.2, 0.36, red],
        [x, 1.84, 0.2, 0.26, 0.08, 0.26, shade(red, 0.8)],
      ]
    case "mug":
      return [
        [x, 0.8, 0.26, 0.26, 0.38, 0.26, 0xf0a830, 0.2],
        [x, 1.16, 0.26, 0.32, 0.12, 0.32, white, 0.3],
        [x, 0.86, 0.44, 0.07, 0.24, 0.1, 0xd8d0e4],
      ]
    case "laptop":
      return [
        [x, 0.86, 0.34, 0.6, 0.05, 0.42, steel],
        [x, 0.9, 0.56, 0.6, 0.42, 0.05, steel],
        [x, 0.94, 0.53, 0.52, 0.34, 0.02, 0x2a2440],
        [x - 0.1, 1.14, 0.518, 0.24, 0.04, 0.01, 0x54d86a, 1],
        [x - 0.04, 1.04, 0.518, 0.34, 0.04, 0.01, 0x54d86a, 1],
      ]
    case "torch":
      return [
        [x, 0.7, 0.2, 0.1, 0.7, 0.1, wood],
        [x, 1.38, 0.2, 0.22, 0.24, 0.22, 0xff7a2a, 1],
        [x, 1.6, 0.2, 0.13, 0.2, 0.13, gold, 1],
      ]
    case "bouquet":
      return [
        [x, 0.66, 0.24, 0.16, 0.34, 0.16, white],
        [x, 0.98, 0.24, 0.3, 0.12, 0.3, green],
        ...[
          [-0.1, 0.1, red],
          [0.1, 0.1, 0xf58cb0],
          [0, -0.08, gold],
          [0.02, 0.18, 0x8f6bd8],
        ].map(([a, b, c], i): Bit => [
          x + a,
          1.08 + (i % 2) * 0.06,
          0.24 + b,
          0.14,
          0.14,
          0.14,
          c,
          0.15,
        ]),
      ]
  }
  return []
}
