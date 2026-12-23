// Whether the real sky is wanted. Apart from the sky itself, which is only
// fetched when it is.
const KEY = "madison-sky"
export const skyOn = () => {
  try {
    return localStorage.getItem(KEY) === "on"
  } catch {
    return false
  }
}
export const keepSky = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? "on" : "")
  } catch {}
}
