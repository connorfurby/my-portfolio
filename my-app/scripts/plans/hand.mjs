// What stands on the map when every plain outline is taken away: the hand-built places.
import fs from "node:fs";import zlib from "node:zlib"
const real=fs.readFileSync,APP="/home/claude/my-portfolio/my-app"
process.chdir(APP)
const src=real("components/madison/campus.ts","utf8")
// Move every outline off the map, but keep the ids that the halls read.
const b=Buffer.from(real("public/map/madison.bin")),keep=new Set(JSON.parse(real("/tmp/geo/keep.json")))
let at=4;for(let i=0;i<b.readUInt16LE(0);i++){const n=b[at];at+=4;for(let k=0;k<n;k++,at+=4)if(!keep.has(i)){b.writeInt16LE(32000,at);b.writeInt16LE(32000,at+2)}}
fs.readFileSync=(f,...a)=>String(f)=="public/map/madison.bin"?b:real(f,...a)
const { city } = await import(APP+"/scripts/tidy/city.mjs")
const m=await city("/tmp/t/node_modules/.bin/esbuild",new Int32Array(new Uint8Array(zlib.gunzipSync(real("public/map/tidy.bin.gz"))).buffer))
const {position:P,fx:F,height}=m,S=.5,X0=-3225,Z0=-660,W=7500,H=2984
const any=new Float32Array(W*H).fill(-99)
for(const I of [m.index,m.wideIndex,m.tallIndex])for(let f=0;f<I.length;f+=3){
 const a=I[f],b=I[f+1],c=I[f+2]
 const ax=(P[a*3]-X0)/S,az=(P[a*3+2]-Z0)/S,bx=(P[b*3]-X0)/S,bz=(P[b*3+2]-Z0)/S,cx=(P[c*3]-X0)/S,cz=(P[c*3+2]-Z0)/S
 const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),z0=Math.max(0,Math.floor(Math.min(az,bz,cz))),z1=Math.min(H-1,Math.ceil(Math.max(az,bz,cz)))
 if(x1<x0||z1<z0)continue
 const d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(d)<.05)continue
 const ya=P[a*3+1],yb=P[b*3+1],yc=P[c*3+1]
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const px=i+.5,pz=j+.5,u=((px-ax)*(cz-az)-(cx-ax)*(pz-az))/d,v=((bx-ax)*(pz-az)-(px-ax)*(bz-az))/d
  if(u<0||v<0||u+v>1)continue;const y=ya+(yb-ya)*u+(yc-ya)*v,n=j*W+i;if(y>any[n])any[n]=y}}
const out=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const n=j*W+i;if(any[n]>-90)out[n]=Math.max(0,Math.min(255,(any[n]-height(X0+(i+.5)*S,Z0+(j+.5)*S))*4))}
fs.writeFileSync(process.argv[2]||"/tmp/geo/hand.u8",out);console.log("ok")
