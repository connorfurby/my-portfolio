// What stands at each stop, in a form that can be searched. It answers on its
// own when the model is busy, and it is what the model is given to work from.
export type Fact = {
  board: string
  title: string
  line: string
  // Words in a question or a job post that point here.
  words: string
  // Everything a careful writer may say about it.
  facts: string
}
export const facts: Fact[] = [
  {
    board: "internships",
    title: "DistrictZero",
    line: "Built real-time alerts that cut response times for at-risk cases by roughly 95%.",
    words:
      "real-time realtime alerts aws cdk cloud infrastructure backend full-stack fullstack node node.js react typescript production scale health education healthcare edtech monitoring internship startup enterprise clients serverless event data pipeline on-call reliability",
    facts:
      "DistrictZero, Software Engineer Intern, Sep 2024 to Mar 2026. Real-time mental health alert system detecting 100+ emotion categories, deployed to 500+ students, response time for at-risk cases down roughly 95%. React, Node.js, Vercel AI SDK, Clerk, AWS CDK. Thousands of daily check-ins. 15+ products from prototype to production, clients including Loyola University.",
  },
  {
    board: "internships",
    title: "Concierge Law",
    line: "Led a team of interns that shipped six AI tools for legal research and drafting.",
    words:
      "ai ml llm machine learning rag retrieval prompt agents generative legal law compliance lead led team leadership mentoring database authentication auth rbac access dashboard analytics nlp model evaluation security",
    facts:
      "Concierge Law, AI Software Project Team Lead, Jul 2024 to Jun 2025. Led 5+ interns. Six AI tools for researching and drafting legal documents on Illinois statutes, 100+ weekly queries, participating attorneys reported roughly 75% less research time. Role-based access, persistent storage, usage analytics dashboard.",
  },
  {
    board: "projects",
    title: "SlideCentral",
    line: "SlideCentral made slides for more than 100 activities at a school of about 2,800.",
    words:
      "project projects portfolio react express sql google oauth sign-in product full-stack frontend ui ux design agile sprint scrum web app javascript build built three.js webgl graphics game shader animation 3d performance",
    facts:
      "SlideCentral: small team, seven months, four sprints. Google sign-in, dashboards for three roles, forms, fullscreen slideshow. React, Node.js, Express, SQL, Google Cloud API. Slides for 100+ activities at a school of about 2,800 students. This site itself: a 3D pixel Madison in three.js and WebGL with custom shaders, a web worker that builds the city from OpenStreetMap data, and a write-up at /built.",
  },
  {
    board: "leadership",
    title: "Chapter Command",
    line: "I lead more than 60 people, and I wrote the software the chapter runs on.",
    words:
      "leadership lead manage manager management president communication stakeholder stakeholders ownership founder founding community events budget crm internal tools agents approval automation ai workflow organized initiative",
    facts:
      "President of Sigma Phi Epsilon at UW-Madison, 60+ members, previously planned events and contracts. Founding software engineer of Chapter Command: recruiting, event check-in, finances, and AI agents that must ask before they act.",
  },
  {
    board: "education",
    title: "Wisconsin, 4.0",
    line: "Computer science, data science and math at Wisconsin, with a 4.0.",
    words:
      "education degree gpa bachelor bachelors computer science data science mathematics math algorithms structures coursework student university graduate graduation 2029 undergraduate major theory systems c assembly statistics",
    facts:
      "B.S. in Computer Science, Data Science, and Mathematics for Programming and Computing at UW-Madison, 4.0 GPA, expected May 2029. Certificates in Business and African-American Studies. Coursework: Algorithms, Machine Organization and Programming, Programming III, Computer Engineering, Discrete Math. Clubs: Wisconsin AI Safety Initiative, Software Development Club (team lead), Claude Builder Club.",
  },
  {
    board: "jobs",
    title: "Jimmy John’s and more",
    line: "Shift lead at the top-selling store of more than a hundred, and a Python teacher on the side.",
    words:
      "customer service operations fast-paced retail shift teach teaching mentor training volunteer python communication teamwork pressure reliable food hospitality kids tutoring support people",
    facts:
      "Jimmy John's, Shift Lead and Closing Manager, Nov 2023 to Aug 2026, 50+ coworkers, highest-grossing franchise location of 100+, trained 10+ people. CodeBytes Camp: taught Python to 80+ middle schoolers and helped design a six-hour hackathon. Schoolhouse: two bootcamps of math and reading with 20 students. STEM summer camp for special needs high schoolers.",
  },
  {
    board: "skills",
    title: "What I reach for",
    line: "React, Next.js, TypeScript, Node, Postgres, Python and Java, set on a climbing wall.",
    words:
      "skills stack technologies languages react next next.js typescript javascript tailwind node express postgres postgresql prisma java python git unity blender raspberry pi figma framer clerk vercel sql tools frontend backend",
    facts:
      "React, Next.js, TypeScript, JavaScript, Tailwind CSS, Framer Motion, shadcn/ui, Node.js, Express, PostgreSQL, Prisma, Clerk, Vercel AI SDK, Java, Python, Google Auth, Git, Blender, Unity, Raspberry Pi, Leaflet.js, Figma.",
  },
  {
    board: "honors",
    title: "Honors",
    line: "A 4.0, the Balanced Man Award and Illinois Global Scholar.",
    words:
      "honors honour award awards scholarship achievement recognition excellence balanced man academic global scholar endorsement",
    facts:
      "4.0 GPA at Wisconsin. Wallace C. Doud Balanced Man Award. Academic Excellence Award. Illinois Global Scholar. College and Career Pathway Endorsement in IT.",
  },
  {
    board: "about",
    title: "Outside of work",
    line: "Lakes, family, drawing and games. It’s on the television in last year’s dorm room.",
    words:
      "about hobbies fun personal interests family friends golf games gaming art drawing free time who person like enjoy outside lake dorm",
    facts:
      "Interests: lake mornings, family trips, friends, golf, video games, drawing, wax museums, basketball. Lived in Swenson House, Kronshage, room 201 last year. Lives at 237 Langdon this year.",
  },
  {
    board: "contact",
    title: "Say hello",
    line: "Email is best: cfurby@wisc.edu.",
    words:
      "contact email reach hire hiring available availability message linkedin github talk interview schedule resume",
    facts:
      "Email cfurby@wisc.edu. LinkedIn linkedin.com/in/connorfurby. GitHub github.com/connorfurby. Resume on the site.",
  },
]
const plain = (s: string) =>
  (s.toLowerCase().match(/[a-z0-9][a-z0-9.+#-]*/g) ?? []).map((w) =>
    w.replace(/[.-]+$/, ""),
  )
const dull = new Set(
  "a an and are as at be by for from has have he her his how i in is it its me my of on or our that the their them they this to was we what when where which who will with you your does did do can could would should any about into work working experience strong ability years team join role".split(
    " ",
  ),
)
export function score(text: string) {
  const asked = new Map<string, number>()
  plain(text).forEach(
    (w) => !dull.has(w) && asked.set(w, (asked.get(w) ?? 0) + 1),
  )
  return facts
    .map((f) => {
      const keys = new Set(plain(f.words)),
        rest = new Set(plain(f.facts + " " + f.title))
      let n = 0
      const hit: string[] = []
      asked.forEach((k, w) => {
        const by = keys.has(w) ? 2 : rest.has(w) ? 1.4 : 0
        if (by) hit.push(w)
        n += by * Math.min(2, Math.sqrt(k))
      })
      return { fact: f, n, hit }
    })
    .sort((a, b) => b.n - a.n)
}
export type Stopover = { board: string; title: string; line: string }
// Four stops that fit, one per board, in the order the rides reach them.
const order =
  "internships jobs projects honors leadership education about skills contact".split(
    " ",
  )
export const inOrder = (list: Stopover[]) =>
  list.slice().sort((a, b) => order.indexOf(a.board) - order.indexOf(b.board))
export function plan(job: string): Stopover[] {
  const out: Stopover[] = []
  score(job)
    .filter((s) => s.n > 1 && !/^(contact|about)$/.test(s.fact.board))
    .forEach(({ fact }) => {
      if (out.length < 4 && !out.some((o) => o.board === fact.board))
        out.push({ board: fact.board, title: fact.title, line: fact.line })
    })
  return inOrder(out)
}
