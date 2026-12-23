export const toolTabs = [
  ["terminal", "Terminal"],
  ["github", "GitHub"],
  ["spotify", "Spotify"],
  ["linkedin", "LinkedIn"],
  ["ai-chat", "AI Chat"],
] as const

export function requestedTool() {
  return toolTabs.find(([key]) => window.location.hash === "#tools-" + key)?.[0]
}

const art = {
  terminal: (
    <>
      <path d="M1 2h14v11H9v1h3v1H4v-1h3v-1H1z" />
      <path fill="#14122c" d="M2 4h12v8H2z" />
      <path d="M4 6h2v1h1v2H6v1H4V9h1V7H4z" />
      <path className="wink" fill="#ffcd87" d="M8 9h4v1H8z" />
    </>
  ),
  github: (
    <>
      <path d="M4 4h2v8H4zm7 1h2v4h-2v1H6V8h5z" />
      <path fill="#ffce88" d="M3 1h4v4H3zm0 10h4v4H3z" />
      <path className="pulseNode" d="M10 2h4v4h-4z" />
    </>
  ),
  spotify: (
    <>
      <path d="M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2z" />
      <path
        fill="#171432"
        d="M5 3h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V5h1V4h1z"
      />
      <path fill="#ff97ba" d="M6 6h4v4H6z" />
      <path
        className="vinyl"
        d="M4 6h1V5h1V4h2v1H6v1H5v2H4zm7 3h1v2h-2v1H8v-1h2v-1h1z"
      />
    </>
  ),
  linkedin: (
    <>
      <path d="M2 1h10v2h2v12H2z" />
      <path
        fill="#181632"
        d="M4 3h4v4H4zm5 1h2v1H9zm0 2h3v1H9zM4 9h8v1H4zm0 2h6v1H4z"
      />
      <path fill="#ffd09a" className="reader" d="M1 8h14v2H1z" />
    </>
  ),
  "ai-chat": (
    <>
      <path d="M7 2h2v2h4v2h2v6h-2v1H7v1H5v1H3v-3H1V6h2V4h4z" />
      <path fill="#ffca90" className="pulseNode" d="M6 1h4v2H6z" />
      <path fill="#191631" d="M3 6h10v5H3z" />
      <path className="eyes" fill="#9ff9df" d="M5 7h2v3H5zm4 0h2v3H9z" />
    </>
  ),
  color: (
    <>
      <path fill="#ac99ff" d="M1 3h6v6H1z" />
      <path fill="#ffa1b4" d="M7 1h6v6H7z" />
      <path fill="#8ae6c9" d="M3 9h6v6H3z" />
      <path fill="#ffd18e" d="M9 7h6v6H9z" />
    </>
  ),
  menu: <path d="M1 2h14v2H1zm0 5h14v2H1zm0 5h10v2H1z" />,
  close: (
    <path d="M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z" />
  ),
  arrow: <path d="M4 2h10v10h-2V6h-2v2H8v2H6v2H4v2H2v-3h2V9h2V7h2V5h2V4H4z" />,
  compass: (
    <>
      <path d="M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2z" />
      <path
        fill="#171432"
        d="M5 3h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V5h1V4h1z"
      />
      <path fill="#ff8a7a" d="M11 4v2h-1v2H8V6h2V5h1z" />
      <path fill="#ffe1ad" d="M5 12v-2h1V8h2v2H6v1H5z" />
    </>
  ),
  search: (
    <path
      fillRule="evenodd"
      d="M3 1h7v2h2v7h-1v1h2v2h2v2h-3v-2h-2v-2H9v1H3v-2H1V3h2zm1 2v1H3v5h1v1h5V9h1V4H9V3z"
    />
  ),
}

export function Pixel({ name }: { name: keyof typeof art }) {
  return (
    <svg
      aria-hidden="true"
      className={"bit bit-" + name}
      viewBox="0 0 16 16"
      width="20"
      height="20"
      shapeRendering="crispEdges"
      fill="currentColor"
    >
      {art[name]}
    </svg>
  )
}
