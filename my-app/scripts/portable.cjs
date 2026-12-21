// Standalone local review copy. Images and résumé are embedded. Videos can
// stream on demand from the same public portfolio where they are already hosted.
const fs = require("node:fs")
const q = require("next/dist/server/lib/squoosh/impl")
async function pack() {
  let html = fs.readFileSync("Portfolio.html", "utf8")
  const files = new Set(
    [
      ...html.matchAll(
        /public\/(?:imgs|experience-logos)\/[a-z\d./_-]+\.(?:png|jpe?g|mp4)/gi,
      ),
    ].map((m) => m[0]),
  )
  for (const file of files) {
    if (!fs.existsSync(file)) throw Error("Missing asset " + file)
    if (file.endsWith(".mp4")) {
      html = html.replaceAll(
        file,
        "https://www.connorfurby.com/" + file.slice(7),
      )
      continue
    }

    let data = fs.readFileSync(file),
      mime = /png$/i.test(file) ? "png" : "jpeg"
    if (data.length > 300000) {
      const original = await q.decodeBuffer(data)
      const width = Math.min(
        original.width,
        file.includes("passions") ? 750 : 1180,
      )
      const small = await q.resize({ image: original, width })
      if (mime === "png" && small.data.some((c, i) => i % 4 === 3 && c < 255))
        data = await q.encodePng(small)
      else {
        data = await q.encodeJpeg(small, { quality: 84 })
        mime = "jpeg"
      }
    }
    html = html.replaceAll(
      file,
      "data:image/" + mime + ";base64," + data.toString("base64"),
    )
  }
  const pdf = fs
    .readFileSync("public/ConnorFurbySoftwareResume.pdf")
    .toString("base64")
  html = html
    .replaceAll(
      "public/pixel.svg",
      "data:image/svg+xml;base64," +
        fs.readFileSync("public/pixel.svg").toString("base64"),
    )
    .replaceAll('"public/ConnorFurbySoftwareResume.pdf"', "resumeUrl")
    .replace(
      "const pages={}, cache={};",
      "const resumeUrl=URL.createObjectURL(new Blob([Uint8Array.from(atob('" +
        pdf +
        "'),v=>v.charCodeAt(0))],{type:'application/pdf'}));const pages={}, cache={};",
    )
    .replace("Offline preview", "Interactive preview")
  new Function(
    html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>")),
  )
  fs.writeFileSync("Madison.html", html)
  console.log(files.size + " media paths resolved")
}
pack().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
