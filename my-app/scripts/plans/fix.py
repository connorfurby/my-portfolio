"""Outlines put right by hand, by number, after make.py has done its part.

Run from the app folder:  python3 scripts/plans/fix.py
Rewrites public/map/madison.bin in place. Running it twice changes nothing.
"""
import struct
import numpy as np

FIX = {
    # What is left of the Hub's block outside the Hub: the white fronts on
    # Gilman. make.py had cut it into a wedge that stuck out over Frances.
    977: [(-917.4, 76.8), (-917.2, 81.5), (-909.4, 89.8), (-907.2, 89.5), (-901.7, 95.5), (-901.7, 98.8),
          (-895.4, 104.5), (-880.2, 91.2), (-880.7, 89.0), (-890.0, 78.5), (-904.5, 63.0), (-917.4, 75.6)],
}
name = "public/map/madison.bin"
b = open(name, "rb").read()
many, trees = struct.unpack_from("<HH", b)
at, out = 4, bytearray(b[:4])
for i in range(many):
    n, spec = b[at], b[at + 1]
    tall = struct.unpack_from("<H", b, at + 2)[0]
    p = np.frombuffer(b, "<i2", 2 * n, at + 4).reshape(-1, 2)
    at += 4 + 4 * n
    if i in FIX:
        q = np.array(FIX[i])
        if np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]) < 0:
            q = q[::-1]
        p = np.round(q * 4).astype("<i2")
    out += struct.pack("<BBH", len(p), spec, tall) + p.astype("<i2").tobytes()
open(name, "wb").write(out + b[at:])
