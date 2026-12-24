import type { Line } from "./story"

// Anybody on the sidewalk, once you stop and say hello. Who they are comes from
// the number they were made with, so the same person is the same person all day,
// and remembers you.
export type Tip = { id: string; about: string }
export type Told = { lines: Line[]; tip?: Tip; pay?: number }
const names =
  "Maya,Theo,Priya,Jack,Lena,Omar,Grace,Diego,Hannah,Kofi,Ellie,Sam,Nora,Ravi,Claire,Ben,Aisha,Will,Mei,Lucas,Anna,Tariq,Zoe,Finn,Ruth,Mateo,Ivy,Cole,June,Andre,Tess,Hugo,Leah,Marcus,Wren,Eli,Sofia,Gus,Naomi,Pete".split(
    ",",
  )
const doing: [string, string][] = [
  [
    "a dairy science major",
    "I can tell you which cow made your cheese. Not many people want to know.",
  ],
  [
    "a civil engineering major",
    "I look at bridges now. All the time. I can’t stop.",
  ],
  [
    "a senior in history",
    "Everything here used to be a parking lot, and before that it was a better building.",
  ],
  [
    "studying limnology",
    "It means lakes. This place invented studying them, and I’m wet most of the year.",
  ],
  ["in the marching band", "Tuba. Yes, up the hill. Yes, both ways."],
  [
    "a computer sciences major",
    "My code works and I don’t know why. I’m not going to touch it.",
  ],
  ["a nursing student", "I’ve been awake since Tuesday. Is it Tuesday?"],
  ["on the rowing team", "I’ve seen every sunrise since August. They’re fine."],
  [
    "getting a PhD in geology",
    "Seven years. The rocks aren’t in a hurry, so why would I be?",
  ],
  [
    "a cook on State Street",
    "Don’t ask what’s in the sauce. It’s mayonnaise. It’s always mayonnaise.",
  ],
  ["a bus driver on my day off", "I still stop at every stop. Out of respect."],
  [
    "visiting my kid",
    "He said he’d meet me here an hour ago. I’ve had two ice creams.",
  ],
  ["a freshman", "I’ve been looking for my class for three weeks."],
  [
    "in the ag school",
    "I have a goat in a class. I mean the goat’s enrolled, basically.",
  ],
  [
    "a grad student in astronomy",
    "The old telescope still works. It’s cloudy, though. It’s usually cloudy.",
  ],
  [
    "retired, and I love it",
    "I walk to the end of the point every morning and back. That’s it. That’s the plan.",
  ],
  [
    "studying landscape architecture",
    "Somebody chose where every one of these trees goes. It might as well be me.",
  ],
  ["a tour guide", "I can only walk backward now. Forward feels wrong."],
]
// Somewhere worth going, by its place on the map.
const tips: [string, string][] = [
  [
    "out-vault",
    "Somebody’s built planks over State Street, and people are jumping across them. I can’t watch. Go see.",
  ],
  [
    "out-putt",
    "There’s mini golf by the Near West Fields, all plywood. The Capitol hole is rude.",
  ],
  [
    "out-volley",
    "The sand courts by the Lakeshore dorms need one more. They always need one more.",
  ],
  [
    "out-climb",
    "If you ring the bell on Mt. Mendota, the whole gym hears it. I’m told. I’ve never heard it for me.",
  ],
  [
    "out-crew",
    "The boathouse lets anybody row an eight now. Anybody. I saw a guy catch a crab and leave the boat.",
  ],
  [
    "out-boot",
    "They leave the gate open at Camp Randall. You can go kick field goals. Nobody stops you.",
  ],
  [
    "out-kohl",
    "They’ve got the floor down at the Kohl Center, and the student section never goes home.",
  ],
  [
    "out-dig",
    "The Geology Museum lets you dig for bones. Real ones. Don’t use the hammer on them, I found out.",
  ],
  [
    "out-scoop",
    "Babcock’s short on scoopers. You’d be doing everyone a favor.",
  ],
  [
    "out-birds",
    "Bring your ears to Muir Woods. There’s an owl that hates being looked at.",
  ],
  [
    "out-puck",
    "The goalie at the Bakke rink is scared of a deke to his left. You didn’t hear it from me.",
  ],
  [
    "out-rally",
    "The guy on the end court at Cole can’t handle a drop shot. Nobody’s told him.",
  ],
  [
    "pier",
    "The fish off the Union pier bite right before dark. That’s all the fishing I know.",
  ],
  [
    "fountain",
    "Meet anybody at the fountain. It’s the only place everyone can find.",
  ],
]
const asks: { q: string; a: [string, string][] }[] = [
  {
    q: "Quick, settle something. What’s the right way to eat a curd?",
    a: [
      ["Fried", "Correct. With ranch, or don’t bother."],
      ["Fresh, and squeaky", "Oh, you’re serious. Okay. Respect."],
      [
        "What’s a curd?",
        "I’m going to pretend you didn’t say that in this state.",
      ],
    ],
  },
  {
    q: "Which lake’s better? Think about it. People have lost friends over this.",
    a: [
      ["Mendota", "It’s bigger, it’s colder, and it’s got the Terrace. Yes."],
      ["Monona", "The sunrise side! Nobody ever says that. I like you."],
      ["They’re both wet", "That’s the most political answer I’ve ever heard."],
    ],
  },
  {
    q: "Do you think it’s going to snow?",
    a: [
      ["Yes", "Same. My knee said so."],
      ["No", "You’ve just made it snow. That’s how that works."],
      ["It’s Wisconsin", "That’s a yes in any month."],
    ],
  },
  {
    q: "You look like you know where you’re going. Do you?",
    a: [
      ["Always", "Wow. What’s that like?"],
      [
        "No idea",
        "Great, me neither. It’s all downhill to the lake if you get lost.",
      ],
      ["I live here", "I live here too. That’s not what I asked."],
    ],
  },
  {
    q: "What’s the best chair on the Terrace? Color, I mean.",
    a: [
      ["Orange", "Everyone says orange. Everyone’s right."],
      ["Green", "The thinking person’s chair."],
      ["Yellow", "You get up early enough to have a choice?"],
    ],
  },
  {
    q: "Would you walk up Bascom for ten dollars?",
    a: [
      ["Easily", "Tell me that again halfway up."],
      ["Twenty", "Fair. Rates go up in January."],
      ["I did it for free", "They should give you a degree."],
    ],
  },
  {
    q: "Okay, be honest. Is this hat too much?",
    a: [
      ["It’s perfect", "I knew it. My roommate has no vision."],
      ["A little", "Too much is the point. Thank you for noticing."],
      ["What hat?", "…I left it on the bus. I left it on the BUS."],
    ],
  },
]
const again = [
  "Hey, you again! Still walking around?",
  "Twice in one day. We’re basically roommates.",
  "Back already? I haven’t got any new material.",
  "I told my friends about you. They said, “Who?”",
]
const byes = [
  "Anyway. I’m late for something. Go Badgers.",
  "All right, I’ve got to run. Nice to meet you!",
  "Good talk. Really. Most people just walk around me.",
  "See you around. It’s not that big a town.",
]
const noise = (seed: number, k: number) => {
  const v = Math.sin(seed * 17.13 + k * 91.7) * 43758.5453
  return v - Math.floor(v)
}
const of = <T>(a: readonly T[], seed: number, k: number) =>
  a[Math.floor(noise(seed, k) * a.length)]
