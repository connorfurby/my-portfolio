import Ink from "@/components/built/Ink"
import Sight from "@/components/built/Sight"
import { ArrowLeft, ArrowRight } from "@/components/madison/icons"

export const metadata = {
  title: "How I built Madison",
  description:
    "Real map data, one long camera move, 67 inks and a table of what can be seen from where. How the city on this site works.",
  alternates: { canonical: "/built" },
  openGraph: { images: ["/imgs/built/state.webp"] },
}
export default function Built() {
  return (
    <main className="case built wide" id="main">
      <a className="inlineLink" href="/">
        <ArrowLeft size={18} /> Back to the city
      </a>
      <h1>
        How I built Madison<span>.</span>
      </h1>
      <p className="lede">
        The homepage is a real-time 3D city that runs in a browser tab, on a
        phone, from a scroll bar. It is 2,588 building outlines, 4,310 trees and
        about a million and a half triangles. This is how it stays fast, and
        what went wrong on the way.
      </p>

      <section>
        <h2>Start from a real map</h2>
        <p>
          Every block comes from OpenStreetMap. A script turns footprints,
          heights, streets, lawns and shorelines into a few small files, about
          375 KB in all, and the city is put together from those in a web worker
          while the page stays scrollable.
        </p>
        <p>
          A footprint pushed up into a box is enough for a building three
          streets away. It isn’t enough for one you walk past. The places along
          the rides, like Morgridge Hall, the Terrace, Camp Randall and my old
          dorm, are modelled in code from photos, down to the stairs.
        </p>
      </section>

      <section>
        <h2>Draw it like a print</h2>
        <p>
          The style came first: a pixel skyline I had already drawn. So the
          renderer draws the scene small and in smooth color, then swaps every
          pixel for the closest of 67 inks. A repeating pattern nudges pixels
          that fall between two inks, which is where the speckle in the sky
          comes from.
        </p>
        <p>
          Finding the closest ink is slow, so it happens once per scene. The
          answers go into a 32 by 32 by 32 block of color that the graphics card
          reads like a texture. A new scene is a new block, new weather and a
          new cast, which is why they switch in about a second.
        </p>
        <Ink />
      </section>

      <section>
        <h2>Never draw what nobody can see</h2>
        <p>
          The camera only ever travels two fixed rides. That is a gift, because
          it means the question “what is visible from here?” can be answered
          ahead of time.
        </p>
        <p>
          The city is cut into 30-metre squares. An offline script rides along
          both routes, paints every square its own flat color, looks in every
          direction and writes down which colors showed up. The result is 1,180
          rows of yes and no. Stored as what changed since the row before, it
          compresses to 30 KB.
        </p>
        <Sight />
        <p>
          Averaged over both rides, a frame goes from 1.56 million triangles to
          111,000. Skipping whatever is off screen or too small does most of
          that. The table takes off another 28% on average. Around Morgridge
          Hall and the dorms, where walls hide the most, it cuts the rest by
          more than half.
        </p>
      </section>

      <section>
        <h2>Let the scroll bar hold the camera</h2>
        <p>
          The page never takes over scrolling. It reads how far down you are and
          works out where the camera should be, and the camera follows with some
          weight, so a jerky wheel still gives a smooth move. Near a board it
          settles in by itself.
        </p>
        <p>
          The hard part was phones. Their address bar slides away as you scroll,
          which changes the height of the window, which moves everything that
          was measured against it. The fix was to measure against two heights
          that never change instead of the one that does.
        </p>
      </section>

      <section>
        <h2>Three things that broke</h2>
        <div className="broke">
          <article>
            <h3>It got blurry on my phone</h3>
            <p>
              The engine drops resolution when frames come late. A phone saving
              battery caps itself at half speed whatever it is drawing, so the
              engine kept lowering the quality and nothing got faster. Now each
              drop is a trial. If it doesn’t buy real speed, the sharp picture
              comes back and stays.
            </p>
          </article>
          <article>
            <h3>The climbing wall crawled</h3>
            <p>
              The slowest spot on the ride was indoors. The lake outside was
              still drawing its reflection, a second copy of the whole city that
              no one could see. Now the graphics card is asked whether any water
              made it onto the screen, and rooms skip the question.
            </p>
          </article>
          <article>
            <h3>Screenshots knocked the camera sideways</h3>
            <p>
              The view leans a little toward the mouse. Reaching for a
              screenshot shortcut left the mouse parked in a corner, and the
              camera stayed leaning into a wall. Now a mouse that rests lets the
              camera come back to center.
            </p>
          </article>
        </div>
      </section>

      <section>
        <h2>Then let people off the ride</h2>
        <p>
          Free roam needed to know where a person can stand. Another script cuts
          the town into half-metre columns, finds every floor with headroom
          above it, and floods outward from State Street one step at a time.
          Whatever the flood reaches is walkable. That includes the stairs up to
          my old room, with no door marked by hand.
        </p>
        <p>
          <a className="walkLink" href="/#roam">
            Go for a walk <ArrowRight size={18} />
          </a>
        </p>
      </section>

      <section>
        <h2>Then hand over the keys</h2>
        <p>
          Everything since runs on the same city. The time machine stores one
          pixel for every two metres of Madison: the year that spot was built
          on, and how high its ground is. The shader sinks anything newer than
          the slider. The telescope works out the sun, moon, planets and
          brightest stars from the clock, so what’s overhead on the page is
          what’s overhead in town.
        </p>
        <p>
          The wall, the flamingos and the race ghosts are shared. Writes land in
          a cache first and reach storage every few minutes, which keeps a busy
          afternoon cheap. A race ghost is a position five times a second,
          written as the change from the one before.
        </p>
        <p>
          <a className="walkLink" href="/#time">
            Wind it back to 1848 <ArrowRight size={18} />
          </a>
        </p>
      </section>

      <section>
        <h2>What it’s made of</h2>
        <div className="stack">
          {[
            "TypeScript",
            "Next.js",
            "Three.js",
            "WebGL 2",
            "GLSL",
            "Web Workers",
            "Web Audio",
            "OpenStreetMap",
            "Python",
            "Vercel",
          ].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </section>
      <a href="/work/districtzero" className="nextCase">
        Next / DistrictZero
        <ArrowRight />
      </a>
    </main>
  )
}
