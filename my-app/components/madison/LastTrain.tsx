// The last bus home, crossing the Monona causeway under the opening skyline.
function Bus({ x }: { x: number }) {
  return (
    <g transform={"translate(" + x + " 0)"}>
      {[0, 62].map((n) => (
        <g key={n} transform={"translate(" + n + " 0)"}>
          <path fill="#14112c" d="M0 3h2V1h55v2h2v18H0z" />
          <path fill="#efe6ee" d="M1 4h57v13H1z" />
          <path fill="#c92f3e" d="M1 14h57v3H1z" />
          <path fill="#ff7d78" d="M1 14h57v1H1z" />
          <path fill="#352952" d="M2 6h55v7H2z" />
          {[3, 12, 21, 30, 39, 48].map((w, i) => (
            <g key={w}>
              <path
                fill={(i + n) % 4 ? "#ffd193" : "#c07983"}
                d={"M" + w + " 7h8v5h-8z"}
              />
              {(i + n) % 3 === 1 && (
                <path fill="#5a3450" d={"M" + (w + 3) + " 8h2v1h1v3h-4V9h1z"} />
              )}
            </g>
          ))}
          <path
            fill="#080817"
            d="M8 18h2v-1h4v1h2v4h-2v1h-4v-1H8zM42 18h2v-1h4v1h2v4h-2v1h-4v-1h-2z"
          />
          <path fill="#8a7ea0" d="M11 19h2v2h-2zM45 19h2v2h-2z" />
        </g>
      ))}
      <path fill="#231a3c" d="M58 4h5v14h-5zM59 3h1v15h-1zM61 3h1v15h-1z" />
      <path fill="#ffb84d" d="M106 2h13v2h-13z" />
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
          {[0, 172].map((x) => (
            <g key={x}>
              <Bus x={x} />
              <g transform={"translate(" + (x + 121) + " 0)"}>
                <path d="M-1 13h3v3h-3z" fill="#fffadc" />
                <path d="M2 13l44 -6v16l-44 -7z" fill="#fff1b7" opacity=".17" />
              </g>
            </g>
          ))}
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
