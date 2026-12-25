// How many wild ones there are, and how many have had their picture taken, for
// screens that don't need the whole list of them. scripts/wild/check.ts makes
// sure the number is right.
export const WILD = 417
export const metWild = () => {
  try {
    const v = JSON.parse(localStorage.getItem("madison-wild") ?? "{}")
    return v && typeof v === "object" ? Object.keys(v).length : 0
  } catch {
    return 0
  }
}
