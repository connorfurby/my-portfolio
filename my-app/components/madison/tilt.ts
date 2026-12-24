// Steering by leaning the phone. Off until somebody asks for it, since some
// phones want to be asked first and most people don't want it.
const { max, min, abs } = Math
const KEY = "madison-tilt"
export const tilt = {
  on: false,
  // -1 to 1, right being positive.
  x: 0,
  can: () =>
    typeof DeviceOrientationEvent !== "undefined" &&
    matchMedia("(hover: none)").matches,
  async set(on: boolean) {
    if (on) {
      const ask = (
        DeviceOrientationEvent as unknown as {
          requestPermission?: () => Promise<string>
        }
      ).requestPermission
      try {
        if (ask && (await ask()) !== "granted") return false
      } catch {
        return false
      }
      addEventListener("deviceorientation", feel)
    } else removeEventListener("deviceorientation", feel)
    tilt.on = on
    tilt.x = 0
    try {
      if (on) localStorage.setItem(KEY, "1")
      else localStorage.removeItem(KEY)
    } catch {}
    return on
  },
}
// Which way is "sideways" depends on how the phone is being held.
function feel(e: DeviceOrientationEvent) {
  const turn = screen.orientation?.angle ?? (window.orientation as number) ?? 0,
    side =
      turn === 90
        ? e.beta
        : turn === 270 || turn === -90
          ? -(e.beta ?? 0)
          : e.gamma
  if (side === null) return
  const v = max(-1, min(1, side / 24)),
    want = abs(v) < 0.08 ? 0 : v
  tilt.x += (want - tilt.x) * 0.4
}
