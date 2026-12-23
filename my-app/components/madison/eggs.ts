// Everything hidden around the city. Each one belongs to a sign on one of the
// rides and can be tapped while that sign is up.
export type Effect =
  | "bulbs"
  | "confetti"
  | "code"
  | "plane"
  | "pins"
  | "notes"
  | "hearts"
  | "suns"
  | "bricks"
  | "flamingo"
  | "pennies"
  | "bells"
  | "stars"
  | "petals"
  | "turkey"
  | "wave"
  | "bubbles"
  | "ripples"
  | "goose"
  | "chalk"
  | "snow"
  | "splash"
  | "badger"
  | "everyone"
export type Egg = {
  id: string
  name: string
  line: string
  // What the list says until it is found.
  hint: string
  effect: Effect
  leg?: "work" | "skills"
  sign?: string
  // East, up and south in metres. Heights start at the ground there, or at the
  // lake with `flat`. Left out, it sits on whatever the camera is watching.
  at?: [number, number, number]
  flat?: boolean
  // Moves it up or down from what the camera is watching.
  high?: number
  // How far away it can be and still be seen.
  reach?: number
  // How much sooner than its sign it shows, for things seen from far away.
  early?: number
}
export const eggs: Egg[] = [
  {
    id: "orpheum",
    name: "Showtime",
    line: "Tonight only, in lights: you.",
    hint: "A marquee on State Street",
    effect: "bulbs",
    leg: "work",
    sign: "Orpheum Theatre",
  },
  {
    id: "brats",
    name: "Extra mustard",
    line: "One red brat, butterflied, on a bun. Good order.",
    hint: "State Street, where it smells like lunch",
    effect: "confetti",
    leg: "work",
    sign: "State Street Brats",
  },
  {
    id: "heart",
    name: "hello, world",
    line: "Every program in this building started with that one.",
    hint: "The heart of Morgridge Hall",
    effect: "code",
    leg: "work",
    sign: "The heart",
    reach: 45,
  },
  {
    id: "plane",
    name: "Paper airplane",
    line: "Seven floors is a very good throw.",
    hint: "The top floor of Morgridge Hall",
    effect: "plane",
    leg: "work",
    sign: "Seventh floor",
    high: 9,
    reach: 45,
  },
  {
    id: "strike",
    name: "Strike!",
    line: "Yes, Union South has its own bowling alley.",
    hint: "Union South has a noisy basement",
    effect: "pins",
    leg: "work",
    sign: "Union South",
  },
  {
    id: "arch",
    name: "On, Wisconsin!",
    line: "You can hear the band from Dayton Street.",
    hint: "Under the arch on game day",
    effect: "notes",
    leg: "work",
    sign: "Memorial Arch",
  },
  {
    id: "jump",
    name: "Jump Around",
    line: "End of the third quarter. Nobody sits.",
    hint: "The loudest place in Madison",
    effect: "confetti",
    leg: "work",
    sign: "Camp Randall",
  },
  {
    id: "sigep",
    name: "House party",
    line: "237 Langdon. You're on the list.",
    hint: "My house on Langdon Street",
    effect: "hearts",
    leg: "skills",
    sign: "Sigma Phi Epsilon",
  },
  {
    id: "chairs",
    name: "Best seat in town",
    line: "Yellow, orange or green. There is no wrong chair.",
    hint: "The Terrace, by the water",
    effect: "suns",
    leg: "skills",
    sign: "Memorial Union",
  },
  {
    id: "science",
    name: "Famous first job",
    line: "A student named Frank Lloyd Wright helped out on this one.",
    hint: "Red brick at the foot of Bascom Hill",
    effect: "bricks",
    leg: "skills",
    sign: "Science Hall",
  },
  {
    id: "flamingos",
    name: "The city bird",
    line: "In 1979 this hill woke up covered in 1,008 plastic flamingos.",
    hint: "Bascom Hill, on the way up",
    effect: "flamingo",
    leg: "skills",
    sign: "Bascom Hill",
    at: [-1530, 0.6, -64],
  },
  {
    id: "abe",
    name: "Abe's lucky foot",
    line: "Rub it before finals. It can't hurt.",
    hint: "Someone important sits on top of the hill",
    effect: "pennies",
    leg: "skills",
    sign: "Bascom Hall",
  },
  {
    id: "bells",
    name: "Ring the bells",
    line: "56 of them, and you just played a few.",
    hint: "A tower you can hear all over campus",
    effect: "bells",
    leg: "skills",
    sign: "Carillon Tower",
    early: 1,
  },
  {
    id: "stars",
    name: "Make a wish",
    line: "The telescope has been catching these since 1881.",
    hint: "A dome that looks up",
    effect: "stars",
    leg: "skills",
    sign: "Washburn Observatory",
  },
  {
    id: "garden",
    name: "In full bloom",
    line: "Whatever the season says.",
    hint: "A garden on Observatory Drive",
    effect: "petals",
    leg: "skills",
    sign: "Allen Centennial Garden",
  },
  {
    id: "turkeys",
    name: "Right of way",
    line: "The Lakeshore turkeys do not wait for you.",
    hint: "The Kronshage courtyard, at walking speed",
    effect: "turkey",
    leg: "skills",
    sign: "Kronshage",
  },
  {
    id: "me",
    name: "Oh, hey",
    line: "That's me. Come on in, the door's open.",
    hint: "Second floor of Swenson House",
    effect: "wave",
    leg: "skills",
    sign: "Up the stairs",
    at: [-2540.9, 12.2, -359.55],
    flat: true,
    reach: 5,
  },
  {
    id: "lamp",
    name: "Lava lamp",
    line: "Load-bearing decor.",
    hint: "Something in my room is glowing",
    effect: "bubbles",
    leg: "skills",
    sign: "Room 201",
    at: [-2543.78, 11.35, -353.97],
    flat: true,
    reach: 6,
  },
  {
    id: "desk",
    name: "It works on my machine",
    line: "This one, specifically.",
    hint: "Too many screens",
    effect: "code",
    leg: "skills",
    sign: "Room 201",
    at: [-2538.84, 11.1, -355.37],
    flat: true,
    reach: 6,
  },
  {
    id: "bozho",
    name: "Bozho",
    line: "The Lake Mendota sea serpent. Harmless, mostly.",
    hint: "Watch the water from the Lakeshore Path",
    effect: "ripples",
    leg: "skills",
    sign: "Lakeshore Path",
    at: [-2706, 4, -494],
    flat: true,
    reach: 260,
  },
  {
    id: "geese",
    name: "Pickup game",
    line: "The geese have this field until six.",
    hint: "The fields on Willow Drive",
    effect: "goose",
    leg: "skills",
    sign: "Recreation fields",
  },
  {
    id: "chalk",
    name: "Chalk up",
    line: "Thirty-two feet. Don't look down.",
    hint: "The tallest wall at the Bakke",
    effect: "chalk",
    leg: "skills",
    sign: "Mt. Mendota",
    reach: 45,
  },
  {
    id: "ice",
    name: "Snow day",
    line: "Indoors. In any season.",
    hint: "The coldest room at the Bakke",
    effect: "snow",
    leg: "skills",
    sign: "Sub-Zero Ice Center",
    reach: 75,
  },
  {
    id: "pool",
    name: "Cannonball!",
    line: "The lifeguard is choosing not to see that.",
    hint: "The last stop at the Bakke",
    effect: "splash",
    leg: "skills",
    sign: "Cove Pool",
    early: 1,
    reach: 65,
  },
  {
    id: "badger",
    name: "Release the badger",
    line: "Now you've done it.",
    hint: "Tap the logo at the top of the page. Then keep tapping",
    effect: "badger",
  },
]
