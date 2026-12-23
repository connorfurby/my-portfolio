import { pageview } from "@vercel/analytics"

// Counts the moments worth knowing about, as pages, because that is what the
// free plan counts. Each one only counts once a visit. Vercel sets no cookies
// and keeps nothing that says who somebody is.
const done = new Set<string>()
export function count(path: string) {
  if (done.has(path) || process.env.NODE_ENV !== "production") return
  done.add(path)
  try {
    pageview({ route: path, path })
  } catch {}
}
