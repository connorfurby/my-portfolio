# The manual

How the Madison game behind connorfurby.com is built, and how to add to it so that
the new part looks and plays like it was always there. Written for whoever picks it
up next, person or agent.

Read sections 1 to 4 once. After that, go straight to the recipe you need in
section 6, and search [FILES.md](FILES.md) for the file. Don't read the code from
end to end: it is about 230,000 lines and the parts barely know each other.

- [1. What this is](#1-what-this-is)
- [2. Rules](#2-rules)
- [3. How it fits together](#3-how-it-fits-together)
- [4. Space, boxes and people](#4-space-boxes-and-people)
- [5. The look](#5-the-look)
- [6. Recipes](#6-recipes)
- [7. The ground, collisions and baking](#7-the-ground-collisions-and-baking)
- [8. Checking your work](#8-checking-your-work)
- [9. Traps](#9-traps)
- [10. What is saved, and what the server does](#10-what-is-saved-and-what-the-server-does)
- [11. What is left](#11-what-is-left)

## 1. What this is

Connor Furby's portfolio. The page is a scroll through a real-scale pixel Madison,
drawn live in one WebGL canvas. Scrolling is a camera ride past boards that hold his
experience and projects. From **Explore** the same city opens up as a game: free roam
on foot, vehicles, races, 30-odd sports and activities, shooters, a town builder,
fishing, wildlife, shops, collections and progress.

It is Next.js 14 (app router), React 18, TypeScript, three.js and plain CSS. No game
engine and no physics library. It deploys to Vercel from `main`, and every push to
`main` is live a few minutes later.

The app is in `my-app`. Nearly everything is in `my-app/components/madison`, flat,
one subject to a file.

## 2. Rules

These came from Connor. They hold unless he says otherwise.

**Working**

- Push finished work to `main` without asking. Fetch first, he pushes too.
- Ship in small groups, easiest first. Tell him in plain words what just went live and
  what is next. Say what wasn't tested.
- Finish what was asked before polishing something else.

**The game**

- Keep the pixel look. Better graphics means better light, materials and shapes inside
  that look, not realism.
- Phones get the same detail as desktops. Never cut detail to save speed there. Speed
  comes from drawing less that can't be seen.
- No arcade cabinets. Every game happens out in the world, at a real place.
- Every game has a real ending, a pause, a way out and ten levels of difficulty. Only
  something with "endless" in its name goes on forever.
- Fewer people and cars during races.
- Vehicles aren't listed as game modes. They come from the garage.
- Real places match photos and the map. Research before building: photos, the county's
  outlines, OpenStreetMap, the place's own site.
- Nobody walks or drives through anything, and nobody gets stuck.
- No scroll tracker or mini map on the rides. The top bar stays see-through.
- No wrecked planes in the lake.

**Words**

- Don't name any other fraternity or sorority. Sigma Phi Epsilon at 237 Langdon is
  fine, and is the best house on the street.
- Never invent facts about Connor, or prices for real businesses.
- Plain, short, dry and friendly. Sentence case. A line earns its place by being useful
  or funny. No exclamation marks doing the work of a joke. Look at `species.ts`,
  `shoals.ts` or `menu.ts` for the voice.
- No credentials in code or chat.

## 3. How it fits together

```
app/page.tsx ── portfolio.tsx ── the page: legs, boards, chapters
                     │
                Flyover.tsx ───── owns the canvas, turns scroll into a camera
                     │
                engine.ts ─────── draws everything (shaders, sky, water, crowds)
                     │
        campus.worker.ts → campus.ts → every building file (built off the main thread)

                Explore.tsx ───── the switchboard for everything that isn't scrolling
                     │
   ┌─────────┬───────┴──┬──────────┬──────────┬───────────┐
 Roam.tsx  Garage.tsx  Craft.tsx  Defend.tsx  Tag.tsx   LastBus.tsx   and more
 on foot,  races,      boats,     hold the    laser     battle
 rides,    deliveries  planes,    line        tag       royale
 sports                fishing    (siege.ts)  (tag.ts)  (royale.ts)
```

**One engine.** `createEngine()` in `engine.ts` is made once. Everything else borrows
it. On localhost it is `window.city`, and the wildlife is `window.fauna`.

**One event opens everything.** Anything can be started from anywhere:

```ts
dispatchEvent(new CustomEvent("explore", { detail: "roam:out-discs" }))
```

`Explore.tsx` listens and opens it. The part before the colon is the mode, the rest is
a detail for it. Useful ones:

| Detail                                                        | Opens                                       |
| ------------------------------------------------------------- | ------------------------------------------- |
| `menu`                                                        | the Explore menu                            |
| `roam`, `roam:out-<sport>`, `roam:ride-<vehicle>`, `roam:day` | free roam, a sport, on a vehicle, the story |
| `drive:<course>`                                              | a race (`circuits.ts`, `rides.ts`)          |
| `craft:<id>`                                                  | boats, planes, trains, fishing (`fleet.ts`) |
| `defend`, `tag`, `royale`, `fight`, `skydive`                 | the big modes                               |
| `wear`, `shop`, `arms`, `store`, `pack`, `map`                | outfits, garage, armory, store, pack, map   |
| `museum`, `wild`, `fish`, `progress`, `grades`                | collections and progress                    |

`send()` in `kitbag.tsx` does the same. The other events are `themechange`, `roammap`,
`roamride`, `gamepaused`, `soundchange`, `eggs`, `madison-spotted`.

**Music, when the jukebox is off.** The mixer starts on *Follow the ride*. `sound.ts`
picks a loop from where the camera is, the weather, the hour, and `flight.mode`, which
Explore sets. A ride still follows the part of town, and after dark it can switch to
*After Hours*. A walk uses rain, snow, indoors, the shore and night. A game gets its
own loop: snow on Bascom, hold the line, laser tag, the last bus, a race, the lake,
the sky, a sport. A boat or a plane you take out yourself follows the water or the
sky. Picking a tune in the mixer or on the radio holds that one. The jukebox ducks
all of it. New loops are written in `scripts/sound/music.py`, listed in `score.ts`,
and named in the mixer. A loop's `long` is the printed length of the file, without
the extra padding on each end.

**Getting hit in a shooter.** `struck()` in `figures.ts` throws the arms and the head
on a hit, and going down is a fall and a get-up, not a freeze. Laser tag, hold the
line and the last bus all use it.

**Game and glass are kept apart.** A mode is a `.tsx` for what is on the glass and a
`.ts` for the game itself: `Defend.tsx` and `siege.ts`, `Tag.tsx` and `tag.ts`,
`LastBus.tsx` and `royale.ts`. The `.ts` never touches React, so it can be played by a
bot in node. Numbers that change every frame are written straight to the DOM through
refs. React state only changes when what is on screen changes shape.

**`stage.ts` takes the city** from the scroll bar while a mode is open and gives it
back after. `StageFrame.tsx` is the frame around a full-screen mode: title, way out,
thumbsticks. `GameMenu.tsx` is the card before a game, the pause screen and the Tab
key list. Use them, don't make new ones.

**Things load late.** Modes are `dynamic(() => import(...))` in `Explore.tsx`. Menus use
`late()` instead and are listed in `ahead`, so they are fetched while nothing else is going
on and open at once. `Flyover.tsx` stops drawing the city while one opens and draws it a few
times a second behind it: a new full screen has to be in its `MENUS` list. Sports, rooms and wildlife are `import()`ed when somebody gets to them.
Keep it that way: nothing new belongs in the first download.

### Where to look

| To change                                            | Start in                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Walking, jumping, prompts, camera on foot            | `Roam.tsx`, `feet.ts`, `guard.ts`                                                      |
| Pets, passers-by, things to find, wildlife on a walk | `company.ts`                                                                           |
| Vehicles: how they drive                             | `motor.ts`, `wheels.ts`, `rig.ts` (camera)                                             |
| Vehicles: the list, looks, parts                     | `rides.ts`, `autos.ts`, `cycles.ts`, `tuning.ts`, `Showroom.tsx`                       |
| Traffic, lights, police                              | `life.ts`, `roads.ts`, `signals.ts`, `patrol.ts`                                       |
| People on the sidewalk                               | `life.ts`, `manners.ts`, `crash.ts`, `strangers.ts`                                    |
| The regulars and the story                           | `roster.ts`, `neighbors.ts`, `story.ts`                                                |
| Sports out in the city                               | `pastimes.ts`, `play.ts`, then the sport's own file                                    |
| The odd games                                        | `originals.ts`, `romp.ts`, then the game's own file                                    |
| Lake: boats, swimming, diving, fishing               | `fleet.ts`, `vessel.ts`, `swim.ts`, `strokes.ts`, `plunge.ts`, `deep.ts`, `angling.ts` |
| Blasters                                             | `arms.ts`, `arsenal.ts`, `gear.ts`, `gunplay.ts`, `mastery.ts`, `corps.ts`             |
| Aliens and waves                                     | `invaders.ts`, `menagerie.ts`, `waves.ts`, `siege.ts`                                  |
| Animals                                              | `species.ts`, `beasts.ts`, `wildlife.ts`, `wildbook.ts`                                |
| Fish                                                 | `shoals.ts`, `angling.ts`                                                              |
| Buildings on campus                                  | `academy.ts`, `halls.ts`, `edifice.ts`, and one file for each big one                  |
| State Street and the shops                           | `street.ts`, `storefronts.ts`, `taverns.ts`, `barrooms.ts`                             |
| Houses and apartments                                | `blocks.ts` (plain ones), `towers.ts`, `langdon.ts`                                    |
| Rooms you can walk into                              | `rooms.ts`, `interiors.ts` and the room files                                          |
| Roads and paths                                      | `streets.ts`, `public/map/streets.bin`, `scripts/streets`                              |
| Hills                                                | `ground.ts`, `land.ts`, `level.ts`                                                     |
| Light, sky, water, shaders                           | `engine.ts` (`stuff()` guesses what a painted box is made of)                          |
| Footprints, tyre marks, kicked-up dust               | `traces.ts`                                                                            |
| Themes                                               | `themes.ts`, `wonders.ts`                                                              |
| Explore menu                                         | `aisles.ts` (where), `menu.ts` (what), `ExploreMenu.tsx`                               |
| Money, levels, unlocks                               | `purse.ts`, `prices.ts`, `stock.ts`, `ladder.ts`                                       |
| Progress                                             | `sums.ts`, `records.ts`, `Ledger.tsx`                                                  |
| Collections                                          | `hoards.ts` (what), `Album.tsx` (how), `app/album.css`                                 |
| The map                                              | `atlas.ts` (every mark: places, races, games), `CityMap.tsx`, `minimap.ts`             |
| Portfolio copy                                       | `components/portfolio/data.ts`, `Boards.tsx`, and the plain page sections              |
| The two rides                                        | `drive.ts`, `places.ts`, `spots.ts`, `stops.ts`                                        |
| Music and the city's own sounds                      | `score.ts`, `sound.ts`, `Mixer.tsx`, `Radio.tsx`, `scripts/sound/music.py`             |
| How somebody reacts to a hit                         | `figures.ts` (`struck`), then `tag.ts`, `siege.ts`, `royale.ts`                        |

## 4. Space, boxes and people

**World.** Metres, with the Capitol at 0, 0. `x` runs east, `z` runs south, `y` is up.
State Street runs west to about x −1100, Library Mall is near (−1240, −60), Bascom Hall
(−1690, −55), Camp Randall’s field (−2322, 505), the Terrace (−1240, −250). Lake Mendota
is north, at y 0. Heights are stretched by `LIFT` (1.3) in `ground.ts`.

The part somebody can walk is x −3200 to 512 and z −960 to 830. Rooms are built far
away at x near 12000 (`PLACE` in `rooms.ts`), and the lake bottom near x 16000.
Anything outside the walkable map, such as a zoo or an arboretum, is built the same way: as
its own place, far off, with its own `floor()`.

**Turning.** Yaw 0 faces +z. Forward is `(sin yaw, cos yaw)` and right is
`(−cos yaw, sin yaw)`. Positive pitch looks down.

**Everything that moves is made of boxes.** A `Bit` is

```ts
[x, y, z, width, height, depth, color, glow?, yaw?, rise?]
```

`x` and `z` are the middle, **`y` is the bottom**. A `glow` up to about 1 is lit, 2 and
over is a lamp that lights what's around it. Leave `rise` alone outside the city: it turns oddly in portraits.
Models face **+z** with their feet at y 0.

```ts
const p = engine.make(bits) // one solid thing
p.at(x, y, z, yaw, pitch, roll, size) // every frame
p.show(false)
p.drop() // drop() when finished, always

const f = engine.figure(limbs) // six pieces with joints
f.pose({ x, y, z, yaw, swing: [0, 0, armR, armL, legR, legL] })
// limbs: 0 body, 1 head, 2 right arm, 3 left arm, 4 and 5 legs

const s = engine.swarm(200) // sparks, snow, coins
s.set(i, x, y, z, size, color, glow)
s.draw(n)
```

`props(engine)` in `vessel.ts` keeps track of everything made so one call drops it all.
People are `dressed(look)` from `wardrobe.ts`, posed with `stance()` from `figures.ts`.
`herd.ts` draws many of the same thing in one go.

**Buildings** are triangles, not boxes, and are baked into the city. They are written
with the helpers in `edifice.ts` (`builder`) or as a few lines in `academy.ts`.
Windows are painted by the shader from numbers on each corner. `forms.ts` has solid
versions of benches, lamps and trees.

**Asking about the ground**

| Call                     | Gives                                           |
| ------------------------ | ----------------------------------------------- |
| `ground.floor(x, z, y)`  | the floor under feet at `y`, or null for a wall |
| `ground.low(x, z)`       | the lowest floor, or null                       |
| `engine.height(x, z)`    | the drawn ground, below 0 in the lake           |
| `engine.foot(x, z)`      | what a shoe would really stand on               |
| `openSpot(ground, x, z)` | the nearest place with room to stand            |
| `solid.at(x, z)`         | whether a townsperson would be inside something |

## 5. The look

**The city** is drawn at a low resolution and dithered into a dusk palette taken from
`public/madison.png`. Colors come from the theme, never from white light. Warm windows
against violet and ink blue. Red is Wisconsin's.

**Models** are chunky, readable from thirty metres, and have one joke or one true
detail each. Two to four colors plus a dark one. Shade the same color for the underside
(`shade(c, 0.7)`). Eyes are two boxes: a light one with a dark one in front. A set of
fifty things should have fifty outlines, not one outline in fifty colors. Give each kind
its own body, then vary color, marks and extras by hand.

**The interface**

| Token                                      | Use                                                               |
| ------------------------------------------ | ----------------------------------------------------------------- |
| `var(--font-pixel)`                        | everything somebody reads or presses                              |
| `var(--font-shore)`                        | titles and big numbers                                            |
| `#161229`, `#1d1735`, `#241c40`, `#2a2150` | panels, dark to light                                             |
| `#3a2f6b`                                  | hover                                                             |
| `#fff4e0`                                  | main text                                                         |
| `#cbbfe4`, `#e6dcf4`                       | quieter text                                                      |
| `#ffcf85`                                  | the one main button                                               |
| `#17102d`                                  | text on a bright button                                           |
| `--tone`, `--deep`                         | the bright and dark color of whatever a card is about, set inline |

- Square corners. No blur, no gradients that aren't stepped, no soft shadows. Depth is a
  solid darker strip along the bottom: `box-shadow: inset 0 -5px #00000026`.
- Motion goes in `steps()`. Everything holds still for `prefers-reduced-motion`.
- Sentence case. No all caps, no numbered labels, no small heading above a heading, no
  dots or arrows between words.
- Icons are drawn on an 11-pixel grid (`icons.tsx`) or a 9-pixel one (`Mark` in
  `kitbag.tsx`). Don't mix in smooth icons.
- Phones: 760 px and narrower. A thumb needs 44 px to hit, but the thing drawn can be
  smaller. Keep the middle of the screen clear while playing: what is carried goes along
  the foot, thumbs just above it, numbers along the top. The phone layout of anything over
  the city is in `slim.css`, which comes last and wins.
- Dialogs are `<dialog>` with class `eggBook`, opened with `showModal()`. A screen
  that fills the window is `Album.tsx`.
- CSS is one file to a subject in `app/`, imported in `app/layout.tsx`. Class names are
  global, so give a new screen its own prefix and search before naming anything.

**Code style.** No semicolons, `prettier --no-semi`. Short plain names. Comments say why,
in full sentences, and every file starts with one that says what it is: `FILES.md` is
made from those.

## 6. Recipes

Each one lists every place that has to know. Copy the nearest thing that exists.

### An animal

One line in `species.ts`: `Name|places|when|rare|size|look|line`. The look is described
at the top of `beasts.ts`. Then set `WILD` in `tamed.ts` and the number in `kitbag.tsx`.
Check with `sim.sh scripts/wild/check.ts`. Nothing else: it lives in the city, has a page in the book and
can be a pet.

### A fish

One line in `shoals.ts` (the format is at the top), A new body goes in `B`, a new hat or
prop in `finned()`.

### An alien

A name in `Extra` and an entry in `extras`, both in `menagerie.ts`. `like()` borrows the
manners of one of the first lot, and `habit` adds a trick. `waves.ts` brings it in by
itself, from `from`, `odds` and `cost`. Collections lists it by itself.

### A boss

An entry in `giants.ts` with a body, who it walks like, and `arts`: two to four attacks out
of `bossing.ts`, mildest first. Add its name to `lineup` in `waves.ts`. A new attack is a
case in `cast()`, and in `step()` and `draw()` if it leaves something on the ground. It has
to show where it will land first, and there has to be a way out of it: `out()` tells the
bots. Then `sim.sh scripts/battle/siege.ts bosses 4 4 0.6 capitol`.

### A sport out in the city

1. A file that exports `(w: Field) => Sport` (`play.ts`). Copy `bags.ts`: it is short.
   `frame()` returns where to look from and what to write. Call `w.done()` once.
2. `pastimes.ts`: the id in `SportId`, and an entry with where it is, what it's called
   and `begin: () => import(...)`. It must be on open ground.
3. `ladder.ts`: a `Game` with what three stars take. Levels come from there. Read how
   hard it is with `edge()` and `saw()`.
4. `controls.ts`: its keys. `purse.ts`: what it pays. `records.ts`: its best score.
5. `aisles.ts`: its one home in Explore, in one group. Real sports go in Sports, made-up
   missions in On foot, and anything on wheels, water or wings goes with those. Then
   `sim.sh scripts/menu/test.ts` says if a game has no home, or two.
6. `scripts/studio/sports.js`: how to pose its picture, then make it (see below).
7. `scripts/sports/play.ts`: a bot that can finish it.

Anything that goes fast gives `rush` and `boost` (0 to 1) back with its camera, and the
finish shader in `engine.ts` draws the streaks and flames. Don't switch the lens on a boost
that can flicker: once a tank is empty it has to be let go of before it catches again.

The little map is `minimap.ts`. Give it the whole route once and it finds the place on it.
Courses that go round more than once share arches (`again()` in `rides.ts`).

Past the drawn map, `region.ts` builds more streets and houses so there is no edge to see.

Another place to play the same thing is one entry in `turfs.ts`: where it is, `rig` if there is no court there (see `rigs.ts`), `turn` if it
doesn't run north and south, and `home` if the game only knows its own spot. `askew()` in
`play.ts` moves the whole game there, so the game itself never has to change. Give it a
picture (`t-` and its id).

Tables (ping pong, pool, stone chess tables) are in `furniture.ts`: `outside` ones are
built into the city, `within` ones go in a room. Both need a turf. To find somewhere level
for one: `sim.sh scripts/stuck/flat.ts "name,x,z,wide,long"`.

The card before a game is `StartCard` in `GameMenu.tsx`, over the real place. Night, snow,
mirror, big heads and the rest are in `twists.ts`, and work on every game that starts from
that card. `ChangeUp.tsx` is the menu for them. A new one goes in `twists` with a picture in
`ChangeUp.tsx`, and does its work in `remix.css` (to the picture), `rate()` (to the clock)
or `askew()` (to the people, sports only).

### A real sport, the short way

Everything since track and field is one entry in `contests.ts` and a game built on
`meet.ts`: `setup()` is the frame, the dust and a `pose()`, `legs()` is running by tapping
left and right, `pacer()` is somebody in the next lane, `oval()` is a track. `contests.ts`
takes the same entry as the odd games below, so nothing else has to know. Give it a home in
`aisles.ts`. Call `cue(1)` when the small button should be pressed and `cue(2)` for the big
one, and the bot called `running` in `romp.ts` can already play it. Its picture is one line
at the end of `scripts/studio/sports.js`.

Aiming at a round target (archery, axes, darts) is `bullseye.ts`, and getting closer than
somebody else (bocce, shuffleboard, horseshoes) is `bowls.ts`: again a set of rules each.
Pickleball, badminton and squash are `rackets.ts`, where
each shot is laid out whole when it's struck, and spikeball is `roundnet.ts`.
One against one with something to swing (boxing, fencing, jousting) is a set of rules in
`bouts.ts`; the shoving kind (sumo, wrestling, tug, log rolling) are four games in
`shoves.ts`.
A lane laid on a lawn has to pass its box as the second argument of `engine.empty`, which
cuts the grass there, or blades come up through it.

Two sides and a ball are all `squad.ts`: a new one is a set of rules at the bottom of it
(where, how big, what carries the ball, what a score is) and an entry in `contests.ts` with
`...versus`. The `teaming` bot in `romp.ts` plays any of them.

### A game that isn't a sport

The odd ones (flamingos, the runaway Zamboni, a goose for a day) skip most of the list
above. Each is one entry in `originals.ts` and one file. The map, Explore, the levels,
the controls card, the wallet and the trophies all read that entry.

1. Copy the nearest: `flamingos.ts` on foot, `mascot.ts` for sneaking, `zam.ts` for
   something with wheels, `drones.ts` for flying.
2. Build it on `romp.ts`: `romp()` is somebody who runs and jumps with a camera that
   stays out of walls, `folk()` is people, `notice()` and `beam()` are lookouts, `drive()`
   is anything with a front, `route()` is a line on the ground.
3. It has to end by itself. Aim about two minutes.
4. Give it a bot in `scripts/sports/romp.ts` and run `scripts/dev/sim.sh
scripts/sports/romp.ts <id>`. It plays levels 1, 5 and 10 well, badly and hopelessly.
   Three stars should be work for the good one. `TRACE=1` prints where the bot is.
5. Its picture is `o-<id>` in `scripts/studio/sports.js`.

Needs a room? `den.ts` stands one up from rows of letters, far off, with its own ground
(`tunnels.ts`). Needs a certain sky? `mood` takes a scene's id. A person's `skin` in
`whole()` is a color, not a number in a list. The shoebox game's photographs are
`public/imgs/old/`: ordinary studio shots, shrunk and turned brown.

`tallAt` is measured up from the ground, not from the lake. The Capitol's streets are 27
metres up, so never compare a roof's full height with a number of floors.

### A game that takes buildings away

`gulp.ts` and `morsels.ts`, as in `curdball.ts`. `await morsels(e.height)` lists every real
building within a kilometer of the Capitol: outline, size, and whose lot a spot is on.
`await e.gulps.sort(...)` tells the city mesh about the lots, once. Then `e.gulps.set(id,
share)` pulls one into the point given to `e.gulps.at(x, y, z)` every frame. `tallAt`
doesn't know a building has gone, so ask the lot first. In `drop()`, call `e.gulps.back()`
and `e.fell()`. Never put out made-up buildings where there are real ones.

### Something worth stealing

`valuables.ts` holds eight things for each of the eight places in `heist.ts`. A new one is a
line in `rows`; a new place is an entry in `marks`, eight lines under its `@name`, and a
turf in `turfs.ts`. Owners and shops there are made up, and have to stay that way. They
only reach the collection through `pickUp()` once the car's in the garage.
`TURF=vane sim.sh scripts/sports/romp.ts heist` plays one place. `byways.ts` is directions
by road, for any game with wheels.

### A plane, or something to bolt to one

Everything in the dogfight's hangar is a line in `wings.ts`: planes, guns, heavies,
gadgets and paint. A plane's `shape` is a few numbers and `airframe()` builds it, guns and
all, so there is nothing to model. `Flightline.tsx` is the hangar on the start card.
`dogfight.ts` is the flying, the shooting and the enemy; the place picks the job (`jobs`).
A new gadget also needs its line where `k.pick === 0`. `TURF=dome sim.sh
scripts/sports/romp.ts dogfight` plays one place.

### A vehicle

The model in `autos.ts`, `cycles.ts` or `flotilla.ts`. Its numbers in `rides.ts`
(`all`). Price in `prices.ts`. Then `sim.sh scripts/drive/test.ts`, which drives it and
prints what it does.

A game with something to drive in it builds it with `fromGarage("couch")`, so it wears
whatever has been done to it in the garage, and has a line in `inGames` in `rides.ts`, which
puts the garage on its start card and the game's name in the garage. Something that is only
ever driven in one game still goes in `rides.ts`, with `only`. Dogfighters are in `wings.ts`,
and `Flightline.tsx` is their bench in both places.

### A blaster

An entry in `arsenal.ts`, typed as `Arm` in `arms.ts`. If it does something new, that
behavior goes in `gunplay.ts` or `gear.ts`, so all the shooters get it at once.

The armory (`Armory.tsx`) has five racks of three, favorites, sorting and side-by-side
numbers: the data is in `racks.ts`, the pieces in `RackView.tsx`. The start screen of every
shooter switches racks too. A new `Kind` needs a name in `sorting`.

### A building

1. Find photos of every side, its outline, its height and its floors.
2. Campus: a few lines in `academy.ts`. A landmark: its own file, called from
   `campus.ts`. A shop or bar: `storefronts.ts` or `taverns.ts`.
3. Bake (section 7) and look at it from the street, at dusk and in daylight.

### A room

A `Room` in one of the room files and a `Door` in `interiors.ts`. The door must be on
open ground outside. `sim.sh scripts/stuck/test.ts` checks that everything in it can be
reached. "Step inside" lists it by itself.

### A place outside the map

A `Room` in `outdoors.ts` with `place` (where its middle really is, so the real skyline
shows) and `open` (no roof: sky, sun, wildlife). The zoo, Curtis Prairie and Picnic Point are
there to copy. Picnic Point (`picnic.ts`, `peninsula.ts`) is the odd one: it stands on the
city's own ground and among its own trees, so it has no floor of its own.

- `region.ts` keeps made-up houses and trees off it: add its spot to `CLEAR`.
- The floor sits above the real ground, with sides that go well down. `floor(x, z)` says where
  feet can go, and `open.kind(x, z)` what sort of ground the animals think it is.
- `Bit` yaws turn the other way from everything else. `squared()` puts a finished room right.
- `open.pens` are animals that live there. They come from `zoofolk.ts` and never turn up in town.
- What moves (train, carousel, fires, animals) is in `openair.ts`. A game played there gets it
  with `airNow()`; see `safari.ts` and `feed.ts`.
- Pictures: `scripts/studio/places.py`. Bots: `sim.sh scripts/sports/zoo.ts`.
  Put the way in where somebody would really set off from.

### A theme

Copy an entry in `themes.ts`. Set its colors, sky and `life`. Things only it has go in
`wonders.ts`. It needs a 416×234 picture in `public/imgs/themes`, and a hidden thing in
`quests.ts`.

### Something to buy

`stock.ts` for the list, `prices.ts` for the price. Hats and clothes are in
`wardrobe.ts`, `trims.ts`, `finery.ts` and `suits.ts`.

### Something to collect

Keep the data in a plain file with a localStorage key that starts `madison-`. Then one
entry in `hoards` in `hoards.ts` gives it shelves, sets, rarity, search by what's missing
and a place on the front wall. Give it an icon in `kitbag.tsx`, and a line in `sums.ts` so
progress counts it. To look at it full: `sim.sh scripts/look/found.ts` makes a save, and
`SAVE=/tmp/found.json look.py ...` loads it. Add the new key to `found.ts`.

**Things come across on foot** go through `satchel.ts` (what they are, what's been found,
what they pay) and `strewn.ts` (putting them out, the button, the glint):

- What grows is a line in one of the lists in `sprigs.ts`, built from the shapes above
  them. It says when and where; `strewn.ts` scatters it by the day, the season and the
  ground. Only things that really live in Wisconsin, and never a word about eating them.
- A gnome is a line in `gnomes.ts`, a cover or marker one in `lids.ts`. Everything on a
  marker has to be true. Equipment that lies about has `f` in `kitroom.ts`.
- Those three have fixed places, in `hides.ts`. Give a rough spot and run
  `sim.sh scripts/scatter/make.ts`: it finds a corner nobody can miss forever. Run it
  after a bake too.

**Food** is in `larder.ts`: dishes, market produce and wild fruit as text tables, and which
kitchens (letters) each place has. `counterOf()` picks what a place has today, `Order.tsx`
is the menu, and it never claims to be anybody's real one: no real dish names, no real
prices. Dishes always cost more than finding them pays (`cost()` against `PAY`), and a
place only takes orders when `serving()` says so: fifteen minutes at a time, about one
in four at once. After adding a shop or bar, give it its letters in `serves` and run
`sim.sh scripts/scatter/eat.ts`.

### A trading card

One row in `binder.ts` (the first set) or `series.ts` (the rest): a fighter, a thing or a
place. The picture, the name and the line come from whichever collection its `art` points
at: `w` wildlife, `f` invaders, `g` gnomes, `p` rivals, `l` valuables, `t` treasures, `v`
the garage, `a` dogfighters, `d` food. So add the thing itself first. Fighters are written
as health, rarity and two moves; `say()` turns each extra into words, and `duel.ts` does it,
so a new kind of extra goes in both. A new set is a row in `series` and needs some of every
rarity. Whoever plays is in `sharks.ts` (looks are the `cards` rows in `rivals.ts`), and
`company.ts` stands them in the city. `sim.sh scripts/cards/test.ts` plays a few thousand
games: it checks every card has words and a picture, that games end, and that nobody's side
runs away with it. `CardRoom.tsx` is the first page of the collections (`Album.tsx`).

### Equipment

`kitroom.ts` has every paddle, bat, ball and helmet as text tables, with how each one is
come by. A sport draws `held(kind)` instead of its own model, and helmets, caps and skates
go on with `suited()`. `Lockers.tsx` is the row of them on the start card and what was
won on the last one. (`gear.ts` is blaster fittings, not this.)

### What grows by itself

Three files, none of which need a list of places. `flora.ts` turns a tree near the camera
into a real one; its leaves get smaller the closer they are, so they are always a few
pixels across. `meadow.ts` is the grass at your feet. `thicket.ts` is ferns, brush,
woodland flowers and fallen leaves: it counts trees, so it only grows where there are
some, and it keeps off anything that isn't lawn, the lakeshore path and Picnic Point's
trails. A new path through trees that isn't painted on the map needs adding to `grow()`.

### Somebody to play against

`rivals.ts` has a cast for each game: looks, manner and name. A sport asks for
`opponent(kit, game, k)` and poses it. They get harder down the list.

### A picture for the Explore menu

Three sizes of webp in `public/imgs/explore`: `b/` (1664×936) for the big screen, which
`Vista.tsx` opens over the small one, the plain folder (832×468), and `s/` (416×234) for
cards. They are posed in the real city by `scripts/studio`. Describe the shot in `shots.js`
or `sports.js`, run `shoot.py` with `-r/tmp/big` (how is at the top of it), look at the
sheet, then `keep.py /tmp/big` cuts all three. The subject should fill a third of the frame, mid-action,
with the real place behind it.

### A new mode

Only if it can't be a sport. It ends with `Finale.tsx`, like every other game. A `.ts` for the game, a `.tsx` for the glass, a case in
`Explore.tsx`, an item in `menu.ts`, an entry in `ladder.ts` and `controls.ts`. Give it a home in `aisles.ts`. Start
from `StageFrame` and `GameMenu`.

## 7. The ground, collisions and baking

What somebody can walk on isn't worked out while playing. Scripts build the whole city
once and write down the answers in `public/map`:

| File                          | Written by                          | Says                                  |
| ----------------------------- | ----------------------------------- | ------------------------------------- |
| `walk.bin.gz`                 | `scripts/walk`                      | every floor, in half-metre columns    |
| `solid.bin.gz`                | `scripts/walk`                      | where townspeople can't stand         |
| `tops…`                       | `scripts/tops`                      | how high everything is, for flying    |
| `sight.bin.gz`                | `scripts/sight`                     | what can be seen from along the rides |
| `atlas/`                      | `scripts/atlas`                     | the map, 288 tiles and one sheet      |
| `streets.bin`, `paved.bin.gz` | `scripts/streets`, `scripts/ground` | roads and paths                       |

**Any change to a building, a hill or a street means baking**, or people will walk into
walls that aren't there and through ones that are:

```bash
(setsid bash scripts/dev/bake.sh > /tmp/bake.log 2>&1 &)   # about an hour
```

It works on a copy, so carry on meanwhile, but not on geometry. It ends with `DONE`.
Things made with `engine.make` don't need it.

`scripts/walk` also shuts the inside of any building that has only bare earth in it, and
takes out anything too narrow for shoulders, so there are no pockets to land in. If a new
building should be open inside, give it a floor of its own.

**Walking** is `feet.ts`: slides along walls, steps up 0.62 m, and gets itself out if
wedged. **Driving** is `wheels.ts`: a box that slides, is turned by glancing blows and is
put back on the last clear spot if it ends up inside something. A step in the road of
more than about 0.65 m is a wall to a car. If a car stops on an open road, look for a
jump in `ground.low()` first. That was the invisible wall on Breese Terrace: two height maps met there and
didn't agree.

**The camera** goes through `guard.ts`, which keeps it out of walls and above the ground.

The shore is a step: `engine.height` drops from the bank (1.6) straight to the lake bed
(-1.4). Use that for anything in the water, never `engine.foot`, which slopes on under it.
On foot, `lake()` in `Roam.tsx` lets people off the bank and swims them from where they
land, or walks them out on the ice. `scripts/water/shore.py` walks in and out all along it.

**Surfaces that flash.** Two pieces in the same place fight over every pixel. The bake
runs `scripts/tidy/flicker.mjs --write`, which moves the smaller one 3 cm out and lowers
ground that comes up through a walk. Run it without `--write` to see what is left. Still,
lay things 5 cm apart in the first place.

**Paving.** `scripts/ground/square.py` straightened `paved.bin.gz` block by block. It runs
once, after `shape.py`, never on its own output. Add places that really are round, or are
laid by hand, to its `KEEP`. A `lay` that runs out onto a street takes a `ramp`, so it ends
flush and not in a step. State Street stops at `SQUARE`.

## 8. Checking your work

Everything is in `scripts/dev`. Run it from `my-app`.

| Command                                               | What it does                                 |
| ----------------------------------------------------- | -------------------------------------------- |
| `setup.sh`                                            | once on a new machine                        |
| `run.sh`                                              | builds and serves on :3111                   |
| `look.py out.png "theme\|event\|x,z,yaw\|keys\|wait"` | a picture of anything, desktop or `phone `   |
| `sim.sh <script>`                                     | runs a test without a browser                |
| `bake.sh`                                             | section 7                                    |
| `ship.sh "What changed"`                              | format, types, build, commit, push to `main` |

For example:

```bash
bash scripts/dev/run.sh
python3 scripts/dev/look.py /tmp/a.png "summer||-1520,-66,1.57" "phone |wild"
bash scripts/dev/sim.sh scripts/stuck/test.ts
```

Tests worth knowing: `stuck/sweep` (every metre of the map: pockets, empty shells, places
below the ground, blocked streets; run it after every bake), `stuck/test` (walks and drives
at random), `drive` (every
vehicle), `sports/play`, `sports/golf`, `sports/vault`, `sports/football`,
`battle/siege`, `battle/tag`, `battle/royale`, `water/play`, `town/play`,
`streets/check.sh`, `wild/check`.

Before shipping:

1. Look at it, on a desktop and a phone size. A picture catches what types don't.
2. If it is a game, have a bot finish it: it can be won, it can be lost, and it ends.
3. If a shader changed, run `scripts/dev/shaders.py` (does every one still link?) and look at
   several themes and both rides.
4. No errors in the console.

There is no graphics card in the usual workspace, so frame rate can't be judged there.
Say so.

## 9. Traps

- **File names that differ only by capitals** break the build for anybody on a Mac.
  `Wildbook.tsx` next to `wildbook.ts` won't do. `ship.sh` stops it. `Eggs`, `Jump` and `Tag` already do it and get by.
- **Lint fails the build**: unused variables, `any`, `let` that never changes.
- **The TypeScript target is old**: no `for…of` over a Map, no `u` flag on a regular
  expression.
- **The minifier breaks** `[a.x, a.y] = …` when `a` is a constant object. Assign one at a time.
- **Don't open** `yardlist.ts`, `bare.ts`, `sills.ts`, `lots.ts` or `acres.ts`. They are
  thousands of numbers.
- **`playing` in `Roam.tsx`** is true while a sport runs. Prompts and cards must check it.
- **Anything made must be dropped.** `engine.make` without `drop()` stays for good.
- **Don't make arrays every frame.** Write over the ones you have.
- **The atlas** sometimes comes out short. There must be 289 files. `bake.sh` tries again.
- **Rides use the ground too.** After changing `ground.ts`, watch both rides.
- **Animals, fish and aliens load late.** For a count on a menu, read `tamed.ts`, not
  the whole list.

## 10. What is saved, and what the server does

Everything a player has is in localStorage under `madison-…`: `madison-purse` (money,
levels, unlocks), `madison-ladder` (stars), `madison-look`, `madison-builds` (vehicles),
`madison-wild`, `madison-catches`, `madison-visitors` (aliens), `madison-trod` (map
walked), `madison-theme`. Reads are wrapped in `try`. Never rename a key: somebody's
progress is in it. New fields need a default.

The server does very little. `app/api` has live visitors (`here`), ghost races
(`races`), the mural and guestbook (`mural`, `flamingos`), weather, buses and scores
(`live`), Spotify, and the chat (`ask`, `portfolio-chat`). Shared things are kept in
Vercel Blob. Everything works without its key, just without that feature. The names of
the settings are in `lib` and `app/api`. `SPOTIFY_REFRESH_TOKEN` and `GUESTBOOK_KEY`
were still waiting to be set in December 2026.

## 11. What is left

Ideas agreed with Connor and not built yet, as of December 25, 2026:

- More places outside the map: Olbrich Gardens.
- Games about the wildlife: turtle crossing, a moth night.
- More campus interiors, and more houses matched to photos.
- Lucky's on Regent may have closed. Check before touching it.

Take finished things off this list.
