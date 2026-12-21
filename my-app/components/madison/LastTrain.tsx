// A looping elevated train in front of the same skyline as the opening shot.
function Car({ x }: { x: number }) {
  return (
    <g transform={"translate(" + x + " 0)"}>
      <path fill="#14112c" d="M0 4h2V2h5V0h59v2h4v2h2v18H0z" />
      <path fill="#81749b" d="M2 5h68v12H2z" />
      <path fill="#dad0c4" d="M4 4h64v2H4z" />
      <path fill="#352952" d="M2 7h68v7H2z" />
      <path fill="#ff8a72" d="M2 15h68v2H2z" />
      {[5, 16, 27, 38, 49, 60].map((n, i) => (
        <g key={n}>
          <path
            fill={i === 2 ? "#c07983" : "#ffc38a"}
            d={"M" + n + " 8h8v5h-8z"}
          />
          <path fill="#37274c" d={"M" + (n + 4) + " 8h1v5h-1z"} />
        </g>
      ))}
      <path fill="#080817" d="M5 19h11v5H5zm51 0h11v5H56zM72 17h2v3h-2z" />
    </g>
  )
}
export default function LastTrain() {
  return (
    <div className="railway" aria-hidden>
      <div className="afterglow" />
      <svg
        viewBox="0 0 720 128"
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
      >
        <g fill="#1e1839">
          {Array.from({ length: 29 }, (_, i) => (
            <path
              key={i}
              transform={
                "translate(" + i * 26 + " " + (78 - ((i * 23) % 24)) + ")"
              }
              d="M10 0h2v6h3v4h3v4h-3v3h5v4h3v4h-5v3h5v4h3v33H0V32h3v-5h4v-3H2v-4h3v-4h3v-3H5V9h3V6h2z"
            />
          ))}
        </g>
        <g className="locomotive">
          {[0, 74, 148, 222].map((x) => (
            <Car key={x} x={x} />
          ))}
          <path d="M291 13h4v3h-4z" fill="#fffadc" />
          <path d="M295 13l44 -6v16l-44 -7z" fill="#fff1b7" opacity=".17" />
        </g>
        <path d="M0 93h720v3H0z" fill="#684770" />
        <path d="M0 96h720v7H0zM0 121h720v7H0z" fill="#0b0b19" />
        <g fill="#0b0b19">
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              transform={"translate(" + i * 63 + " 102)"}
              d="M0 0h30v4h-4v4h-4v20H8V8H4V4H0z"
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
