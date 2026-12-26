# Every file in components/madison

Written by scripts/dev/index.mjs from the comment at the top of each file. Search
this before opening anything. `.tsx` is what goes on the glass, `.ts` is the game
or the city behind it.

## On the glass

| File | Lines | What it is |
| --- | ---: | --- |
| `Album.tsx` | 577 | Everything anybody can collect, in one room: a wall of collections, and behind each one its shelves. Whatever hasn't turned up yet is only a shape. |
| `Armory.tsx` | 660 | Every blaster there is: which three to carry, and how good to make them. |
| `Arrivals.tsx` | 79 | Keeps track of where somebody has been in every mode that leaves them out in the city, and says so when they cross into another part of town or finish another quarter of one. |
| `Ask.tsx` | 249 | The guide. Ask about Connor and it answers, then takes you to the stop that shows it. Or paste a job, and it plans a tour of only what matters for that. |
| `Bag.tsx` | 357 | What they are carrying, laid out. Drag one pocket onto another to swap them, drag something out to put it down, or drag it in off the ground. Tapping two in a row does the same as dragging. |
| `BaitShop.tsx` | 122 | The shop on the pier: something better to breathe from or fish with, and the log of everything the lake has turned up so far. |
| `Barracks.tsx` | 171 | The Defense Corps, on paper: rank, points, orders and the field manual. |
| `Bay.tsx` | 26 | On the card before a game with a vehicle in it: what it's played in, as it stands in the garage right now, and the way there. |
| `Blueprint.tsx` | 170 | Project an orbiting orthographic camera into the SVG viewbox. The landmark stays fixed at the origin, with a clear corridor on the lake-facing side. |
| `Boards.tsx` | 912 | Pages are drawn at one size and stretched to fit the board, corner to corner. |
| `Builder.tsx` | 1110 | A town of your own on a raft in the middle of Lake Mendota. Run it as its mayor, with money and opinions, or just build. Three of them are kept in this browser, and any of them fits in a link. |
| `CardFace.tsx` | 183 | One trading card, at any size: it hides what won't fit. Pictures are drawn once, the first time they're about to be seen, and kept. |
| `CardRoom.tsx` | 832 | Everything to do with the trading cards, as the first page of the collections: the binder, packs to open, somebody to play, and the decks. |
| `CardTable.tsx` | 498 | The table, while a game of cards is on. duel.ts knows the rules; this shows what happened, one thing at a time, and asks what's next. |
| `Career.tsx` | 361 | Lets a board in the city open a section at one of its tabs. |
| `Carillon.tsx` | 452 | Bascom Hill's bell tower as a step sequencer. Thirty-two steps, ten bells and three drums, and the whole tune fits in a link. |
| `ChangeUp.tsx` | 331 | Other ways to play the same game, as pictures: one sky, and as many twists as anybody can stand. The city behind changes as they are pressed. |
| `CityMap.tsx` | 690 | The whole city on one sheet. Drag it, zoom it, pick a mark, and either follow a line of lights there or be set down on the spot. |
| `Closet.tsx` | 548 | Everything somebody can wear while walking, driving, falling out of a plane or throwing snow. The mirror on one side, the racks on the other. |
| `Coast.tsx` | 179 | The wipe follows a staircase of pixel columns across the horizon. |
| `Contact.tsx` | 99 |  |
| `Craft.tsx` | 434 | Whatever isn't a car. One frame for all of them: a card that says how it is worked, the numbers while it goes, and how it went. |
| `Credits.tsx` | 19 |  |
| `Defend.tsx` | 1418 | Hold a landmark for a story of ten waves, or for as long as you can. The game itself is in siege.ts. This is everything on the glass in front of it. |
| `Demo.tsx` | 162 |  |
| `Eggs.tsx` | 485 | -------------------------------------------------------------------- effects |
| `Encore.tsx` | 185 | Closes on a pixel iris, changes the city while nobody can see, and opens at the very top of the page on the new one. |
| `Explore.tsx` | 514 | Everything here that needs the city drawn. |
| `ExploreMenu.tsx` | 844 | The front desk. Where to go is down the side, what somebody owns is along the bottom, and the big screen at the top shows whatever is being looked at. The big screen gets the big picture. Everything else is drawn from small ones. |
| `Fight.tsx` | 1851 | Bascom Hill, five a side, first to fifteen. Snowballs go where the crosshair points, walls of snow stop them until they are worn down, and three hits put anybody on their back. The regulars play either way: against one person, or filling in around whoever… |
| `Finale.tsx` | 311 | How it went, for every game there is: the score running up, the stars landing one after another, the grade getting stamped, and then what it was worth. |
| `Finding.tsx` | 76 | The card that comes up when something is found: what it is, why it's worth having, and how the set is coming along. |
| `Fireworks.tsx` | 131 | A short ascent, then ballistic sparks with drag. No idle render loop. |
| `Flightline.tsx` | 172 | The hangar, on the card before a dogfight: a plane on a stand, and everything that can be bolted to it. Trying something on shows it. Buying it keeps it. |
| `Flock.tsx` | 258 | The guestbook. In 1979 a thousand and eight pink flamingos turned up on this hill overnight. These come one at a time, each with a note. |
| `Flyover.tsx` | 866 | Menus that sit over the city. Music and the scene picker are left out, since watching the city change is the point of those. |
| `GameMenu.tsx` | 458 | What stands between somebody and a game: the card before it starts, the pause screen in the middle, and a list of the keys whenever Tab is held. |
| `Garage.tsx` | 1617 | Things to do with a set of wheels, or a hull: ten timed courses with the last ten people who ran each one, a shift delivering curds, and ninety seconds of tricks. Just driving about happens in free roam. All of them drive the same way there as here. See… |
| `Hangar.tsx` | 84 | What to wear and what to hang from, before getting on the bus. |
| `Here.tsx` | 253 | Everyone else with the city open. Each page says where it is every few seconds, and shows the others as people standing where they are looking from. |
| `Hero.tsx` | 434 | Without WebGL the painted skyline stays put. |
| `HoldIcons.tsx` | 15 |  |
| `HoldParts.tsx` | 296 | The glass between waves: what to pick up, where to go next, and what to buy. |
| `icons.tsx` | 112 | Icons on an 11-pixel grid, drawn to match the city. The names follow Lucide. |
| `Interlude.tsx` | 19 | Between two rides: the bus goes by while the city changes behind it. |
| `Journey.tsx` | 141 | Phones scroll on their own thread, so anything tied to the scroll position trails by a frame there. Those only get the slow drift. |
| `Jukebox.tsx` | 899 | Every tick redraws, so anything reading the deck reads it from here. |
| `Keeper.tsx` | 81 | Where Connor reads notes before they go up on the hill. The key lives in the project's settings as GUESTBOOK_KEY and is only ever checked on the server. |
| `kitbag.tsx` | 119 | What everybody carries: the way to the map, the clothes, the vehicles and the shops. The same list shows up in the pack, on the front desk and on foot. |
| `LastBus.tsx` | 1171 | The glass in front of the last game on the 80: health, pockets, the storm and a map with nothing on it but places to land. The game itself is in royale.ts. |
| `LastTrain.tsx` | 80 | The last bus home, crossing the Monona causeway under the opening skyline. |
| `late.tsx` | 26 | A screen that is fetched ahead of time and then simply there. next/dynamic waits a third of a second before showing something for the first time even when it already has it, and that is most of what a slow menu feels like. |
| `Ledger.tsx` | 646 | Everything there is to finish, on one screen: how far along it all is, what every game has been graded, how much of the city has been walked, and the records. The Capitol lights up a block at a time as the number goes up. |
| `Levels.tsx` | 176 | The ten levels of a game, wherever one is about to start or has just ended. |
| `Links.tsx` | 34 | Every link inside the page goes through here first, so it can drive to a board instead of scrolling to a section that isn't laid out. |
| `LiveCity.tsx` | 111 | Real buses on the streets, and the real score over the stadium. |
| `Lockers.tsx` | 134 | Before a game: who is waiting, and what to play them with. |
| `MapRoom.tsx` | 82 | The city map from anywhere: the landing page, a ride, a race or the lake. Picking a place sets you down there on foot. |
| `Marks.tsx` | 13 | How well somebody did, out of three, small. |
| `Mirror.tsx` | 95 | Somebody in the round on a small canvas: a still one for a button, or one that turns, walks and can be spun by hand. |
| `Mixer.tsx` | 274 | The names live here so the sounds only load when somebody wants them. |
| `Moves.tsx` | 104 | Things to do on the spot: wave, sit, dance. X opens it, a number picks one. |
| `Mural.tsx` | 191 | Everybody's wall. What you paint goes up on Library Mall for the next person. |
| `Muster.tsx` | 246 | What a round of anything with a blaster starts from: whoever is playing, standing where it will happen, with everything there is to choose around them. |
| `Navigation.tsx` | 233 | On a ride the boards say where we are. |
| `Order.tsx` | 163 | Always more than finding it pays. See PAY in satchel.ts. |
| `Pack.tsx` | 216 | Everything somebody carries, open over whatever they were doing. |
| `Panel.tsx` | 81 | A whole section of the portfolio. On a ride it opens over the city when somebody taps a board. Without the city it is simply part of the page. |
| `Passport.tsx` | 247 | Takes the ride to just short of where something is hidden, in its own scene. |
| `PhotoMode.tsx` | 472 | A camera with no strings attached: fly it, change the lens, pick a finish, put somebody in the picture, and keep the result. |
| `Picked.tsx` | 66 | The card that comes up when somebody has come across something on foot. |
| `Pixel.tsx` | 107 |  |
| `Playground.tsx` | 353 | To the top of whatever scrolls it: its panel, or the page. scrollIntoView would move the city behind the panel as well. |
| `PlayStrip.tsx` | 43 | On the landing page: straight into the city without scrolling a thing. |
| `Postcard.tsx` | 318 | A picture of this exact moment, stamped and postmarked, with a link that brings whoever gets it back to the same spot in the same scene. |
| `Prize.tsx` | 30 | What a whole set wins, small. |
| `RackView.tsx` | 328 | The racks, and the three on the one that's in use. |
| `Radio.tsx` | 266 | Nine stations on a dial, static in between, and a few buttons a student DJ would be told not to press. |
| `RideHud.tsx` | 295 | What is on the screen while somebody is on something in free roam: the speed, the boost, how a wheelie is going, and a key under each thumb. |
| `RideStill.tsx` | 96 | Little pictures of vehicles, each drawn once and kept. A few are drawn at a time, so opening the garage never holds up the city. |
| `Roam.tsx` | 3429 | Off the rides and on foot. The camera follows a pixel person who can go anywhere there is a floor, indoors included. |
| `SceneRow.tsx` | 47 | Every scene in one row to swipe through, changing the city as they are tapped. |
| `Scenes.tsx` | 558 | A stage select. The city itself is the preview: it stays in sight above the panel and changes the moment a card is picked. |
| `Shelves.tsx` | 406 | What stands on the jukebox's shelves besides the tapes: mixes made out of them, charts, posters, and a way to find one song among all of them. |
| `Showroom.tsx` | 980 | The garage: every vehicle on a turntable, what it can do, and everything that can be done to it. Anything can be tried on first, and driven first too. |
| `Skydive.tsx` | 793 | Out of the door at three thousand feet, down through a string of rings, and onto Bascom Hill as gently as possible. |
| `SportHud.tsx` | 428 | What goes over the picture during a sport: the score, a bar for the timing, the buttons, and how it went. The numbers change every frame, so they are written straight to the page and only when they are different. |
| `Spotted.tsx` | 77 | The card that comes up when somebody wild has had their picture taken. |
| `Sprite.tsx` | 166 | Each row is a scanline. Keep the artwork crisp at small sizes. |
| `StageFrame.tsx` | 123 | The frame every full-screen thing shares: the picture to drag, a title, a way out, and everything a pair of thumbs needs on a touch screen. `aim` keys turn the view as well, for a trigger under a thumb. |
| `Stages.tsx` | 665 | Small pixel stages that sit inside the chapters. Each one answers the controls around it and holds still when motion is off. |
| `Store.tsx` | 474 | One place for everything there is to buy for yourself. Try it on first; it's all paid for in curds, and nothing here costs real money. |
| `Swap.tsx` | 106 | The four places somebody's things live, and a way straight from one to the next. Each opens the same way as it would from the front desk. |
| `Tag.tsx` | 654 | Laser tag around town, with whatever is in the armory. The game itself is in tag.ts. This is the glass in front of it. |
| `Tally.tsx` | 33 | Which stops people reach, which scenes they try and whether they open the resume. See count.ts for what is and isn't kept. |
| `Telescope.tsx` | 267 | The 15.6-inch refractor at Washburn, pointed at the sky as it really is. |
| `Ticket.tsx` | 96 | Which way they are coming from, since it's nearly always from behind. |
| `TimeMachine.tsx` | 186 | Winds Madison back to 1848 and lets it grow again. |
| `Tour.tsx` | 306 | The whole portfolio in a minute, for somebody with ten more tabs open. The page scrolls itself between the stops that matter. Touching the scroll wheel or the screen hands the wheel over on the spot. |
| `Trail.tsx` | 137 | Who lives between which sections, and how many follow behind. |
| `TrueSky.tsx` | 52 | Hangs the sky the way it is over Madison at some moment. |
| `Turntable.tsx` | 119 | Anything made of boxes, drawn small and by hand rather than by the city: on a turntable to be spun, or as a still. |
| `Valet.tsx` | 197 | Bring out anything from the garage, right where you are standing. One row to thumb through, and it never leaves free roam. |
| `Vista.tsx` | 34 | A big picture. The tile's small one is up at once, since it is nearly always loaded already, and the sharp one comes in over it a column at a time. |
| `Wallet.tsx` | 105 | A cheese curd, which is what everything here costs. |
| `Whereto.tsx` | 516 | Everything on the site, one search away. The list is on the left, and whatever is picked shows itself on the right. |
| `Work.tsx` | 359 | The product window floats above its print and leans toward the pointer. |
| `World.tsx` | 273 | The season changes from chapter to chapter, following the campus prints. |
| `XRay.tsx` | 119 | Splits the ride down the middle: the finished city on one side, and what it is made of on the other. The page still scrolls under it. |

