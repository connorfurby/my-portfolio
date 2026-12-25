import {
  birds,
  bugs,
  cold,
  crawlers,
  flyers_,
  legends,
  mammals,
} from "./species"
import "./fables"
import { residents } from "./zoofolk"
import { bodyOf } from "./beasts"
import { adopt } from "./pets"
import { earn } from "./purse"

// The list of everybody wild, and which of them somebody has met. Kept in this
// browser.
export type Set_ =
  "birds" | "mammals" | "cold" | "wings" | "bugs" | "crawl" | "legends" | "zoo"
export type Beast = {
  id: string
  name: string
  set: Set_
  at: string
  // Which seasons, and whether only by day or by night.
  when: string
  hours: "" | "d" | "n"
  rare: number
  size: number
  look: string
  line: string
}
const slug = (n: string) =>
  n
    .toLowerCase()
    .replace(/[’',]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
const read = (set: Set_, text: string): Beast[] =>
  text
    .trim()
    .split("\n")
    .map((row) => {
      const [name, at, when, rare, size, look, line] = row.split("|"),
        hours = /[dn]$/.exec(when)?.[0] ?? ""
      return {
        id: slug(name),
        name,
        set,
        at,
        when: when.replace(/[dn]$/, "").replace("*", "SUFW"),
        hours: hours as Beast["hours"],
        rare: Number(rare),
        size: Number(size),
        look,
        line,
      }
    })
export const wild: Beast[] = [
  ...read("birds", birds),
  ...read("mammals", mammals),
  ...read("cold", cold),
  ...read("wings", flyers_),
  ...read("bugs", bugs),
  ...read("crawl", crawlers),
  ...read("legends", legends),
  ...read("zoo", residents),
]
export const beastOf = (id: string) => wild.find((b) => b.id === id)
// In the middle of a sentence: small letters, but not for people and places.
const proper =
  /^(Canada|American|America|Virginia|Carolina|Caspian|Baltimore|Blackburnian|Cape|May|Bohemian|Karner|Chinese|European|Japanese|Asian|Isabella|Io|Lake|Monona|Beast|Bray|Road|Ridgeway|Phantom|Terrace|Halloween|Hodag|[A-Z].*’s)$/
export const called = (b: Beast) =>
  b.name
    .split(" ")
    .map((w) => (proper.test(w) ? w : w.toLowerCase()))
    .join(" ")
export const inSet = (set: Set_) => wild.filter((b) => b.set === set)
export const sets: { id: Set_; name: string; ink: string; deep: string }[] = [
  { id: "birds", name: "Birds", ink: "#7ab8ff", deep: "#24356e" },
  { id: "mammals", name: "Mammals", ink: "#ffb070", deep: "#5e3426" },
  { id: "cold", name: "Cold-blooded", ink: "#8fe07a", deep: "#26503a" },
  { id: "wings", name: "Butterflies and co.", ink: "#ff9ad0", deep: "#5a2856" },
  { id: "bugs", name: "Bugs", ink: "#ffd04a", deep: "#5a4420" },
  { id: "crawl", name: "Crawlers", ink: "#c8a0ff", deep: "#3e2a6a" },
  { id: "zoo", name: "At the zoo", ink: "#ffa86a", deep: "#5a3018" },
  { id: "legends", name: "Legends", ink: "#7ef0e0", deep: "#17505a" },
]
export const rares = [
  { name: "", ink: "", pay: 0 },
  { name: "Common", ink: "#cfc8de", pay: 6 },
  { name: "Uncommon", ink: "#7ee0a0", pay: 12 },
  { name: "Rare", ink: "#7ab8ff", pay: 25 },
  { name: "Very rare", ink: "#d59aff", pay: 60 },
  { name: "Once in a lifetime", ink: "#ffcf4a", pay: 150 },
]
// ------------------------------------------------------------ what's been seen
export type Page = { n: number; best: number; at: number; gold?: 1 }
const KEY = "madison-wild"
export const SPOTTED = "madison-spotted"
let book: Record<string, Page> | null = null
export const pages = (): Record<string, Page> => {
  if (book) return book
  book = {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (v && typeof v === "object")
      for (const b of wild)
        if (v[b.id]?.n)
          book[b.id] = {
            n: Number(v[b.id].n) || 1,
            best: Math.max(1, Math.min(3, Number(v[b.id].best) || 1)),
            at: Number(v[b.id].at) || 0,
            ...(v[b.id].gold ? { gold: 1 as const } : {}),
          }
  } catch {}
  return book
}
export const met = (set?: Set_) =>
  (set ? inSet(set) : wild).filter((b) => pages()[b.id]).length
export const starsOf = () =>
  Object.values(pages()).reduce((n, p) => n + p.best, 0)
// What comes for keeping at it.
export const marks: { n: number; pay: number; name: string }[] = [
  { n: 5, pay: 40, name: "Noticer" },
  { n: 15, pay: 80, name: "Stroller" },
  { n: 30, pay: 140, name: "Birder" },
  { n: 60, pay: 220, name: "Naturalist" },
  { n: 100, pay: 350, name: "Field biologist" },
  { n: 160, pay: 500, name: "Aldo’s apprentice" },
  { n: 240, pay: 800, name: "Warden" },
  { n: 330, pay: 1200, name: "Legend hunter" },
  { n: wild.length, pay: 3000, name: "Met everybody" },
]
export const title = (n = met()) =>
  marks.filter((m) => n >= m.n).pop()?.name ?? "Passerby"
export type News = {
  id: string
  stars: number
  fresh: boolean
  better: boolean
  gold: boolean
  all: number
  pay: number
  // A whole set, or a new title.
  done?: string
}
export function snap(b: Beast, stars: number, gold: boolean): News {
  const p = pages(),
    was = p[b.id],
    fresh = !was,
    better = !fresh && stars > was.best,
    first = gold && !was?.gold
  p[b.id] = {
    n: (was?.n ?? 0) + 1,
    best: Math.max(stars, was?.best ?? 0),
    at: was?.at || Date.now(),
    ...(gold || was?.gold ? { gold: 1 as const } : {}),
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {}
  const all = met(),
    base = rares[b.rare].pay,
    pay =
      (fresh ? base * stars : better ? base * (stars - was.best) : 1) +
      (first ? base * 3 : 0),
    done: string[] = []
  earn("wild", pay, b.name)
  if (fresh) {
    const mark = marks.find((m) => m.n === all)
    if (mark) {
      earn("wild", mark.pay, mark.name)
      done.push(`You’re a ${mark.name} now`)
    }
    if (met(b.set) === inSet(b.set).length) {
      earn("wild", 600, sets.find((s) => s.id === b.set)!.name + ", complete")
      done.push("That’s all the " + sets.find((s) => s.id === b.set)!.name)
    }
  }
  const news: News = {
    id: b.id,
    stars,
    fresh,
    better,
    gold,
    all,
    pay,
    done: done.join(". ") || undefined,
  }
  dispatchEvent(new CustomEvent(SPOTTED, { detail: news }))
  return news
}
// Three stars for one, and it doesn't mind being walked with.
export const tame = (id: string) => (pages()[id]?.best ?? 0) >= 3
adopt((id) => {
  const b = beastOf(id)
  if (!b || !tame(id)) return
  return {
    id: "wild:" + id,
    name: b.name,
    price: 0,
    line: b.line,
    sound: "ripples",
    says: ["(Looks up.)", "(Seems pleased.)", "(Follows, more or less.)"],
    size: b.size,
    limbs: bodyOf(b.look),
    waddle: b.set === "birds",
  }
})
