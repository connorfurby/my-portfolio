// The boards in the order the rides reach them. This much is all the page needs
// before the city has loaded; spots.ts says where each one stands.
export type Stop = {
  id: string
  leg: "work" | "skills" | "contact"
  // For anyone listening to the page.
  name: string
}
export const stops: Stop[] = [
  {
    id: "internships",
    leg: "work",
    name: "Internships, on the Orpheum marquee",
  },
  {
    id: "jobs",
    leg: "work",
    name: "Jobs and volunteering, on the Peace Park chalkboard",
  },
  {
    id: "projects",
    leg: "work",
    name: "Projects, on the wall inside Morgridge Hall",
  },
  {
    id: "honors",
    leg: "work",
    name: "Honors, on the Camp Randall video board",
  },
  {
    id: "leadership",
    leg: "skills",
    name: "Chapter president, on the big screen at 237 Langdon",
  },
  {
    id: "education",
    leg: "skills",
    name: "Education, at the top of Bascom Hill",
  },
  {
    id: "about",
    leg: "skills",
    name: "About me, on the television in last year’s dorm room",
  },
  {
    id: "tools",
    leg: "skills",
    name: "Live tools, on the monitor at the desk",
  },
  {
    id: "skills",
    leg: "skills",
    name: "Skills, on the climbing wall at the Bakke",
  },
  {
    id: "contact",
    leg: "contact",
    name: "Contact, on a postcard out on Lake Mendota",
  },
]
// Every board is eight wide by five tall. On an upright screen the page takes a
// narrower, taller piece of the wall.
export const ASPECT = 8 / 5
export const TALL = 400 / 640
// The board that shows each section of the portfolio.
const rooms: Record<string, string> = {
  work: "internships",
  experience: "jobs",
  education: "education",
  projects: "projects",
  skills: "skills",
  about: "about",
  tools: "tools",
  contact: "contact",
}
export const boardOf = (section: string) => rooms[section]
export const sectionOf = (board: string) =>
  board === "leadership"
    ? "experience"
    : board === "honors"
      ? "education"
      : Object.keys(rooms).find((k) => rooms[k] === board)!
