import { room as inHall } from "./morgridge"
import { at237 } from "./spots"
import type { SoundName } from "./sound"

// People with something to say, a handful of errands, and one long day.
export type Line = {
  who?: string
  text: string
  // Answers. One of them goes on, the others get a reply and another try.
  // One with an `on` takes the talk somewhere of its own.
  ask?: { say: string; reply?: string; right?: boolean; on?: Line[] }[]
}
export type Goal = {
  name: string
  // Where to go: a spot in the city, or a spot in one of the rooms.
  at?: [number, number]
  y?: number
  room?: string
  reach?: number
  // Several things to pick up, in any order.
  grab?: [number, number][]
  // Or something to do on the spot.
  jumps?: number
  scope?: boolean
  lines?: Line[]
  // Where to be once the talking stops.
  then?: { at: [number, number]; see: [number, number] }
  sound?: SoundName
}
export type Errand = {
  id: string
  name: string
  goals: Goal[]
  end: Line[]
  // What to offer afterwards.
  gift?: { label: string; go: string }
}
export type Person = {
  id: string
  name: string
  at: [number, number]
  room?: string
  kind: number
  size: number
  face: number
  // What they say when they have nothing to ask.
  chat: Line[]
  errand?: string
  offer?: Line[]
}
export const people: Person[] = [
  {
    id: "abe",
    name: "Abe Lincoln",
    at: [-1589, -66],
    // He is a statue already. This is only where to stand.
    kind: 0,
    size: 0,
    face: 0,
    offer: [
      {
        who: "Abe",
        text: "Four score and seven selfies ago, somebody left a few pennies on my shoe for luck.",
      },
      {
        who: "Abe",
        text: "The squirrels took three of them down the hill. I’d go myself, but I haven’t stood up since 1909.",
      },
    ],
    errand: "pennies",
    chat: [
      {
        who: "Abe",
        text: "Rub the left foot before an exam. It has never once been proven not to work.",
      },
      {
        who: "Abe",
        text: "They say if you walk between here and the hill at the wrong time, you graduate late. I say do the reading.",
      },
    ],
  },
  {
    id: "bucky",
    name: "Bucky",
    at: [-1206, -43],
    kind: 104.3,
    size: 3.4,
    face: 0,
    offer: [
      {
        who: "Bucky",
        text: "(He points at you. He points at the sky. He starts bouncing.)",
      },
      { who: "Bucky", text: "(He holds up ten fingers. It’s not a question.)" },
    ],
    errand: "jump",
    chat: [
      {
        who: "Bucky",
        text: "(He gives you a high five that you feel in your shoulder.)",
      },
    ],
  },
  {
    id: "driver",
    name: "Dee, Route 80",
    at: [-1757, 153],
    kind: 88.12,
    size: 3.1,
    face: 0,
    offer: [
      {
        who: "Dee",
        text: "You look like you’ve got legs. I’m on in six minutes and my lunch is sitting on the bar at the Rathskeller.",
      },
      {
        who: "Dee",
        text: "It’s inside the Union, off the Terrace. Bring it back and I might let you do something I’m not supposed to.",
      },
    ],
    errand: "lunch",
    chat: [
      {
        who: "Dee",
        text: "Wave when you get off. Everybody waves here. It’s the best part of the job.",
      },
    ],
  },
  {
    id: "maya",
    name: "Maya, second year",
    at: [-1240, -242.5],
    kind: 88.6,
    size: 3.1,
    face: 0,
    offer: [
      {
        who: "Maya",
        text: "I set my notebook on a sunburst chair, turned around for a brat, and now neither one is there.",
      },
      {
        who: "Maya",
        text: "The chairs wander. Can you check the far end of the Terrace, by the water?",
      },
    ],
    errand: "notes",
    chat: [
      {
        who: "Maya",
        text: "Orange chairs are the good ones. Don’t let anyone tell you it’s the yellow.",
      },
    ],
  },
  {
    id: "ro",
    name: "Ro, at the observatory",
    at: [-1978, -146],
    kind: 32.7,
    size: 3.1,
    face: 0,
    offer: [
      {
        who: "Ro",
        text: "Public night. Clear sky, warm coats, and nobody’s here.",
      },
      {
        who: "Ro",
        text: "Do me a favor. Go in and point the telescope at anything you like. It gets lonely.",
      },
    ],
    errand: "look",
    chat: [
      {
        who: "Ro",
        text: "Jupiter’s moons moved while you were walking over. They do that.",
      },
    ],
  },
  {
    id: "keeper",
    name: "Behind the bar",
    room: "rathskeller",
    at: [4, 16.7],
    kind: 35.2,
    size: 3.1,
    face: Math.PI,
    chat: [
      {
        who: "Behind the bar",
        text: "Brats, curds, or ice cream?",
        ask: [
          { say: "A brat", right: true },
          { say: "Curds", right: true },
          { say: "Babcock ice cream", right: true },
        ],
      },
      {
        who: "Behind the bar",
        text: "Good answer. Take it outside. There’s a lake.",
      },
    ],
  },
]
export const errands: Errand[] = [
  {
    id: "pennies",
    name: "Lincoln’s pennies",
    goals: [
      {
        name: "Find three pennies on Bascom Hill",
        grab: [
          [-1470, -60],
          [-1528, -92],
          [-1431, -99],
        ],
        sound: "pennies",
      },
      { name: "Take them back to Abe", at: [-1589, -66], reach: 7 },
    ],
    end: [
      {
        who: "Abe",
        text: "Every one of them has my better side on it. Much obliged.",
      },
    ],
  },
  {
    id: "jump",
    name: "Jump around",
    goals: [{ name: "Jump ten times", jumps: 10 }],
    end: [
      {
        who: "Bucky",
        text: "(He falls over backward, on purpose, and gives you a thumbs-up from the ground.)",
      },
    ],
  },
  {
    id: "lunch",
    name: "Dee’s lunch",
    goals: [
      {
        name: "Get Dee’s lunch from the Rathskeller",
        room: "rathskeller",
        at: [4, 13.6],
        reach: 3.6,
        lines: [
          {
            who: "Behind the bar",
            text: "The bag that says DEE, DO NOT TOUCH? All yours. She means it, by the way.",
          },
        ],
        sound: "bulbs",
      },
      {
        name: "Bring it to the bus stop on University",
        at: [-1757, 153],
        reach: 6,
      },
    ],
    end: [
      { who: "Dee", text: "Still warm. You’re all right." },
      {
        who: "Dee",
        text: "Go on, then. Once round the hill. Don’t scratch it.",
      },
    ],
    gift: { label: "Drive the bus", go: "drive:drive" },
  },
  {
    id: "notes",
    name: "The wandering chair",
    goals: [
      {
        name: "Check the far end of the Terrace",
        grab: [[-1302, -254]],
        sound: "found",
      },
      { name: "Take Maya her notebook", at: [-1240, -242.5], reach: 6 },
    ],
    end: [
      {
        who: "Maya",
        text: "Every page. And somebody drew a duck in the margin. Keep the duck in mind if you ever paint on the wall in Library Mall.",
      },
    ],
    gift: { label: "Paint the wall", go: "mural" },
  },
  {
    id: "look",
    name: "Public night",
    goals: [
      {
        name: "Look through the telescope at Washburn",
        room: "dome",
        at: [0, 0],
        reach: 5,
        scope: true,
      },
    ],
    end: [
      {
        who: "Ro",
        text: "See? Nineteenth-century glass, and it’s still the best seat on campus.",
      },
    ],
  },
]
export const day: Errand = {
  id: "day",
  name: "A day at UW",
  goals: [
    {
      name: "Get out of the dorm",
      at: [-2530, -372],
      reach: 11,
      lines: [
        {
          text: "8:41 a.m. Class is a mile away, on the far side of the hill.",
        },
        {
          who: "Dee, Route 80",
          text: "You running or riding?",
          ask: [
            { say: "Riding", right: true },
            { say: "Running", reply: "In those shoes? Get in.", right: false },
          ],
        },
      ],
      then: { at: [-1800, 163], see: [-1807, 200] },
      sound: "plane",
    },
    {
      name: "Get to the projects wall in Morgridge Hall",
      at: inHall(9, 43.5),
      reach: 9,
      lines: [
        {
          who: "Theo, your sprint partner",
          text: "You’re here. Okay. The demo’s in ten minutes and we’re down to one slide on the school screen.",
        },
        {
          who: "Theo, your sprint partner",
          text: "Drama club filled in the form an hour ago. It’s not showing. What do we check?",
          ask: [
            { say: "Whether an administrator approved it", right: true },
            {
              say: "Whether the projector is on",
              reply: "It’s on. It’s showing the lunch menu. Beautifully.",
            },
            {
              say: "Restart everything",
              reply:
                "We restarted everything twice. It’s still just the lunch menu.",
            },
          ],
        },
        {
          who: "Theo, your sprint partner",
          text: "Right. Students submit, staff approve, and only then does it reach the screen. That’s the whole idea. It was sitting in the queue.",
        },
        {
          text: "This one is real. SlideCentral had three kinds of user, one form, and a fullscreen slideshow. It made slides for more than 100 activities at a school of about 2,800.",
        },
      ],
      then: { at: [-1010, -21], see: [-900, -19] },
      sound: "found",
    },
    {
      name: "Eat something on State Street",
      at: [-885, -12],
      reach: 9,
      lines: [
        {
          text: "Sandwich in one hand. The phone buzzes with the other. It’s work.",
        },
        {
          who: "Alerts",
          text: "Three check-ins came in this minute. Which one does a counselor see first?",
          ask: [
            {
              say: "“Haven’t slept in three days. Nobody’s noticed”",
              right: true,
            },
            {
              say: "“Failed my quiz lol”",
              reply: "Worth a kind word. But somebody else can’t wait.",
            },
            {
              say: "“Great game last night!”",
              reply: "Glad to hear it. Keep looking.",
            },
          ],
        },
        {
          who: "Alerts",
          text: "Flagged, with the reason attached, and sent to a person. A person decides what happens next.",
        },
        {
          text: "This one is real too. At DistrictZero I built the system that does that. Response times for at-risk cases fell by roughly 95%.",
        },
      ],
      sound: "wave",
    },
    {
      name: "Make chapter at 237 Langdon",
      at: at237(5, 21),
      reach: 10,
      lines: [
        {
          who: "Sam, by the door",
          text: "Recruitment night. Forty people coming, sixty of us, and the sign-in sheet is a napkin.",
        },
        {
          who: "Sam, by the door",
          text: "Tell me there’s a plan.",
          ask: [
            { say: "Check them in on Chapter Command", right: true },
            { say: "Bigger napkin", reply: "I respect it. No." },
            {
              say: "Ask the group chat",
              reply: "The group chat is discussing whether soup is a drink.",
            },
          ],
        },
        {
          who: "Sam, by the door",
          text: "Everybody’s in, names and all. And the budget did itself?",
        },
        {
          text: "It finds recruits, checks people in and keeps the books. Its AI agents have to ask before they touch anything. I wrote it because I was tired of the napkin.",
        },
      ],
      then: { at: [-2322, 552], see: [-2300, 620] },
      sound: "confetti",
    },
    {
      name: "Find the student section before the fourth quarter",
      at: [-2318, 575],
      reach: 12,
      lines: [
        {
          text: "Fourth quarter. The board goes dark, eighty thousand people breathe in, and everybody knows what’s next.",
        },
        { who: "Everyone", text: "JUMP." },
      ],
      sound: "everyone",
    },
    { name: "Jump. Five times. It’s the law", jumps: 5 },
  ],
  end: [
    {
      text: "That’s a day. Not one exact day, but every piece of the work in it happened.",
    },
    {
      text: "If you’ve got a team that could use somebody like that, I’d like to hear about it.",
    },
  ],
}
