"use client"
import { flight, riding } from "./flight"
import { boardOf, sectionOf, stops as boards } from "./stops"

// Moving around the page. Sections live on boards in the city, so a link to one
// drives there. Read as a plain page, the same links scroll to the section.
export const openPanel = (id: string) =>
  dispatchEvent(new CustomEvent("panel", { detail: id }))
let trip = 0
export async function visit(board: string) {
  await flight.ready()
  const top = flight.where(board),
    H = innerHeight,
    html = document.documentElement
  document
    .querySelectorAll<HTMLDialogElement>("dialog[open]")
    .forEach((d) => d.close())
  history.replaceState(history.state, "", "#" + sectionOf(board))
  clearTimeout(trip)
  if (Math.abs(top - scrollY) < H * 5)
    return scrollTo({ top, behavior: "smooth" })
  // Further than that would be a blur, so the picture breaks up and comes back
  // together somewhere else.
  flight.sfx("swish")
  html.dataset.warp = "out"
  trip = window.setTimeout(() => {
    scrollTo({ top, behavior: "instant" })
    html.dataset.warp = "in"
    trip = window.setTimeout(() => delete html.dataset.warp, 420)
  }, 300)
}
// The next board down the line from here.
export function following() {
  return boards.find((b) => flight.where(b.id) > scrollY + innerHeight * 0.45)
}
// Follows a link inside the page. True if it was handled here.
export function follow(hash: string) {
  if (!riding() || location.pathname !== "/") return false
  const id = hash.replace(/^\/?#/, "")
  if (id.startsWith("gallery-") || id.startsWith("tools-")) {
    const same = location.hash === "#" + id
    location.hash = id
    if (same) dispatchEvent(new HashChangeEvent("hashchange"))
    openPanel(id.startsWith("gallery-") ? "projects" : "tools")
    return true
  }
  const board = boardOf(id === "playground" ? "projects" : id)
  if (!board) return false
  visit(board)
  return true
}
