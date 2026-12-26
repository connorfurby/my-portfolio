"""Plays the site's original tunes on sampled instruments and mixes them down.

  python3 music.py GeneralUser-GS.sf2 vinyl.mp3 ../../public/audio

Needs numpy, scipy, tinysoundfont and ffmpeg. Each tune is a seamless loop: the
tail of the last bar is folded onto the first. The files carry a little extra on
both ends so a decoder's padding never lands inside the loop.
"""
import re, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
import tinysoundfont

FONT, VINYL, OUT = sys.argv[1:4]
ONLY = sys.argv[4:] or None
SR = 44100
rng = np.random.default_rng(237)
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(n):
    if isinstance(n, int):
        return n
    m = re.match(r"([A-G])([#b]*)(-?\d)$", n)
    return NAMES[m[1]] + m[2].count("#") - m[2].count("b") + 12 * (int(m[3]) + 1)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x, axis=0)


def room(seconds, bright=5200, pre=0.018):
    n = int(SR * seconds)
    t = np.arange(n) / SR
    ir = rng.normal(size=(n, 2)) * np.exp(-6.2 * t / seconds)[:, None]
    ir = filt(filt(ir, "low", bright), "high", 220)
    ir[: int(SR * 0.012)] *= np.linspace(0, 1, int(SR * 0.012))[:, None]
    ir = np.vstack([np.zeros((int(SR * pre), 2)), ir])
    return ir / np.sqrt((ir**2).sum() / 2)


class Song:
    def __init__(self, name, bpm, beats, swing=0.0, size=2.4, bright=5200):
        self.name, self.bpm, self.beats, self.swing = name, bpm, beats, swing
        self.n = int(round(beats * 60 / bpm * SR))
        self.tail = int(SR * 7)
        self.mix = np.zeros((self.n + self.tail, 2))
        self.wet = np.zeros_like(self.mix)
        self.ir = room(size, bright)

    def when(self, b):
        # Swing leans every second sixteenth back.
        whole = np.floor(b * 2) / 2
        f = (b - whole) * 2
        if self.swing and abs(f - 0.5) < 0.01:
            f = 0.5 + self.swing
        return (whole + f / 2) * 60 / self.bpm

    def add(self, x, gain=1.0, pan=0.0, send=0.2):
        x = x[: self.n + self.tail]
        side = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
        x = x * side * gain
        self.mix[: len(x)] += x
        self.wet[: len(x)] += x * send

    def play(self, program, notes, gain=1.0, pan=0.0, send=0.2, bank=0, low=None, high=None, loose=0.006, vel=0.08, legato=0.96):
        """notes: (beat, note, beats long, strength 0..1)"""
        s = tinysoundfont.Synth(samplerate=SR, gain=-6)
        s.program_select(0, s.sfload(FONT), bank, program)
        ev = []
        for b, note, dur, v in notes:
            a = max(0, self.when(b) + rng.normal() * loose)
            v = int(np.clip((v + rng.normal() * vel * v) * 127, 8, 127))
            ev.append((a, 1, midi(note), v))
            ev.append((a + max(0.03, dur * 60 / self.bpm * legato), 0, midi(note), 0))
        ev.sort()
        out, at = [], 0
        for t, on, note, v in ev:
            k = int(t * SR)
            if k > at:
                out.append(np.frombuffer(bytes(s.generate(k - at)), np.float32).reshape(-1, 2).copy())
                at = k
            s.noteon(0, note, v) if on else s.noteoff(0, note)
        end = self.n + self.tail
        if end > at:
            out.append(np.frombuffer(bytes(s.generate(end - at)), np.float32).reshape(-1, 2).copy())
        x = np.vstack(out)
        if low:
            x = filt(x, "low", low)
        if high:
            x = filt(x, "high", high)
        x = level(x)
        self.add(x, gain, pan, send)
        return x

    def finish(self, loud=-17.0, warm=1.1, duck=None):
        wet = np.stack([fftconvolve(self.wet[:, c], self.ir[:, c])[: len(self.mix)] for c in (0, 1)], 1)
        x = self.mix + wet
        loop = x[: self.n].copy()
        for i in range(self.n, len(x), self.n):
            part = x[i : i + self.n]
            loop[: len(part)] += part
        if duck is not None:
            loop *= duck[: self.n, None]
        # Run the filter over two passes, so the seam settles.
        loop = filt(np.vstack([loop, loop]), "high", 28)[self.n :]
        loop /= np.sqrt((loop**2).mean()) / 0.13
        loop = np.tanh(loop * warm) / warm
        k = loudness(loop)
        loop *= 10 ** ((loud - k) / 20)
        peak = np.abs(loop).max()
        if peak > 0.89:
            loop = np.tanh(loop / 0.89) * 0.89 if peak < 1.4 else loop * 0.89 / peak
        pad = int(SR * 0.25)
        full = np.vstack([loop[-pad:], loop, loop[:pad]])
        path = f"{OUT}/music/{self.name}.mp3"
        p = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "112k", path],
            input=full.astype(np.float32).tobytes(),
        )
        assert p.returncode == 0
        print(f"{self.name:9} {self.n / SR:.4f}s  {loudness(loop):.1f} LUFS  peak {np.abs(loop).max():.2f}")


def level(x, at=-24.0):
    """Every part starts out equally loud, so gain means what it says."""
    live = x[np.abs(x).max(1) > np.abs(x).max() * 0.02]
    return x * 10 ** ((at - loudness(live)) / 20)


def loudness(x):
    y = filt(filt(x, "high", 60), "high", 90)
    return 10 * np.log10((y**2).mean() * 2) - 0.7


def tune(text, start=0.0, bar=4, vel=0.72):
    """Bars split by |, notes as name:beats, r for a rest, ' for stress."""
    out, b = [], start
    for m in text.strip().strip("|").split("|"):
        t = b
        for tok in m.split():
            hard = "'" in tok
            n, d = tok.replace("'", "").split(":")
            d = float(d)
            if n != "r":
                for one in n.split("+"):
                    out.append((t, one, d, min(1, vel * (1.22 if hard else 1))))
            t += d
        assert abs(t - b - bar) < 1e-6, (m, t - b)
        b += bar
    return out


def shift(notes, by=0.0, up=0, k=1.0):
    return [(b + by, midi(n) + up, d, v * k) for b, n, d, v in notes]


def grid(pattern, note, step=0.25, start=0.0, vel=0.7):
    out = []
    for i, c in enumerate(pattern.replace(" ", "")):
        if c != ".":
            out.append((start + i * step, note, step, vel * {"x": 1, "X": 1.3, "o": 0.6, "-": 0.36}[c]))
    return out


def bars(pattern, note, count, start=0, every=4, **k):
    return [e for i in range(count) for e in grid(pattern, note, start=start + i * every, **k)]


