# Connor Furby • Madison after dark

Run from `my-app` with Node 24. The Next.js app uses React, three.js for the flight over Madison, WebGL for the opening lake, GSAP for the project stack, and SVG for the wireframe. Body text is Geist Pixel. It and the other faces are served locally.

## Development

- Install with `npm ci` on a fresh checkout and use `npm run dev`.
- `node scripts/city.mjs` regenerates the deterministic Madison poster.
- Build and check with `npm run lint && npm run build && node scripts/preview.cjs && node scripts/check.cjs`.
- Open `Portfolio.html` beside `public/` to review without a server. This generated file stays local. Use the Next.js app to test live integrations. Keep the preview in the same folder as its media.
- The optional rendering experiment in `scripts/prepare-skyline.sh` is separate from this implementation.

## The flight over Madison

One canvas sits behind the page. Two long takes and a flight out to a raft on Lake Mendota carry the page. The first runs from the Capitol to a touchdown at Camp Randall. The second runs down Langdon Street to the Terrace, over Bascom Hill and along Observatory Drive into the Bakke. Native scroll stays in control and only the camera is smoothed.

- `public/map` holds the shoreline, roads, 2,588 building footprints and 4,310 trees around the isthmus. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. Keep the credit in the footer. Building heights are estimates.
- `components/madison/campus.ts` extrudes that map and models the landmarks on top, in metres from the Capitol. Bascom Hill, Memorial Union and Camp Randall follow aerial photos on Wikimedia Commons and the Union’s National Register nomination. No photos ship with the site.
- `components/madison/engine.ts` holds the camera (`legs`), shaders, water, crowds and the final pass that dithers everything into the palette of `public/madison.png`.
- `components/madison/Flyover.tsx` maps scroll to the flight. Add a stop with `<Leg to="..." />`.
- three.js loads after the page is idle and never blocks the first paint. Resolution drops automatically on a slow GPU.
- Without WebGL the hero keeps the painted skyline and the flights are skipped. Reduced motion or the pause button does the same.

### Drawing only what shows

`cells.ts` sorts the city into 60-metre squares, biggest pieces first. Each frame the camera skips squares behind it, draws the rest near to far, and stops part way down a square once what's left would be smaller than a pixel. The picture is the same and most views need well under a third of the triangles. The lake's reflection is redrawn only while water is on screen, and people out of the shot move a few times a second until they matter. A slow device lowers the resolution at a stop or a cut, where it doesn't show.

### The boards