export const nameOf = (seed: number) => of(names, seed, 1)
export function chatWith(seed: number, met: number): Told {
  const who = nameOf(seed),
    [what, about] = of(doing, seed, 2),
    { q, a } = of(asks, seed, 3 + met),
    tip = of(tips, seed, 5 + met),
    bye: Line = { who, text: of(byes, seed, 7 + met) },
    helps = noise(seed, 9 + met) < 0.6,
    pay = !met && noise(seed, 11) < 0.22 ? 8 : 0,
    end: Line[] = [
      ...(helps ? [{ who, text: tip[1] }] : []),
      ...(pay
        ? [
            {
              who,
              text: "Here, take some curds. I got the large, and I regret it.",
            },
          ]
        : [bye]),
    ]
  return {
    lines: [
      met
        ? { who, text: of(again, seed, 13 + met) }
        : { who, text: `Hi! I’m ${who}. I’m ${what}.` },
      ...(met ? [] : [{ who, text: about }]),
      {
        who,
        text: q,
        ask: a.map(([say, back]) => ({
          say,
          on: [{ who, text: back }, ...end],
        })),
      },
    ],
    tip: helps ? { id: tip[0], about: tip[1] } : undefined,
    pay,
  }
}
// Walked into. The first time is an accident.
const bumps = [
  [
    "Ope, sorry!",
    "Oh! Sorry, my fault. Was it?",
    "Whoa. Eyes up, friend.",
    "Excuse me! No, excuse YOU. No, sorry, excuse me.",
    "Careful, this coffee’s load-bearing.",
    "Just gonna squeeze by ya.",
    "Hey there. That was my foot.",
    "Oof. Hi.",
  ],
  [
    "Again? Really?",
    "You know the sidewalk’s ten feet wide.",
    "Okay, now I think you’re doing it on purpose.",
    "Do I have a magnet on me?",
    "Sir. Ma’am. Bump-person.",
  ],
  [
    "That’s it. I’m walking on the other side.",
    "Three! Three times! I’m telling my roommate about this.",
    "You win. The sidewalk’s yours. Take it.",
    "I’m starting to think this is how you make friends.",
  ],
]
export const bumped = (times: number) => {
  const a = bumps[Math.min(2, times)]
  return a[Math.floor(Math.random() * a.length)]
}