## Behind it

| File | Lines | What it is |
| --- | ---: | --- |
| `academy.ts` | 2488 | The class buildings, each in a few lines: the county's outline, its height and floors, what it is made of and how its windows run, from photos where there were any. edifice.ts builds them. Heights are metres over the ground under `on`. |
| `acorn.ts` | 439 | Bascom Hill in November, from about eight inches off the ground. Trees to climb, things to glide between, two neighbors who watch where you dig, and a hawk. |
| `air.ts` | 1021 | A floatplane off the lake, and a jet pack over the rooftops. Both know how tall everything is, so a roof is somewhere to land or somewhere to hit. |
| `aisles.ts` | 182 | Where every game is kept. One home each, by what somebody does in it: Free play no clock and no score Sports real sports with their real rules On foot made-up missions, running, climbing and hiding Wheels, The lake, The air: by what they are on Game night… |
| `aloft.ts` | 136 | Things that leave the ground. |
| `angling.ts` | 1165 | Fishing. Wind up, let go, work the lure, and strike when the float goes under and not before. After that it is an argument about line. |
| `annex.ts` | 8 | Two rooms that are built out of what somebody has found and bought. They fill this in when a walk begins, so a list of doors doesn't have to know how. |
| `arena.ts` | 557 | The Kohl Center from the inside: one round bowl, and two balconies hung out over it so nobody is far from the floor. The students have the whole south end, from the baseline to the roof. A concourse runs right round behind the seats, and the aisles go up to… |
| `arms.ts` | 971 | Everything there is to defend Madison with. None of it hurts anybody: the invaders are made of pixels, and they come apart into them. |
| `arsenal.ts` | 779 | The second rack. Eighteen more to hold, from something off a professor's desk to something off the top of the Capitol. |
| `atlas.ts` | 1064 | The map in free roam: the painted sheets, everything marked on it, and the way from one place to another. scripts/atlas paints the sheets from the city. |
| `autos.ts` | 571 | Four wheels, more or less. Every one of these was made up for this city, so none of them has a real badge or anybody's real bodywork. |
| `avenue.ts` | 837 | University Avenue from Lake Street to Randall, looking west with traffic. Cars run one way, westbound. From south to north: sidewalk, terrace with railings, the eastbound contraflow bike lane, a raised median with a yellow curb, three westbound lanes, the… |
| `bags.ts` | 453 | Bags on Library Mall. One for the board, three for the hole, and whatever both sides get cancels out. First to seven. Win, and somebody better steps up. |
| `bakke.ts` | 1408 | The Bakke Recreation & Wellbeing Center, outside and in. The outline is from OpenStreetMap and the rooms follow photos: a stone base under bronze panels and long bands of glass, a wood-ceilinged lobby, four floors of fitness around an open atrium with slatted… |
| `barrooms.ts` | 2856 | The insides of the bars, restaurants and shops people know by sight, each set out from photographs of the real room: which wall the bar is on, what the seats and ceiling are, and what hangs up. Nothing here lists what a place sells or charges. A room is only… |
| `barter.ts` | 366 | One red tomato. One Saturday morning. Somebody here has a cow, and everybody here wants something. |
| `bat.ts` | 415 | Home run derby off the Terrace, out over Mendota. The pitcher stands on a raft. Early pulls it, late pushes it, under it lifts and over it buries it. |
| `beasts.ts` | 2037 | Every animal in town, built from a line of text. A plan says which kind of body it has, and a handful of letters say what is different about this one: k=back u=belly h=head w=wings t=tail b=bill or nose l=legs c=cap m=mask i=bib r=wing bar s=streaks o=spots… |
| `best.ts` | 20 | High scores, kept in this browser. |
| `binder.ts` | 663 | The trading cards. Everybody, everywhere and everything on one is already in the game, so its picture and its line come from there: `art` is a letter for the collection and an id. People are all made up. duel.ts is the rules, sharks.ts is who plays,… |
| `birds.ts` | 485 | Birding in Muir Woods, the strip of old forest below the Social Science building. Stand still, listen for which way it came from, and bring the glasses up slowly. Birds don't care for sudden moves. |
| `blasts.ts` | 127 | Blasters, made up on the spot. They fire twenty times a second, which is no job for a recording. |
| `blocks.ts` | 1424 | Every building nobody modelled by hand. Each one starts as its real outline and a height, and a small set of rules splits it up the way buildings are put together: a base, a body and a cap, then bays, balconies, a roof and whatever lives on the roof. |
| `bones.ts` | 305 | The dig table at the Geology Museum. A tray of sand with something very old in it, a brush that is safe and slow, and a hammer that is neither. |
| `boot.ts` | 417 | Field goals, at the real end of the real field. The snap, the hold, three steps, and whatever the wind is doing. They back it up after every one. |
| `borders.ts` | 78 | The parts of town drawn over the map: a veil on whatever hasn't been walked yet, a line round each, and how far along it is. |
| `bossing.ts` | 717 | What the bosses do. Every attack shows where it is going to be before it is there, and every one of them has a way out: step off it, jump it, dash under it or run. siege.ts owns the player and the boss. This owns whatever is on the ground between. |
| `bouts.ts` | 834 | Two people, one line between them, and something to hit each other with: boxing, fencing and paddleboard jousting. In or out, swing or guard. A swing shows before it lands, and a guard put up at the last moment is worth more than one held all day. |
| `bowls.ts` | 706 | Getting closer than somebody else: bocce, shuffleboard and horseshoes. Turn about, a line to pick and how hard to send it, and whatever is already down there can be knocked somewhere worse. |
| `bubbles.ts` | 73 | A few words over somebody's head, for as long as it takes to read them. |
| `bullseye.ts` | 691 | Things thrown or shot at a round target: archery, axes and darts. The sight never quite stops moving. Holding steadies it, and holding too long doesn't. What differs is in the rules at the bottom. |
| `burg.ts` | 1262 | Everything that can go on a raft: what it looks like at each size, what it costs, and what it does for the people around it. See mayor.ts for how a town lives, and hamlet.ts for how it is drawn. |
| `byways.ts` | 131 | The way there by road, for anything with wheels: corner to corner over the real street map. Loaded once, the first time a game wants it. |
| `cabinet.ts` | 484 | The gallery: one real museum, one made-up room in it. Six cases, one to a set, with a dark shape standing in for anything still missing. |
| `camp.ts` | 330 | Around Camp Randall: the Kellner Family Athletic Center east of the bowl, as it stood in the fall of 2026, and the street end of the Field House. The practice hall opened that August where the Shell had been. The McClain Center came down that spring, and the… |
| `campus.ts` | 2775 | Madison from map data. Footprints, shorelines, streets and trees were traced from OpenStreetMap (public/map) and landmarks are modelled on top in metres. The Capitol is the origin. x runs east, z runs south. |
| `campus.worker.ts` | 43 | Builds the city off the main thread so the page keeps scrolling meanwhile. |
| `cart.ts` | 345 | Noon at Library Mall, and one cart with one cook. The cart's made up. The line isn't. |
| `cast.ts` | 64 | Fishing from wherever somebody is standing: the same rod, the same fish and the same argument about line as on the pier, in the city's own controls. |
| `cells.ts` | 221 | Sorts a big mesh into square cells of ground, largest pieces first within each. The camera then draws the cells it faces, near to far, and stops part way down a cell once the rest would be smaller than a pixel. |
| `classrooms.ts` | 1306 | The rest of campus, one good room to a building: what is taught there, or what somebody would go in to see. Pieces and rules as in schoolrooms.ts. |
| `climb.ts` | 444 | Mt. Mendota, on the wall it is built on. Lean toward a hold, coil up, and let go with just enough to get there. Tapping gets nobody anywhere. Up one line, down on the rope, and over to a harder one. |
| `company.ts` | 708 | Everything that goes along on a walk: the pet at your heels, things to find, the regulars, passers-by with opinions, and the two rooms that are yours. Roam.tsx calls step once a frame and leaves the rest to this. |
| `cone.ts` | 314 | The scoop line at Babcock, from the working side of the freezer. Six tubs, one cone, and a line that only gets longer. |
| `contests.ts` | 609 | Real sports, played by their real rules or near enough. The same kind of entry as the odd games in originals.ts, which takes these in, so the map, Explore, levels, controls and trophies all know about them already. |
| `controls.ts` | 98 | What every key does in every game, a few words each, so the same list can be drawn as keycaps before a game, while Tab is held down, and when it's paused. |
| `corners.ts` | 381 | Small scenes on the grass between the big buildings: places somebody was a minute ago. Each is on open lawn a few steps off a path, clear of streets, walls and anything you have to stand on. The last number turns the front toward the path. |
| `corps.ts` | 488 | The Defense Corps: one rank for everything done with any blaster, a point to spend at every rank, orders that change by the day and the week, and a field manual that never quite runs out. None of it is for sale. |
| `couch.ts` | 522 | Moving day. State Street runs downhill from the Capitol, near enough, and there is a couch with wheels on it. |
| `count.ts` | 13 | Counts the moments worth knowing about, as pages, because that is what the free plan counts. Each one only counts once a visit. Vercel sets no cookies and keeps nothing that says who somebody is. |
| `court.ts` | 704 | Pickup on the courts by Kronshage: a warm-up, then somebody to beat, then five racks from behind the arc. Measured from the hoop: across to the right as the shooter sees it, and out from under the rim. |
| `crane.ts` | 411 | Library Mall, one tower crane, and an attempt on the tallest stack of cheese anybody has ever bothered to measure. The load swings. It always swings. |
| `crash.ts` | 482 | Bumping into people, and what happens to them: they step aside if you stroll, go over if you don't, lie there a moment, get up, and have a word with you. Nobody is ever hurt. Also the loose things on the sidewalk worth kicking. |
| `creatures.ts` | 46 | What a page of the wildlife book needs: the animal as one lump, and a word about where to look for it. |
| `crew.ts` | 443 | An eight, off the Porter Boathouse. In together, hold it through the water, out together. Everybody else follows the stroke seat, which is you. |
| `critters.ts` | 97 | Animals and one small robot, drawn in half units from the feet up. The city uses them at life size and the page uses them between its sections. |
| `curdball.ts` | 733 | One cheese curd, dropped on the Capitol lawn on the hottest day of the year. Anything a good deal smaller than it sticks, and then it's bigger. The small stuff is put out for it. The trees and the buildings are the real ones: see morsels.ts. |
| `cycles.ts` | 301 | Two wheels, and one with three. All boxes, facing along +z, feet on the ground. None of them is anybody's real motorcycle. |
| `deck.ts` | 1248 | The jukebox. Spotify does the playing, through its own embedded player; this keeps track of what is on so the rest of the city can join in. |
| `decor.ts` | 728 | A room at Kronshage that belongs to whoever is playing, what can go in it, and a flag for the pole outside. Everything bought is put out until it's put away. |
| `deep.ts` | 1114 | Under Lake Mendota. The bottom is a place of its own, built out east past the rooms, with the surface at 640: a sandy shelf by the boat, then weed, then rocks, then a long drop into the dark where the good things are. |
| `den.ts` | 122 | Rooms for one game only, drawn out in letters and stood up a long way from town. `#` is a wall. Anything else is floor, and `find` says where each letter was. const d = den(w, ["#####", "#a.b#", "#####"], { cell: 2.6, high: 2.4, ... }) |
| `details.ts` | 1146 | The small things that make the big landmarks feel stood next to: the street side of Memorial Union, the porches of Union South, the Capitol's grounds, the farmers' market round the square, and the Kohl Center's front yard. From photos. Positions are metres… |
| `discs.ts` | 402 | Three holes of disc golf on Bascom Hill. Press to set the line, press again for how hard, and the camera goes with the disc. It flies like one: it holds its height while it's quick, and falls off to the left as it slows. |
| `districts.ts` | 403 | The city in seventeen parts, how much of each one somebody has walked, and what they have found there. Kept in this browser, a square at a time. |
| `dogfight.ts` | 1652 | The Rind Barons have taken to the sky, and somebody has to go up there. What is flown and what is bolted to it come from wings.ts. The place picks the job: waves over the lake, stink bombers after the dome, one ace at a time over Camp Randall, or an airship… |
| `dorm.ts` | 2085 | The way home: the path past Cole and Leopold into the Kronshage courtyard, in through the right-hand door of Swenson House, up the stairs and into the room, then out the window to the Lakeshore Path. Outlines and paths are from OpenStreetMap, the halls follow… |
| `drill.ts` | 668 | The two-minute drill at Camp Randall. Four receivers, somebody on each of them, and a rush that gets there sooner every level. Yours after the catch. |
| `drive.ts` | 1150 | The two long takes. The first leaves the Capitol, runs the length of State Street, crosses Library Mall, turns left on East Campus Mall, right on University, left on Randall and right through the arch into Camp Randall. The second walks Langdon Street past… |
| `drones.ts` | 335 | Four little props, one camera and no permit. From the end of the Terrace pier, up over Bascom, the length of State Street, and three times round the dome. |
| `duel.ts` | 527 | The card game, with nothing to look at: what's on the table, what can be done, what happens, and somebody to play against. CardTable.tsx draws it. Everything goes through act(), so the other side plays by the same rules. scripts/cards/test.ts plays a few… |
| `edifice.ts` | 702 | A building in a few lines: an outline, how tall, how many floors, what the walls are made of and what shape the windows are. Each wall is one painted quad, so a whole hall costs less than one window used to. What stands proud of the wall, like piers,… |
| `eggs.ts` | 397 | Everything hidden around the city. Each one belongs to a sign on one of the rides and can be tapped while that sign is up. |
| `eighty.ts` | 286 | The 80, from the driver's seat. Nobody remembers a good bus driver. Everybody remembers a bad one. |
| `engine.ts` | 5447 | Paints the campus in the style of the opening skyline. The scene is drawn at the same pixel scale, roof edges get a one-pixel highlight, haze separates it into flat layers, and every colour snaps to the skyline's own palette. |
| `entries.ts` | 229 | The front doors of the six buildings that open from museums.ts, so there is something to walk up to. Local z runs back into the wall, and everything here stands a little proud of it. |
| `extent.ts` | 2 | The corner of the detailed map, and how far it runs, in metres. |
| `fables.ts` | 399 | The few that aren't shaped like anything else. |
| `fairway.ts` | 723 | The holes: twenty-seven of them, on three courses, each a bit of Madison in painted plywood. Laid out in metres from the tee: across, then away from it. |
| `feed.ts` | 321 | The feeding train at Henry Vilas Zoo. It goes round the outside, and everybody along the way is hungry for one thing in particular. Pick the right bucket and throw it over the fence. |
| `feet.ts` | 168 | How somebody on foot, or on a bike, gets past things. Kept apart from the page so scripts/stuck can walk the whole map with it. |
| `fieldbook.ts` | 70 | Everybody who has turned up, and how many of each have been sent home. Kept in this browser. |
| `fields.ts` | 434 | The Lakeshore halls around the East Recreation Fields, from photos and the map: Dejope and its two wings, Bradley, Phillips, Friedrick, and the brick research buildings across Observatory Drive. |
| `figures.ts` | 466 | Everyone who gets seen up close. Feet on the ground, facing along +z, so their right hand is on the -x side. Pieces in order: body, head, right arm, left arm, right leg, left leg. |
| `files.ts` | 102 | Everything the city is made from. This part is small enough to come with the page, so the files and the building work start before the engine has arrived. |
| `finds.ts` | 108 | Things to pick up and ride on while walking around, and what they earn. |
| `finery.ts` | 553 | The third rack. Same person as wardrobe.ts, facing +z, the top of the head at 2.5, eyes at 2.12 and hands at 0.9. |
| `flamingos.ts` | 283 | Bascom Hill, long before sunrise. One truck, a thousand flamingos and somebody whose whole job is the grass. Red light, green light. |
| `fleet.ts` | 252 | Everything on the lake, in the air and on the rails: what it's called, how it is worked with keys or with thumbs, and what there is to do in it. |
| `flight.ts` | 45 | Whether the city is up, or the page is being read as plain sections. |
| `flora.ts` | 331 | Trees with a far side. Across the lake a tree is a picture, but near enough to walk under it, it turns into a trunk, a handful of limbs and two dozen clumps of leaves. Every clump turns to face the camera and is lit as if it were round, so the crown has a… |
| `flotilla.ts` | 315 | Everything that floats and can be taken out from the garage. The waterline is at nought. Invented, like the cars. |
| `flyers.ts` | 119 | Paper on the campus kiosks. Read all of them and somebody notices. |
| `football.ts` | 149 | The last play. Offense in red, defense in white, one long throw to the south end zone. Everything is a function of q, from 0 at the snap to 1, so the play runs with the scroll and rewinds with it. |
| `forms.ts` | 3207 | Solid versions of everything the city draws as a picture. From across the lake a picture is all anyone can see, but near enough to walk round it, a boat ought to have a far side. Boxes, facing along +z, feet on the ground, and drawn at whatever scale suits:… |
| `frames.ts` | 561 | What holds the boards up: a chalkboard on an easel, a frame on a wall, a screen over a stage, a stone at the top of the hill and a raft on the lake. The Orpheum's marquee is in street.ts, and the video board in campus.ts. A phone gets its own set, tall… |
| `furniture.ts` | 197 | Tables to play on, indoors and out: the same sizes as the ones the games were written for, so a game can be moved to any of them. The middle of the floor under it is nought. The games are pong.ts, pool.ts and tables.ts. |
| `gallery.ts` | 76 | The projects in the order data.ts lists them: the name used in links, a short name for tabs, its pixel print, and a line or two for each place it hangs. |
| `garden.ts` | 775 | Allen Centennial Garden and the old dean's house: the pond and its red bridge, the French garden, the gazebo and the long borders, from photos. |
| `gear.ts` | 1157 | Everything that isn't a blaster: what is bolted onto one, what is thrown, eaten and worn, and what somebody can pick up along the way. |
| `ghosts.ts` | 299 | The late tour. Everybody on it is invented, and most of them are only here because of a missed deadline. You have to be near to see them, and slow to stay near. |
| `giant.ts` | 460 | Bucky, a hundred feet tall. Nobody knows why. It’s homecoming, there’s a problem with the parade balloons, and he’s the only one who can reach. |
| `giants.ts` | 1003 | The newer bosses. Each has a body here, walks like one of the first lot, and has two to four attacks from bossing.ts. The later ones only come out once it's angry. |
| `gliders.ts` | 644 | What somebody hangs from on the way down. They all fly the same; they do not all look the same. Bars are where the hands are, a little over the head. |
| `glyphs.ts` | 113 | Three dots wide and six tall. Each digit is one row, in octal. |
| `gnomes.ts` | 730 | A hundred garden gnomes, each up to something, each tucked away near where it would be. A new one is a line in `rows`; then run scripts/scatter/make.ts so it has somewhere to stand. |
| `grapple.ts` | 439 | Rooftop trials with a hook on a rope. Down State Street and back up on one breath, feet on the brick as little as possible. |
| `gridiron.ts` | 1231 | Quarterback at Camp Randall, eleven on eleven. Call a play, read what they are in, and get rid of it. The ball belongs to whoever caught it after that. |
| `ground.ts` | 76 | The lie of the land, on its own so anything can ask without loading the city. |
| `grow.ts` | 149 | Trees that branch the way real ones do. Points are scattered through the shape of a crown, and the wood grows toward whichever are nearest, using each one up as it gets there. It is the space colonization method of Runions, Lane and Prusinkiewicz, drawn very… |
| `guard.ts` | 103 | Keeps a camera out of the scenery. Give it where the camera would like to be and what it is following: it comes back with the nearest place that is outside every building and can still see what it is meant to, by going over the top or by coming in closer,… |
| `guide.ts` | 150 | What stands at each stop, in a form that can be searched. It answers on its own when the model is busy, and it is what the model is given to work from. |
| `gulp.ts` | 147 | Takes a real building off the map and pulls it into a point, walls, windows and all. The city is one mesh, so every corner in it is told which lot it stands on, once, the first time a game asks. After that a lot goes by changing one number. |
| `gunplay.ts` | 798 | How a blaster behaves in somebody's hands, wherever they are using it: the kick and how it settles, the weight of it when they turn, what comes out of the front and the side, and what happens where it lands. Every game with a blaster in it asks here, so all… |
| `halls.ts` | 1743 | The campus and downtown buildings the rides go past, over their map outlines: walls, windows, doors and roofs from photos of each one. |
| `hamlet.ts` | 887 | The town on the raft, drawn: buildings in sixteen batches so that putting up a house only redraws its corner, and everything that moves on top of them. |
| `happenings.ts` | 851 | Small things that go on whether or not anybody is watching: a dog with a theory about squirrels, geese who own the road, a question on the Terrace. Each is worked out from the clock, so it costs nothing until somebody is near enough to see it, and picks up… |
| `heats.ts` | 18 | The street races by name and length, for everything that lists them without needing the roads. The roads are in circuits.ts, and the names have to match. |
| `heist.ts` | 1136 | Two games, one after the other. Inside: quiet, from above, past guards, cameras and lights on a timer, to whatever's in the cases and the safe. Outside: loud, in a fast car, with everybody after you. What's still in the bag at the hideout goes in the… |
| `herd.ts` | 339 | Many of the same thing in one go. A herd is a crowd of jointed figures that share a body, and a stock is a pile of the same rigid model. Both are one draw call however many there are, and neither makes anything new per frame. |
| `hill.ts` | 372 | Between the Terrace and the Observatory: Park Street and its footbridge, the walks up Bascom Hill, Observatory Drive, and the ground around the Carillon. |
| `hoards.ts` | 506 | Everything there is to collect, brought to one shape so one screen can show it all. A new collection is one more entry in `hoards`. |
| `honk.ts` | 433 | A goose, a mall full of people and a list. |
| `hull.ts` | 65 | The ice boat and its sail, on their own so the page can have a boat without loading the whole town to get it. |
| `hulls.ts` | 428 | Everything that floats, flies or runs on rails, made of boxes, facing along +z with its feet at nought. The person on it is added by whoever makes it. |
| `hunt.ts` | 93 | Bucky hides somewhere new every day, the same place for everybody. All he leaves is a hint. |
| `iceboat.ts` | 326 | Mendota, frozen a foot thick, mostly. The wind pushes hardest from the side, not from behind, and the ice says when it's about to go. |
| `interiors.ts` | 2022 | Everywhere with a door. The first four rooms are in rooms.ts, the big ones here are furnished by hand, and every shop on State Street gets fitted out from what it sells and the colours on its own sign. Rooms are only built on the way in. |
| `invaders.ts` | 844 | Who is coming, and what for: robots, critters and saucers. They want the landmark, and they are made of the same pixels as everything else. |
| `jets.ts` | 167 | Four single-engine fighters in a diamond, pointing south. Metres, y up. |
| `joints.ts` | 57 | Knees and elbows. Everybody is still six pieces to whoever is moving them; the lower half of each arm and leg is cut loose here and bends by itself, as far as the limb it hangs from is swinging. |
| `jump.ts` | 324 | The break before the fourth quarter. Beats come down three lanes: a clap for each hand and a jump for both feet. The section is only as loud as you are. |
| `kites.ts` | 336 | James Madison Park on a windy afternoon. Every line up there is somebody else's, and a fast enough kite goes through one like cheese. |
| `kitroom.ts` | 1160 | What people play with: paddles, rackets, bats, helmets, balls, bags and the rest, a dozen ways each. Every one is a small model painted by a pattern, so a new one is a line in `racks`, and a new kind of thing is one entry in `kinds`. |
| `kohl.ts` | 337 | The Kohl Center, LaBahn Arena and the pavilion between them, from photos and the map. Two sweeps of glass, north and south, wrapped round a stack of pale concrete drums with a big flat box on top. |
| `ladder.ts` | 505 | How hard every game is, and how good somebody is at each. A game has ten levels. One star on a level opens the next, and a game asks here, while it is being played, how hard to be. Kept in this browser. |
| `lakelife.ts` | 465 | Everything in the lake that isn't a fish on a line: what it looks like, where it lives and how it gets about. All of it really is in Madison's lakes, except for one, which people have been arguing about since the 1890s. |
| `lamplight.ts` | 200 | Every lamp in the city, found by looking for it: something small, higher than a person, that glows from three sides at once. Windows glow too, but only the one way. After dark the nearest few light the street for real, and each has a cone of lit air under it. |
| `lamps.ts` | 353 | Up in the dark at the back of the Orpheum with a hot lamp, a list of cues, and a singer who has never once stood where she said she would. |
| `land.ts` | 7 | How high the real ground is, from the US Geological Survey's 3D Elevation Program: quarter metres above a metre under Lake Mendota, every 30 metres. Written by a script. The survey is in the public domain. |
| `landmarks.ts` | 876 | Three more rooms with a history: the map library on the third floor of Science Hall, the drill hall in the Red Gym, and Shannon Hall in the Union Theater. |
| `lanes.ts` | 376 | Ten frames under Union South. Pick a line, pick an angle, let it go, and lean on it while it rolls. Scored the way the sheet on the wall says. |
| `langdon.ts` | 3212 | Langdon Street from Wisconsin Avenue to Lake Street: fraternity and sorority row, house by house. Footprints follow OpenStreetMap. Fronts follow photos where there are some, and the city's survey of the historic district where there are not. Lettering is who… |
| `larder.ts` | 1175 | Everything to eat, and who might have it. Each place gets a few things that fit the kind of kitchen it is, plus something off the usual list each day, and hands over a bag of its own the first time. None of it claims to be anybody's real menu, so no real dish… |
| `lay.ts` | 206 | The lie of the land around one landmark, a metre at a time: where anybody can stand, how far each spot is from the middle on foot, and which way to go. |
| `level.ts` | 118 | Streets are cut level into the hills they run along: flat from sidewalk to sidewalk, with the ground beside them taking up the difference. This works out how far each spot has to go up or down for that, every four metres, from the street file and the lie of… |
| `liberty.ts` | 386 | In February of 1979 the Statue of Liberty turned up on Lake Mendota, up to her nose in the ice. It took some students a while. You've got until the sun comes up. |
| `lids.ts` | 524 | What's underfoot and what's bolted to the wall: manhole covers out in the streets, and markers beside the things they are about. Everything on a marker is true. Add to `cast` or `told`, then run scripts/scatter/make.ts. |
| `life.ts` | 3434 | Everyone and everything that moves through the city: traffic, buses, people, boats, birds, and the things each theme brings out. |
| `lineup.ts` | 73 | Where somebody stands to have their picture taken before a round, and where the camera goes: out in the open, with the landmark over their shoulder. |
| `live.ts` | 110 | What is really happening in Madison, asked for twice a minute while the city is on screen. |
| `liveries.ts` | 210 | Everything on the streets with a job to do. Boxes facing along +z with the road at nought, like models.ts. `role` says how each one drives. |
| `loop.ts` | 71 | The loop, a point every sixteen metres. It runs down the middle of real streets, along the old rail corridor south of campus and out over the lake, and stays clear of every building. scripts/tops says how high everything is. |
| `loose.ts` | 50 | Curds somebody dropped, all over town. New ones every day, and the same ones for everybody. |
| `loot.ts` | 500 | Everything lying about the city when fifty people jump off a bus over it: what there is, how rare each thing is, and where the good spots are. |
| `mall.ts` | 1226 | Lower State Street, Library Mall and East Campus Mall: everything between Lake Street and University Avenue. Modelled from photos over the map. Positions are metres from the Capitol, x east and z south, like the map. |
| `manners.ts` | 258 | Good manners: nobody walks through anybody else. Everyone near the camera keeps their own space, leans to the right of whoever is coming the other way, steps round people who are standing still, and stays out of walls and from under cars. It works on where… |
| `marathon.ts` | 381 | The last mile, State Street to Camp Randall. It is all about spending what is left: hills cost more, somebody's back is worth a lot, and so is a paper cup. |
| `marching.ts` | 475 | Halftime. Forty of you, one very large letter, and eight counts to get there. Your spot's the one that's lit. Everybody in the upper deck can see if you're not on it. |
| `mascot.ts` | 369 | State Tech is an invented school with an invented ram. He's tied up outside Camp Randall the night before the game, and nobody asked him about any of it. |
| `mastery.ts` | 164 | What somebody has done with each blaster, and what that has earned. Parts can't be bought: every one is won by doing something with the blaster it is going on. Kept in this browser. |
| `mayor.ts` | 747 | How a town gets on, a week at a time: who moves in, who finds work, what comes in, what goes out and how everybody feels about it. No pictures in here, so scripts/town/play.ts can run one for ten years in a second. |
| `meadow.ts` | 330 | Grass you can walk through. Only the few metres round whoever is walking have any: tufts on a grid that moves along with them, each made once as it comes into range and left alone after that. |
| `meet.ts` | 280 | What the real sports in contests.ts share: somebody whose legs go when they're told to, everybody else in the lanes, a scoreboard of attempts, and a way for the bots to be told when to press. |
| `menagerie.ts` | 2159 | Everybody else who came. Each of these behaves like one of the first lot, in invaders.ts, with a body of its own and a habit of its own on top. |
| `menu.ts` | 654 | The front desk: everything there is to do here, with a picture of each, how far somebody has got, and a way to be set down anywhere in town. |
| `miles.ts` | 101 | What every vehicle has been through. Driving one teaches it things that can't be bought: a rank, the setup bay, and one last step for each of its parts. |
| `minimap.ts` | 189 | The little map in the corner. It turns so that ahead is always up. |
| `models.ts` | 553 | Everything here is made of boxes, facing along +z, with its middle at nought and its feet on the ground. Sizes are the city's metres. |
| `monona.ts` | 601 | Monona Terrace, from photographs and from what has been written about it: a bowed wall of aqua glass over the lake under a row of wide arches, a drum and a dome at each end, a spiral ramp beyond those, and a garden on the roof that the street walks straight… |
| `moods.ts` | 196 | Things to do with your arms and legs. Each one is a pose at a moment, laid over however somebody would otherwise be standing. |
| `morgridge.ts` | 1442 | Morgridge Hall, 1205 University Avenue, outside and in. The outline, the doors and the shape of the atrium follow the architects' floor plans and section, and the materials follow photos: maple panels full of holes that ripple around every floor, a white… |
| `morsels.ts` | 193 | The real buildings near the Capitol, as things to eat: where each one's walls are, how big it is, and whose lot any spot is on. |
| `mosse.ts` | 648 | The Mosse Humanities Building and its footbridge over Park Street, from the county outline, the aerial photo and pictures of every side. Two courts open to the sky, a walkway round them raised over the sidewalk, dark metal fins hung between round columns, a… |
| `motor.ts` | 1854 | One of anything in the garage, out in the city, with somebody on it. Free roam and the races both drive these, so everything feels the same in both. const m = motor(engine, ground, "jetski", host) m.put(x, z, yaw) set down on the nearest spot that fits const… |
| `museums.ts` | 1671 | Five more real rooms, from photos and from what each place says about itself: the Geology Museum in Weeks Hall, the Babcock Dairy Store, the Field House, the Wisconsin Veterans Museum and the Discovery Building. |
| `nameplates.ts` | 119 | Street names on the map, set along the middle of each street and turned to run with it, the way a paper map does. Wide streets get theirs first, and a name is left off where it would land on something or go round a corner. |
| `neighbors.ts` | 481 | Gets the regulars up and walking, remembers what everybody has already told you, and lets them talk to each other when they meet. |
| `oldphoto.ts` | 224 | A shoebox of old photographs with nothing written on the back. Somewhere in town there's a spot where each of them lines up. |
| `openair.ts` | 239 | Whatever moves in a place without a roof: its animals, the zoo's train and carousel, and a fire that is always going. |
| `originals.ts` | 607 | The odd ones: games that aren't anybody's sport. Each is one entry here and one file. The map, Explore, the levels, the controls card and what it pays all read this list, so nothing else has to know. Most are built on romp.ts. |
| `outdoors.ts` | 977 | Three places past the edge of the walking map, each standing where it really is, so what can be seen from it is what can really be seen from it: Henry Vilas Zoo by Lake Wingra, Curtis Prairie at the Arboretum, and the tip of Picnic Point. They are rooms… |
| `outings.ts` | 878 | Things to do out in the city itself, on foot, with everybody else still going past. Each one is told where the walker is every frame and answers with what to show: a line of text, somewhere to point the arrow, and what the button does. Disc golf takes over… |
| `palette.ts` | 6 | Every ink in the original print. The city is only ever drawn in these, plus whatever a scene brings. |
| `panes.ts` | 8 | Painted windows sit on a grid. Every wall takes a whole number of them, so none is ever sliced by a corner or a roof. |
| `passers.ts` | 441 | What ordinary people on the sidewalk make of you: they wave back, join in, and have opinions about the hat. Never more than a couple at a time. |
| `pastimes.ts` | 661 | The sports played out in the city: where each one is, what it is called on the map, and how it is worked. The games themselves are only fetched when somebody starts one. |
| `patrol.ts` | 1060 | Everything on the road with a job to do, and what happens when somebody drives as if the rules were for other people. The police pull over whoever is in a hurry, sirens get room, cabs and buses stop for people, and a visitor who makes a nuisance of themselves… |
| `peninsula.ts` | 162 | The lie of Picnic Point, in metres from the middle of its far end, x east and z south: where the paths run, where it is open, and where every tree stands. The city's builder plants the trees and picnic.ts puts everything under them, so both of them read it… |
| `pets.ts` | 638 | Somebody to walk with. They follow the very steps that were taken, so they never cut through a wall, and sit down whenever you stop. |
| `picnic.ts` | 597 | Picnic Point, on foot: in from the wide end, past the mound, down through the Narrows and out to the fire ring at the tip. The ground and the trees are the real ones in the city, so this only puts down what is under the trees. What is where comes from the… |
| `pins.ts` | 62 | Something that hangs in the city by one of the signs along a ride, and only shows while that sign is up. |
| `pitch.ts` | 774 | Spot kicks at the Near West Fields. Everything is measured from the middle of the goal: across to the right as the kicker sees it, up, and out from the line. The keeper remembers where people like to put them. |
| `places.ts` | 650 | What the camera turns to look at on each long take, in order, with the sign that comes up as it does. Spots are metres from the Capitol, x east and z south. `high` is how far above the ground there to aim. The camera watches from `from` metres short of the… |
| `planks.ts` | 860 | The courses for free running, and how somebody has done on each. Everything is laid out along a line through town: a is how far down it, s is off to the right, and the line can bend, go round a tower or never end. |
| `plans.ts` | 25 | The outline and height of every building, straight from the map file. |
| `play.ts` | 626 | What every sport played out in the city has in common. One of these takes the camera for as long as it lasts: it is told what both thumbs are doing, and answers with where to look from and what to write on the screen. Roam.tsx gives it the controls, and… |
| `plays.ts` | 199 | The playbook for the quarterback game. Everything is in yards from where a man lines up: across, with plus always toward the middle of the field, then up it. |
| `plow.ts` | 322 | Ten inches fell overnight. School starts at eight. The blade goes down, the coffee goes in the holder, and the whole neighborhood is asleep. |
| `plunge.ts` | 1004 | Going under, anywhere there is lake. The bottom is worked out from where the shore really is, a patch at a time as somebody swims over it, and the same spot always has the same things lying on it. It is built out east past the rooms, with the surface at 640,… |
| `pond.ts` | 82 | A sheet of ice somebody cleared on the lake: the same size as the one at the Bakke, with banks of shoveled snow where its boards would be. |
| `pong.ts` | 551 | Ping pong in the corner of the house. The bat follows by itself; when to swing and where to put it is up to you. First to seven. |
| `pool.ts` | 658 | Eight ball on the house table. The balls really do roll into each other, so what the dotted line says is what happens, if you hit it straight. |
| `prices.ts` | 149 | What everything costs, in curds. Anything that isn't here is free. |
| `progress.ts` | 14 | How far along the city is, for the loader. Each part of the work says when it is done, and the number only ever goes up. |
| `props.ts` | 394 | Hide and seek, for people who can turn into a mailbox. First they look for you. Then you look for them. |
| `puck.ts` | 469 | Hockey at the Bakke: one breakaway after another, on a goalie who learns. Skate in, make him move, and put it where he was. After a while somebody starts skating back. |
| `purse.ts` | 348 | One wallet for the whole city. Everything played pays into it, whatever it was, and everything there is to buy comes out of it: clothes, paint, engines and blasters. All of it is kept in this browser. |
| `putt.ts` | 1012 | Mini golf. The ball rolls, climbs, flies off ramps, goes down pipes and gets hit by things; the holes themselves are in fairway.ts. |
| `quests.ts` | 516 | One hidden thing in every scene. Each is drawn as rows of colour keys, and finding it stamps the passport. A full passport opens a scene of its own. |
| `quirks.ts` | 506 | Odd things to come across on foot. Each one is on the same list as the sparkles on the rides, and most of them really happened. |
| `rackets.ts` | 914 | The smaller courts: pickleball, badminton and squash. Tennis is rally.ts, where the ball is let go and has to be chased. Here each shot is laid out whole the moment it's struck, so where it can be met, and when, is known from the start. |
| `racks.ts` | 120 | Five racks of three to switch between, the ones marked as favorites, and the ways to go through everything on the wall. |
| `rail.ts` | 708 | The Last Train. Madison has talked about one for most of a century, so here it is: eight stations in a loop around the isthmus, up on a viaduct over the streets and out on a trestle over the lake. |
| `rails.ts` | 591 | The real railroad through town: in from the west beside Campus Drive, past Union South and over Park Street, behind the Kohl Center, across West Washington at the old Milwaukee Road depot, under Monona Terrace, over the Blair Street crossing and out through… |
| `rally.ts` | 646 | Tennis on the Cole courts, over the fence from the sand. Across is u, to the right; v is up the court, with the net at nought and the far side positive. The court runs downhill a little, as it does, so heights are the city's own. |
| `randall.ts` | 548 | Randall Avenue from University to Camp Randall: the engineering site, Union South and its plaza, the Memorial Arch and the walk to the stadium. Then the markings and benches the game needs. From photos, over the map. |
| `ray.ts` | 40 | Where a point on the screen meets the ground, for the camera that drew it. |
| `records.ts` | 595 | Everything somebody has managed so far, all of it kept in this browser. |
| `region.ts` | 336 | Everything past the edge of the detailed map, out to the horizon: Lake Monona's far shore, Middleton, the east side and the farms beyond. Water, built-up land and woods were traced from OpenStreetMap at about 65 metres to a pixel (public/map/region.png: red… |
| `relics.ts` | 731 | The forty-eight things in the collection, in small boxes. Each one stands about a metre tall on the ground, facing +z, and is shown smaller in a case. |
| `rides.ts` | 1727 | Everything with an engine, a pedal, a sail or a paddle, and everywhere there is to race it. |
| `rig.ts` | 277 | The camera behind anything somebody is driving. It stands on an arm from the vehicle, so there are only two things it can do about something in the way: swing up over it, or come in along the arm. It never comes in further than a length of the vehicle, it… |
| `rigs.ts` | 285 | The gear for games played where there is none: a hoop, a net, a goal, and something level to put it on. Some of it is rolled out on a lawn, some of it is on a patch of lake somebody shoveled, and some of it floats. Everything here is measured from the middle… |
| `rink.ts` | 577 | Open skate at the Bakke, against the clock. Skates only go the way they are pointed, so turning is a matter of edges, and everything keeps moving. |
| `rivals.ts` | 224 | Whoever is on the other side of the net, the board or the table. Everybody here is made up. Each game has its own, easiest first, and no two of them look alike, so it's plain from across the room who has just walked up. |
| `roads.ts` | 1713 | The streets as drivers and walkers know them: which ones meet, which way each one runs, who has the light, and where the sidewalks are. Everything on them moves a step at a time, keeps its distance and waits its turn. |
| `romp.ts` | 715 | What the games played on foot (or on a couch, or a plow) out in the city have in common: somebody who runs, jumps and bumps into things, a camera behind them that stays out of the walls, people who walk about, lookouts who notice, and a way to say "over… |
| `rooftop.ts` | 398 | What stands on a flat roof: the stair head, air handlers and their ducts, skylights, panels, planting and pipes. It is laid out on a grid square to the building, clear of the edge and of everything else already up there. |
| `rooms.ts` | 1051 | Four rooms that aren't part of the city model. Each one sits by itself a long way out over nothing, built from boxes, and you get there through a door that is where the real one is. x and z are metres from the middle of the room. |
| `roster.ts` | 1293 | The regulars: who they are, where they go, and what they think about. Only words and places in here. neighbors.ts gets them up and walking. |
| `roundnet.ts` | 563 | Spikeball. Two a side around a net the size of a hula hoop, and no sides at all: it comes off the net and can go anywhere. Three touches to get it back down there. |
| `royale.ts` | 4106 | Fifty people get on the 80. It flies over the city, everybody jumps, and one of them walks home. The glass in front of it is LastBus.tsx, and what there is to find is in loot.ts. |
| `safari.ts` | 292 | A photo safari from the stand on Curtis Prairie. One roll of film. Hold to bring the camera up and in, let go to take the picture. The animals are the ones who really live there, and anybody new goes in the book. |
| `samples.ts` | 283 | Every sound in the city: short recordings cut by scripts/sound/city.py and kept in public/audio. A file is only fetched once the camera gets near something that needs it. |
| `sand.ts` | 674 | Two on two in the sand by the Lakeshore dorms. Three touches a side: dig it up, get it set, and put it away. Across is u, to the right; v is toward the net and over it, with the far side positive. |
| `satchel.ts` | 222 | What somebody has come across on foot: things that grow, gnomes, covers and markers, and whatever else is lying about. strewn.ts puts them in the city; this knows what they are and remembers which ones have been found. |
| `saturday.ts` | 155 | The last play, by ear. The play runs with the scroll, so every sound here is tied to a moment in it: the count, the snap, the pads, the throw, the catch, and then the whole stadium. |
| `saves.ts` | 445 | The other end of a penalty. From behind the net: read the run-up, watch where it is going, and get there. Moving the gloves is free, but a dive is a promise. |
| `scenery.ts` | 670 | Scenes are stacks of transparent layers. Sliding them by different amounts gives the prints depth, and the moving parts are drawn between the layers. |
| `schoolrooms.ts` | 1890 | The insides of the campus buildings somebody can walk into. The halls are drawn from what the university shows and says of each one: the courts at the Nick, the stations at Gordon, the red and white stairs in Chemistry. They are one good room each, not floor… |
| `score.ts` | 115 | Original loops for the rides, the walks and the games, from scripts/sound/music.py. |
| `scoreboard.ts` | 77 | What the video board at Camp Randall says. The Badgers are down four with four seconds left, right up until the catch. |
| `sea.ts` | 818 | Things on the lake with nobody pulling them: a jet ski that only steers with the throttle open, and a kayak that goes as well as it's paddled. |
| `series.ts` | 405 | The later sets of trading cards. The first is in binder.ts, which says how a row reads. A set needs enough of every rarity to fill a pack from. |
| `serpent.ts` | 90 | Bozho, the sea serpent of Lake Mendota. Metres, y up, swimming west. |
| `sharks.ts` | 167 | Whoever will sit down and play cards, and where they are. Everybody here is made up. Their looks are the "cards" rows in rivals.ts, in this order; easiest first. |
| `shoals.ts` | 901 | The rest of the fish. A row is: name, body, colors (back, belly, marks), marks, extras, pounds, how common, where and when, what it eats, where it's from and something to say. Everything from l, r, g and c really does swim in Wisconsin; x does not swim… |
| `shore.ts` | 410 | The shore between the Kronshage houses and the woods, from photos and the county's outlines: the crew's boathouse, and Adams and Tripp, two rings of sandstone houses with red tile roofs. |
| `shoves.ts` | 1410 | Moving somebody who doesn't want to be moved: sumo suits, wrestling, tug of war and log rolling. Each plays differently, so each is its own game; what they share is a place to stand, a scoreboard and a way to finish. |
| `siege.ts` | 5762 | Holding a landmark against whatever comes out of the sky. Everything here is the game itself: Defend.tsx puts the numbers and the buttons around it. |
| `sight.ts` | 104 | Which pieces of the city can be seen from where. The rides follow fixed paths, so scripts/sight worked it out once, by drawing every cell in its own colour from all along both rides, looking left, right, up and down. Houses hide most of the town behind them,… |
| `signals.ts` | 208 | Traffic lights that really run the traffic, walk signs that really run the crosswalks, and stop signs everywhere else. One mesh for the whole town: each lamp works out from the clock whether it is its turn, the same way roads.ts does for the cars. |
| `signboards.ts` | 241 | A picture for every shop to hang over the sidewalk, nine pixels across. |
| `sky.ts` | 409 | The sky over Bascom Hill, worked out from the clock: where the sun, the moon, four planets and the bright stars stand right now. Good to about a quarter of a degree, which is half the width of the moon. |
| `skyswitch.ts` | 15 | Whether the real sky is wanted. Apart from the sky itself, which is only fetched when it is. Off unless somebody turns it on. |
| `sleuth.ts` | 345 | A new one every day, the same for everybody. Somebody on Library Mall did it. Five people saw something. Nobody saw everything. |
| `slipway.ts` | 126 | Getting from the shore onto the water, and off it again. Anything that floats uses these, whoever is building it. |
| `slope.ts` | 724 | Bascom Hill, with snow on it. Down from Abe on skis or a board, through the gates and over whatever has been built, and back up on the end of a rope. |
| `solid.ts` | 135 | Where townspeople can't stand: walls, benches, planters and trunks, one bit for every metre. scripts/walk works it out along with the walking map. |
| `sonar.ts` | 369 | Bozho: friendly, enormous, and photographed properly exactly never. The sonar says where something is. It doesn't say what. |
| `sound.ts` | 1011 | The sound of the ride. Every source sits at a real spot in the city. It fades in as the camera comes near, moves between the speakers as the camera turns, and drops to a murmur on the far side of a wall. |
| `spawns.ts` | 32 | Where the free walk can start. scripts/walk makes sure each one has a floor. |
| `species.ts` | 438 | Everybody who lives here, one to a line: name, where, when, how rare, how big, what they look like (see beasts.ts), and something true about them. Where: l lawn, w woods, s shore, o open water, r street, g flowers, n lamps after dark, a in the air, t on a… |
| `spots.ts` | 222 | The parts of the portfolio that stand in the city. Each one is a flat panel with a place on the map. The camera stops square in front of it, and Boards.tsx lays a real, clickable page over it, corner to corner. frames.ts builds whatever holds it up. |
| `sprigs.ts` | 1071 | Everything that grows, drops or turns up on the ground round here. All of it lives in Wisconsin. The models are drawn from a handful of shapes: a new one is a line in one of the lists below. |
| `squad.ts` | 1416 | Two sides and a ball. Soccer, field hockey, lacrosse, broomball, water polo, ultimate and rugby are all this file with different rules turned on: what carries the ball, how anybody may move while they have it, and what counts as a score. You are always… |
| `stable.ts` | 378 | Whatever somebody has brought out of the garage while they are out walking. Free roam keeps going around it: this only takes over the feet and the camera for as long as they are on it, and gives both back where they got off. |
| `stage.ts` | 330 | Takes the city away from the scroll bar for as long as something else is using it: driving, falling out of a plane, building. Whoever takes it draws the camera, and the ride is back where it was afterwards. |
| `stock.ts` | 393 | Everything there is to buy for yourself, in one list: what it is, what it costs today, and what happens once it's yours. Engines and blasters keep their own shops. |
| `stops.ts` | 80 | The boards in the order the rides reach them. This much is all the page needs before the city has loaded; spots.ts says where each one stands. |
| `storefronts.ts` | 622 | The ground floors off State Street: who is at each address, on the building that really has that address. Names and numbers follow the Downtown Madison Map & Guide for 2025-26 and later news of what opened and closed. A front is a couple of dozen flat pieces… |
| `storerooms.ts` | 708 | Rooms for the places off State Street that people know by sight. Each keeps to what photographs and write-ups agree on: the red stools and checkerboard at Mickies, books on one side and a bar on the other at Leopold’s. |
| `stories.ts` | 85 | In the order the rides reach them. |
| `storm.ts` | 333 | Out past the marsh, with a truck full of instruments and a sky the color of a bruise. The closer the probe, the better the science. The closer the truck, the worse the truck. |
| `story.ts` | 459 | People with something to say, a handful of errands, and one long day. |
| `strangers.ts` | 277 | Anybody on the sidewalk, once you stop and say hello. Who they are comes from the number they were made with, so the same person is the same person all day, and remembers you. |
| `strays.ts` | 448 | The third lot. They turned themselves into whatever they saw first, and came in families: a kitchen, a desk drawer, a toy box. One to a row: name/manners/legs/arms/eyes@height/shape/health,speed,hurt/wave/habit/role/tell Legs: 2 or 4 or 6, 0 floats, s a… |
| `street.ts` | 1600 | State Street from the Capitol to Lake Street, shop by shop. Order, widths and addresses follow the map, and the notable fronts follow photos. Positions are metres from the Capitol, x east and z south. |
| `streets.ts` | 345 | Every street, from public/map/streets.bin, and everything that is paved, from public/map/paved.bin.gz, drawn into small textures the ground shader reads. They hold distances rather than colours, so kerbs, path edges and lane lines stay sharp however close the… |
| `strewn.ts` | 355 | Puts everything there is to come across out in the city, a few dozen metres at a time. Some of it has a place of its own (gnomes, covers, markers). What grows is different every day, by the season and the kind of ground, and the same for anybody who comes… |
| `strokes.ts` | 172 | How somebody swims on top of the water: treading, a crawl, a butterfly when they are in a hurry, on their back in reverse, and out of it like a dolphin. Everything hangs from the chest, which is what floats, rather than the feet. |
| `suites.ts` | 283 | What fills the rooms that aren't shops: lobbies, banks, barbers, gyms and offices. Laid out from the back wall forward, like the shops are. |
| `suits.ts` | 504 | Whole-body outfits, built on the same six joints as everybody else. Each one takes its main color from the coat and its second from the trim. |
| `sums.ts` | 296 | Everything there is to finish, in one place. Each line of it is something kept elsewhere, brought down to how much is done and how much there is. |
| `surf.ts` | 455 | Wakesurfing. A slow heavy boat pulls up a wave that never breaks, and once the rope is let go the wave does all the work, for as long as the rider stays in the good part of it. |
| `swim.ts` | 492 | Dock to raft and back again, off the shore below Tripp and Adams. One hand, then the other, at the speed the glide asks for, and a breath now and then. |
| `tables.ts` | 606 | The games on the coffee table at 237 Langdon. Marcus plays everybody, and he gets better every time he loses. |
| `tackle.ts` | 112 | What a diver and somebody with a rod can spend curds on, and the log of everything either of them has come across. |
| `tag.ts` | 2296 | Laser tag, with whatever is in the armory. Nobody gets hurt: a tag is a tag, and everybody is back in three seconds. Tag.tsx puts the glass over it. |
| `tamed.ts` | 12 | How many wild ones there are, and how many have had their picture taken, for screens that don't need the whole list of them. scripts/wild/check.ts makes sure the number is right. |
| `taverns.ts` | 1150 | The bars everybody knows, outside: each one matched to photographs of its own front, on its own lot. The rooms behind the doors are in barrooms.ts. |
| `themes.ts` | 1722 | Every look the city can wear. The renderer blends between them, and the page picks up the matching accent, particles and print treatment. |
| `thicket.ts` | 303 | What grows under trees: ferns, brush, woodland flowers and last year's leaves. Like the grass (meadow.ts) it is only there round whoever is walking, but it knows how many trees are close by, so lawns stay mown and woods don't. The same spot always grows the… |
| `tilt.ts` | 48 | Steering by leaning the phone. Off until somebody asks for it, since some phones want to be asked first and most people don't want it. |
| `tops.ts` | 50 | How high the city stands, for anything in the air. scripts/tops works it out: two-metre squares, in half metres above the ground or the lake. |
| `tow.ts` | 660 | Everything done on the end of a rope. The boat holds its line and its speed. The rider swings behind it like a weight on a string, and an edge dug in is what moves them from one side to the other. |
| `towers.ts` | 1413 | The apartment towers around campus, each one on its real outline with the height, massing and colors it has in photographs. Walls are the same painted windows as every plain building, so a tower costs little more than the block it replaces: a few masses, some… |
| `town.ts` | 102 | Where somebody was standing, and in which room if they were indoors. |
| `traces.ts` | 172 | What feet and wheels do to the ground: prints and tyre tracks in snow, black marks on the road after a slide, and whatever is lying there kicked up. A mark is a small cube with only its top showing, so all of them together are one thing to draw. |
| `track.ts` | 1431 | Track and field on the rec fields: the hundred and the hurdles, a relay, and everything people do with a run-up. Every one of them runs on legs(). |
| `trades.ts` | 14 | What goes on behind a shop door. |
| `trails.ts` | 205 | What somebody leaves behind them as they go: snow, leaves, sparks and so on. |
| `training.ts` | 42 | What practice buys, on foot. Three goes at each, and it counts everywhere they walk. |
| `travel.ts` | 57 | Moving around the page. Sections live on boards in the city, so a link to one drives there. Read as a plain page, the same links scroll to the section. Opening something over the ride never navigates, because some browsers answer a new address by throwing the… |
| `tray.ts` | 505 | Down Observatory Hill on a cafeteria tray, the way it has been done for as long as there have been trays. The hill is the real one: every bump is in the survey, and so are the trees. |
| `treasures.ts` | 638 | The collection: forty-eight small things left all over the map, in six sets. Every fact here was looked up. Where a line is only a joke, it reads like one. |
| `trims.ts` | 429 | More to put on: the second rack of hats, faces, packs and things to hold. Same person as wardrobe.ts, facing +z, with the top of the head at 2.5. |
| `tuning.ts` | 877 | What can be done to a vehicle: how it looks, and how it goes. |
| `tunnels.ts` | 376 | Steam really does run under campus, in tunnels nobody is let into. These ones are made up, and made up again every time. |
| `turfs.ts` | 979 | The same games somewhere else. Each of these is a sport from pastimes.ts and another place to play it, and all of them count toward the same best score. |
| `twists.ts` | 274 | Other ways to play the same game: what the sky is doing, and rules that apply to nearly anything. Chosen on the card before a game, on while it is being played, and gone again afterwards. The odder it is, the more it pays. |
| `underfoot.ts` | 177 | What a wheel or a shoe really stands on. The land is drawn as one big sheet of twenty-metre squares with paving laid on top, which is not quite the same as the smooth hill it was cut from: on a crest the two can be a metre apart. This answers with the drawn… |
| `union.ts` | 565 | Union South, traced from the air and matched to photos: a stone wall on Randall, a long porch by the tracks, and a building that bends round its plaza. Then the plaza itself, and the walk where Orchard Street used to be. |
| `valuables.ts` | 387 | Sixty-four things worth stealing, all of them made up, and so is everybody they belong to. The only way to get one is to walk out of heist.ts with it and still have it when the sirens stop. A new one is a line in `rows`. name / shape / rare / ink / ink / what… |
| `vault.ts` | 1263 | Free running over the top of town. Everything is worked out along the line of the course, which planks.ts lays out: a is how far down it, s is off to the right. One thing done after another without stopping builds up flow, and flow is speed. |
| `verge.ts` | 617 | The edges of things: East Campus Mall south of the avenue, which is somewhere to walk and not somewhere to drive, the ends of streets that stop, and the rocks along the lakes. |
| `vessel.ts` | 297 | What everything that floats or flies has in common. Each one is a small world of its own: told what is being pressed every frame, it answers with where the camera goes and what to write on the screen. Craft.tsx does the rest. |
| `visitors.ts` | 109 | The big things that turn up in the stranger scenes: a flying saucer, and the glass domes a town would need on Mars. |
| `volleys.ts` | 528 | What a blaster sounds like, built up the way real ones are: a crack at the front, a body with some weight, something low that you feel, and the street giving a bit of it back. The games have a few of their own at the end: a ball, a net, a rim, a bag on a… |
| `walk.ts` | 100 | Where somebody can stand. scripts/walk worked it out from the city itself: half-metre columns, each with the floors that can be reached on foot. Tiles are thirty-two columns on a side, one for each storey that has any floor. |
| `wardrobe.ts` | 1481 | Everything somebody can wear. A look is a handful of short words and colours, kept in this browser and worn in every mode. |
| `water.ts` | 128 | The texture is a hand-composed pixel scene. Displace only the water and sky. |
| `waterfront.ts` | 453 | James Madison Park, between East Gorham Street and the lake: the old synagogue on the corner, two basketball courts, the lawn, a playground, volleyball by the beach, the shelter and the Bernard-Hoover boathouse. Everything is where OpenStreetMap has it, on… |
| `waters.ts` | 49 | Where on the lake everything happens, for the games that use it and for the map that shows it. |
| `waves.ts` | 545 | Who comes when. Every wave is worked out from a number, so the same run can be shown on a map before it is played, and played by a machine to see how hard it is. |
| `wayfinding.ts` | 244 | Finds the way on foot from anywhere in the city to anywhere else, over four-metre squares. Worked out once, the first time anybody asks. |
| `west.ts` | 327 | Observatory Drive from the hill down to Willow Creek: the garden, the courts, the lit turf and the crossings, in the places OpenStreetMap has them. |
| `wheels.ts` | 291 | How anything with wheels gets past things: a box that slides along walls, is turned by glancing blows, and can always get out of wherever it got in. |
| `wildbook.ts` | 209 | The list of everybody wild, and which of them somebody has met. Kept in this browser. |
| `wildlife.ts` | 821 | Everything wild that happens to be about. A handful at a time, wherever somebody is walking: each picked from whoever lives in that sort of place at that time of year, going about its day until it notices you. |
| `wind.ts` | 873 | Two things the wind does all the work for. Nothing sails straight at it, so getting upwind means zigzags, and every point of the wind wants the sail let out by a different amount. |
| `wings.ts` | 991 | The hangar for dogfight.ts: planes, and everything that can be bolted to one. A new plane, gun or gadget is one entry here; Flightline.tsx shows it, and what's fitted is drawn on the plane. Prices are in curds. |
| `wisps.ts` | 102 | Small things over the grass: butterflies in the day, fireflies once it's dark. Each keeps to its own few square metres, so walking away and back finds the same ones. |
| `wits.ts` | 391 | The thinking behind the games on the coffee table: chess, checkers and four in a row. No pictures in here, so scripts/sports/wits.ts can check every rule. |
| `wonders.ts` | 1553 | Everything that belongs to one scene and nowhere else: what swims, flies, grazes or lands in it, and how each of those is drawn. |
| `works.ts` | 287 | Everything that can be put up around a landmark, and what each one is made of. What they get up to is in siege.ts. |
| `wrecks.ts` | 426 | The bigger things on the bottom of Lake Mendota, and where. All of them are made up except the ideas: there was ice cutting, there were steamers, and a good deal has been driven, dropped and carried out there. |
| `yard.ts` | 227 | Things visitors leave in the city: one shared wall on Library Mall, and a flock of flamingos on Bascom Hill. |
| `yards.ts` | 569 | What is behind the houses: fences, sheds, gardens, a grill, whatever somebody left on the grass. And cars in the lots, which otherwise stand empty. Where they all go was worked out ahead of time. See scripts/yards. |
| `years.ts` | 194 | When each building went up. The well-known ones are looked up. The rest are guesses from where they stand and how tall they are, and the page says so. |
| `zam.ts` | 330 | The rink door was open, the brake was not on, and Frances Street runs downhill to the lake. There is no stopping it. There is only steering it. |
| `zoofolk.ts` | 182 | The ones at the zoo who aren't built like anybody in town. |

## Written by scripts, so don’t open or edit these

| File | Lines | What it is |
| --- | ---: | --- |
| `acres.ts` | 3 | Written by scripts/districts/make.mjs. See there for what it is. |
| `bare.ts` | 723 | Flat roofs with nothing on them: how high, then the outline. Written by scripts/roofs/make.mjs. |
| `circuits.ts` | 1119 | Made by scripts/rides/circuits.ts from the street map. Don't edit it by hand. |
| `eateries.ts` | 266 | Written by scripts/scatter/eat.ts: the door, the name, the trade and its colors. |
| `hides.ts` | 199 | Written by scripts/scatter/make.ts. Where the hidden things are. |
| `listings.ts` | 1407 | Written by scripts/listings/make.py from the addresses in that folder. |
| `lots.ts` | 154 | The county's outlines of the halls in academy.ts, in metres from the Capitol. Written by scripts/plans/lots.py. x, z, x, z and so on, a wall at a time. |
| `sills.ts` | 270 | Written by scripts/sills/make.mjs. Where to stand outside each door, and which way out faces. |
| `yardlist.ts` | 5 | Written by scripts/yards/make.mjs. See there for what the numbers are. |
