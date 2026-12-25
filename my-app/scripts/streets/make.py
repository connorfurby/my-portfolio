# Makes public/map/streets.bin and streets/names from the City of Madison's own
# street layers (see README.md here). From the app folder: python3 scripts/streets/make.py
import json, gzip, struct, os, re, sys, math
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box as shape_box
from shapely.strtree import STRtree
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__)) + '/city/'
OUT = 'public/map/streets.bin'
arr = lambda q: np.asarray(q, float).reshape(-1, 2)
length = lambda q: float(np.hypot(*np.diff(q, axis=0).T).sum())
A = np.array([[-.00112, .00007, -1.372], [.00003, .00155, -4.449]])  # city metres to game metres
game = lambda q: np.c_[q, np.ones(len(q))] @ A.T + q

exec(open(HERE + 'hand.py').read())   # TRACED, JOINS, DROPS, WIDTH, ...

def names():
    out = []; x0 = z0 = 0
    for l in open(HERE + 'names.txt').read().split('\n'):
        if l.startswith('@'): x0, z0 = map(float, l[1:].split()); continue
        for m in re.findall(r'(\d+),(\d+) ([^|]+)', l):
            q = np.array([[x0 + int(m[0]) - 10, z0 + 375 + (int(m[1]) - 17 - 375) * 1.365066]])
            out.append((*game(q)[0], m[2].strip()))
    return out

class Node: pass
def cluster(L, tol):
    e = np.array([p for s in L for p in (s['line'][0], s['line'][-1])]); par = list(range(len(e)))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b in sorted(cKDTree(e).query_pairs(tol)): par[f(a)] = f(b)
    for i, s in enumerate(L): s['a'], s['b'] = f(2 * i), f(2 * i + 1)
    g = {}
    for i in range(len(e)): g.setdefault(f(i), []).append(i)
    c = {r: e[k].mean(0) for r, k in g.items()}
    out = []
    for s in L:
        if s['a'] == s['b'] and length(s['line']) < 30: continue
        s['line'] = s['line'].copy(); s['line'][0] = c[s['a']]; s['line'][-1] = c[s['b']]; out.append(s)
    return out
def ends(L):
    d = {}
    for i, s in enumerate(L):
        d.setdefault(s['a'], []).append((i, 0)); d.setdefault(s['b'], []).append((i, -1))
    return d
def way(q, e, far=12):
    p = q if e == 0 else q[::-1]
    for k in range(1, len(p)):
        if np.hypot(*(p[k] - p[0])) > far: break
    v = p[k] - p[0]; return v / (np.hypot(*v) or 1)

def split(L):
    # Cut every line where another crosses it or ends on it.
    G = [LineString(s['line']) for s in L]; T = STRtree(G); out = []
    for i, s in enumerate(L):
        at = set()
        for j in T.query(G[i].buffer(2.5)):
            if i == j: continue
            x = G[i].intersection(G[j])
            for p in getattr(x, 'geoms', [x]):
                if p.geom_type == 'Point': at.add(round(G[i].project(p), 2))
            for e in (0, -1):
                p = Point(L[j]['line'][e])
                if G[i].distance(p) < 2.5: at.add(round(G[i].project(p), 2))
        q = s['line']; acc = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; prev = 0
        cut = []
        for t in sorted(at):
            if t > 2 and t < acc[-1] - 2 and (not cut or t - cut[-1] > 2): cut.append(t)
        P = lambda t: np.array(G[i].interpolate(t).coords[0])
        for t in cut + [acc[-1]]:
            m = [q[k] for k in range(len(q)) if prev + .4 < acc[k] < t - .4]
            out.append({**s, 'line': np.array([P(prev), *m, P(t)])}); prev = t
    return out

def recentre(L):
    # Move each street so it runs midway between its curbs, and its corners with it.
    d = ends(L); new = {}
    for n, g in d.items():
        i, e = g[0]; p0 = L[i]['line'][e]; M = np.eye(2) * .02; b = np.zeros(2)
        for i, e in g:
            v = way(L[i]['line'], e) * (1 if e == 0 else -1); k = np.array([-v[1], v[0]])
            w = L[i]['half'] ** 2 / 25; M += w * np.outer(k, k); b += w * k * L[i]['off']
        m = np.linalg.solve(M, b); r = np.hypot(*m)
        new[n] = p0 + m * min(1, 5.5 / (r or 1))
    for s in L:
        q = s['line']; o = s['off']; r = [new[s['a']]]
        for k in range(1, len(q) - 1):
            v = q[k + 1] - q[k - 1]; v /= np.hypot(*v) or 1; r.append(q[k] + np.array([-v[1], v[0]]) * o)
        s['line'] = np.array(r + [new[s['b']]]); s['off'] = 0
    return L

