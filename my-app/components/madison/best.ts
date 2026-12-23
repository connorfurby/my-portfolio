// High scores, kept in this browser.
export const read = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}
// Keeps the higher of the two, and says what it is.
export function won(id: string, score: number) {
  const key = "madison-best-" + id,
    was = read(key),
    now = Math.max(was, score)
  try {
    if (now > was) localStorage.setItem(key, String(now))
  } catch {}
  return now
}
// One more of something.
export const add = (id: string) => won(id, read("madison-best-" + id) + 1)
