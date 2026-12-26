import type { Side } from "./binder"

// The later sets of trading cards. The first is in binder.ts, which says how a row
// reads. A set needs enough of every rarity to fill a pack from.
type Rows = Partial<Record<Side, string>>
export type SetId = "one" | "wild" | "raid" | "motor" | "loot"
export type Series = {
  id: SetId
  name: string
  line: string
  // The wrapper: paper, ink, and the shape on the front.
  ink: string
  deep: string
  mark: string
}
export const series: Series[] = [
  {
    id: "one",
    name: "Isthmus",
    line: "The first set. A little of everything between the lakes.",
    ink: "#ffd04a",
    deep: "#8c1c30",
    mark: "M4 0h1v1h1v1h1v3h1v4H1V5h1V2h1V1h1z",
  },
  {
    id: "wild",
    name: "Wild things",
    line: "Fur, feathers, wings, and a few nobody has proved.",
    ink: "#a8f08a",
    deep: "#1d4a2c",
    mark: "M1 1h2v2H1zM6 1h2v2H6zM0 4h2v2H0zM7 4h2v2H7zM3 4h3v1h1v2H6v1H3V7H2V5h1z",
  },
  {
    id: "raid",
    name: "Invasion",
    line: "The Corps’ most wanted, bosses and all.",
    ink: "#c49aff",
    deep: "#2c1a5c",
    mark: "M2 0h1v1h3V0h1v1h1v2h1v3H8v2H7V7H6v1H3V7H2v1H1V6H0V3h1V1h1zM2 3v2h2V3zM5 3v2h2V3z",
  },
  {
    id: "motor",
    name: "Horsepower",
    line: "Everything in the garage, and what flies over it.",
    ink: "#ffa86a",
    deep: "#5a2418",
    mark: "M2 1h5v1h1v2h1v3H8v1H6V7H3v1H1V7H0V4h1V2h1zM2 3v1h5V3z",
  },
  {
    id: "loot",
    name: "Good haul",
    line: "Dinner, treasure, and places to put both.",
    ink: "#7addd6",
    deep: "#14465a",
    mark: "M2 0h5v1h1v1h1v2H8v1H7v1H6v1H5v2H4V7H3V6H2V5H1V4H0V2h1V1h1z",
  },
]
export const whoIn: Partial<Record<SetId, Rows>> = {
  wild: {
    lake: `
w.wood-duck|70|1|Jump out of the tree 1 20/Paddle hard 2 30
w.common-merganser|70|1|Dive 1 10 guard20/Surface with lunch 2 30 heal10
w.killdeer|50|1|Fake a broken wing 1 0 swap/Laugh about it 2 30
w.northern-water-snake|70|1|Bask 1 0 heal20/Not a cottonmouth 2 40
w.common-water-strider|40|1|Walk on it 1 10 guard30/Row, row, row 2 30
w.belted-kingfisher|70|2|Rattle 1 0 power20/Head first 2 50
w.double-crested-cormorant|80|2|Dry the wings 1 0 heal30/Go deep 2 40 flip20
w.whirligig-beetle|50|2|Round and round 1 0 flips3x10/Dizzy 2 20 sleep
w.beaver|110|3|Lay a stick 1 0 guard40/Slap the water 3 80
w.osprey|90|3|Hover 1 0 power30/Feet first 2 50 drain
w.american-bullfrog|100|3|Jug-o-rum 1 0 power30/Eat anything 3 70 heal20
w.mudpuppy|110|4|Fluff the gills 1 0 heal40/Lurk 2 50 sleep
w.trumpeter-swan|130|4|Unfold 1 20/The whole brass section 3 90 bench10
w.snow-snake|120|5|Wait for the thaw 1 0 guard50/Out of the drift 2 70 sleep`,
    woods: `
w.fox-squirrel|60|1|Bury two 1 0 draw1/Scold 2 30
w.common-garter-snake|50|1|Musk 1 10 drain/Slip away 1 0 guard40
w.pill-bug|40|1|Roll up 1 0 guard40/Unroll 1 20
w.woolly-bear|50|1|Predict winter 1 0 draw1/Bristle 2 30
w.boxelder-bug|40|1|Bring the cousins 1 0 swarm20/Your windowsill now 2 30
w.woodchuck|80|2|Eat the garden 1 0 heal30/Down the hole 2 40 guard20
w.virginia-opossum|80|2|Play dead 1 0 heal20 guard20/Show the teeth 2 40
w.eastern-mole|70|2|Tunnel 1 0 guard30/Come up in the lawn 2 40
w.black-squirrel|80|3|Vanish 1 0 guard40/Reappear on your backpack 2 50
w.coyote|100|3|Sing 1 0 swarm20/Run it down 3 80
w.bobcat|120|4|Sit there 1 0 power40/Spring 2 60
w.gray-wolf|130|4|Howl 1 0 swarm30/The pack 3 60 swarm20
w.moose|150|4|Stand in the road 1 0 guard30/Keep standing there 4 120
w.star-nosed-mole|90|4|Feel around 1 0 fetch/Fastest eater alive 2 60 drain
w.hugag|150|5|Lean on it 2 60/Never lie down 3 90 guard20
w.squonk|100|5|Weep 1 0 heal60/Dissolve 2 0 swap healall40
w.mastodon|160|5|Test the ice 2 50/Fall through it 4 150 self30`,
    sky: `
w.barn-swallow|50|1|Loop 1 10 guard20/Through the barn door 2 30
w.blue-jay|60|1|Do a hawk impression 1 0 drain/Peck 2 40
w.american-crow|70|1|Remember your face 1 10 rage10/Tell the others 2 20 swarm10
w.black-capped-chickadee|40|1|Say its own name 1 0 draw1/Steal a seed 1 20
w.american-goldfinch|40|1|Bounce 1 10 flip10/Thistle 2 30
w.common-green-darner|50|1|Hover 1 10/Go backwards 1 0 guard30
w.eastern-bluebird|60|2|Sit on the post 1 0 heal30/Drop on it 2 40
w.ruby-throated-hummingbird|50|2|Fifty beats a second 1 0 spark1/Zip 1 20 guard20
w.turkey-vulture|90|2|Wait 1 0 heal20/Be patient 2 40 drain
w.eastern-tiger-swallowtail|50|2|Drift 1 0 guard30/Dazzle 2 30 sleep
w.pileated-woodpecker|90|3|Drum 1 20/Take the tree apart 3 40 flips3x20
w.common-raven|100|3|Solve it 1 0 draw2/Mob 2 50
w.snowy-owl|120|4|Come down from the Arctic 1 0 guard30/Daylight raid 3 90
w.regal-fritillary|80|4|Find the prairie 1 0 healall20/Rise 2 60
w.goofus-bird|110|5|Fly backwards 1 0 swap draw1/See where it’s been 3 100
w.carolina-parakeet|100|5|Whole flock 2 30 swarm30/Last one 3 90 heal30`,
    night: `
w.big-brown-bat|60|1|Click 1 10/Eat its weight 2 30 heal10
w.big-dipper-firefly|40|1|Blink 1 0 spark1/Blink back 2 30
w.leopard-slug|60|1|Slime 1 10 drain/Take its time 2 30
w.fall-field-cricket|40|1|Chirp 1 10 sleep/Under your bed 2 30
w.common-true-katydid|50|2|Did 1 10 flip20/Didn’t 1 10 flip20
w.eastern-screech-owl|70|2|Whinny 1 10 sleep/Out of the hollow 2 50
w.southern-flying-squirrel|60|2|Let go 1 0 swap/Glide 1 20 flip10
w.short-tailed-shrew|60|2|Never stop 1 20/Venom, surprisingly 2 30 burn
w.luna-moth|80|3|No mouth 1 0 guard40/One week to live 2 60
w.american-woodcock|80|3|Peent 1 0 power30/Spiral up, tumble down 2 50
w.northern-saw-whet-owl|80|3|Look adorable 1 0 sleep/Don’t be 2 50
w.dark-fishing-spider|90|4|Sit on the dock 1 20 sleep/Walk on the water 3 80
w.wampus-cat|130|5|Reach 1 30 lure/Reach further 3 90
w.agropelter|130|5|Throw a branch 1 30 bench10/Throw the tree 3 80 bench20
w.gumberoo|140|5|Bounce it back 1 0 guard60/Go off 4 150 self50`,
    town: `
w.rock-pigeon|50|1|Bob 1 10/Hold the sidewalk 2 30
w.house-sparrow|40|1|Under the table 1 0 heal20/Your fries 1 20
w.european-starling|50|1|Do the car alarm 1 10 sleep/All of them at once 2 20 swarm10
w.house-centipede|50|2|All the legs 1 0 flips3x10/Behind the dryer 2 40
w.chimney-swift|60|2|Down the flue 1 0 guard20/Never land 2 40
w.eastern-yellowjacket|50|2|Find the soda 1 20/Be furious 2 30 rage20
w.common-nighthawk|80|3|Boom 1 20/Over the stadium lights 2 50
w.escaped-flamingo|90|4|Stand on one leg 1 0 guard30/Refuse to go home 3 90
w.terrace-chair-crab|130|5|Sit down 1 0 guard50/Pinch 3 100
w.golden-gopher-lost|100|5|Ask directions 1 0 draw2/Take the wrong bus 3 80 self20`,
  },
  raid: {
    town: `
f.x-toaster|60|1|Pop 1 10 flip20/Too dark 2 20 burn
f.x-mailbox|80|1|Bills 1 10 drain/Slam 2 30
f.x-mini-fridge|80|1|Hum 1 0 heal20/Door swings open 2 30
f.x-laundry-pile|70|1|Grow 1 0 heal20/Topple 2 40
f.x-room-key|40|1|Lock you out 1 10 sleep/Jingle 1 20
f.x-vacuum|80|2|Inhale 1 10 lure/Clog 2 40
f.x-filing-cabinet|100|2|File it 1 0 draw1/Drawer to the shin 3 70
f.x-waffle-iron|80|2|Preheat 1 0 power20/Press 2 40 burn
f.x-scoreboard|90|2|Count 1 0 power20/Final score 2 50
f.x-referee|80|2|Whistle 1 0 drain/Eject 2 30 bench10
f.x-robot-arm|100|3|Calibrate 1 0 power40/Punch, exactly 3 80
f.recycler|110|3|Sort 1 0 draw2/Crush 3 70
f.kettle|100|3|Boil 1 10 burn/Whistle 2 50 sleep
f.fryer|150|5|Drop the basket 2 40 burn/Fish fry for four hundred 4 100 bench30
f.grill|150|5|Low and slow 1 0 heal50/Flare up 3 80 burn
f.towercrane|160|5|Swing 2 60/Drop it 4 150 self20
f.cow|150|4|Chew 1 0 heal50/Stampede of one 3 90`,
    night: `
f.blip|40|1|Blip 1 10/Blip again 1 0 flips2x20
f.skitter|50|1|Skitter 1 10 flip10/Up your leg 2 30
f.x-bookworm|50|1|Read ahead 1 0 draw1/Chew 2 30
f.x-highlighter|50|1|Mark 1 0 power20/Underline 2 30
f.x-inkwell|50|1|Spill 1 10 drain/Stain 2 30
f.x-abacus|60|1|Carry the one 1 0 spark1/Total 2 30
f.x-puppet|70|2|Pull a string 1 0 lure/Cut them 2 40
f.x-jack|70|2|Wind 1 0 power30/Pop 2 40 flip10
f.x-dollhouse|90|2|Lights on 1 0 heal20/Somebody’s home 2 40 sleep
f.x-thesis|100|3|Chapter four 1 10 sleep/Defend 3 80
f.x-eggs|70|2|Tick 1 0 swarm10/Hatch 2 20 swarm20
f.mole|90|2|Under 1 0 guard30/Up 2 50
f.twins|100|3|One of them 1 20/The other one 2 30 flips2x30
f.warden|120|3|Shield up 1 0 guard50/Bash 3 80
f.medic|90|3|Patch up 1 0 healall30/Bone saw 2 40
f.group|140|4|Nobody did their part 1 20 drain/Due at midnight 3 40 swarm30
f.final|150|5|No notes 1 20 sleep/Cumulative 4 140
f.overdue|140|4|Fine 1 10 drain/With interest 2 40 rage20
f.notice|140|4|Read this 1 20 sleep/Final notice 3 100`,
    sky: `
f.gnat|40|1|Buzz 1 10/In your ear 1 10 sleep
f.wasp|50|1|Circle 1 10/Sting 2 30 burn
f.bat|50|1|Flap 1 10 flip10/Screech 2 30 sleep
f.x-birdhouse|60|1|Nobody home 1 0 guard20/Somebody home 2 30 swarm10
f.x-hail|50|1|Pebble 1 10/Golf ball 2 20 flips2x20
f.x-atom|60|2|Spin 1 0 spark2/Split 2 40 self10
f.x-spacewalker|80|2|Float 1 0 guard30/Pull the tether 2 40
f.x-moon-rock|90|2|Heavier than it looks 1 20/Drop 3 60
f.x-ray-gun|70|2|Pew 1 20/Pew pew pew 3 0 flips3x40
f.x-three-eyes|80|2|Look 1 0 draw1/Look, look 2 50
f.x-probe|80|3|Scan 1 0 draw2/Take a sample 2 50
f.x-alien-abductee|90|3|Tell everybody 1 0 swarm20/Go back up 2 60
f.x-dust-devil|80|3|Spin up 1 20 bench10/Fling 2 40 bench20
f.statebird|140|5|Whine 1 20 drain/The size of a truck 3 90 drain
f.supercell|150|5|Rotate 2 30 bench20/Touch down 4 110 bench40
f.vortex|150|5|Suck in 1 20 lure/Let go 3 100
f.sunburst|150|5|Fold out 1 0 guard40/Glare 3 90 burn`,
    lake: `
f.x-bobber|40|1|Bob 1 10/Under 1 0 guard30
f.x-seaweed|60|1|Tangle 1 10 sleep/Pull 2 30
f.x-water-balloon|40|1|Wobble 1 10/Splat 1 40 self30
f.x-buoy|70|1|Clang 1 10/Clang clang 2 20 flip30
f.x-oar|60|1|Stroke 1 20/Overhead 2 30
f.icicle|60|1|Drip 1 10/Drop 2 40
f.x-anchor|100|2|Hold 1 0 guard40/Swing 3 70
f.x-pier-post|100|2|Stand 1 0 guard30/Fall 3 60
f.x-puffer|80|2|Puff 1 0 guard30/Spike 2 40 burn
f.frost|90|3|Chill 1 10 sleep/Freeze solid 3 60 sleep
f.yeti|130|4|Snowball 1 30/Avalanche 3 80 bench10
f.muskie|150|5|Follow the lure 1 0 power50/Ten thousand casts 4 130
f.boiler|150|5|Build pressure 1 0 spark2/Blow 4 140 self30`,
    woods: `
f.x-beanbag|80|1|Slump 1 0 heal20/Swallow you 2 20 sleep
f.x-garden-hose|50|1|Kink 1 0 power20/Unkink 2 40
f.x-sprinkler|60|1|Tick tick tick 1 0 flips3x10/All the way round 2 20 bench10
f.x-wheelbarrow|80|1|Tip 1 10/Run at them 2 40
f.x-wet-leaf|30|1|Be on the stairs 1 0 sleep/Stick 1 20
f.x-mower|90|2|Pull the cord 1 0 flips3x10/Mow 2 50
f.x-snowman|90|2|Stand 1 0 heal20/Melt on them 2 40 self10
f.x-raccoon-in-a-bin|80|2|Peek 1 0 draw1/Out it comes 2 50
f.chewer|80|2|Chew 1 20/Chew through 2 40
f.x-teddy|90|3|Hug 1 0 heal40/Never let go 2 50
f.x-rocking-horse|100|3|Rock 1 10 rage10/Gallop 3 80
f.termite|60|2|Nibble 1 10 drain/Bring the house down 3 60
f.goldie|110|4|Shine 1 0 draw2/Pay out 2 60
f.cicada|150|5|Seventeen years 1 0 power60/Everybody up 4 80 swarm30
f.bell|140|4|Ring 1 20 sleep/Class is over 3 80 bench10`,
  },
  motor: {
    town: `
v.moped|60|1|Putter 1 10/Park on the sidewalk 2 30
v.bus|120|3|Kneel 1 0 healall20/The 80, inbound 3 80
v.cab|80|2|Meter’s running 1 10 drain/Short cut 2 40
v.golf|60|1|Beep beep beep 1 10/Cut the corner 2 30
v.trolley|50|1|One bad wheel 1 10 flip20/Downhill 2 40 self10
v.icecream|80|2|Play the song 1 0 lure/Brain freeze 2 30 sleep
v.kart|70|2|Bump 1 20/Slipstream 2 40 flip20
v.tuk|70|2|Squeeze through 1 0 swap/Lean 2 40
v.pickup|90|2|Help you move 1 0 healall20/Tailgate 2 50
v.racer|90|3|Launch 1 30/Flat out 3 90 self10
v.drift|90|3|Sideways 1 20 guard20/All the smoke 2 50
v.muscle|110|3|Rumble 1 0 power40/Quarter mile 3 80
v.limo|120|3|Everybody in 1 0 swarm20/Block the street 3 70
v.engine|130|4|Hose 1 20 wake/Ladder up 3 90
v.monster|140|4|Rev 1 0 power50/Crush 4 130
v.wedge|110|5|Hold the line 1 0 power60/Three hundred on the clock 3 120
v.brat|120|5|Mustard 1 20 burn/Relish it 3 90 heal30`,
    woods: `
v.bike|50|1|Pedal 1 10/Ring the bell 2 30
v.tall|60|1|Climb on 1 0 power20/Fall off 2 40 self10
v.mower|70|1|Mow 1 20/In circles 2 20 flip20
v.scooter|50|1|Kick 1 10 flip10/Hop the curb 2 30
v.wagon|80|2|Wood paneling 1 0 guard30/Way back seat 2 40
v.van|90|2|Pop the top 1 0 heal30/Down by the river 2 40
v.dirt|80|2|Roost 1 10 drain/Clear the double 2 50
v.quad|90|2|Mud 1 10 burn/Up and over 2 40
v.tractor|120|3|Ten miles an hour 1 0 guard30/Pull 3 80
v.buggy|100|3|Bounce 1 20/Over the dune 3 70 flip20
v.rally|110|4|Pace notes 1 0 draw2/Flat over crest 3 100
v.couch|100|4|Get comfortable 1 0 heal50/Somebody hits the gas 3 100 self10
v.hotrod|110|4|Chop the top 1 0 power40/Flames 3 80 burn`,
    lake: `
v.kayak|60|1|Dip 1 10/Roll 1 0 heal20
v.canoe|70|1|J-stroke 1 20/Tip 2 30 flip20
v.sup|50|1|Balance 1 0 guard20/Wobble 1 20
v.swan|80|2|Pedal politely 1 10/Hiss 2 40
v.pontoon|100|2|Cooler’s open 1 0 healall20/No wake 2 40
v.jetski|80|2|Spray 1 10 bench10/Jump the wake 2 40
v.zamboni|120|3|Lay it down smooth 1 0 heal30 wake/Nine miles an hour 3 80
v.sled|90|3|Across the bay 1 20/Pin it 2 50 self10
v.sloop|100|3|Come about 1 0 swap/On a reach 2 60
v.wakeboat|110|3|Fill the ballast 1 0 power30/Surf’s up 3 70 bench10
v.airboat|110|4|Fan on 1 20 bench10/Over anything 3 90
v.boat|110|4|Mahogany 1 0 guard40/Full throttle 3 100
v.shell|120|5|Eight of them 2 20 swarm30/Last five hundred 4 140`,
    sky: `
a.sparrow|70|1|Bank 1 20/Burst 2 30
v.balloon|80|1|Go where it goes 1 0 swap/Burner 2 20 burn
v.glider|60|1|Run and jump 1 10/Circle 2 30 flip10
a.triplet|70|2|Turn inside 1 0 guard30/Three guns 3 0 flips3x40
a.bite|60|2|Too small to hit 1 0 guard40/Itch 2 30 burn
a.dairy|80|2|Drop a crate 1 0 draw1/Low pass 2 50
v.gyro|70|2|Hover, sort of 1 0 guard20/Chop 2 40
v.heli|100|3|Lift 1 0 swap spark1/Downdraft 3 60 bench20
v.jetpack|80|3|Straight up 1 30/Come down on them 2 50
v.plane|100|3|Off the water 1 20/Barrel roll 2 50 flip20
a.hawk|100|3|Lock 1 0 power40/Cheddar strike 3 80
a.lakes|120|3|Both engines 1 20/Bombs away 3 60 bench20
v.hover|110|4|No wheels 1 0 guard40/No brakes 3 100
a.badger|130|4|Dig in 1 0 power50/Everything at once 4 130
a.couch|120|4|Recline 1 0 heal50/Cushions away 3 60 bench30
a.delta|120|5|Supersonic 2 80/Second pass 3 110`,
    night: `
v.pocket|50|1|Knees up 1 10/Weave 1 20
v.bmx|60|1|Bunny hop 1 0 guard20/Tailwhip 2 30 flip20
v.ebike|60|1|Assist 1 0 spark1/Quiet 2 30
v.cafe|70|2|Kick it over 1 0 power20/Lane split 2 50
v.sidecar|90|2|Bring a friend 1 0 swarm20/Lean the other way 2 40
v.chopper|100|3|Idle loudly 1 10 sleep/Open road 3 80
v.sport|90|3|Tuck 1 0 power40/Redline 2 60
v.tub|90|3|Fill it up 1 0 heal40/Pull the plug 2 40 drain
v.cruiser|110|4|Lights 1 0 lure/Sirens 3 90 sleep
a.paper|80|4|Crease 1 0 draw2/Straight into the teacher 2 70
a.loon|130|5|No lights 1 0 guard60/Call, then nothing 3 110
a.goose|150|5|Honk 1 20 rage20/It was never a plane 4 140`,
  },
}
// art | rare | name, if it isn't its own | what it does
export const whatIn: Partial<Record<SetId, string>> = {
  raid: `
f.x-capacitor|1||spark1 power10
f.x-shower-caddy|1||wake heal30
f.x-life-ring|1||swap heal20
f.x-corkscrew|1||power20 draw1
f.x-marbles|2||swap draw1 power10
f.x-microscope|2||fetch draw1
f.x-test-tube|2||spark1 heal30
f.x-moon-boot|2||swap power20
f.x-study-buddy|3||draw3
f.x-medicine-ball|2||power30
f.x-shuttlecock|1||swap power10`,
  loot: `
d.plates.cheese-board|2||healall20 draw1
d.plates.fish-fry|2||heal60
d.plates.beer-cheese-soup|1||heal50
d.plates.cream-puff|3||heal60 power20
d.plates.butter-burger|2||heal40 power20
d.plates.frozen-custard|1||heal40 wake
d.plates.hot-cheesy-bread|1||heal30 draw1
d.plates.soup-dumplings|2||heal50 wake
d.plates.tonkotsu-ramen|2||healall20 wake
d.plates.mapo-tofu|1||power20
d.plates.mocha|1||spark1 wake
d.plates.matcha|1||wake draw1
d.plates.croissant|1||heal20 draw1
d.plates.cinnamon-roll|1||heal40
d.plates.churros|1||heal20 power10
d.plates.fish-tacos|1||heal30 swap
d.plates.pelmeni|1||heal40 draw1
d.plates.limburger|2||drain drain
d.plates.oysters|2||heal60
d.plates.tasting-menu|4||draw3 heal40
d.plates.ribeye|3||heal90
d.plates.taro-bubble-tea|1||draw2
d.plates.banana-split|2||healall30
d.plates.seafood-boil|3||healall40 draw1
l.loot.pelham.1|2||draw2
l.loot.pelham.3|1||heal40 draw1
l.loot.pelham.5|2||wake lure
l.loot.gilt.1|2||power30 draw1
l.loot.gilt.2|3||power50
l.loot.gilt.5|3||draw3 swap
l.loot.gilt.7|4||heal80 draw2
l.loot.quill.1|1||draw2
l.loot.quill.4|1||power10 heal20
l.loot.quill.6|3||fetch spark1
l.loot.vane.2|3||draw2 heal40
l.loot.vane.7|4||healall40 draw1
l.loot.trust.0|2||spark1 draw1
l.loot.trust.1|4||spark3
l.loot.trust.3|3||heal70 power20
l.loot.museum.1|2||guard50
l.loot.museum.3|4||draw2 power40
l.loot.museum.5|1||power20 wake
l.loot.museum.6|2||draw2 power10
l.loot.museum.7|5||draw3 power50
l.loot.commodore.0|2||fetch swap
l.loot.commodore.4|3||heal60 draw1
l.loot.commodore.6|1||draw2
l.loot.commodore.7|5||power60 lure
l.loot.auction.0|1||swap draw1
l.loot.auction.4|2||draw2 wake
l.loot.auction.6|3||draw3 drain
l.loot.auction.7|4||fetch spark2
t.trilobite|2||guard40 draw1
t.galena|1||guard30
t.meteorite|4||power50 spark1
t.stromatolite|3||heal60 guard30
t.bobber|1||fetch
t.lens|1||draw1 power10
t.volleyball|1||swap power20`,
}
// id | name | picture | rare | what it does to everybody | a line
export const whereIn: Partial<Record<SetId, string>> = {
  wild: `
zoo|The zoo|d-zoo|2|boost.woods.20|Free since 1911. The badgers are asleep.
greenhouse|The greenhouse|d-in-birge|2|heal|Eighty degrees in January.
farm|The ag barns|r-farm|1|rush.woods|You can smell it before you can see it.`,
  raid: `
crash|The crash site|wrecks|3|power|Keep moving. Nothing to see. It’s humming.
zone|The drop zone|zone|2|rush.night|Everybody lands somewhere.
tower|The seventh floor|at-morgridge|3|draw|The whole city, and a very good screen.
quad|The snowball line|t-snowball|2|guard|Pick a side.`,
  motor: `
oval|The outer loop|r-outer|2|rush.town|Two lanes, no brakes.
strip|State Street, flat out|r-state|3|power|It’s for buses. And you, apparently.
slipway|The slipway|t-raft|1|boost.lake.20|Back it in. Further. Further. Stop.
hangar|The flight line|c-plane|2|boost.sky.20|Chocks away.
karts|The kart track|r-karts|2|freeback|One more lap.`,
  loot: `
supper|The supper club|d-bar-mickies|3|heal20|Relish tray first. Those are the rules.
vault|The vault|o-heist|4|rush.night|Eleven minutes until the guard comes back.
museumhall|The physics museum|d-in-chamberlin|2|calm|Please do touch it. That’s the idea.
bookstore|The bookstore|t-board-bookstore|1|draw|Sell it back for four dollars.
bowl|The lanes|o-lanes|2|boost.town.20|Shoes are extra.
night|Halftime|t-halftime|4|power20|Forty people who all know where to stand.
dome|Under the dome|at-rotunda|5|hearts|Two hundred feet of looking up.`,
}
