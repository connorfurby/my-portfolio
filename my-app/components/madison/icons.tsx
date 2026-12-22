// Icons on an 11-pixel grid, drawn to match the city. The names follow Lucide.
type Props = { size?: number; className?: string }
const glyph = (d: string) =>
  function Bit({ size = 22, className }: Props) {
    return (
      <svg
        className={"bitIcon" + (className ? " " + className : "")}
        width={size}
        height={size}
        viewBox="0 0 11 11"
        shapeRendering="crispEdges"
        fill="currentColor"
        aria-hidden
      >
        <path d={d} />
      </svg>
    )
  }
export const ArrowUpRight = glyph(
  "M2 1h8v1H2zM2 2h8v1H2zM6 3h4v1H6zM5 4h5v1H5zM4 5h3v1H4zM8 5h2v1H8zM3 6h3v1H3zM8 6h2v1H8zM2 7h3v1H2zM8 7h2v1H8zM1 8h3v1H1zM1 9h2v1H1z",
)
export const ArrowRight = glyph(
  "M5 1h2v1H5zM5 2h3v1H5zM6 3h3v1H6zM1 4h9v1H1zM1 5h10v1H1zM1 6h9v1H1zM6 7h3v1H6zM5 8h3v1H5zM5 9h2v1H5z",
)
export const ArrowUp = glyph(
  "M5 1h1v1H5zM4 2h3v1H4zM3 3h5v1H3zM2 4h7v1H2zM1 5h3v1H1zM5 5h1v1H5zM7 5h3v1H7zM5 6h1v1H5zM5 7h1v1H5zM5 8h1v1H5zM5 9h1v1H5z",
)
export const Check = glyph(
  "M9 1h2v1H9zM8 2h3v1H8zM7 3h3v1H7zM0 4h2v1H0zM6 4h3v1H6zM0 5h3v1H0zM5 5h3v1H5zM1 6h6v1H1zM2 7h4v1H2zM3 8h2v1H3z",
)
export const X = glyph(
  "M1 1h2v1H1zM8 1h2v1H8zM1 2h3v1H1zM7 2h3v1H7zM2 3h3v1H2zM6 3h3v1H6zM3 4h5v1H3zM4 5h3v1H4zM3 6h5v1H3zM2 7h3v1H2zM6 7h3v1H6zM1 8h3v1H1zM7 8h3v1H7zM1 9h2v1H1zM8 9h2v1H8z",
)
export const Plus = glyph(
  "M4 1h3v1H4zM4 2h3v1H4zM4 3h3v1H4zM1 4h9v1H1zM1 5h9v1H1zM1 6h9v1H1zM4 7h3v1H4zM4 8h3v1H4zM4 9h3v1H4z",
)
export const Minus = glyph("M1 4h9v1H1zM1 5h9v1H1zM1 6h9v1H1z")
export const ChevronRight = glyph(
  "M3 1h2v1H3zM3 2h3v1H3zM4 3h3v1H4zM5 4h3v1H5zM6 5h3v1H6zM5 6h3v1H5zM4 7h3v1H4zM3 8h3v1H3zM3 9h2v1H3z",
)
export const ChevronLeft = glyph(
  "M6 1h2v1H6zM5 2h3v1H5zM4 3h3v1H4zM3 4h3v1H3zM2 5h3v1H2zM3 6h3v1H3zM4 7h3v1H4zM5 8h3v1H5zM6 9h2v1H6z",
)
export const BookOpen = glyph(
  "M1 1h4v1H1zM6 1h4v1H6zM0 2h1v1H0zM4 2h3v1H4zM10 2h1v1H10zM0 3h1v1H0zM2 3h1v1H2zM5 3h1v1H5zM8 3h1v1H8zM10 3h1v1H10zM0 4h1v1H0zM3 4h1v1H3zM5 4h1v1H5zM7 4h1v1H7zM10 4h1v1H10zM0 5h1v1H0zM2 5h1v1H2zM5 5h1v1H5zM8 5h1v1H8zM10 5h1v1H10zM0 6h1v1H0zM3 6h1v1H3zM5 6h1v1H5zM7 6h1v1H7zM10 6h1v1H10zM0 7h1v1H0zM5 7h1v1H5zM10 7h1v1H10zM1 8h3v1H1zM5 8h1v1H5zM7 8h3v1H7zM4 9h3v1H4z",
)
export const FileSearch = glyph(
  "M1 0h6v1H1zM1 1h1v1H1zM6 1h2v1H6zM1 2h1v1H1zM3 2h2v1H3zM7 2h1v1H7zM1 3h1v1H1zM7 3h1v1H7zM1 4h1v1H1zM3 4h2v1H3zM1 5h1v1H1zM5 5h4v1H5zM1 6h1v1H1zM4 6h1v1H4zM9 6h1v1H9zM1 7h1v1H1zM4 7h1v1H4zM9 7h1v1H9zM1 8h4v1H1zM9 8h1v1H9zM5 9h4v1H5zM9 10h2v1H9z",
)
export const HeartPulse = glyph(
  "M1 1h3v1H1zM7 1h3v1H7zM0 2h5v1H0zM6 2h5v1H6zM0 3h11v1H0zM0 4h1v1H0zM2 4h1v1H2zM4 4h3v1H4zM8 4h3v1H8zM2 5h1v1H2zM5 5h1v1H5zM8 5h1v1H8zM1 6h3v1H1zM7 6h3v1H7zM2 7h3v1H2zM6 7h3v1H6zM3 8h5v1H3zM4 9h3v1H4zM5 10h1v1H5z",
)
export const UserRound = glyph(
  "M3 0h5v1H3zM2 1h1v1H2zM8 1h1v1H8zM2 2h1v1H2zM4 2h1v1H4zM6 2h1v1H6zM8 2h1v1H8zM2 3h1v1H2zM8 3h1v1H8zM3 4h5v1H3zM2 6h7v1H2zM1 7h9v1H1zM1 8h9v1H1zM1 9h9v1H1z",
)
export const Users = glyph(
  "M1 1h3v1H1zM7 1h3v1H7zM1 2h3v1H1zM7 2h3v1H7zM1 3h3v1H1zM7 3h3v1H7zM0 5h5v1H0zM6 5h5v1H6zM0 6h5v1H0zM6 6h5v1H6zM0 7h5v1H0zM6 7h5v1H6zM0 8h5v1H0zM6 8h5v1H6z",
)
export const CalendarDays = glyph(
  "M2 0h1v1H2zM8 0h1v1H8zM0 1h11v1H0zM0 2h1v1H0zM10 2h1v1H10zM0 3h11v1H0zM0 4h1v1H0zM10 4h1v1H10zM0 5h1v1H0zM2 5h2v1H2zM5 5h2v1H5zM8 5h1v1H8zM10 5h1v1H10zM0 6h1v1H0zM10 6h1v1H10zM0 7h1v1H0zM2 7h2v1H2zM5 7h2v1H5zM10 7h1v1H10zM0 8h1v1H0zM10 8h1v1H10zM0 9h11v1H0z",
)
export const Monitor = glyph(
  "M0 0h11v1H0zM0 1h1v1H0zM10 1h1v1H10zM0 2h1v1H0zM2 2h1v1H2zM10 2h1v1H10zM0 3h1v1H0zM3 3h1v1H3zM10 3h1v1H10zM0 4h1v1H0zM2 4h1v1H2zM5 4h3v1H5zM10 4h1v1H10zM0 5h1v1H0zM10 5h1v1H10zM0 6h11v1H0zM4 7h3v1H4zM2 8h7v1H2z",
)
export const RotateCcw = glyph(
  "M1 1h1v1H1zM4 1h4v1H4zM1 2h3v1H1zM8 2h2v1H8zM1 3h3v1H1zM9 3h1v1H9zM1 4h4v1H1zM9 4h1v1H9zM9 5h1v1H9zM1 6h1v1H1zM9 6h1v1H9zM1 7h2v1H1zM8 7h2v1H8zM2 8h2v1H2zM7 8h2v1H7zM3 9h5v1H3z",
)
export const Shuffle = glyph(
  "M8 1h1v1H8zM0 2h3v1H0zM6 2h4v1H6zM3 3h1v1H3zM5 3h1v1H5zM8 3h1v1H8zM4 4h1v1H4zM4 6h1v1H4zM3 7h1v1H3zM5 7h1v1H5zM8 7h1v1H8zM0 8h3v1H0zM6 8h4v1H6zM8 9h1v1H8z",
)
export const MapPin = glyph(
  "M3 0h5v1H3zM2 1h7v1H2zM2 2h2v1H2zM7 2h2v1H7zM2 3h2v1H2zM7 3h2v1H7zM2 4h7v1H2zM3 5h5v1H3zM3 6h5v1H3zM4 7h3v1H4zM5 8h1v1H5zM2 10h7v1H2z",
)
export const Pause = glyph(
  "M2 1h3v1H2zM6 1h3v1H6zM2 2h3v1H2zM6 2h3v1H6zM2 3h3v1H2zM6 3h3v1H6zM2 4h3v1H2zM6 4h3v1H6zM2 5h3v1H2zM6 5h3v1H6zM2 6h3v1H2zM6 6h3v1H6zM2 7h3v1H2zM6 7h3v1H6zM2 8h3v1H2zM6 8h3v1H6zM2 9h3v1H2zM6 9h3v1H6z",
)
export const Play = glyph(
  "M2 1h2v1H2zM2 2h4v1H2zM2 3h6v1H2zM2 4h8v1H2zM2 5h9v1H2zM2 6h8v1H2zM2 7h6v1H2zM2 8h4v1H2zM2 9h2v1H2z",
)
export const Code2 = glyph(
  "M6 1h1v1H6zM2 2h1v1H2zM6 2h1v1H6zM9 2h1v1H9zM1 3h2v1H1zM5 3h1v1H5zM9 3h2v1H9zM0 4h2v1H0zM5 4h1v1H5zM10 4h1v1H10zM0 5h1v1H0zM5 5h1v1H5zM10 5h1v1H10zM0 6h2v1H0zM4 6h1v1H4zM9 6h2v1H9zM1 7h2v1H1zM4 7h1v1H4zM8 7h2v1H8zM2 8h1v1H2zM4 8h1v1H4zM8 8h1v1H8z",
)
export const Moon = glyph(
  "M4 0h4v1H4zM2 1h3v1H2zM1 2h3v1H1zM1 3h2v1H1zM0 4h3v1H0zM10 4h1v1H10zM0 5h3v1H0zM9 5h2v1H9zM1 6h3v1H1zM8 6h2v1H8zM1 7h9v1H1zM2 8h7v1H2zM4 9h3v1H4z",
)
export const Sun = glyph(
  "M5 0h1v1H5zM1 1h1v1H1zM5 1h1v1H5zM9 1h1v1H9zM2 2h1v1H2zM8 2h1v1H8zM4 3h3v1H4zM3 4h5v1H3zM0 5h2v1H0zM3 5h5v1H3zM9 5h2v1H9zM3 6h5v1H3zM4 7h3v1H4zM2 8h1v1H2zM8 8h1v1H8zM1 9h1v1H1zM5 9h1v1H5zM9 9h1v1H9zM5 10h1v1H5z",
)
export const Mail = glyph(
  "M0 1h11v1H0zM0 2h2v1H0zM9 2h2v1H9zM0 3h1v1H0zM2 3h1v1H2zM8 3h1v1H8zM10 3h1v1H10zM0 4h1v1H0zM3 4h1v1H3zM7 4h1v1H7zM10 4h1v1H10zM0 5h1v1H0zM4 5h1v1H4zM6 5h1v1H6zM10 5h1v1H10zM0 6h1v1H0zM5 6h1v1H5zM10 6h1v1H10zM0 7h1v1H0zM10 7h1v1H10zM0 8h11v1H0z",
)
export const Copy = glyph(
  "M0 0h7v1H0zM0 1h1v1H0zM6 1h1v1H6zM0 2h1v1H0zM6 2h1v1H6zM0 3h1v1H0zM4 3h7v1H4zM0 4h1v1H0zM4 4h1v1H4zM10 4h1v1H10zM0 5h1v1H0zM4 5h1v1H4zM10 5h1v1H10zM0 6h5v1H0zM10 6h1v1H10zM4 7h1v1H4zM10 7h1v1H10zM4 8h1v1H4zM10 8h1v1H10zM4 9h7v1H4z",
)
export const Maximize2 = glyph(
  "M1 1h4v1H1zM6 1h4v1H6zM1 2h2v1H1zM8 2h2v1H8zM1 3h1v1H1zM3 3h1v1H3zM7 3h1v1H7zM9 3h1v1H9zM1 4h1v1H1zM9 4h1v1H9zM1 6h1v1H1zM9 6h1v1H9zM1 7h1v1H1zM3 7h1v1H3zM7 7h1v1H7zM9 7h1v1H9zM1 8h2v1H1zM8 8h2v1H8zM1 9h4v1H1zM6 9h4v1H6z",
)
export const Github = glyph(
  "M1 0h1v1H1zM9 0h1v1H9zM1 1h2v1H1zM8 1h2v1H8zM1 2h9v1H1zM1 3h9v1H1zM1 4h2v1H1zM4 4h3v1H4zM8 4h2v1H8zM1 5h9v1H1zM2 6h7v1H2zM4 7h3v1H4zM1 8h1v1H1zM4 8h3v1H4zM2 9h5v1H2zM4 10h3v1H4z",
)
export const Linkedin = glyph(
  "M0 0h11v1H0zM0 1h2v1H0zM4 1h7v1H4zM0 2h2v1H0zM4 2h7v1H4zM0 3h11v1H0zM0 4h2v1H0zM4 4h2v1H4zM10 4h1v1H10zM0 5h2v1H0zM4 5h2v1H4zM7 5h2v1H7zM0 6h2v1H0zM4 6h2v1H4zM7 6h2v1H7zM0 7h2v1H0zM4 7h2v1H4zM7 7h2v1H7zM0 8h2v1H0zM4 8h2v1H4zM7 8h2v1H7zM0 9h11v1H0z",
)
export const ArrowLeft = glyph(
  "M4 1h2v1H4zM3 2h3v1H3zM2 3h3v1H2zM1 4h9v1H1zM0 5h10v1H0zM1 6h9v1H1zM2 7h3v1H2zM3 8h3v1H3zM4 9h2v1H4z",
)
export const Speaker = glyph(
  "M4 1h2v1H4zM3 2h3v1H3zM8 2h1v1H8zM0 3h6v1H0zM9 3h1v1H9zM0 4h6v1H0zM7 4h1v1H7zM9 4h1v1H9zM0 5h6v1H0zM7 5h1v1H7zM9 5h1v1H9zM0 6h6v1H0zM7 6h1v1H7zM9 6h1v1H9zM0 7h6v1H0zM9 7h1v1H9zM3 8h3v1H3zM8 8h1v1H8zM4 9h2v1H4z",
)
export const SpeakerOff = glyph(
  "M4 1h2v1H4zM3 2h3v1H3zM0 3h6v1H0zM7 3h1v1H7zM10 3h1v1h-1zM0 4h6v1H0zM8 4h2v1H8zM0 5h6v1H0zM8 5h2v1H8zM0 6h6v1H0zM7 6h1v1H7zM10 6h1v1h-1zM0 7h6v1H0zM3 8h3v1H3zM4 9h2v1H4z",
)