def terrace():
    # Slow swing in F for a warm night by the lake.
    s = Song("terrace", 76, 96, swing=0.13, size=2.1, bright=4200)
    V = {
        "Fmaj9": (41, [57, 60, 64, 67]), "Em7b5": (40, [55, 58, 62, 64]), "A7b9": (45, [55, 58, 61, 64]),
        "Dm9": (38, [53, 57, 60, 64]), "Cm9": (36, [51, 55, 58, 62]), "F13": (41, [51, 57, 60, 62]),
        "Bbmaj9": (46, [50, 57, 60, 65]), "Eb9": (39, [49, 55, 58, 65]), "Am7": (45, [55, 60, 64, 67]),
        "D7b9": (38, [54, 60, 63, 66]), "Gm9": (43, [53, 58, 62, 69]), "C13": (36, [52, 58, 62, 69]),
        "A7#5": (45, [55, 61, 65, 69]),
    }
    A = [["Fmaj9"], ["Em7b5", "A7b9"], ["Dm9"], ["Cm9", "F13"], ["Bbmaj9"], ["Eb9"], ["Am7", "D7b9"], ["Gm9", "C13"]]
    B = [["Bbmaj9"], ["Am7"], ["Gm9"], ["Fmaj9"], ["Bbmaj9"], ["A7#5"], ["Dm9"], ["Gm9", "C13"]]
    keys, bass = [], []
    for i, bar in enumerate(A + A + B):
        t = i * 4
        for j, c in enumerate(bar):
            root, v = V[c]
            u = t + j * 2
            if len(bar) == 1:
                keys += [(u + k * 0.012, n, 1.4, 0.52) for k, n in enumerate(v)]
                keys += [(u + 1.75, n, 1.6, 0.4) for n in v[1:]]
                if i % 2:
                    keys += [(u + 3.5, n, 0.4, 0.34) for n in v]
                fifth = root + 7 if root < 43 else root - 5
                bass += [(u, root, 1.6, 0.8), (u + 1.75, root, 0.5, 0.5), (u + 2.5, fifth, 1, 0.66), (u + 3.75, root + (2 if i % 2 else -1), 0.22, 0.46)]
            else:
                keys += [(u + k * 0.012, n, 1.2, 0.5) for k, n in enumerate(v)]
                if j:
                    keys += [(u + 1.5, n, 0.4, 0.34) for n in v[1:]]
                bass += [(u, root, 1.3, 0.78), (u + 1.5, root, 0.4, 0.5)]
    s.play(4, keys, 0.72, -0.14, 0.28, low=3800)
    s.play(32, bass, 1.05, 0.04, 0.05, low=1500)
    a = tune("""r:1.5 C5:.5 A4:.5 G4:.5 A4:1 | r:.5 G4:.5 Bb4:1 A4:.5 G4:.5 E4:1 | F4:1.5 A4:.5 C5:2 | r:1 D5:.5 C5:.5 A4:.5 G4:.5 A4:1
        | r:.5 F4:.5 A4:.5 C5:.5 D5:1.5 C5:.5 | Bb4:1 G4:1 F4:.5 G4:.5 Bb4:1 | A4:1.5 G4:.5 F#4:1 A4:1 | G4:1 Bb4:.5 D5:.5 C5:2""", vel=0.62)
    a2 = tune("""r:1 C5:.5 D5:.5 E5:1 C5:1 | D5:1 Bb4:.5 G4:.5 A4:2 | r:.5 A4:.5 C5:.5 E5:.5 D5:1.5 C5:.5 | Bb4:.5 A4:.5 G4:1 A4:2
        | r:1 F5:.5 E5:.5 D5:1 C5:1 | Bb4:1.5 C5:.5 Db5:1 Bb4:1 | C5:1 A4:1 r:.5 F#4:.5 A4:1 | Bb4:1.5 A4:.5 G4:2""", 32, vel=0.62)
    b = tune("""D5:3 r:1 | C5:2.5 E5:.5 C5:1 | Bb4:3 r:1 | A4:2 r:1 C5:1 | D5:1 F5:1 A5:1.5 G5:.5 | F5:1.5 E5:.5 C#5:2 | E5:.5 D5:3.5 | r:4""", 64, vel=0.54)
    s.play(26, a + a2, 1.08, 0.22, 0.34, low=4600)
    s.play(11, b + shift([n for n in a if n[0] < 16], 0, 12, 0.34), 0.7, -0.3, 0.5)
    hat = bars("x.-.x.-.x.-.x.o.", 42, 24, vel=0.34) + bars("....x.......x...", 37, 24, vel=0.42)
    kick = bars("x......x..x.....", 36, 24, vel=0.72)
    ghost = bars(".......-.-.....-", 38, 24, vel=0.3)
    s.play(40, hat + kick + ghost + bars("....x.......x...", 38, 24, vel=0.4), 0.62, 0, 0.12, bank=128, low=6800)
    dust(s, 0.09)
    s.finish(-17.5, 1.25)