`Boards.tsx` lays a real page over each panel in the city, `spots.ts` says where the panels stand, and `gallery.ts` lists the projects on the wall. Logos, photos and tool marks on the boards are pixel versions in `public/imgs/pixel`, made by `scripts/pixelize.py`. Run it again after changing a picture. Tool marks come from [Simple Icons](https://simpleicons.org/) (CC0).

### The two takes

`components/madison/drive.ts` lays each line out like a road, with straights and round corners, then turns distance into time and smooths position, heading, tilt and lens together. Change a corner or a pace there and the rest follows. What the camera turns to look at lives in `places.ts`: a spot on the map, how far away to start and stop watching it, and how many screens to hold it. `spans` in a plan fixes how many screens a stretch takes, which the climb through the atrium needs because it covers little ground. The sign for a place shows only while it is being watched.

1. The Capitol, all of State Street, Library Mall, left on East Campus Mall, under the museums' gallery bridge, right on University, in through the front doors of Morgridge Hall, up the atrium to the seventh floor and back down, out the back onto Orchard, along Johnson past Union South, left on Randall, right through the Memorial Arch, over the north gate and down to the field.
2. Langdon Street past the chapter houses, Alumni Park, the Terrace, Park Street, Bascom Hill, around Bascom Hall to the Carillon, past Washburn Observatory and down Observatory Drive, through the Lakeshore halls and into Swenson House, out along the Lakeshore Path and down Willow Drive to the Bakke: lobby, atrium, courts, ice and pool. A picker on the last screen changes the scene and starts the page again from the top.

The hero and the first take share one curve. `join()` in `engine.ts` stretches it to match how far each part scrolls, so the camera never rests at the seam. Links that cross a take jump over it, and each take has a Next stop button.

`street.ts` holds State Street: shops by block, cross streets, landmarks and the painted blocks. `randall.ts` holds Randall Avenue, Union South and the arch. `dorm.ts` holds the Lakeshore halls, Kronshage and the room inside Swenson House. `eggs.ts` lists the easter eggs; each one is tied to a sign on a ride, and `Eggs.tsx` places and plays them. `langdon.ts` holds Langdon Street, house by house, and Alumni Park; a house whose tenant could not be confirmed has no letters. `hill.ts` holds Park Street, the hill and Observatory Drive. `fields.ts` holds Dejope and the halls and labs around the recreation fields. `west.ts` holds Observatory Drive past the hill, and `bakke.ts` holds the Bakke, outside and in. `morgridge.ts` holds Morgridge Hall, outside and in, from the architects' floor plans, section and photos; the openings are lined up a little so one camera can rise through them, and the rooms behind the balconies are made up. It also holds Orchard Street and the front of Union South. `critters.ts` draws the animals and the delivery rovers, for the city and for `Trail.tsx`, which walks them between sections as the page scrolls. `Encore.tsx` is the picker. `football.ts` runs the Hail Mary as a function of scroll, so it plays backward too, and `jets.ts` holds the fighters and the touchdown board. `halls.ts` gives real walls, windows, doors and roofs to the campus and downtown buildings beside the rides, over their map outlines; add an id to `hallIds` and a block below it to do another. `dress` there does the same for a plain box. `garden.ts` holds Allen Centennial Garden and the dean's house. Signs on Langdon Street name houses by address, and only Sigma Phi Epsilon by name. Shops that couldn't be confirmed carry a plain word such as "CAFE".

`components/madison/mall.ts` holds the buildings and everything on the ground: Memorial Library, the Historical Society, Hagenah Fountain, St. Paul's, Pres House, the University Club, the Chazen and Elvehjem buildings with their bridge, Mosse Humanities, the "Both/And" sculpture, food carts, kiosks, planters and bikes. Buses leave State Street at Lake, and the malls carry only walkers and bikes.

### University Avenue

`components/madison/avenue.ts` holds the street and its buildings, from Lake Street to Randall Avenue. The street follows the real cross-section, south to north: sidewalk, eastbound contraflow bike lane, raised median, three westbound lanes, westbound bike lane, bus lane, sidewalk. `life.ts` runs the traffic on it. Cars move west in platoons on a green wave, people cross in the gap behind each one, and Metro buses dwell at both stations for one signal cycle.

Morgridge, Grainger, Chemistry, Luther Memorial, Vilas, Brogden, Lathrop, Chamberlin and the Chazen were modelled from photos. Hamel, Discovery, St. Francis House and The Crossing are simpler, and Medical Sciences and the rest use their map outlines.

### Look

`app/cards.css` sets the type, frames, demo windows and theme panel. Icons live on an 11-pixel grid in `icons.tsx`.

## Themes and city life

The color button opens the theme panel. Each theme changes the light, weather, trees, water and what people are doing, all in the same 3D city. Any theme but the skyline is also drawn live in the hero.

- `components/madison/themes.ts` lists the themes and prints. To add a theme, copy an entry, change its colors and `life`, and add a 416×234 picture to `public/imgs/themes`.
- `components/madison/life.ts` holds traffic, buses, people, boats, birds, props, string lights and Lady Liberty. `cast` decides who is out for a theme.
- Share a look with `/?scene=winter`. The ids are in `themes.ts`.
- **Match Madison right now** reads `app/api/weather/route.ts`, which caches current conditions from [Open-Meteo](https://open-meteo.com/) for ten minutes. Keep the credit in the footer. If the weather is unavailable, the panel says so and nothing changes.
- Prints swap the final palette for a handful of tones. Painted section headers are recolored once per change by `dye`.

## Sound

Sound is off until someone turns it on, and nothing loads before then. After that, each file is fetched the first time the camera gets near something that needs it.

- `sound.ts` places the sources on the map. Each has a spot, how far it carries, and a steady bed or occasional hits. The engine reports where the camera is (`hear()`), and distance sets the volume, direction sets the speaker, and walls muffle it. The city drops back at a board, and the soundtrack drops back near a band.
- `saturday.ts` plays the football game. Every sound is tied to a moment in the play from `football.ts`, so it keeps time with the scroll and goes quiet in reverse.
- `samples.ts` names every sound, `score.ts` lists the six loops, and `Mixer.tsx` is the panel.
- `scripts/sound/music.py` composes and renders the soundtrack to `public/audio/music`. `scripts/sound/city.py` cuts the recordings and the bands to `public/audio/city`, and prints the lengths that `samples.ts` needs. Both need Python with numpy and scipy, FluidSynth and ffmpeg. `scripts/sound/football.py` makes the announcer, the stadium crowd and the hits, and lists the files it needs at the top.
- Recordings come from [Moodist](https://github.com/remvze/moodist) (Pixabay Content License and CC0), a CC0 stream by gluckose through [Blanket](https://github.com/rafaelmardojai/blanket), and [Kenney](https://kenney.nl) interface sounds (CC0). Instruments are GeneralUser GS by S. Christian Collins. Stadium crowds and the referee's whistle come from [Kodu Game Lab](https://github.com/scoy/KoduGameLab) (MIT, Microsoft) and [Ultimate Glove Ball](https://github.com/oculus-samples/Unity-UltimateGloveBall) (MIT, Meta), and the hits are built from Kenney's impact sounds (CC0). The announcer is a synthetic voice made with [Kokoro](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0).

## Sections in the city

Every section stands somewhere on a ride. `stops.ts` lists the boards in order and `spots.ts` says where each one is, where the camera stops, and for how long.

- `frames.ts` builds what holds each board up. There are two sets, eight by five for wide screens and five by eight for upright ones, and the engine draws whichever fits. On an upright screen the camera stands square to the board and picks its lens so the frame lands between the top bar and the Next stop button. `Boards.tsx` lays a real page over it, matched corner to corner every frame, so links, focus and text selection all work.
- Longer reading opens in a `Panel.tsx` dialog. `travel.ts` drives the camera for menu links and the Next stop button, and keeps the old hash links working.
- With motion off, or without WebGL, the sections show as an ordinary page. Change copy in both places.
- `region.ts` draws the land, lakes and towns out to the horizon from `public/map/region.png`, traced from OpenStreetMap. `ground.ts` holds the height of the ground.

## Chapter scenes

`components/madison/Stages.tsx` draws the interactive parts: the climb up Bascom Hill in Experience, the skill constellations, the crowd under the Projects scoreboard, the Terrace chair tabs and the skater in Contact.

## Sections

Internships holds the DistrictZero and Concierge Law case studies. Experience lists every role. Projects opens with SlideCentral, then the gallery in the order of `projects` in `components/portfolio/data.ts`. Links to `#playground` still work.

## Campus prints

`node scripts/campus.mjs` draws the seven section panoramas and their layers into `public/imgs/campus`. `components/madison/scenery.ts` slides the layers apart and draws the moving parts between them. Projects stack with CSS `position: sticky`, and GSAP ScrollTrigger pushes covered cards back.

## Interactions

Use Tab to explore three building links. Click the water with animation enabled. The moon toggles dusk and night. The inspector shows an independently generated 3D sketch, a seed control, and an orbit slider. GitHub lighting only loads on request. Cmd/Ctrl+K opens navigation. Escape dismisses the palette or inspector. The project demos use synthetic data and stay local.

## Release checklist

1. Review public résumé contact details, dates, role labels, employer figures and screenshots.
2. Run a preview with the existing environment variables and check server-backed chat, Spotify, GitHub and LinkedIn. Do not commit credentials. Speed Insights is installed but inactive.
3. Review the current Next.js version and dependency advisories before publishing. Check browsers, touch input, GPU performance, reduced motion, focus order and real-device metrics against MADISON-PLAN.md.
4. The existing deployment still uses the original branch. This local build is separate and changes no production settings.

## Mobile redesign review

Run `node scripts/portable.cjs` after generating Portfolio.html to create the local Madison.html review copy. It embeds the résumé, photos, logos, app styles, fonts and motion libraries. The two large video clips stream on demand from the current portfolio domain. The API-backed tools still require the Next.js app. Keep the review copy private until the résumé has been checked.

The homepage loads Framer Motion for touch gestures, timeline transitions and shared controls. WebGL and the wireframe load separately. Pausing the skyline persists across visits. The gallery and roles support swipe and previous/next buttons. Test on a physical phone before release, particularly Safari viewport resizing, scrolling inside the tools area, fullscreen video, GPU context recovery and motion settings.
