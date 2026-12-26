import Mirror from "./Mirror"
import { petOf } from "./pets"
import type { Prize } from "./treasures"
import Turntable from "./Turntable"
import { topper } from "./tuning"
import { whole } from "./wardrobe"

// What a whole set wins, small.
export default function Won({ prize }: { prize: Prize }) {
  const [kind, id] = prize.id.split(":")
  if (kind === "pet")
    return (
      <Turntable
        bits={petOf(id)!.limbs.flatMap((l) => l.bits)}
        wide={44}
        high={44}
      />
    )
  if (kind === "top") return <Turntable bits={topper(id)} wide={44} high={44} />
  return (
    <Mirror
      look={whole({ [kind]: id, ...(kind === "back" ? { hat: "none" } : {}) })}
      wide={44}
      high={44}
      zoom={kind === "hat" ? 1.55 : 0.95}
      drop={kind === "hat" ? 34 : 0}
      yaw={kind === "back" ? 2.5 : -0.55}
    />
  )
}