def dust(s, gain):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", "4", "-i", VINYL, "-t", str(s.n / SR + 1), "-f", "f32le", "-ar", str(SR), "-ac", "2", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)
    x = np.vstack([x] * (s.n // len(x) + 1))[: s.n]
    s.add(x / np.abs(x).max(), gain, 0, 0)


def chip(s, notes, duty=0.5, gain=0.2, pan=0.0, send=0.15, vibrato=0.0, decay=3.0, low=5200, tri=False):
    """Soft pulse and triangle voices, for the arcade one."""
    x = np.zeros(s.n + s.tail)
    for b, n, d, v in notes:
        a = int(s.when(b) * SR)
        L = int((d * 60 / s.bpm * 0.94 + 0.05) * SR)
        t = np.arange(L) / SR
        f = 440 * 2 ** ((midi(n) - 69) / 12)
        ph = f * t + (vibrato * np.sin(2 * np.pi * 5.6 * t) * np.clip(t * 5 - 0.6, 0, 1) if vibrato else 0)
        if tri:
            w = 2 * np.abs(2 * (ph % 1) - 1) - 1
        else:
            w = sum(np.sin(2 * np.pi * k * ph) * np.sin(np.pi * k * duty) / k for k in range(1, 13) if k * f < 15000) * 0.62
        env = np.minimum(t / 0.004, 1) * (0.42 + 0.58 * np.exp(-decay * t)) * np.clip((L / SR - t) / 0.045, 0, 1)
        x[a : a + L] += (w * env * v)[: len(x) - a]
    x = level(filt(x[:, None].repeat(2, 1), "low", low))
    s.add(x, gain, pan, send)


def state():
    # A bright little arcade tune with a real rhythm section.
    s = Song("state", 116, 128, swing=0.05, size=1.4, bright=6500)
    prog = "C G Am F C G F G".split() * 2 + "Am F C G Am F Dm G".split() + "C G Am F C G F C".split()
    T = {"C": [60, 64, 67], "G": [59, 62, 67], "Am": [57, 60, 64], "F": [57, 60, 65], "Dm": [57, 62, 65]}
    R = {"C": 36, "G": 43, "Am": 45, "F": 41, "Dm": 38}
    arp, bass, keys = [], [], []
    for i, c in enumerate(prog):
        t = i * 4
        up = [n + 12 for n in T[c]]
        for k in range(16):
            arp.append((t + k * 0.25, (up + [up[1]])[k % 4] + (12 if k % 8 > 5 else 0), 0.22, 0.5 if k % 4 else 0.75))
        for k, (n, v) in enumerate([(0, 1), (0, 0.6), (12, 0.8), (0, 0.6), (7, 0.9), (0, 0.6), (12, 0.8), (7, 0.6)]):
            bass.append((t + k * 0.5, R[c] + n, 0.42, v))
        keys += [(t + o, n, l, v) for n in T[c] for o, l, v in ((0, 1.4, 0.5), (1.5, 0.9, 0.42), (3, 0.8, 0.4))]
    A = """G5:1 E5:.5 C5:.5 D5:.5 E5:1 r:.5 | D5:1 B4:.5 G4:.5 A4:.5 B4:1 r:.5 | C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 | A4:.5 C5:.5 F5:1 E5:.5 D5:.5 C5:1
      | G5:1 E5:.5 C5:.5 D5:.5 E5:1 r:.5 | D5:1 G5:1 B5:1 A5:.5 G5:.5 | A5:1 F5:.5 A5:.5 G5:1 F5:1 | D5:1 E5:.5 F5:.5 G5:1.5 r:.5"""
    B = """E5:1.5 D5:.5 C5:1 A4:1 | C5:1.5 D5:.5 F5:1 A5:1 | G5:1.5 E5:.5 C5:1 E5:1 | D5:3 r:1
      | E5:1.5 D5:.5 C5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | D5:1 F5:1 A5:1 F5:1 | G5:.5 A5:.5 B5:.5 G5:.5 D5:1 r:1"""
    E = """G5:1 E5:.5 C5:.5 D5:.5 E5:1 r:.5 | D5:1 B4:.5 G4:.5 A4:.5 B4:1 r:.5 | C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 | A4:.5 C5:.5 F5:1 E5:.5 D5:.5 C5:1
      | G5:1 E5:.5 C5:.5 D5:.5 E5:1 r:.5 | D5:1 G5:1 B5:1 D6:1 | C6:1.5 A5:.5 G5:1 F5:1 | E5:1 G5:1 C6:1 r:1"""
    lead = tune(A) + tune(A, 32) + tune(B, 64) + tune(E, 96)
    chip(s, lead, 0.5, 0.9, 0.05, 0.3, vibrato=0.03, decay=2.2, low=4200)
    chip(s, shift([n for n in lead if n[0] >= 96], 0, -12, 0.7), 0.25, 0.42, -0.35, 0.3, decay=2)
    chip(s, arp, 0.25, 0.3, 0.42, 0.35, decay=9, low=5200)
    s.play(33, bass, 0.95, 0, 0.03, low=2400)
    s.play(5, keys, 0.46, -0.34, 0.25, low=5000)
    s.play(9, [(b, midi(n) + 12, d, v * 0.7) for b, n, d, v in lead if 64 <= b < 96], 0.34, 0.3, 0.5)
    d = bars("x.....x.x.......", 36, 32, vel=0.9) + bars("....x.......x...", 38, 32, vel=0.74) + bars("x.o.x.o.x.o.x.x.", 42, 32, vel=0.42) + bars("....x.......x...", 39, 32, vel=0.4)
    d += [(32 * k, 49, 1, 0.5) for k in range(4)] + [e for k in (1, 2, 3, 4) for e in grid("x.xxx.xX", 38, start=32 * k - 2, vel=0.5)]
    d += bars("x.x.x.x.x.x.x.x.", 70, 16, start=64, vel=0.28)
    s.play(8, d, 0.95, 0, 0.12, bank=128)
    s.finish(-17.5, 1.1)


def gameday():
    # A march of our own: drumline, low brass, and a tune you could shout.
    s = Song("gameday", 126, 128, size=2.6, bright=5600)
    R = {"Bb": (46, [58, 62, 65]), "F7": (41, [57, 60, 63]), "Eb": (39, [58, 63, 67]), "Gm": (43, [58, 62, 67]), "C7": (36, [58, 60, 64]), "Cm": (36, [60, 63, 67]), "D7": (38, [57, 60, 66])}
    P = "Bb Bb F7 F7 F7 F7 Bb Bb Eb Eb Bb Gm C7 C7 F7 F7".split()
    Q = "Bb Bb D7 Gm Eb Eb Bb D7 Gm C7 Bb F7 Eb F7 Bb Bb".split()
    low, mid = [], []
    for i, c in enumerate(P + Q):
        r, v = R[c]
        t = i * 4
        low += [(t, r, 0.8, 0.9), (t + 2, r - 5 if r > 40 else r + 7, 0.8, 0.78)]
        mid += [(t + o, n, 0.42, 0.6) for n in v for o in (1, 3)]
        if i % 4 == 3:
            low += [(t + 3, r + 2, 0.5, 0.6), (t + 3.5, r + 4, 0.5, 0.6)]
    A = """Bb4:1' D5:.5 Eb5:.5 F5:1' D5:1 | Bb4:.5 C5:.5 D5:1 F5:2' | Eb5:1' C5:.5 D5:.5 Eb5:1 C5:1 | A4:.5 Bb4:.5 C5:1 Eb5:2
      | Eb5:1' C5:.5 D5:.5 Eb5:1 F5:1 | G5:1 F5:1 Eb5:1 C5:1 | D5:1.5' Bb4:.5 D5:1 F5:1 | Bb5:3 r:1
      | G5:1' Eb5:.5 F5:.5 G5:1 Bb5:1 | A5:.5 G5:.5 F5:1 Eb5:2 | F5:1' D5:.5 Eb5:.5 F5:1 D5:1 | Bb4:1 D5:1 G5:2
      | E5:1' G5:.5 E5:.5 C5:1 E5:1 | G5:1 Bb5:1 A5:1 G5:1 | F5:1.5 C5:.5 F5:1 G5:1 | A5:2 r:2"""
    B = """Bb5:1.5' F5:.5 D5:1 F5:1 | Bb5:1 A5:.5 G5:.5 F5:2 | F#5:1.5' D5:.5 A5:1 F#5:1 | G5:3 r:1
      | Eb5:1' G5:.5 Bb5:.5 G5:1 Eb5:1 | C5:.5 D5:.5 Eb5:1 G5:2 | F5:1.5' D5:.5 Bb4:1 F5:1 | F#5:2 A5:2
      | G5:1.5' Bb5:.5 A5:1 G5:1 | E5:1 G5:1 Bb5:2 | F5:1' F5:.5 F5:.5 D5:1 F5:1 | Eb5:1 C5:1 A4:2
      | G5:1' G5:.5 Bb5:.5 G5:1 Eb5:1 | F5:1 Eb5:.5 C5:.5 A4:1 F5:1 | Bb5:1' F5:.5 F5:.5 G5:1 A5:1 | Bb5:2' r:2"""
    top = tune(A, vel=0.8) + tune(B, 64, vel=0.86)
    s.play(56, top, 0.95, 0.12, 0.35, legato=0.82, loose=0.009)
    s.play(56, shift(top, 0, 0, 0.7), 0.5, 0.36, 0.35, legato=0.8, loose=0.016)
    s.play(57, shift([n for n in top if n[0] >= 64], 0, -12, 0.8), 0.7, -0.3, 0.3, legato=0.86, loose=0.012)
    s.play(72, shift([n for n in top if n[0] >= 64], 0, 12, 0.5), 0.3, 0.5, 0.4, legato=0.8)
    s.play(58, low, 0.8, -0.05, 0.2, legato=0.8)
    s.play(60, mid, 0.46, -0.4, 0.35, legato=0.8)
    line = bars("X..xx.x.X.xxx.x.", 38, 32, vel=0.5) + bars("-x-x-x-x-x-x-x-x", 38, 32, step=0.25, vel=0.24)
    line += bars("x.......x...x...", 36, 32, vel=0.86) + bars("........X.......", 49, 16, every=8, vel=0.44)
    line += bars("x...x...x...x...", 41, 32, vel=0.3) + [e for k in (4, 8, 12, 16, 20, 24, 28, 32) for e in grid("xxxxX.X.", 47, start=k * 4 - 2, vel=0.42)]
    s.play(0, line, 0.85, 0, 0.3, bank=128, loose=0.004)
    s.finish(-17.5, 1.15)


def langdon():
    # Headlights, wet pavement, one hand on the wheel.
    s = Song("langdon", 98, 128, size=3.0, bright=6000)
    C = {"F#m": (42, [54, 57, 61, 64]), "D": (38, [54, 57, 61, 66]), "A": (45, [52, 57, 61, 64]), "E": (40, [52, 56, 59, 64]), "Bm": (47, [54, 59, 62, 66]), "C#m": (37, [52, 56, 61, 64])}
    P = ("F#m D A E ".split() * 4) + "Bm D A E Bm D C#m E".split() + "F#m D A E F#m D A E".split()
    pad, bass, arp = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.95, 0.5) for n in v] + [(t, v[0] - 12, 3.95, 0.4)]
        bass += [(t + k * 0.5, r + (12 if k in (3, 6) else 0), 0.4, 0.9 if k % 2 == 0 else 0.66) for k in range(8)]
        seq = [v[0], v[2], v[3], v[1] + 12, v[3], v[2], v[1] + 12, v[3]]
        arp += [(t + k * 0.25, seq[k % 8] + 12, 0.2, 0.62 if k % 4 == 0 else 0.42) for k in range(16)]
    s.play(89, pad, 0.6, 0, 0.45, low=3600)
    s.play(50, pad, 0.28, 0.3, 0.45, low=2400)
    s.play(38, bass, 0.85, 0, 0.04, low=1500)
    s.play(33, [n for n in bass if n[0] % 2 == 0], 0.55, 0, 0.02, low=700)
    s.play(80, [n for n in arp if n[0] >= 32], 0.24, -0.45, 0.5, low=2600, legato=0.7)
    s.play(46, [n for n in arp if n[0] >= 16], 0.42, 0.4, 0.5, low=5200)
    lead = tune("""r:2 C#5:1 E5:1 | F#5:2.5 E5:.5 C#5:1 | E5:1.5 C#5:.5 A4:2 | B4:3 r:1 | r:2 C#5:1 E5:1 | A5:2 F#5:1.5 E5:.5 | C#5:3 B4:.5 A4:.5 | B4:3 r:1""", 32, vel=0.6)
    lead += tune("""F#5:2 D5:1 B4:1 | A4:1.5 D5:.5 F#5:2 | E5:3 C#5:1 | B4:3 r:1 | F#5:2 D5:1 F#5:1 | A5:2.5 F#5:1.5 | G#5:2 E5:2 | B4:1 E5:1 G#5:2""", 64, vel=0.66)
    lead += tune("""A5:1.5 G#5:.5 F#5:2 | A5:1 F#5:1 D5:2 | C#5:1.5 E5:.5 A5:2 | G#5:2 E5:2 | F#5:3 r:1 | r:2 F#5:1 E5:1 | C#5:4 | B4:3 r:1""", 96, vel=0.6)
    x = s.play(81, lead, 0.78, 0.05, 0.5, low=3000, legato=0.98)
    # A dotted echo, bouncing across.
    for k in (1, 2, 3):
        d = int(0.75 * 60 / s.bpm * SR * k)
        s.add(np.vstack([np.zeros((d, 2)), x])[: len(x)], 0.72 * 0.42**k, (-0.7, 0.7, -0.5)[k - 1], 0.4)
    d = bars("x...x...x...x...", 36, 28, start=16, vel=0.95) + bars("....X.......X...", 38, 28, start=16, vel=0.8) + bars("..x...x...x...x.", 42, 30, start=8, vel=0.4) + bars("--------.-.-.-.-", 42, 24, start=32, vel=0.5)
    d += [(b, 49, 2, 0.5) for b in (32, 64, 96)] + [e for b in (32, 64, 96, 128) for e in grid("x.xxX.X.", 45, start=b - 2, vel=0.6)]
    s.play(24, d, 1.05, 0, 0.1, bank=128)
    s.play(24, bars("....x.......x...", 38, 28, start=16, vel=0.7), 0.3, 0, 1.3, bank=128, high=300)
    # Everything breathes with the kick.
    t = np.arange(s.n) / SR * s.bpm / 60
    beat = np.where((t >= 16), t % 1, 1)
    s.finish(-17.5, 1.2, duck=1 - 0.34 * np.exp(-beat * 5.5))