def rdp(q, e):
    return np.array(LineString(q).simplify(e, preserve_topology=False).coords)

def join2(L, test):
    # Two pieces meeting where nothing else does are one street.
    while True:
        d = ends(L); hit = None
        for n, g in d.items():
            if len(g) == 2 and g[0][0] != g[1][0] and test(L[g[0][0]], L[g[1][0]]): hit = (n, g); break
        if not hit: return L
        n, ((i, e), (j, f)) = hit; s, t = L[i], L[j]
        q = s['line'] if e == -1 else s['line'][::-1]; r = t['line'] if f == 0 else t['line'][::-1]
        l, m = length(q), length(r)
        N = {**(s if l >= m else t), 'line': np.vstack([q, r[1:]]), 'a': s['a'] if e == -1 else s['b'], 'b': t['b'] if f == 0 else t['a']}
        if N['a'] == N['b'] and length(N['line']) < 40: pass
        L = [x for k, x in enumerate(L) if k not in (i, j)] + [N]

def build(raw=False):
    L = [dict(half=h, off=o, line=arr(q)) for h, o, q in json.load(gzip.open(HERE + 'city.json.gz'))]
    near = lambda s, p, r: LineString(s['line']).distance(Point(p)) < r
    for x, z, *r in DROPS: L = [s for s in L if not near(s, (x, z), r[0] if r else 4)]
    # What was traced from the photograph by hand takes the place of what it covers.
    T = [dict(half=h, off=0, line=arr(q), name=n, hand=True) for n, h, q in TRACED]
    for t in T:
        b = LineString(t['line']).buffer(9); out = []
        for s in L:
            g = LineString(s['line'])
            if g.intersection(b).length < .55 * g.length: out.append(s)
        L = out
    for a, b in JOINS:
        E = [(i, e) for i in range(len(L)) for e in (0, -1)]; P = np.array([L[i]['line'][e] for i, e in E])
        i, j = [int(np.hypot(*(P - p).T).argmin()) for p in (a, b)]
        L.append(dict(half=0, off=0, line=np.array([P[i], P[j]])))
    L += T
    L = cluster(L, 2.5); L = cluster(split(L), 3)
    # Loose ends close to another street meet it.
    d = ends(L); G = [LineString(s['line']) for s in L]; tree = STRtree(G)
    for n, g in d.items():
        if len(g) > 1: continue
        i, e = g[0]; p = L[i]['line'][e]; v = -way(L[i]['line'], e); best = None
        for j in tree.query(Point(p).buffer(22)):
            if j == i: continue
            q = np.array(G[j].interpolate(G[j].project(Point(p))).coords[0]); u = q - p; r = np.hypot(*u)
            if r < 7 or (r < 22 and u @ v / r > .8):
                if best is None or r < best[0]: best = (r, q)
        if best: L[i]['line'] = np.vstack([[best[1]], L[i]['line']]) if e == 0 else np.vstack([L[i]['line'], [best[1]]])
    L = cluster(split(L), 3)
    # A junction drawn as two a few steps apart is one.
    for _ in range(3):
        d = ends(L); c = [s for s in L if length(s['line']) < 9 and min(len(d[s['a']]), len(d[s['b']])) > 1]
        if not c: break
        done = set()
        for s in c:
            if {s['a'], s['b']} & done: continue
            done |= {s['a'], s['b']}; m = (s['line'][0] + s['line'][-1]) / 2
            for i, e in d[s['a']] + d[s['b']]:
                L[i]['line'] = L[i]['line'].copy(); L[i]['line'][e] = m
            s['gone'] = True
        L = cluster([s for s in L if not s.get('gone')], .5)
    # Names, carried along each street as far as it runs straight on.
    tag = names(); G = [LineString(s['line']) for s in L]; tree = STRtree(G)
    for x, z, n in tag:
        c = sorted((G[i].distance(Point(x, z)), i) for i in tree.query(Point(x, z).buffer(26)))
        c = [(r, i) for r, i in c if 'name' not in L[i] or L[i].get('hand')]
        if c and 'name' not in L[c[0][1]]: L[c[0][1]]['name'] = n
    for ang in (.97, .9, .78):
        go = True
        while go:
            go = False; d = ends(L)
            for n, g in d.items():
                for i, e in g:
                    if 'name' in L[i]: continue
                    v = way(L[i]['line'], e); c = [(-(v @ way(L[j]['line'], f)), j) for j, f in g if j != i and 'name' in L[j]]
                    if c and max(c)[0] > ang and not L[max(c)[1]]['name'].startswith('Ramp'): L[i]['name'] = L[max(c)[1]]['name']; go = True
    # A width for the pieces whose curbs could not be read: the street's own.
    W = {}
    for s in L:
        if s['half'] and 'name' in s: W.setdefault(s['name'], []).append((s['half'], length(s['line'])))
    for s in L:
        n = s.get('name'); w = WIDTH.get(n)
        if n == 'Campus Dr' and s['line'][:, 0].mean() > -2200: w = None   # there it is one road again
        if w:
            s['half'] = w
            if abs(s['off']) > 3: s['off'] = 0
        elif not s['half']:
            v = sorted(W.get(n, [])); s['half'] = float(np.median([h for h, l in v for _ in range(max(1, int(l / 20)))])) if v else 2.3
        s['name'] = n or ''
    for p, v in NUDGE:
        s = min(L, key=lambda s: LineString(s['line']).distance(Point(p))); d = s['line'][-1] - s['line'][0]; d /= np.hypot(*d)
        s['off'] = float(v @ np.array([-d[1], d[0]]))
    L = recentre(L)
    L = join2(cluster(L, 3), lambda s, t: s['name'] == t['name'] and abs(s['half'] - t['half']) < 1.6)
    for s in L:
        s['line'] = rdp(s['line'], .8); s['half'] = min(15.5, s['half'])
        # The city's sheet stops a little short of the map's east edge.
        for e in (0, -1):
            p = s['line'][e]
            if p[0] > 1628 and sum(np.hypot(*(p - t['line'][f])) < 2 for t in L for f in (0, -1)) < 2:
                v = -way(s['line'], e, 40)
                if v[0] > .2: s['line'][e] = p + v * (1705 - p[0]) / v[0]
    for p, h in TRIM: min(L, key=lambda s: LineString(s['line']).distance(Point(p)))['half'] = h
    for p, r, v in BENDS:
        for s in L:
            g = LineString(s['line'])
            if g.distance(Point(p)) > r: continue
            q = np.array(g.segmentize(12).coords); w = np.clip(1 - np.hypot(*(q - p).T) / r, 0, 1); w = np.minimum(1, w * 1.8); w = w * w * (3 - 2 * w)
            s['bent'] = q + w[:, None] * np.array(v)
        for s in L:
            if 'bent' in s: s['line'] = rdp(s.pop('bent'), .4)
    for x0, x1, z0, z1 in CUTS:
        out = []
        for s in L:
            g = LineString(s['line']).difference(shape_box(x0, z0, x1, z1))
            out += [{**s, 'line': np.array(k.coords)} for k in getattr(g, 'geoms', [g]) if k.length > 6]
        L = out
    return L

