// The outline and height of every building, straight from the map file.
export type Plan = { p: [number, number][]; tall: number }
let loading: Promise<Plan[]> | null = null
export const fetchPlans = () =>
  (loading ??= fetch("/map/madison.bin")
    .then((r) => r.arrayBuffer())
    .then((data) => {
      const v = new DataView(data),
        out: Plan[] = []
      let at = 4
      for (let i = 0; i < v.getUint16(0, true); i++) {
        const n = v.getUint8(at),
          tall = v.getUint16(at + 2, true) / 10,
          p: [number, number][] = []
        at += 4
        for (let k = 0; k < n; k++, at += 4)
          p.push([v.getInt16(at, true) / 4, v.getInt16(at + 2, true) / 4])
        out.push({ p, tall })
      }
      return out
    })
    .catch((e) => {
      loading = null
      throw e
    }))