def snow():
    # A waltz for a music box, a piano and falling snow.
    s = Song("snow", 92, 96, size=3.6, bright=5200)
    C = {"Eb": (39, [58, 63, 67]), "Bb/D": (38, [58, 62, 65]), "Cm": (36, [55, 60, 63]), "Gm": (43, [58, 62, 67]), "Ab": (44, [56, 60, 63]), "Eb/G": (43, [55, 58, 63]), "Fm7": (41, [56, 60, 63]), "Bb7": (46, [56, 62, 65]), "Abm": (44, [56, 59, 63]), "G7": (43, [59, 62, 65])}
    P = "Eb Bb/D Cm Gm Ab Eb/G Fm7 Bb7".split() * 2 + "Cm G7 Cm Ab Eb/G Abm Eb/G Bb7".split() + "Eb Bb/D Cm Gm Ab Abm Eb Bb7".split()
    low, mid, pad = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 3
        low += [(t, r, 2.8, 0.6), (t, r + 12, 2.8, 0.36)]
        mid += [(t + 1 + k * 0.02, n, 0.9, 0.4) for k, n in enumerate(v)] + [(t + 2, n, 0.9, 0.34) for n in v[1:]]
        pad += [(t, n, 3, 0.4) for n in v]
    A = """Bb5:2 G5:1 | F5:1.5 G5:.5 Bb5:1 | Eb6:2 C6:1 | Bb5:3 | C6:1 Bb5:1 Ab5:1 | G5:2 Eb5:1 | F5:1 G5:1 Ab5:1 | F5:3"""
    A2 = """Bb5:2 G5:1 | F5:1.5 G5:.5 Bb5:1 | Eb6:1.5 F6:.5 G6:1 | F6:2 D6:1 | Eb6:1 C6:1 Ab5:1 | Bb5:2 G5:1 | Ab5:1 G5:1 F5:1 | Bb5:3"""
    B = """G5:1.5 Ab5:.5 G5:1 | F5:1 D5:1 B4:1 | Eb5:1 G5:1 C6:1 | C6:1.5 Bb5:.5 Ab5:1 | G5:2 Bb5:1 | B5:1.5 Ab5:.5 F5:1 | G5:1 Bb5:1 Eb6:1 | D6:2 r:1"""
    E = """Bb5:2 G5:1 | F5:1.5 G5:.5 Bb5:1 | Eb6:2 C6:1 | Bb5:2 D6:1 | C6:1 Eb6:1 Ab6:1 | Ab6:1 F6:1 B5:1 | Bb5:3 | r:3"""
    top = tune(A, 0, 3, 0.56) + tune(A2, 24, 3, 0.6) + tune(B, 48, 3, 0.52) + tune(E, 72, 3, 0.58)
    s.play(10, top, 0.95, 0.12, 0.6)
    s.play(8, shift([n for n in top if n[0] >= 24], 0, 0, 0.6), 0.45, -0.25, 0.7)
    s.play(0, low + mid, 0.72, -0.1, 0.42, low=3800)
    s.play(48, pad + [(b, midi(n) - 12, d, v * 0.6) for b, n, d, v in top if 48 <= b], 0.42, 0, 0.6, low=3600)
    s.play(46, [(i * 3 + k * 0.5, n + 12, 1, 0.34) for i, c in enumerate(P) if i % 2 for k, n in enumerate(C[c][1] + C[c][1][::-1])], 0.36, 0.4, 0.6)
    s.play(0, [(t + o, 83, 0.4, v) for t in range(24, 96, 3) for o, v in ((0, 0.34), (1, 0.2), (2, 0.24))], 0.16, 0.3, 0.5, bank=128)
    s.finish(-18.5, 1.05)


