// How well somebody did, out of three, small.
const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 9 9" shapeRendering="crispEdges" data-on={on} aria-hidden>
    <path d="M4 0h1v2h1v1h3v1H8v1H7v1h1v3H6V8H3v1H1V6h1V5H1V4H0V3h3V2h1z" />
  </svg>
)
export const Stars = ({ n }: { n: number }) => (
  <span className="wildStars" role="img" aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((i) => (
      <Star key={i} on={n >= i} />
    ))}
  </span>
)
