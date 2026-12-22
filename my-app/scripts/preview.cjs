// Render the same React components without a server for local design review.
// Run from my-app after "npm run build". No network requests or credentials.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert")
const read = (p) => fs.readFileSync(p, "utf8")
const scene =
  "data:image/png;base64," +
  fs.readFileSync("public/madison.png").toString("base64")
const name = read(".next/server/app/index.html").match(
  /<body class="([^"]+)"/,
)[1]
let css = fs
  .readdirSync(".next/static/css")
  .filter((n) => n.endsWith(".css"))
  .map((n) => read(".next/static/css/" + n))
  .join("\n")
css = css
  .replaceAll("/pixel.svg", "public/pixel.svg")
  .replaceAll("/madison.png", scene)
  .replaceAll("/imgs/campus/", "public/imgs/campus/")
  .replace(
    /\/_next\/static\/media\/([\w.-]+\.woff2?)/g,
    (_, n) =>
      (n.endsWith("woff2")
        ? "data:font/woff2;base64,"
        : "data:font/woff;base64,") +
      fs.readFileSync(".next/static/media/" + n).toString("base64"),
  )
let js =
  read("node_modules/react/umd/react.production.min.js") +
  ";window.react=React;\n" +
  read("node_modules/react-dom/umd/react-dom.production.min.js") +
  ";\n" +
  read("node_modules/framer-motion/dist/framer-motion.js") +
  ";\n" +
  read("node_modules/lucide-react/dist/umd/lucide-react.min.js") +
  ";\n" +
  read("node_modules/gsap/dist/gsap.min.js") +
  ";\n" +
  read("node_modules/gsap/dist/ScrollTrigger.min.js") +
  ";\n"
js += `
const pages={}, cache={};
const offline=()=>React.createElement('div',{className:'contactRow'},React.createElement('a',{className:'caseLink',href:'https://github.com/connorfurby'},'GitHub ↗'),React.createElement('a',{className:'caseLink',href:'https://www.linkedin.com/in/connorfurby/'},'LinkedIn ↗'),React.createElement('p',{},'Live tools require the Next.js server.'))
function require(id){
 const n=id.split('/').pop()
 if(id==='framer-motion')return Motion
 if(id==='react')return React
 if(id==='lucide-react')return LucideReact
 if(id==='next/image')return {default:({unoptimized,...props})=>React.createElement('img',props)}
 if(id==='gsap')return {gsap:window.gsap}
 if(id==='gsap/ScrollTrigger')return {ScrollTrigger:window.ScrollTrigger}
 if(id==='next/navigation')return {usePathname:()=>location.hash.startsWith('#/work/')?location.hash.slice(1):'/',notFound:()=>{throw Error('Missing case study')}}
 if(id==='next/dynamic')return {default:factory=>factory.toString().includes('Blueprint')?require('Blueprint').default:offline}
 if(n==='GitHubDashboard')return {default:offline}
 if(!cache[n]){cache[n]={};pages[n](cache[n],require)}
 return cache[n]
}
`
for (const path of [
  "components/portfolio/data.ts",
  "app/page.tsx",
  "app/work/[slug]/page.tsx",
  // The review copy has no worker file, so the city is built on the page.
  ...fs
    .readdirSync("components/madison")
    .filter((n) => !n.includes(".worker."))
    .map((n) => "components/madison/" + n),
]) {
  const key = path.includes("[slug]")
    ? "case"
    : path.split("/").pop().split(".")[0]
  const source = read(path)
    .replaceAll("import.meta.url", "document.baseURI")
    .replaceAll('"/work/"', '"#/work/"')
    .replaceAll('"/#', '"#')
    .replaceAll('"/experience-logos/', '"public/experience-logos/')
    .replaceAll('"/imgs/', '"public/imgs/')
    .replaceAll('"/ConnorFurby', '"public/ConnorFurby')
    .replaceAll('"/madison.png"', JSON.stringify(scene))
  const code = ts.transpileModule(source, {
    fileName: path,
    compilerOptions: {
      jsx: ts.JsxEmit.React,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  js += 'pages["' + key + '"]=function(exports,require){' + code + "};\n"
}
js += `
const root=ReactDOM.createRoot(document.getElementById('preview'))
const el=React.createElement
function render(){
 const slug=location.hash.startsWith('#/work/')?location.hash.split('/').pop():''
 const page=slug?'case':'page'
 root.render(el(React.Suspense,{fallback:null},el(require('Navigation').default,{key:page}),el(require(page).default,{key:slug,params:{slug}})))
 requestAnimationFrame(()=>{if(slug)scrollTo(0,0);else document.getElementById(location.hash.slice(1))?.scrollIntoView()})
}
addEventListener('hashchange',render);render()
`
new Function(js)
assert(css.includes("data:font/woff"))
fs.writeFileSync(
  "Portfolio.html",
  '<!doctype html><html lang="en" class="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connor Furby | Offline preview</title><style>' +
    css +
    '</style><body class="' +
    name +
    '"><div id="preview"></div><script>' +
    js.replaceAll("</script", "<\\/script") +
    "</script></body></html>",
)