def quiet():
    # One lamp on, everybody else asleep.
    s = Song("quiet", 68, 96, size=3.2, bright=3600)
    C = {"G": (43, [50, 59, 62, 66]), "D/F#": (42, [50, 57, 62, 64]), "Em": (40, [47, 55, 59, 66]), "C": (36, [48, 55, 59, 64]), "Am": (45, [52, 57, 60, 67]), "D": (38, [50, 57, 60, 66]), "Bm": (47, [54, 57, 62, 66]), "Cm6": (36, [51, 55, 57, 62])}
    P = "G D/F# Em C G D/F# Am D".split() + "Em Bm C G Am Cm6 G D".split() + "G D/F# Em C Am D G G".split()
    left, pad = [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        left += [(t, r, 3.8, 0.5)]
        order = [0, 1, 2, 3, 2, 1, 2, 1]
        left += [(t + 0.5 * k, v[j], 0.9 if k else 1.4, 0.36 - 0.02 * (k % 2)) for k, j in enumerate(order) if k]
        pad += [(t, n, 4, 0.36) for n in v[1:]] + [(t, r, 4, 0.34)]
    top = tune("""r:1 D5:1 G5:1.5 F#5:.5 | E5:1.5 D5:.5 A4:2 | r:1 B4:1 E5:1.5 G5:.5 | F#5:1 E5:3 | r:1 D5:1 G5:1.5 A5:.5 | B5:1.5 A5:.5 F#5:2 | E5:1 C5:1 B4:1 A4:1 | A4:3 r:1
      | G5:1.5 F#5:.5 E5:2 | D5:1.5 E5:.5 F#5:2 | E5:1 G5:1 B5:1 G5:1 | A5:.5 G5:.5 D5:3 | C5:1 E5:1 A5:1.5 G5:.5 | G5:1 Eb5:1 D5:2 | B4:4 | r:2 A4:1 B4:1
      | r:1 D5:1 G5:1.5 F#5:.5 | E5:1.5 D5:.5 A4:2 | B4:1 G4:1 E5:2 | D5:1.5 C5:.5 B4:2 | C5:1 E5:1 G5:1 E5:1 | F#5:1.5 E5:.5 C5:1 A4:1 | G4:4 | r:4""", vel=0.52)
    s.play(0, left, 0.66, -0.12, 0.4, low=2300, loose=0.014)
    s.play(0, top, 1.0, 0.12, 0.45, low=3000, loose=0.016)
    s.play(89, pad, 0.34, 0, 0.6, low=1800)
    s.play(48, [n for n in pad if n[0] >= 32], 0.26, 0.2, 0.6, low=2400)
    dust(s, 0.05)
    s.finish(-19.0, 1.05)


def nightwalk():
    # After the lamps come on, walking home with nobody much about.
    s = Song("nightwalk", 78, 96, swing=0.08, size=3.4, bright=3800)
    C = {
        "Am": (45, [57, 60, 64]),
        "F": (41, [57, 60, 65]),
        "C": (36, [55, 60, 64]),
        "G": (43, [55, 59, 62]),
        "Dm": (38, [53, 57, 62]),
        "E": (40, [56, 59, 64]),
    }
    P = "Am F C G Am F Dm E".split() + "F C Dm Am F G E E".split() + "Am F C G Am F Dm Am".split()
    pad, bass, keys = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.9, 0.42) for n in v]
        bass += [(t, r, 1.8, 0.7), (t + 2.5, r + 7, 1.2, 0.5)]
        keys += [(t + 0.5, n, 0.7, 0.38) for n in v] + [(t + 2.5, n, 0.6, 0.32) for n in v[1:]]
    s.play(89, pad, 0.48, 0, 0.55, low=2800)
    s.play(32, bass, 0.9, 0, 0.04, low=900)
    s.play(4, keys, 0.55, -0.2, 0.35, low=3600)
    lead = tune("""r:1 A4:1 C5:1.5 B4:.5 | A4:2 E4:1 G4:1 | r:1 G4:1 C5:1 E5:1 | D5:2 B4:2
      | r:1 A4:1 C5:1 E5:1 | F5:2 C5:1 A4:1 | D5:1.5 C5:.5 A4:2 | B4:3 r:1
      | A4:1 C5:1 E5:2 | F5:1 E5:1 C5:2 | D5:2 A4:2 | E5:3 r:1
      | F5:1 E5:1 C5:1 A4:1 | G4:1 B4:1 D5:2 | E5:2 B4:2 | A4:3 r:1
      | r:1 C5:1 E5:1 A5:1 | G5:2 E5:2 | F5:1 E5:1 C5:2 | D5:3 r:1
      | E5:1 D5:1 C5:1 A4:1 | G4:2 E4:2 | A4:4 | r:4""", vel=0.58)
    s.play(73, lead, 0.7, 0.18, 0.5, low=4200)
    d = bars("x.......x.......", 36, 24, vel=0.7) + bars("....x.......x...", 38, 24, vel=0.42)
    d += bars("x.o.x.o.x.o.x.o.", 42, 24, vel=0.28)
    s.play(8, d, 0.7, 0, 0.18, bank=128, low=6200)
    dust(s, 0.06)
    s.finish(-18.0, 1.12)


def lake():
    # Out on the water, slow enough that the wake can catch up.
    s = Song("lake", 70, 96, size=3.8, bright=4600)
    C = {
        "D": (38, [54, 57, 62]),
        "A": (45, [52, 57, 61]),
        "Bm": (47, [54, 59, 62]),
        "G": (43, [55, 59, 62]),
        "Em": (40, [52, 55, 59]),
        "F#m": (42, [54, 57, 61]),
    }
    P = "D A Bm G D A Em A".split() + "G D A Bm G A D D".split() + "Bm F#m G D Em A D D".split()
    pad, bass, arp = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.95, 0.4) for n in v]
        bass += [(t, r, 3.6, 0.62)]
        seq = v + v[::-1]
        arp += [(t + k * 0.5, seq[k % 6] + 12, 0.42, 0.4 if k % 2 else 0.55) for k in range(8)]
    s.play(89, pad, 0.42, 0, 0.6, low=2600)
    s.play(32, bass, 0.85, 0, 0.05, low=800)
    s.play(46, arp, 0.38, 0.35, 0.55, low=4800)
    lead = tune("""r:1 F#4:1 A4:1 D5:1 | C#5:2 A4:2 | B4:1 D5:1 F#5:2 | E5:2 D5:2
      | r:1 A4:1 D5:1 F#5:1 | E5:2 C#5:2 | D5:3 r:1 | E5:2 A4:2
      | D5:1 F#5:1 A5:2 | G5:2 F#5:2 | E5:1 D5:1 C#5:2 | B4:3 r:1
      | A4:1 B4:1 D5:2 | E5:2 C#5:2 | D5:4 | r:4
      | F#5:2 D5:2 | E5:1 D5:1 C#5:2 | D5:1 E5:1 F#5:2 | A5:3 r:1
      | G5:2 E5:2 | F#5:2 A5:2 | D5:4 | r:4""", vel=0.54)
    s.play(73, lead, 0.72, -0.1, 0.55, low=4000)
    s.play(11, [(b, midi(n) + 12, d, v * 0.4) for b, n, d, v in lead if n != "r" and b >= 32], 0.28, 0.4, 0.6)
    dust(s, 0.04)
    s.finish(-18.5, 1.08)


def race():
    # A course with a clock on it. Keep the throttle where it is.
    s = Song("race", 134, 128, size=1.6, bright=6800)
    prog = "Em C G D Em C D D".split() * 2 + "C G D Em C G Am D".split() + "Em C G D Em C D Em".split()
    T = {"Em": [64, 67, 71], "C": [60, 64, 67], "G": [59, 62, 67], "D": [62, 66, 69], "Am": [57, 60, 64]}
    R = {"Em": 40, "C": 36, "G": 43, "D": 38, "Am": 45}
    bass, keys, arp = [], [], []
    for i, c in enumerate(prog):
        t = i * 4
        for k in range(8):
            bass.append((t + k * 0.5, R[c] + (12 if k in (3, 7) else 0), 0.38, 0.95 if k % 2 == 0 else 0.7))
        keys += [(t, n, 1.6, 0.48) for n in T[c]] + [(t + 2, n, 1.5, 0.4) for n in T[c]]
        up = [n + 12 for n in T[c]]
        arp += [(t + k * 0.25, up[k % 3], 0.2, 0.45) for k in range(16)]
    s.play(38, bass, 0.95, 0, 0.03, low=1400)
    s.play(81, keys, 0.42, -0.3, 0.28, low=4200)
    chip(s, arp, 0.25, 0.28, 0.4, 0.3, decay=8, low=5400)
    lead = tune("""E5:1 B4:.5 E5:.5 G5:1 E5:1 | D5:1 C5:.5 D5:.5 E5:1 G5:1 | B4:1 D5:1 G5:1 D5:1 | A4:1 D5:1 F#5:2
      | E5:1 B4:.5 E5:.5 G5:1 B5:1 | A5:1 G5:.5 E5:.5 D5:1 C5:1 | D5:1 F#5:1 A5:1 F#5:1 | E5:2 D5:1 B4:1
      | E5:1 B4:.5 E5:.5 G5:1 E5:1 | D5:1 C5:.5 D5:.5 E5:1 G5:1 | B4:1 D5:1 G5:1 B5:1 | A5:2 F#5:2
      | G5:1 E5:1 C5:1 E5:1 | D5:1 B4:1 G4:1 B4:1 | A4:1 D5:1 F#5:1 A5:1 | B4:1 D5:1 E5:2
      | C5:1 E5:1 G5:2 | B4:1 D5:1 G5:2 | A4:1 D5:1 F#5:2 | E5:1 G5:1 B5:2
      | C5:1 E5:1 G5:1 E5:1 | D5:1 G5:1 B5:2 | A5:1 E5:1 C5:1 A4:1 | D5:2 F#5:1 A5:1
      | E5:1 B4:.5 E5:.5 G5:1 E5:1 | D5:1 C5:.5 D5:.5 E5:1 G5:1 | B4:1 D5:1 G5:1 D5:1 | A4:1 D5:1 F#5:2
      | E5:1 G5:1 B5:1 G5:1 | A5:1 G5:1 E5:1 C5:1 | D5:1 F#5:1 A5:1 D5:1 | E5:3 r:1""", vel=0.74)
    chip(s, lead, 0.5, 0.82, 0.04, 0.28, vibrato=0.02, decay=2.4, low=4400)
    d = bars("x...x...x...x...", 36, 32, vel=0.95) + bars("....X.......X...", 38, 32, vel=0.78)
    d += bars("x.x.x.x.x.x.x.x.", 42, 32, vel=0.4) + bars("........x.......", 46, 32, vel=0.34)
    d += [(b, 49, 1, 0.45) for b in (0, 32, 64, 96)]
    s.play(24, d, 1.0, 0, 0.1, bank=128)
    t = np.arange(s.n) / SR * s.bpm / 60
    s.finish(-17.2, 1.18, duck=1 - 0.28 * np.exp(-(t % 1) * 6))


