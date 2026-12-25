// Writes docs/FILES.md: every file in components/madison with its length and
// what its opening comment says. ship.sh runs it, so it never goes stale.
import fs from "node:fs"
const dir = new URL("../../components/madison/", import.meta.url),
  made = /made by|written by scripts/i
const rows = fs
  .readdirSync(dir)
  .filter((f) => /\.tsx?$/.test(f))
  .sort((a, b) => a.localeCompare(b, "en"))
  .map((f) => {
    const s = fs.readFileSync(new URL(f, dir), "utf8"),
      said = /(?:^ *\/\/.*\n)+/m.exec(s.slice(0, 9000))?.[0] ?? "",
      text = said
        .split("\n")
        .map((l) => l.replace(/^ *\/\/+ ?/, "").trim())
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
      cut = text.length > 260 ? text.slice(0, 260).replace(/\s\S*$/, "…") : text
    return { f, n: s.split("\n").length - 1, cut, made: made.test(text) }
  })
const part = (title, list) =>
  `## ${title}\n\n| File | Lines | What it is |\n| --- | ---: | --- |\n` +
  list
    .map((r) => `| \`${r.f}\` | ${r.n} | ${r.cut.replace(/\|/g, "/")} |`)
    .join("\n") +
  "\n"
fs.writeFileSync(
  new URL("../../docs/FILES.md", import.meta.url),
  `# Every file in components/madison

Written by scripts/dev/index.mjs from the comment at the top of each file. Search
this before opening anything. \`.tsx\` is what goes on the glass, \`.ts\` is the game
or the city behind it.

` +
    [
      part("On the glass", rows.filter((r) => /x$/.test(r.f))),
      part("Behind it", rows.filter((r) => /\.ts$/.test(r.f) && !r.made)),
      part(
        "Written by scripts, so don’t open or edit these",
        rows.filter((r) => r.made),
      ),
    ].join("\n"),
)
console.log("docs/FILES.md:", rows.length, "files")
