import { Vista } from "./World"
// Each row is a scanline. Keep the artwork crisp at small sizes.
const tiles = {
  work: [
    "..aaaaaaaaaa..",
    ".awwwwwwwwwwa.",
    ".adbbbbbbbbda.",
    ".adbccbbbbbaa.",
    ".adbbccbbbbaa.",
    ".adbccbyyybaa.",
    ".adbbbbbbbbaa.",
    ".aaaaaaaaaaaa.",
    ".apppppppyyya.",
    "..aaaaaaaaaa..",
    ".....pppp.....",
    "...aaaaaaaa...",
  ],
  career: [
    "....yyyyyy....",
    "...yp....py...",
    "..yyyyyyyyyy..",
    ".ywwyyyyyyyyy.",
    "yppppppppppppy",
    "ypppppwwpppppy",
    "dyyyyyyyyyyyyd",
    ".pppppyyppppp.",
    ".pccccccccccp.",
    ".pppppppppppp.",
  ],
  school: [
    "......yy......",
    "....yyyyyy....",
    "..yyyyyyyyyy..",
    "yyyyyyyyyyyyyy",
    "..yyyyyyyyyyw.",
    "...pyyyyyyp.w.",
    "...ppppyppp.w.",
    "...ppppppppcw.",
    "...pppppppp.c.",
    "....pppppp..c.",
  ],
  skills: [
    "...a.a.a.a....",
    ".pppppppppppp.",
    ".paaaaaaaaaap.",
    "apabbwwbbbaapa",
    ".pabbwwbbbaap.",
    "apabbbbccbaapa",
    ".pabbbbccbaap.",
    "apabbbbbbbaapa",
    ".paaaaaaaaaap.",
    ".pppppppppppp.",
    "...a.a.a.a....",
  ],
  play: [
    ".....aaaa.....",
    "....a....a....",
    "....a.........",
    "..aaaaaaaaaa..",
    ".awwwwwwwwwwa.",
    ".awbdwwwwywwa.",
    "awdddwwwcwpwwa",
    "awwbdwwwwwwwwa",
    "awwwaaaaaawwwa",
    "aaap......paaa",
    "ppp........ppp",
  ],
  tools: [
    "....c...c.....",
    ".....c.c......",
    "....ccccc.....",
    "...ccccccc....",
    "..ccdcccdcc...",
    ".ccccccccccc..",
    ".c.cccccccc.c.",
    ".c.c......c.c.",
    "..c........c..",
  ],
  mail: [
    ".....pp..pp...",
    "....pwwppppp..",
    "....pppppppp..",
    ".....pppppp...",
    "..aaa.pppp.aaa",
    ".awwwaappaawwa",
    ".aywwwwaawwwya",
    ".ayywwwwwwwyya",
    ".awyyyyyyyywwa",
    ".awwwyyyywwwwa",
    ".awyywwwwyywwa",
    ".aaaaaaaaaaaaa",
  ],
}
const colors: Record<string, string> = {
  a: "var(--iris)",
  b: "#302750",
  d: "#121127",
  w: "#fff1d7",
  p: "#fb829c",
  c: "#7addd6",
  y: "#ffbd72",
}
export default function Sprite({ tile }: { tile: keyof typeof tiles }) {
  const paths: Record<string, string> = {}
  tiles[tile].forEach((line, y) =>
    line.split("").forEach((v, x) => {
      if (v !== ".")
        paths[v] = (paths[v] || "") + "M" + x + " " + y + "h1v1h-1Z"
    }),
  )
  return (
    <svg
      className={"tile tile-" + tile}
      aria-hidden
      viewBox="0 0 14 12"
      shapeRendering="crispEdges"
    >
      {Object.entries(paths).map(([v, d]) => (
        <path fill={colors[v]} key={v} d={d} />
      ))}
    </svg>
  )
}

// Keep a single accessible heading while the visual letters move independently.
export function ChapterTitle({
  title,
  tile,
}: {
  title: string
  tile: keyof typeof tiles
}) {
  return (
    <>
      <Vista
        scene={
          (
            {
              work: "state",
              career: "bascom",
              school: "morgridge",
              skills: "observatory",
              play: "randall",
              mail: "ice",
              tools: "carillon",
            } as const
          )[tile]
        }
      />
      <h2 aria-label={title}>
        <b aria-hidden className="letterRun">
          {title.split("").map((char, i) => (
            <i
              key={i}
              style={{ "--phase": i / title.length } as React.CSSProperties}
            >
              {char === " " ? "\u00a0" : char}
            </i>
          ))}
          <span>.</span>
        </b>
        <Sprite tile={tile} />
      </h2>
    </>
  )
}
