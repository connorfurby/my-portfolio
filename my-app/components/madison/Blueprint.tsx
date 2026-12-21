import { useState } from "react"

// Project an orbiting orthographic camera into the SVG viewbox. The landmark
// stays fixed at the origin, with a clear corridor on the lake-facing side.
export default function Blueprint({ seed }: { seed: number }) {
  const [angle, turn] = useState(-18)
  const [activity, show] = useState<number[]>([])
  const [status, report] = useState("")
  async function lights() {
    if (activity.length) {
      show([])
      report("")
      return
    }
    if (location.protocol === "file:") {
      report("Live activity needs the Next.js server.")
      return
    }
    report("Loading public activity…")
    try {
      const response = await fetch("/api/github", {
        signal: AbortSignal.timeout(7000),
      })
      if (!response.ok) throw Error()
      const { activityPulse, updatedAt } = await response.json()
      if (!activityPulse?.length) throw Error()
      show(activityPulse.map((day: { total: number }) => day.total))
      report(
        "Brighter windows show busier days on GitHub. Updated " +
          new Date(updatedAt).toLocaleDateString() +
          ".",
      )
    } catch {
      report("GitHub unavailable. Showing the seeded city.")
    }
  }
  const peak = Math.max(1, ...activity)
  const a = (angle * Math.PI) / 180
  let state = seed
  function random() {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
  const boxes = []
  for (let z = -3; z <= 3; z++)
    for (let x = -6; x <= 6; x++) {
      if (Math.abs(x) < 2 && z >= -1) continue
      boxes.push({
        x: 36 * x,
        z: z * 34,
        w: 14 + random() * 16,
        h: 14 + random() * (z > 0 ? 36 : 91),
      })
    }
  function point(x: number, y: number, z: number) {
    const depth = x * Math.sin(a) + z * Math.cos(a)
    return [300 + x * Math.cos(a) - z * Math.sin(a), 233 + depth * 0.35 - y]
  }
  boxes.sort((l, r) => (l.x - r.x) * Math.sin(a) + (l.z - r.z) * Math.cos(a))
  return (
    <div className="model">
      <svg
        viewBox="0 0 600 365"
        role="img"
        aria-label="Procedural 3D wireframe of the Capitol and surrounding blocks"
      >
        <g stroke="#594978" strokeWidth=".7">
          {Array.from({ length: 25 }, (_, j) => {
            const i = 20 * j - 240
            return (
              <path
                key={j}
                d={
                  "M" +
                  point(i, 0, -160) +
                  "L" +
                  point(i, 0, 160) +
                  "M" +
                  point(-240, 0, i * 0.66) +
                  "L" +
                  point(240, 0, i * 0.66)
                }
              />
            )
          })}
        </g>
        <g stroke="#b09cff" strokeWidth=".8" fill="#14122e">
          {boxes.map(({ x, z, w, h }, i) => {
            const ring = (y: number) =>
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([u, v]) => point(x + (u * w) / 2, y, z + v * 13))
            const bottom = ring(0),
              roof = ring(h)
            return (
              <g key={i}>
                {[0, 1, 2, 3].map((n) => {
                  const m = (n + 1) % 4
                  return (
                    <polygon
                      key={n}
                      points={[bottom[n], bottom[m], roof[m], roof[n]].join(
                        " ",
                      )}
                    />
                  )
                })}
                <polygon points={roof.join(" ")} fill="#393060" />
                {Array.from({ length: Math.floor(h / 8) }, (_, row) => (
                  <polyline
                    key={row}
                    points={ring(6 + row * 8)
                      .slice(2)
                      .join(" ")}
                    stroke={activity.length ? "#ffca8d" : "#c2b7ff"}
                    opacity={
                      activity.length
                        ? 0.12 +
                          (0.88 *
                            activity[
                              (x / 36 + 6 + 13 * (z / 34 + 3)) % activity.length
                            ]) /
                            peak
                        : 1
                    }
                    strokeDasharray={activity.length ? "2 2" : "1 3"}
                  />
                ))}
              </g>
            )
          })}
        </g>
        <g stroke="#ffc49f" fill="#251b36" strokeWidth="1.2">
          <path d="M243 230V191H274V148Q274 112 300 94Q326 112 326 148V191H357V230ZM300 94V76M270 148H330M267 190H333M274 157H326M254 198H346" />
          {Array.from({ length: 9 }, (_, j) => (
            <path
              key={j}
              d={
                "M" + (277 + j * 5.7) + " 157v32M" + (255 + j * 11) + " 198v32"
              }
            />
          ))}
        </g>
      </svg>
      <label>
        Orbit{" "}
        <input
          type="range"
          min="-65"
          max="65"
          value={angle}
          onChange={(e) => turn(+e.target.value)}
        />
        <output>{angle}°</output>
      </label>
      <button
        className="activity"
        onClick={lights}
        disabled={status.startsWith("Loading")}
        aria-pressed={!!activity.length}
      >
        {activity.length ? "Reset lights" : "Light with GitHub activity"}
      </button>
      <div role="status">{status}</div>
    </div>
  )
}
