# Looks over the street file for what a driver would call wrong. From the app
# folder: python3 scripts/streets/look.py [a street file]. Slopes are in slope.ts,
# trees and posts in scripts/ground/check.sh, traffic in check.sh.
import sys, json, gzip, struct
import numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, Point
from shapely.strtree import STRtree
from shapely.ops import unary_union
sys.path.insert(0, 'scripts/ground')
from lay import streets
src = sys.argv[1] if len(sys.argv) > 1 else 'public/map/streets.bin'
S = [(h, q) for h, k, q in streets(src) if k < 3 and len(q) > 1]
G = [LineString(q) for h, q in S]; T = STRtree(G)
city = [(h, np.array(q).reshape(-1, 2)) for h, o, q in json.load(gzip.open('scripts/streets/city/city.json.gz'))]
C = [LineString(q) for h, q in city]; CT = STRtree(C)
inside = lambda p: -3560 < p[0] < 1650 and -1760 < p[1] < 1060
say = lambda n, l, m=14: print(f'{n}: {len(l)}', *l[:m], sep='\n   ' if l and len(l[0]) > 26 else '  ')
pt = lambda p: f'{p[0]:.0f},{p[1]:.0f}'
# Loose ends. One is real when the City's own line stops there too.
loose = []; wrong = []
cends = cKDTree([p for h, q in city for p in (q[0], q[-1])])
for i, (h, q) in enumerate(S):
    for p in (q[0], q[-1]):
        if not inside(p) or any(j != i and G[j].distance(Point(p)) < S[j][0] + 1.5 for j in T.query(Point(p).buffer(18))): continue
        loose.append(pt(p))
        n = cends.query_ball_point(p, 14); c = [j for j in CT.query(Point(p).buffer(14)) if C[j].distance(Point(p)) < 14]
        if not c or not n or len(n) > 1: wrong.append(pt(p))
print('loose ends', len(loose)); say('  that the city map does not have', wrong, 30)
# Kinks: a wiggle, left and then right (or the other way) inside forty metres.
def dense(q, s=4):
    g = LineString(q); n = max(2, int(g.length / s)); return np.array([g.interpolate(k / n, True).coords[0] for k in range(n + 1)])
kink = []
for h, q in S:
    d = dense(q); v = np.diff(d, axis=0); a = np.unwrap(np.arctan2(v[:, 1], v[:, 0]))
    if len(a) < 6: continue
    b = np.degrees(a[2:] - a[:-2]); k = 0
    while k < len(b):
        if abs(b[k]) > 17:
            m = [j for j in range(k + 1, min(len(b), k + 9)) if b[j] * b[k] < 0 and abs(b[j]) > 17]
            if m: kink.append(pt(d[k + 1])); k = m[-1]
        k += 1
say('kinks', kink)
# Two carriageways on top of one another.
twice = []; tm = 0
for i, (h, q) in enumerate(S):
    d = dense(q, 5); v = np.diff(d, axis=0); v /= np.hypot(*v.T)[:, None] + 1e-9; run = 0; at = None
    for k in range(len(v)):
        m = (d[k] + d[k + 1]) / 2; hit = False
        for j in T.query(Point(m).buffer(16)):
            if j <= i: continue
            r = G[j].distance(Point(m))
            if r > h + S[j][0] - 1.2: continue
            s = G[j].project(Point(m)); a, b = [np.array(G[j].interpolate(min(G[j].length, max(0, s + e))).coords[0]) for e in (-3, 3)]
            u = b - a; u /= np.hypot(*u) or 1
            if abs(u @ v[k]) > .95 and 2 < s < G[j].length - 2: hit = True
        if hit: run += 5; at = at if at is not None else m
        if (not hit or k == len(v) - 1) and run:
            if run > 14: twice.append(pt(at)); tm += run
            run = 0; at = None
say('doubled carriageways', twice); print('   metres', tm)
# Carriageway laid over a building.
B = []
for p in json.load(gzip.open('scripts/plans/county.json.gz')):
    r = p[0] if isinstance(p[0][0], list) else p
    try: g = Polygon(np.array(r).reshape(-1, 2)).buffer(0)
    except Exception: continue
    if g.area > 14: B.append(g)
BT = STRtree(B); over = []
for (h, q), g in zip(S, G):
    b = g.buffer(max(.5, h - .3), cap_style=2)
    for j in BT.query(b):
        a = b.intersection(B[j]).area
        if a > 6: c = B[j].intersection(b).centroid; over.append((round(a), pt((c.x, c.y))))
over.sort(reverse=True); print('over buildings', len(over), 'places', sum(a for a, _ in over), 'm2', over[:12])
# Width against the distance between the City's curbs.
off = []; n = 0
for (h, q), g in zip(S, G):
    for p in dense(q, 12)[1:-1]:
        c = [(C[j].distance(Point(p)), j) for j in CT.query(Point(p).buffer(7)) if city[j][0]]
        if not c: continue
        n += 1; e = 2 * (h - city[min(c)[1]][0])
        if abs(e) > 2: off.append(e)
print(f'width: {100 * len(off) / max(1, n):.1f}% of {n} spots are more than 2 m out, curb to curb (mean of those {np.mean(np.abs(off)) if off else 0:.1f} m)')
# How much of the City's network is there at all.
A = unary_union([g.buffer(9) for g in G]); L = [c.length for c in C]; print(f"on the map: {100 * sum(c.intersection(A).length for c in C) / sum(L):.1f}% of the city's {sum(L) / 1000:.0f} km")
