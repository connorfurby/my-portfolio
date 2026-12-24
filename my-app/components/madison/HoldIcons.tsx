export const Scrap = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 9 9" width={size} shapeRendering="crispEdges" aria-hidden>
    <path fill="#8f88a0" d="M3 0h3v1h2v2h1v3H8v2H6v1H3V8H1V6H0V3h1V1h2z" />
    <path fill="#e8e4ee" d="M3 1h3v1h1v1H3v3H2V2h1z" />
    <path fill="#1a1433" d="M4 3h2v3H4V5H3V4h1z" />
  </svg>
)
export const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 9 9" width="18" shapeRendering="crispEdges" aria-hidden>
    <path
      fill={on ? "#ffd04a" : "#4a4270"}
      d="M4 0h1v2h1v1h3v1H8v1H7v2h1v2H7V8H6V7H3v1H2v1H1V7h1V5H1V4H0V3h3V2h1z"
    />
  </svg>
)
