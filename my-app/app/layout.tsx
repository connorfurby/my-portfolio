import "./globals.css"
import "./madison.css"
import "./arcade.css"
import "./orbit.css"
import "./shore.css"
import "./console.css"
import "./flight.css"
import "./cards.css"
import "./eggs.css"
import "./boards.css"
import type { Metadata } from "next"
import localFont from "next/font/local"
import { ThemeProvider } from "@/components/theme-provider"
import Navigation from "@/components/madison/Navigation"

const shoreline = localFont({
  src: "./fonts/Shoreline.woff",
  weight: "400",
  variable: "--font-shore",
  adjustFontFallback: false,
})
const pixel = localFont({
  src: "./fonts/GeistPixel-Square.woff2",
  weight: "400",
  variable: "--font-pixel",
})
const display = localFont({
  src: "./fonts/SpaceGrotesk-Bold.woff2",
  weight: "700",
  variable: "--font-grotesk",
})
const italic = localFont({
  src: "./fonts/LibreBaskerville-Italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-serif",
  preload: false,
})
const sans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-sans",
  weight: "100 900",
})
const mono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
})
export const metadata: Metadata = {
  metadataBase: new URL("https://www.connorfurby.com"),
  title: {
    default: "Connor Furby | Software Engineer",
    template: "%s | Connor Furby",
  },
  description:
    "Software engineer at UW-Madison building full-stack tools for student support, legal research and campus life.",
  openGraph: { images: ["/madison.png"] },
  icons: { icon: "/pixel.svg" },
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={[
          sans.variable,
          shoreline.variable,
          pixel.variable,
          mono.variable,
          display.variable,
          italic.variable,
        ].join(" ")}
      >
        <a className="skip" href="#main">
          Skip to content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
        >
          <Navigation />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
