"""Cuts the untouched pictures from shoot.py -r<folder> down to the three sizes the
site uses: b/ for the big screen, the plain one, and s/ for tiles.

    python3 scripts/studio/keep.py /tmp/big [names to leave out]"""
import cv2, glob, os, sys
R = "public/imgs/explore/"
os.makedirs(R + "b", exist_ok=True)
for f in sorted(glob.glob(sys.argv[1] + "/*.png")):
    n = os.path.basename(f)[:-4]
    if n in sys.argv[2:]: continue
    i = cv2.imread(f)
    for folder, w, h, q in (("b/", 1664, 936, 80), ("", 832, 468, 84), ("s/", 416, 234, 82)):
        t = i if i.shape[1] == w else cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA)
        cv2.imwrite(R + folder + n + ".webp", t, [cv2.IMWRITE_WEBP_QUALITY, q])
