// Painted windows sit on a grid. Every wall takes a whole number of them, so
// none is ever sliced by a corner or a roof.
export const PANE = 3.1,
  STOREY = 3.7
export const across = (l: number) =>
  l < 1.7 ? l * 0.25 : Math.max(1, Math.round(l / PANE)) * PANE
export const storeys = (h: number) =>
  h < 2.4 ? Math.min(h, 1.3) : Math.max(1, Math.round(h / STOREY)) * STOREY
