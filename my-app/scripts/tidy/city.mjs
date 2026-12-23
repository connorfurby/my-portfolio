// Builds the city outside the browser, for the scripts that check it. It
// also notes which part of the code each corner came from.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

export async function city(esbuild, tidy = null) {
  const app = process.cwd(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "city-")),
    dir = "components/madison/",
    copy = dir + ".campus-check.ts",
    entry = ".city-entry.ts"
  // A copy that says where each builder starts.
  let code = fs.readFileSync(dir + "campus.ts", "utf8")
  code = code.replace(
    /^  (build\w+)\(kit[^)]*\)$/gm,
    (line, name) =>
      `  ;(globalThis as any).marks.push(["${name}", pos.length / 3]);${line}`,
  )
  fs.writeFileSync(copy, code)
  fs.writeFileSync(
    entry,
    `export { buildCampus } from "./components/madison/.campus-check"
export { takes } from "./components/madison/drive"
export { boards } from "./components/madison/spots"
export { shops, FRONT } from "./components/madison/street"
export { places } from "./components/madison/spawns"
export * as story from "./components/madison/story"
export { stateLine as line } from "./components/madison/mall"`,
  )
  try {
    execFileSync(esbuild, [
      entry,
      "--bundle",
      "--format=esm",
      "--platform=node",
      "--log-level=error",
      "--outfile=" + tmp + "/city.mjs",
    ])
  } finally {
    fs.unlinkSync(entry)
    fs.unlinkSync(copy)
  }
  const [w, h] = execFileSync("python3", [
    "-c",
    "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(i.tobytes());print(*i.size)",
    path.join(app, "public/map/madison.png"),
    tmp + "/map.raw",
  ])
    .toString()
    .split(" ")
    .map(Number)
  globalThis.marks = [["outlines", 0]]
  const { buildCampus, ...rest } = await import(
      pathToFileURL(tmp + "/city.mjs").href
    ),
    bin = fs.readFileSync("public/map/madison.bin"),
    made = buildCampus(
      bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length),
      {
        pixels: new Uint8ClampedArray(fs.readFileSync(tmp + "/map.raw")),
        w,
        h,
      },
      tidy,
    )
  return { ...made, ...rest, marks: globalThis.marks }
}
