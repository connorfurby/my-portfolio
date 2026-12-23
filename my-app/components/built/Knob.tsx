import type { CSSProperties } from "react"

export default function Knob({
  name,
  min,
  max,
  value,
  set,
  step = 1,
  unit = "",
}: {
  name: string
  min: number
  max: number
  value: number
  set: (v: number) => void
  step?: number
  unit?: string
}) {
  return (
    <label>
      <span>{name}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={
          {
            "--level": ((value - min) / (max - min)) * 100 + "%",
          } as CSSProperties
        }
        onChange={(e) => set(Number(e.target.value))}
      />
      <output>{Math.round(value) + unit}</output>
    </label>
  )
}