def hold():
    # Something is coming down the hill, and it is not the bus.
    s = Song("hold", 142, 128, size=2.0, bright=5200)
    prog = "Dm Bb C Dm Dm Bb A A".split() * 2 + "Bb F C Dm Bb C A A".split() + "Dm Bb C Dm Dm Bb A Dm".split()
    T = {"Dm": [62, 65, 69], "Bb": [58, 62, 65], "C": [60, 64, 67], "A": [57, 61, 64], "F": [57, 60, 65]}
    R = {"Dm": 38, "Bb": 34, "C": 36, "A": 33, "F": 41}
    bass, stab = [], []
    for i, c in enumerate(prog):
        t = i * 4
        for k in range(8):
            bass.append((t + k * 0.5, R[c], 0.28, 1 if k % 2 == 0 else 0.62))
        stab += [(t + o, n, 0.28, 0.7) for n in T[c] for o in (0.5, 2.5)]
    s.play(38, bass, 1.0, 0, 0.03, low=1200)
    s.play(62, stab, 0.55, -0.25, 0.3, legato=0.7)
    lead = tune("""D5:.5 F5:.5 A5:1 F5:.5 D5:.5 A4:1 | F4:.5 Bb4:.5 D5:1 Bb4:1 F4:1 | G4:.5 C5:.5 E5:1 C5:1 G4:1 | D5:1 F5:1 A5:2
      | D5:.5 F5:.5 A5:1 F5:.5 D5:.5 A4:1 | F4:.5 Bb4:.5 D5:1 F5:1 D5:1 | A4:1 C#5:1 E5:1 A5:1 | A5:2 E5:2
      | D5:.5 F5:.5 A5:1 F5:.5 D5:.5 A4:1 | F4:.5 Bb4:.5 D5:1 Bb4:1 F4:1 | G4:.5 C5:.5 E5:1 C5:1 G4:1 | D5:1 F5:1 A5:2
      | D5:.5 F5:.5 A5:1 D6:1 A5:1 | F5:1 D5:1 Bb4:1 D5:1 | A4:1 C#5:1 E5:1 G5:1 | A5:3 r:1
      | F5:1 D5:1 Bb4:1 D5:1 | C5:1 A4:1 F4:1 A4:1 | G4:1 C5:1 E5:2 | D5:1 F5:1 A5:2
      | F5:1 D5:1 Bb4:1 F5:1 | G5:1 E5:1 C5:1 G4:1 | A4:1 C#5:1 E5:1 A5:1 | A5:2 r:2
      | D5:.5 F5:.5 A5:1 F5:.5 D5:.5 A4:1 | F4:.5 Bb4:.5 D5:1 Bb4:1 F4:1 | G4:.5 C5:.5 E5:1 C5:1 G4:1 | D5:1 F5:1 A5:2
      | D5:1 F5:1 A5:1 D6:1 | Bb5:1 F5:1 D5:1 Bb4:1 | A4:1 C#5:1 E5:1 A5:1 | D5:3 r:1""", vel=0.8)
    s.play(81, lead, 0.7, 0.1, 0.32, low=3600, legato=0.78)
    chip(s, shift(lead, 0, -12, 0.55), 0.25, 0.32, -0.35, 0.28, decay=3)
    d = bars("x...x...x...x...", 36, 32, vel=1) + bars("....X.......X...", 38, 32, vel=0.82)
    d += bars("x.xXx.xXx.xXx.xX", 42, 32, vel=0.42)
    d += [e for k in (4, 8, 12, 16, 20, 24, 28, 32) for e in grid("x.xxX.X.", 45, start=k * 4 - 2, vel=0.5)]
    s.play(16, d, 1.05, 0, 0.14, bank=128)
    s.finish(-17.0, 1.2)


def lasertag():
    # Bright, quick, and nobody is keeping score of bruises.
    s = Song("lasertag", 128, 128, swing=0.04, size=1.5, bright=7000)
    prog = "F C Dm Bb F C Bb C".split() * 2 + "Dm Bb F C Dm Bb C C".split() + "F C Dm Bb F C Bb F".split()
    T = {"F": [65, 69, 72], "C": [64, 67, 72], "Dm": [62, 65, 69], "Bb": [62, 65, 70]}
    R = {"F": 41, "C": 36, "Dm": 38, "Bb": 46}
    bass, arp = [], []
    for i, c in enumerate(prog):
        t = i * 4
        for k, n in enumerate([0, 0, 12, 0, 7, 0, 12, 7]):
            bass.append((t + k * 0.5, R[c] + n, 0.36, 0.9 if k % 2 == 0 else 0.6))
        up = T[c]
        arp += [(t + k * 0.25, up[k % 3] + (12 if k % 8 > 4 else 0), 0.18, 0.5) for k in range(16)]
    s.play(33, bass, 0.9, 0, 0.03, low=2000)
    chip(s, arp, 0.125, 0.32, 0.42, 0.32, decay=10, low=5600)
    lead = tune("""A5:1 F5:.5 C5:.5 F5:1 A5:1 | G5:1 E5:.5 C5:.5 E5:1 G5:1 | A5:.5 F5:.5 D5:1 F5:1 A5:1 | F5:1 D5:1 Bb4:1 D5:1
      | A5:1 F5:.5 C5:.5 F5:1 C6:1 | G5:1 E5:1 C5:1 G5:1 | F5:1 D5:1 Bb4:1 F5:1 | G5:1 E5:1 C5:2
      | A5:1 F5:.5 C5:.5 F5:1 A5:1 | G5:1 E5:.5 C5:.5 E5:1 G5:1 | A5:.5 F5:.5 D5:1 F5:1 A5:1 | F5:1 D5:1 Bb4:1 D5:1
      | A5:1 C6:1 A5:1 F5:1 | G5:1 E5:1 C5:1 G4:1 | F5:1 D5:1 Bb4:1 D5:1 | C5:1 E5:1 G5:2
      | A5:1.5 F5:.5 D5:1 A5:1 | F5:1 D5:1 Bb4:2 | A4:1 C5:1 F5:2 | G5:1 E5:1 C5:2
      | A5:1.5 F5:.5 D5:1 F5:1 | F5:1 D5:1 Bb4:2 | G5:1 E5:1 C5:1 E5:1 | G5:2 r:2
      | A5:1 F5:.5 C5:.5 F5:1 A5:1 | G5:1 E5:.5 C5:.5 E5:1 G5:1 | A5:.5 F5:.5 D5:1 F5:1 A5:1 | F5:1 D5:1 Bb4:1 D5:1
      | A5:1 F5:1 C5:1 F5:1 | G5:1 E5:1 C5:1 G5:1 | F5:1 D5:1 Bb4:1 D5:1 | F5:2 A5:1 C6:1""", vel=0.76)
    chip(s, lead, 0.5, 0.88, 0.02, 0.26, vibrato=0.025, decay=2.1, low=4600)
    chip(s, shift([n for n in lead if n[0] >= 64], 0, -12, 0.6), 0.25, 0.36, -0.38, 0.28, decay=2.4)
    d = bars("x.....x.x.......", 36, 32, vel=0.92) + bars("....x.......x...", 38, 32, vel=0.76)
    d += bars("x.o.x.o.x.x.x.o.", 42, 32, vel=0.4)
    d += [e for k in (2, 4, 6, 8) for e in grid("x.xxx.xX", 38, start=32 * k - 2, vel=0.48)]
    s.play(8, d, 0.95, 0, 0.12, bank=128)
    s.finish(-17.3, 1.12)


