// The projects in the order data.ts lists them: the name used in links, a short
// name for tabs, its pixel print, and a line or two for each place it hangs.
export const gallery = [
  {
    key: "chapter-command",
    tab: "Chapter Command",
    wall: "Runs my whole chapter: 600+ profiles, 80+ permissions, nine workspaces. It took the place of a pile of spreadsheets and group chats.",
    blurb:
      "The software my chapter runs on. Recruiting, events, money, housing and grades in one place, with AI agents that have to ask before they change anything.",
    link: "https://wibetasigep.com",
    go: "Visit wibetasigep.com",
  },
  {
    key: "offline-india",
    tab: "Offline India",
    wall: "When the internet is shut off, this still opens. Maps, legal help and emergency contacts in more than 20 languages.",
    blurb:
      "Built for internet shutdowns. Everything is saved on the phone first, so the maps, contacts and legal help still work with no signal at all.",
  },
  {
    key: "slidecentral",
    tab: "SlideCentral",
    wall: "Clubs type in an event and the school’s screens show a finished slide. It ran more than 100 activities for about 2,800 students.",
    blurb:
      "From a club announcement to a fullscreen slideshow, for more than 100 activities at a school of about 2,800. Walk through the original screens.",
    link: "/work/slidecentral",
    go: "Build a slide",
  },
  {
    key: "ice-dodo",
    tab: "Ice Dodo",
    wall: "A browser game with 600,000 players. I redrew the interface, shipped 17 levels and cut the trailer.",
    blurb:
      "I redesigned the interface, shipped 17 levels and made a trailer with 63,000 views for a game with more than 600,000 users.",
  },
  {
    key: "cityscape",
    tab: "Cityscape",
    wall: "My first skyline, in Java. Random buildings, no overlaps, lights that blink on. This whole city started here.",
    blurb:
      "The Java project that inspired this site. I randomized the buildings, checked for overlaps and animated the window lights.",
    link: "#studio",
    go: "Inspect this skyline",
  },
  {
    key: "slashercrush",
    tab: "SlasherCrush",
    wall: "Match-three for Halloween, with boards that get meaner every level.",
    blurb:
      "A Halloween match-three game. I adjusted move limits and board goals to make each level more challenging.",
  },
  {
    key: "portfolio",
    tab: "This city",
    wall: "You’re standing in it. Madison from real maps and photos, drawn pixel by pixel in the browser.",
    blurb:
      "The site you’re on, and what it looked like before it had a city in it. These screenshots show how it changed as I learned to build for the web.",
    link: "#studio",
    go: "How it’s built",
  },
  {
    key: "more",
    tab: "More builds",
    wall: "A maze solver, a talking calculator on a Raspberry Pi, a mental health chatbot from a hackathon, and more.",
    blurb:
      "From a maze solver in Java to a talking calculator on a Raspberry Pi, these experiments took me beyond browser apps.",
  },
] as {
  key: string
  tab: string
  wall: string
  blurb: string
  link?: string
  go?: string
}[]
export const print = (key: string) => "/imgs/pixel/art-" + key + ".png"
