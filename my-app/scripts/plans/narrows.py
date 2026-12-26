# Picnic Point is one piece of land. The shoreline data dropped the Narrows, where
# it is about thirty metres across, and left the tip an island. This draws it back
# into public/map/madison.png. Run it again after shoreline.py.
import cv2, numpy as np
P = "public/map/madison.png"
i = cv2.imread(P)
px = lambda x, z: (int(round((x + 3600) / 2.5)), int(round((z + 1800) / 2.5)))
land = (i[:, :, 2] > 127).astype(np.uint8) * 255
line = np.array([px(-2592 + x, -1604 + z) for x, z in
                 [(-300, 226), (-262, 206), (-240, 192), (-218, 176), (-196, 164), (-168, 150), (-140, 128)]])
cv2.polylines(land, [line], False, 255, 13)
x0, z0 = px(-2960, -1480)
x1, z1 = px(-2700, -1340)
box = np.s_[z0:z1, x0:x1]
soft = cv2.GaussianBlur(land, (5, 5), 0)
far = np.minimum(cv2.distanceTransform((land > 127).astype(np.uint8), cv2.DIST_L2, 5) * 2.5, 255).astype(np.uint8)
new = (land > 0) & (i[:, :, 2] < 250)
i[box + (2,)] = np.maximum(i[box + (2,)], soft[box])
i[box + (1,)] = np.maximum(i[box + (1,)], far[box])
b = i[box + (0,)]
b[(land[box] > 0) & (b == 0)] = 128
cv2.imwrite(P, i, [cv2.IMWRITE_PNG_COMPRESSION, 9])