def lastbus():
    # Fifty people, one way home, and the circle getting smaller.
    s = Song("lastbus", 108, 128, size=2.8, bright=4800)
    C = {
        "Em": (40, [52, 55, 59, 64]),
        "C": (36, [52, 55, 60, 64]),
        "G": (43, [50, 55, 59, 62]),
        "D": (38, [50, 54, 57, 62]),
        "Am": (45, [52, 57, 60, 64]),
        "B": (47, [51, 54, 59, 63]),
    }
    P = ("Em C G D ".split() * 4) + "Am C G D Am C B B".split() + "Em C G D Em C G Em".split()
    pad, bass, pulse = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.9, 0.46) for n in v]
        for k in range(8):
            bass.append((t + k * 0.5, r + (12 if k in (2, 6) else 0), 0.34, 0.88 if k % 2 == 0 else 0.58))
        pulse += [(t + k * 0.5, v[k % 4] + 12, 0.22, 0.4) for k in range(8)]
    s.play(89, pad, 0.5, 0, 0.5, low=3000)
    s.play(38, bass, 0.92, 0, 0.04, low=1300)
    s.play(80, pulse, 0.28, 0.4, 0.4, low=2800, legato=0.6)
    lead = tune("""r:1 E5:1 G5:1 B5:1 | A5:2 G5:1 E5:1 | D5:1 G5:1 B5:2 | A5:2 F#5:2
      | r:1 E5:1 G5:1 B5:1 | C6:2 G5:2 | D5:1 F#5:1 A5:2 | B4:3 r:1
      | r:1 E5:1 G5:1 B5:1 | A5:2 G5:1 E5:1 | D5:1 G5:1 B5:2 | A5:2 F#5:2
      | E5:1 G5:1 B5:2 | C6:1 B5:1 G5:2 | D5:1 F#5:1 A5:2 | B5:3 r:1
      | A5:1 E5:1 C5:1 E5:1 | G5:1 E5:1 C5:2 | D5:1 G5:1 B5:2 | A5:2 F#5:2
      | A5:1 E5:1 C5:1 E5:1 | G5:2 E5:2 | F#5:1 D#5:1 B4:2 | B4:2 r:2
      | r:1 E5:1 G5:1 B5:1 | A5:2 G5:1 E5:1 | D5:1 G5:1 B5:2 | A5:2 F#5:2
      | E5:1 G5:1 B5:1 E6:1 | C6:1 G5:1 E5:2 | D5:1 F#5:1 A5:2 | E5:3 r:1""", vel=0.64)
    x = s.play(81, lead, 0.74, 0.06, 0.48, low=3200, legato=0.96)
    for k in (1, 2, 3):
        dly = int(0.75 * 60 / s.bpm * SR * k)
        s.add(np.vstack([np.zeros((dly, 2)), x])[: len(x)], 0.55 * 0.4**k, (-0.65, 0.65, -0.4)[k - 1], 0.38)
    d = bars("x...x...x...x...", 36, 32, vel=0.92) + bars("....X.......X...", 38, 32, vel=0.74)
    d += bars("..x...x...x...x.", 42, 32, vel=0.38)
    d += [(b, 49, 2, 0.42) for b in (0, 32, 64, 96)]
    s.play(24, d, 1.0, 0, 0.12, bank=128)
    t = np.arange(s.n) / SR * s.bpm / 60
    s.finish(-17.4, 1.18, duck=1 - 0.3 * np.exp(-(t % 1) * 5.5))


def sport():
    # Bags, a ball, a disc: anything with a score and a rematch.
    s = Song("sport", 120, 128, swing=0.06, size=1.7, bright=6400)
    prog = "G D Em C G D C D".split() * 2 + "Em C G D Em C D D".split() + "G D Em C G D C G".split()
    T = {"G": [59, 62, 67], "D": [57, 62, 66], "Em": [59, 64, 67], "C": [60, 64, 67]}
    R = {"G": 43, "D": 38, "Em": 40, "C": 36}
    bass, keys = [], []
    for i, c in enumerate(prog):
        t = i * 4
        for k, n in enumerate([0, 7, 12, 7, 0, 7, 12, 10]):
            bass.append((t + k * 0.5, R[c] + n, 0.36, 0.88 if k % 2 == 0 else 0.58))
        keys += [(t + o, n, 0.7, 0.46) for n in T[c] for o in (0, 1.5, 3)]
    s.play(33, bass, 0.92, 0, 0.03, low=1800)
    s.play(4, keys, 0.5, -0.28, 0.28, low=4600)
    lead = tune("""B4:1 D5:.5 G5:.5 A5:1 G5:1 | F#5:1 A5:1 D5:1 F#5:1 | G5:1 E5:.5 G5:.5 B5:1 G5:1 | E5:1 G5:1 C6:2
      | B4:1 D5:.5 G5:.5 A5:1 B5:1 | A5:1 F#5:1 D5:1 A5:1 | G5:1 E5:1 C5:1 E5:1 | D5:1 F#5:1 A5:2
      | B4:1 D5:.5 G5:.5 A5:1 G5:1 | F#5:1 A5:1 D5:1 F#5:1 | G5:1 E5:.5 G5:.5 B5:1 G5:1 | E5:1 G5:1 C6:2
      | B5:1 G5:1 D5:1 G5:1 | A5:1 F#5:1 D5:2 | G5:1 E5:1 C5:1 E5:1 | D5:2 A5:1 F#5:1
      | G5:1 E5:1 B4:1 E5:1 | G5:1 E5:1 C5:2 | B4:1 D5:1 G5:2 | A5:1 F#5:1 D5:2
      | G5:1 E5:1 B4:1 G5:1 | G5:1 E5:1 C5:2 | A5:1 F#5:1 D5:1 A5:1 | A5:2 r:2
      | B4:1 D5:.5 G5:.5 A5:1 G5:1 | F#5:1 A5:1 D5:1 F#5:1 | G5:1 E5:.5 G5:.5 B5:1 G5:1 | E5:1 G5:1 C6:2
      | B4:1 D5:1 G5:1 B5:1 | A5:1 F#5:1 D5:1 A5:1 | G5:1 E5:1 C5:1 E5:1 | G5:3 r:1""", vel=0.74)
    chip(s, lead, 0.5, 0.8, 0.05, 0.28, vibrato=0.02, decay=2.3, low=4400)
    s.play(26, [(b, midi(n), d, v * 0.7) for b, n, d, v in lead if 64 <= b < 96], 0.45, 0.3, 0.4, low=4200)
    d = bars("x.....x.x...x...", 36, 32, vel=0.9) + bars("....x.......x...", 38, 32, vel=0.72)
    d += bars("x.o.x.x.x.o.x.x.", 42, 32, vel=0.4) + bars("....x.......x...", 39, 16, start=64, vel=0.36)
    s.play(8, d, 0.92, 0, 0.12, bank=128)
    s.finish(-17.4, 1.12)


