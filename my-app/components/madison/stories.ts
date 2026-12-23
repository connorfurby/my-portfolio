export const stories = [
  {
    slug: "districtzero",
    name: "DistrictZero",
    category: "Education",
    color: "#a99aff",
    role: "Software Engineer Intern",
    date: "Sep 2024 – Mar 2026",
    title: "A faster response to student check-ins",
    intro:
      "I built a real-time alert system that helps school staff notice students who need support.",
    metric: "500+",
    unit: "students reached",
    stack: ["React", "Node.js", "AWS CDK", "Vercel AI SDK", "Clerk"],
    problem:
      "A check-in only helps if someone can act on it. With thousands of daily submissions, staff needed a way to see which responses required attention first.",
    build:
      "I connected the check-in interface to a service that identifies signals across more than 100 emotion categories. The alert system routes those signals to staff for follow-up.",
    trade:
      "An immediate notification saves time, but it can lose context. In this demo the queue carries a short reason with each flag and keeps the decision to follow up with a person.",
    result:
      "The team saw response times for at-risk cases fall by roughly 95%. I also worked on more than 15 products across the company, for clients including Loyola University.",
  },
  {
    slug: "concierge-law",
    name: "Concierge Law",
    category: "Legal tech",
    color: "#ffb493",
    role: "AI Software Project Team Lead",
    date: "Jul 2024 – Jun 2025",
    title: "From a research question to a reviewable draft",
    intro:
      "I led a team of interns building six AI tools for legal research and drafting.",
    metric: "100+",
    unit: "queries per week",
    stack: ["Applied AI", "Authentication", "Databases", "Analytics"],
    problem:
      "Attorneys spent hours searching Illinois statutes and assembling first drafts. A plausible answer alone was hard to check and costly to correct.",
    build:
      "I led five or more interns through delivery, built role-based access and persistent storage, and created a usage dashboard so we could see which workflows needed more work.",
    trade:
      "A one-click answer is convenient. A visible source adds a review step but makes the draft easier to challenge. The example below deliberately leaves final approval to the reviewer.",
    result:
      "Six tools handled over 100 weekly queries. Participating attorneys reported roughly 75% less research time.",
  },
  {
    slug: "slidecentral",
    name: "SlideCentral",
    category: "Campus tools",
    color: "#83dbc9",
    role: "Full-stack developer",
    date: "Seven months · Four sprints",
    title: "From a club announcement to the school screen",
    intro:
      "I turned event details into presentation-ready slides for school clubs and activities.",
    metric: "2,800",
    unit: "students served",
    stack: ["React", "Node.js", "Express", "SQL", "Google Cloud API"],
    problem:
      "Club leaders had the event details. Teachers and administrators managed what appeared on school screens. Every handoff created another opportunity to retype information.",
    build:
      "I worked on a small team across four sprints. I implemented Google sign-in, dashboards for three roles, forms for club activities and a fullscreen slideshow viewer.",
    trade:
      "A template limits layout choices. In exchange, a student can submit an update without designing a slide, and the result stays readable on a distant screen.",
    result:
      "It made slides for more than 100 activities at a school of about 2,800 students. Try switching roles to see how a single announcement moves through the system.",
  },
]
export const resume = "/ConnorFurbySoftwareResume.pdf"
// In the order the rides reach them.
export const links = [
  ["Internships", "work"],
  ["Jobs", "experience"],
  ["Projects", "projects"],
  ["Honors", "honors"],
  ["Leadership", "leadership"],
  ["Education", "education"],
  ["About", "about"],
  ["Tools", "tools"],
  ["Skills", "skills"],
  ["Contact", "contact"],
]
// These two only have a place of their own on the ride. Read as a plain page,
// they are part of Education and Jobs.
export const rideOnly = ["honors", "leadership"]
