# Puts each address on the ground: how far along its block the number falls,
# then across to that side of the street. Evens are north or west downtown.
# From the app folder: python3 scripts/listings/make.py
# Writes components/madison/listings.ts.
import math,re
# Where each hundred starts, from the city's own street lines.
LINES={
 "University Ave":[(500,-800,166),(600,-948,166),(621,-1006,165),(623,-1022,165),(641,-1062,164),(700,-1081,164),(800,-1205,161),(900,-1338,158),(1000,-1484,155),(1100,-1624,152),(1200,-1781,149),(1300,-1889,148),(1400,-2020,146),(1500,-2069,144)],
 "W Johnson St":[(100,-326,-147),(300,-471,-9),(400,-616,134),(500,-766,270),(600,-952,301),(700,-1083,298),(900,-1350,292),(1000,-1487,290),(1100,-1621,286)],
 "W Dayton St":[(1,-162,-166),(100,-255,-74),(200,-316,-6),(300,-402,64),(400,-546,206),(500,-691,347)],
 "W Mifflin St":[(1,-88,-87),(100,-166,-2),(200,-258,68),(300,-331,139),(400,-476,279),(500,-621,420)],
 "W Washington Ave":[(100,-91,89),(200,-168,164),(300,-240,234),(400,-385,374),(500,-531,515),(600,-676,653),(700,-822,792)],
 "W Main St":[(1,86,91),(100,-4,168),(200,-76,240),(300,-149,328),(400,-294,468),(500,-439,607),(600,-584,748),(700,-730,890)],
 "E Main St":[(1,86,91),(100,170,6),(200,256,-65),(300,329,-134)],
 "E Mifflin St":[(1,-88,-87),(100,3,-166),(200,74,-254)],
 "E Wilson St":[(1,227,242),(100,323,150),(200,466,10)],
 "King St":[(101,207,6),(120,295,7),(210,322,8),(230,366,8)],
 "W Gorham St":[(100,-395,-220),(200,-541,-80),(300,-611,-14),(400,-688,61),(500,-800,166)],
 "W Gilman St":[(200,-610,-153),(300,-750,-15),(400,-750,-15),(500,-946,166)],
 "Langdon St":[(500,-777,-138),(600,-908,-120),(700,-1071,-124)],
 "Regent St":[(700,-1225,790),(900,-1371,786),(1000,-1490,782),(1100,-1618,780),(1200,-1752,777),(1300,-1886,774),(1400,-2022,772),(1500,-2197,770)],
 "Monroe":[(1400,-2025,514),(1445,-2309,748),(1501,-2329,768),(1530,-2393,830)],
 "N Pinckney St":[(1,88,-84),(100,3,-166)],
 "S Pinckney St":[(1,88,-84),(100,170,6),(200,253,78),(300,323,150)],
 "S Carroll St":[(1,-91,89),(100,-4,168),(200,65,260)],
 "S Hamilton St":[(100,-4,168),(200,-7,325)],
 "S Webster St":[(1,166,-159),(100,256,-65),(200,316,8)],
 "N Frances St":[(200,-955,428),(300,-952,301),(400,-946,166),(500,-915,-18),(600,-908,-120)],
 "N Henry St":[(100,-331,139),(200,-402,64),(300,-471,-9),(400,-541,-80)],
 "N Broom St":[(1,-385,374),(100,-476,279),(200,-546,206)],
 "N Bassett St":[(200,-691,347),(300,-766,270),(400,-800,166)],
 "N Bedford St":[(1,-676,653),(100,-766,560),(200,-812,429)],
 "N Lake St":[(300,-1083,298),(400,-1081,164),(500,-1075,-22),(600,-1071,-124)],
 "N Park St":[(1,-1371,786),(100,-1365,600)],
 "N Randall Ave":[(1,-2022,772),(100,-2023,563)],
}
AWAY=6
INK={"W":None,"G":"0xffd890","Y":"0xffe05a","K":"0x2a2434","C":"0x7fe8ff"}
FULL={"Monroe":"Monroe St"}
def put(street,n):
    L=LINES[street]
    for (a,x0,z0),(b,x1,z1) in zip(L,L[1:]):
        if a<=n<b and (x0,z0)!=(x1,z1):break
    else:raise SystemExit(f"{street} {n}")
    t=(n-a)/(b-a);t=.08+t*.84
    x,z=x0+(x1-x0)*t,z0+(z1-z0)*t;l=math.hypot(x1-x0,z1-z0)
    nx,nz=(z1-z0)/l,-(x1-x0)/l
    # The even side is the one further north, or west where that is a wash.
    if street[:2] in("N ","S "): up=-nx
    else: up=-nz
    if (up>0)!=(n%2==0):nx,nz=-nx,-nz
    # Which way the front looks, as a heading: back across the street.
    return x+nx*AWAY,z+nz*AWAY,math.atan2(-nx,-nz)
rows=[]
for l in open("scripts/listings/addresses.txt"):
    if l[0]=="#" or not l.strip():continue
    st,n,sign,name,trade,band,ink,pic=l.rstrip("\n").split("|")
    # 442=440 stands where 442 would and says 440.
    spot,n=(n.split("=")*2)[:2] if "=" in n else (n,n)
    # A + stands proud of a canopy; @x,z,heading is a door on a front that is
    # already built.
    how=1 if "+" in spot else 0
    spot=spot.strip("+");n=n.strip("+")
    if spot[0]=="@":x,z,w=map(float,spot[1:].split(","));how=2
    else:x,z,w=put(st,int(spot))
    rows.append((sign,name,x,z,w,trade,band,ink,pic,f"{n} {FULL.get(st,st)}",how))
assert len({r[0] for r in rows})==len(rows),[r[0] for r in rows if sum(q[0]==r[0] for q in rows)>1]
o=open("components/madison/listings.ts","w")
o.write("// Written by scripts/listings/make.py from the addresses in that folder.\nimport type { Trade } from \"./trades\"\nexport type Listing = [\n  sign: string,\n  name: string,\n  x: number,\n  z: number,\n  faces: number,\n  trade: Trade,\n  band: number,\n  address: string,\n  icon?: string,\n  ink?: number,\n  // 1 stands proud of a canopy, 2 is a door on a front already built.\n  how?: number,\n]\nexport const listings: Listing[] = [\n")
for s,name,x,z,w,t,b,i,p,a,how in rows:
    more=""
    if p or INK[i]:more=f', "{p}"' if p else ", undefined"
    if INK[i]:more+=", "+INK[i]
    if how:
        if not p:more=", undefined"
        if not INK[i]:more+=", undefined"
        more+=f", {how}"
    o.write(f'  ["{s}", "{name}", {x:.0f}, {z:.0f}, {w:.2f}, "{t}", 0x{b}, "{a}"{more}],\n')
o.write("]\n");print(len(rows))