def sky():
    # High enough that the streets are a pattern, not a place.
    s = Song("sky", 92, 96, size=3.2, bright=5600)
    C = {
        "C": (36, [55, 60, 64, 67]),
        "G": (43, [55, 59, 62, 67]),
        "Am": (45, [52, 57, 60, 64]),
        "F": (41, [53, 57, 60, 65]),
        "Em": (40, [52, 55, 59, 64]),
        "Dm": (38, [53, 57, 62, 65]),
    }
    P = "C G Am F C G F G".split() + "Am Em F C Dm G C C".split() + "F C Am G F C G C".split()
    pad, bass, arp = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.95, 0.48) for n in v]
        bass += [(t, r, 1.8, 0.75), (t + 2, r + 7, 1.6, 0.55)]
        seq = [v[0] + 12, v[2] + 12, v[3] + 12, v[1] + 24]
        arp += [(t + k * 0.25, seq[k % 4], 0.2, 0.42) for k in range(16)]
    s.play(89, pad, 0.55, 0, 0.52, low=3400)
    s.play(50, pad, 0.26, 0.25, 0.5, low=2200)
    s.play(38, bass, 0.8, 0, 0.04, low=1100)
    s.play(46, [n for n in arp if n[0] >= 16], 0.32, -0.4, 0.5, low=5000)
    lead = tune("""r:1 E5:1 G5:1 C6:1 | B5:2 G5:2 | A5:1 E5:1 C5:2 | F5:2 A5:2
      | r:1 E5:1 G5:1 C6:1 | D6:2 B5:2 | A5:1 C6:1 A5:2 | G5:3 r:1
      | A5:1 C6:1 E6:2 | D6:2 B5:2 | C6:1 A5:1 F5:2 | G5:2 E5:2
      | F5:1 A5:1 C6:2 | B5:2 G5:2 | C6:4 | r:4
      | A5:1 C6:1 F6:2 | E6:2 C6:2 | A5:1 C6:1 E6:2 | D6:2 B5:2
      | A5:1 F5:1 C5:2 | E5:1 G5:1 C6:2 | D6:2 B5:2 | C6:3 r:1""", vel=0.6)
    s.play(73, lead, 0.7, 0.12, 0.5, low=4200)
    d = bars("x.......x.......", 36, 24, vel=0.78) + bars("....x.......x...", 38, 24, vel=0.5)
    d += bars("x.x.x.x.x.x.x.x.", 42, 24, vel=0.3)
    s.play(24, d, 0.72, 0, 0.16, bank=128)
    s.finish(-17.8, 1.14)


def rainday():
    # Wet streets, a hood up, and nowhere that needs getting to.
    s = Song("rainday", 74, 96, swing=0.1, size=3.0, bright=3400)
    C = {
        "Fm": (41, [53, 56, 60]),
        "Db": (37, [53, 56, 61]),
        "Ab": (44, [51, 56, 60]),
        "Eb": (39, [51, 55, 58]),
        "Bbm": (46, [53, 58, 61]),
        "C": (36, [52, 55, 60]),
    }
    P = "Fm Db Ab Eb Fm Db Bbm C".split() * 2 + "Db Ab Eb Fm Db Ab C C".split()
    pad, bass, keys = [], [], []
    for i, c in enumerate(P):
        r, v = C[c]
        t = i * 4
        pad += [(t, n, 3.9, 0.4) for n in v]
        bass += [(t, r, 2.2, 0.68), (t + 2.75, r, 0.9, 0.42)]
        keys += [(t + 1.5, n, 0.8, 0.36) for n in v]
    s.play(89, pad, 0.46, 0, 0.55, low=2400)
    s.play(32, bass, 0.88, 0, 0.04, low=800)
    s.play(4, keys, 0.52, -0.18, 0.4, low=3200)
    lead = tune("""r:1 C5:1 Eb5:1 F5:1 | Eb5:2 C5:2 | Ab4:1 C5:1 Eb5:2 | F5:3 r:1
      | r:1 C5:1 Eb5:1 Ab5:1 | G5:2 Eb5:2 | F5:1 Db5:1 Bb4:2 | C5:3 r:1
      | r:1 C5:1 Eb5:1 F5:1 | Eb5:2 C5:2 | Ab4:1 C5:1 Eb5:2 | F5:3 r:1
      | Ab5:1 G5:1 F5:1 Eb5:1 | F5:2 C5:2 | Db5:1 C5:1 Bb4:2 | C5:4
      | F5:2 Db5:2 | Eb5:1 C5:1 Ab4:2 | G4:1 Bb4:1 Eb5:2 | F5:3 r:1
      | F5:2 Db5:2 | Eb5:2 C5:2 | C5:4 | r:4""", vel=0.54)
    s.play(0, lead, 0.78, 0.14, 0.48, low=3000, loose=0.014)
    d = bars("x.......x.......", 36, 24, vel=0.55) + bars("....x.......x...", 37, 24, vel=0.32)
    s.play(40, d, 0.5, 0, 0.2, bank=128, low=5000)
    dust(s, 0.08)
    s.finish(-18.2, 1.1)


def hillfight():
    # Bascom Hill, snow, and somebody already winding up.
    s = Song("hillfight", 112, 96, swing=0.07, size=1.8, bright=6000)
    prog = "C F G C C F G G".split() + "Am F C G Am F G C".split() + "C F G C F G C C".split()
    T = {"C": [60, 64, 67], "F": [60, 65, 69], "G": [59, 62, 67], "Am": [57, 60, 64]}
    R = {"C": 36, "F": 41, "G": 43, "Am": 45}
    bass, keys = [], []
    for i, c in enumerate(prog):
        t = i * 4
        for k, n in enumerate([0, 0, 7, 0, 12, 0, 7, 5]):
            bass.append((t + k * 0.5, R[c] + n, 0.34, 0.9 if k % 2 == 0 else 0.58))
        keys += [(t + o, n, 0.55, 0.48) for n in T[c] for o in (0, 2)]
    s.play(33, bass, 0.9, 0, 0.03, low=1800)
    s.play(5, keys, 0.48, -0.3, 0.28, low=4800)
    lead = tune("""E5:1 G5:.5 C6:.5 G5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | G5:1 B5:1 D6:1 B5:1 | C6:2 G5:2
      | E5:1 G5:.5 C6:.5 G5:1 E5:1 | F5:1 A5:1 C6:2 | D6:1 B5:1 G5:1 D5:1 | G5:3 r:1
      | A5:1 E5:1 C5:1 E5:1 | F5:1 A5:1 C6:2 | E5:1 G5:1 C6:1 G5:1 | D5:1 G5:1 B5:2
      | A5:1 E5:1 C5:1 A4:1 | F5:1 A5:1 C6:2 | D6:1 B5:1 G5:1 B5:1 | C6:3 r:1
      | E5:1 G5:.5 C6:.5 G5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | G5:1 B5:1 D6:1 B5:1 | C6:2 G5:2
      | F5:1 A5:1 C6:2 | D6:1 B5:1 G5:2 | C6:1 G5:1 E5:1 C5:1 | C6:3 r:1""", vel=0.74)
    chip(s, lead, 0.5, 0.84, 0.04, 0.28, vibrato=0.02, decay=2.2, low=4500)
    d = bars("x.....x.x.......", 36, 24, vel=0.9) + bars("....x.......x...", 38, 24, vel=0.7)
    d += bars("x.o.x.o.x.x.x.o.", 42, 24, vel=0.38)
    d += [e for k in (2, 4, 6) for e in grid("x.xxX.X.", 38, start=32 * k - 2, vel=0.46)]
    s.play(8, d, 0.9, 0, 0.12, bank=128)
    s.finish(-17.4, 1.12)


SONGS = dict(
    terrace=terrace,
    state=state,
    gameday=gameday,
    langdon=langdon,
    snow=snow,
    quiet=quiet,
    nightwalk=nightwalk,
    lake=lake,
    race=race,
    hold=hold,
    lasertag=lasertag,
    lastbus=lastbus,
    sport=sport,
    sky=sky,
    rainday=rainday,
    hillfight=hillfight,
)
if __name__ == "__main__":
    for name, go in SONGS.items():
        if not ONLY or name in ONLY:
            go()
