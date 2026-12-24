// How far along the city is, for the loader. Each part of the work says when it
// is done, and the number only ever goes up.
let at = 0
const all = new Set<(n: number) => void>()
export const reach = (n: number) => {
  if (n <= at) return
  at = Math.min(1, n)
  all.forEach((tell) => tell(at))
}
export const watch = (tell: (n: number) => void) => {
  all.add(tell)
  tell(at)
  return () => void all.delete(tell)
}