def old(p):
    b = open(p, 'rb').read(); o = 2; out = []
    for _ in range(struct.unpack_from('<H', b, 0)[0]):
        h, k, m = b[o] / 10, b[o + 1], struct.unpack_from('<H', b, o + 2)[0]; o += 4
        out.append((h, k, np.frombuffer(b, '<i2', m * 2, o).reshape(-1, 2) / 4)); o += 4 * m
    return out

def sort(s):
    # What it is (0 a side street, 1 a through street, 2 a main one) and what is
    # painted on it (0 nothing, 1 a yellow line, 2 one-way lanes, 3 a drive with
    # no terrace beside it).
    n = s['name']; x, z = s['line'].mean(0); h = s['half']
    if n in DRIVES or h < 3: return 0, 3 if n in DRIVES else 0
    k = 2 if n in MAIN else 1 if n in THROUGH else 0
    if n in ONEWAY and not (n == 'University Ave' and x < -2360): return k, 2
    if abs(x) + abs(z) < 235 and n in SQUARE: return 1, 2
    return k, 1 if k and n not in BARE else 0

if __name__ == '__main__':
    L = build(); table = sorted({s['name'] for s in L}); rec = b''; ids = []
    print(len(L), 'streets', round(sum(length(s['line']) for s in L)), 'm, no name', sum(not s['name'] for s in L))
    # The bay's own road, which the city's sheet leaves out, and every footpath.
    was = old(HERE + 'before.bin')
    rows = [(s['half'], *sort(s), s['line'], table.index(s['name'])) for s in L]
    bay = table.index('University Bay Dr')
    rows += [(h, 0, 0, q, bay) for h, k, q in was if k < 3 and h > 3 and q[:, 0].max() < -2850 and q[:, 1].max() < -640]
    rows += [(h, k, 0, q, 0) for h, k, q in was if k > 2]
    for h, k, m, q, n in rows:
        q = np.round(np.asarray(q) * 4).astype(np.int16); q = q[np.r_[True, (np.diff(q, axis=0) != 0).any(1)]]
        if len(q) < 2: continue
        rec += struct.pack('<BBH', round(h * 10), k | m << 4, len(q)) + q.astype('<i2').tobytes(); ids.append(n)
    open(OUT, 'wb').write(struct.pack('<H', len(ids)) + rec + bytes(ids) + '|'.join(table).encode())
    print(len(ids), 'records', len(table), 'names', os.path.getsize(OUT), 'bytes')
