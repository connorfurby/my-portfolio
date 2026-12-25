import type { Bit, Limb } from "./engine"
import { special_ } from "./beasts"

// The ones at the zoo who aren't built like anybody in town.
const ink = 0x1a1433,
  none: Limb = { at: [0, 0, 0], bits: [] }
const two = (make: (s: number) => Bit[]) => [-1, 1].flatMap(make)
special_("seal", () => [
  {
    at: [0, 0.3, 0],
    bits: [
      [0, 0.04, 0, 0.72, 0.5, 1.1, 0x7a8494],
      [0, 0.02, 0.02, 0.6, 0.2, 1.0, 0xb8c0cc],
      [0, 0.06, -0.72, 0.5, 0.36, 0.5, 0x7a8494],
      [0, 0.06, -1.06, 0.3, 0.2, 0.3, 0x6a7484],
      ...two((s): Bit[] => [
        [s * 0.16, 0.04, -1.3, 0.2, 0.06, 0.32, 0x5a6474, 0, s * 0.4],
        [s * 0.2, 0.4, 0.2, 0.08, 0.05, 0.1, 0x5a6474],
        [s * 0.12, 0.53, -0.2, 0.1, 0.03, 0.1, 0x5a6474],
      ]),
    ],
  },
  {
    at: [0, 0.4, 0.5],
    bits: [
      [0, 0.3, 0.72, 0.5, 0.46, 0.5, 0x8a94a4],
      [0, 0.32, 1.02, 0.3, 0.22, 0.18, 0xc0c8d4],
      [0, 0.48, 1.12, 0.1, 0.08, 0.04, ink],
      ...two((s): Bit[] => [
        [s * 0.17, 0.56, 0.98, 0.1, 0.11, 0.03, ink],
        [s * 0.2, 0.62, 1.0, 0.03, 0.03, 0.02, 0xffffff, 0.6],
        [s * 0.22, 0.38, 1.1, 0.18, 0.015, 0.02, 0xf4f0ec],
      ]),
    ],
  },
  {
    at: [-0.36, 0.2, 0.3],
    bits: [[-0.5, 0.02, 0.26, 0.4, 0.07, 0.24, 0x5a6474, 0, 0.4]],
  },
  {
    at: [0.36, 0.2, 0.3],
    bits: [[0.5, 0.02, 0.26, 0.4, 0.07, 0.24, 0x5a6474, 0, -0.4]],
  },
  none,
  none,
])
special_("penguin", () => [
  {
    at: [0, 0.3, 0],
    bits: [
      [0, 0.08, 0, 0.56, 0.78, 0.46, 0x22222e],
      [0, 0.1, 0.05, 0.44, 0.7, 0.42, 0xffffff],
      [0, 0.58, 0.07, 0.46, 0.08, 0.42, 0x22222e],
      [0, 0.08, -0.26, 0.24, 0.14, 0.12, 0x22222e],
    ],
  },
  {
    at: [0, 0.86, 0],
    bits: [
      [0, 0.86, 0, 0.42, 0.36, 0.38, 0x22222e],
      [0, 0.86, 0.06, 0.36, 0.2, 0.3, 0xffffff],
      [0, 0.98, 0.26, 0.12, 0.1, 0.2, 0x33333f],
      ...two((s): Bit[] => [
        [s * 0.15, 1.05, 0.18, 0.1, 0.06, 0.03, 0xff9ab0],
        [s * 0.13, 1.0, 0.2, 0.06, 0.07, 0.02, ink],
      ]),
    ],
  },
  { at: [-0.28, 0.8, 0], bits: [[-0.33, 0.26, 0, 0.07, 0.54, 0.26, 0x22222e]] },
  { at: [0.28, 0.8, 0], bits: [[0.33, 0.26, 0, 0.07, 0.54, 0.26, 0x22222e]] },
  { at: [-0.14, 0.1, 0], bits: [[-0.14, 0, 0.08, 0.18, 0.09, 0.28, 0x3a3a48]] },
  { at: [0.14, 0.1, 0], bits: [[0.14, 0, 0.08, 0.18, 0.09, 0.28, 0x3a3a48]] },
])
special_("meerkat", () => [
  {
    at: [0, 0.2, 0],
    bits: [
      [0, 0.14, 0, 0.34, 0.7, 0.3, 0xc8a070],
      [0, 0.16, 0.05, 0.26, 0.6, 0.26, 0xecd8b0],
      [0, 0.06, -0.3, 0.1, 0.1, 0.5, 0xb89060],
      [0, 0.06, -0.58, 0.09, 0.09, 0.14, ink],
      [0, 0.5, -0.155, 0.3, 0.04, 0.02, 0x8a6440],
      [0, 0.64, -0.155, 0.3, 0.04, 0.02, 0x8a6440],
    ],
  },
  {
    at: [0, 0.84, 0],
    bits: [
      [0, 0.84, 0.02, 0.34, 0.3, 0.32, 0xd0a878],
      [0, 0.86, 0.24, 0.18, 0.14, 0.18, 0xf0e0c0],
      [0, 0.95, 0.33, 0.07, 0.06, 0.04, ink],
      ...two((s): Bit[] => [
        [s * 0.1, 0.98, 0.17, 0.11, 0.1, 0.03, 0x4a3424],
        [s * 0.1, 1.0, 0.185, 0.05, 0.05, 0.02, 0xfff6ec, 0.4],
        [s * 0.19, 1.0, 0, 0.05, 0.09, 0.08, 0x4a3424],
      ]),
    ],
  },
  {
    at: [-0.18, 0.68, 0.06],
    bits: [[-0.18, 0.36, 0.12, 0.09, 0.34, 0.1, 0xb89060]],
  },
  {
    at: [0.18, 0.68, 0.06],
    bits: [[0.18, 0.36, 0.12, 0.09, 0.34, 0.1, 0xb89060]],
  },
  { at: [-0.1, 0.2, 0], bits: [[-0.1, 0, 0.05, 0.12, 0.2, 0.24, 0xb89060]] },
  { at: [0.1, 0.2, 0], bits: [[0.1, 0, 0.05, 0.12, 0.2, 0.24, 0xb89060]] },
])
special_("gibbon", () => [
  {
    at: [0, 0.4, 0],
    bits: [
      [0, 0.34, 0, 0.44, 0.6, 0.36, 0xc8a878],
      [0, 0.4, 0.05, 0.34, 0.46, 0.32, 0xe0c89a],
    ],
  },
  {
    at: [0, 0.94, 0],
    bits: [
      [0, 0.92, 0.02, 0.46, 0.44, 0.4, 0xc8a878],
      [0, 0.96, 0.2, 0.36, 0.32, 0.08, 0xfff0d8],
      [0, 0.98, 0.24, 0.26, 0.24, 0.06, 0x3a2a2e],
      ...two((s): Bit[] => [
        [s * 0.07, 1.12, 0.275, 0.06, 0.06, 0.02, 0xffb03c, 0.4],
      ]),
    ],
  },
  {
    at: [-0.24, 0.9, 0],
    bits: [
      [-0.3, 0.06, 0, 0.12, 0.86, 0.13, 0xb89868],
      [-0.3, 0, 0.03, 0.15, 0.1, 0.18, 0xfff6ec],
    ],
  },
  {
    at: [0.24, 0.9, 0],
    bits: [
      [0.3, 0.06, 0, 0.12, 0.86, 0.13, 0xb89868],
      [0.3, 0, 0.03, 0.15, 0.1, 0.18, 0xfff6ec],
    ],
  },
  { at: [-0.12, 0.36, 0], bits: [[-0.13, 0, 0.02, 0.14, 0.38, 0.2, 0xb89868]] },
  { at: [0.12, 0.36, 0], bits: [[0.13, 0, 0.02, 0.14, 0.38, 0.2, 0xb89868]] },
])
// Who lives at the zoo. Same columns as species.ts; z is the zoo and nowhere else.
export const residents = `
Polar bear|z|*|3|1.3|bear k=fff u=eee h=fff l=eed i=eee|Swims for fun, in front of an audience, and knows it.
Grizzly bear|z|*|3|1.35|bear k=864 u=975 h=975 l=543 i=ba8|Has a stream of its own. Stands in it and thinks.
Harbor seal|z|*|2|1|seal|Turns upside down to look at you. It’s hard to say who’s visiting whom.
African lion|z|*|3|1.15|lion k=ca6 u=ec9 h=ca6 l=b95 q=643 M=743|Asleep about twenty hours a day. Finals week, all year.
Reticulated giraffe|z|*|3|1.25|giraffe k=c84 u=fdb h=c84 l=ec9 o=643 q=432 A=643|Its tongue is a foot and a half long and mostly used on trees.
Red panda|z|*|4|0.8|coon k=b42 u=322 h=c53 m=fff l=322 t=c53 q=ea8 y=fff|The original panda. Named first, famous second.
White-handed gibbon|z|*|3|0.95|gibbon|Sings duets across the whole neighborhood before breakfast.
Meerkat|z|*|2|0.8|meerkat|Somebody’s always on lookout. Today that’s this one.
Aardvark|z|*|4|0.95|vark k=ba9 u=cba h=ca9 l=987 i=eba|First in the dictionary, last out of bed.
Crested porcupine|z|*|3|0.85|hog k=322 u=433 h=433 x=fff l=222|Rattles its tail before it does anything about you.
Red-footed tortoise|z|*|2|0.8|turtle k=433 r=322 h=433 s=e42 o=ea6 u=ca7|In no hurry since about 1990.
American flamingo|z|*|2|1|crane k=f75 u=f87 h=f86 c=f86 N=f86 w=e54 b=222 l=f9a|Pink from the shrimp. These ones never ended up on Bascom Hill.
Chilean flamingo|z|*|2|0.92|crane k=fba u=fcc h=fcb c=fcb N=fcb w=f76 b=322 l=988|Paler, with gray legs and pink knees. Yes, those are ankles.
African penguin|z|*|2|0.85|penguin|Brays like a donkey. That’s its real voice.
Zoo badger|z|*|4|0.95|badger k=998 u=dcb h=445 c=fff y=fff l=223 a=c12|Two of these were named Dekker and Kaminsky. Good hands, both of them.
Pygmy goat|z|*|1|0.75|goat k=876 u=fff h=322 l=222 A=ca8 i=fff|Will eat your map.
Koi|z|*|1|0.7|koi|Follows you along the edge, in case.
`
special_("koi", () => [
  {
    at: [0, 0.2, 0],
    bits: [
      [0, 0, 0, 0.3, 0.3, 0.9, 0xfff6ec],
      [0, 0.2, 0.2, 0.31, 0.12, 0.3, 0xff6a2a],
      [0, 0.2, -0.2, 0.31, 0.12, 0.24, 0xff6a2a],
      [0, 0.06, -0.58, 0.06, 0.3, 0.3, 0xffd8b8],
      ...two((s): Bit[] => [[s * 0.14, 0.18, 0.36, 0.04, 0.07, 0.07, ink]]),
    ],
  },
  none,
  none,
  none,
  none,
  none,
])
