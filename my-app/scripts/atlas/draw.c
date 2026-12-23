// The city from above and a little to the south, two pixels to the metre.
// gcc -O3 -march=native -ffast-math -o draw draw.c -lm
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned char u8;
static void *slurp(const char *d, const char *n, long *len) {
  char p[512]; snprintf(p, 512, "%s/%s.raw", d, n);
  FILE *f = fopen(p, "rb"); fseek(f, 0, 2); *len = ftell(f); rewind(f);
  void *m = malloc(*len + 16); if (fread(m, 1, *len, f) != (size_t)*len) exit(1); fclose(f); return m;
}
static int W, H, LW, LH; static float X0, Z0, S, K = .62f; static float *land;
static float lie(float x, float z) {
  float u = (x - X0) / 4, v = (z - Z0) / 4;
  u = fmaxf(0, fminf(LW - 1.01f, u)); v = fmaxf(0, fminf(LH - 1.01f, v));
  int i = u, j = v; u -= i; v -= j; float *q = land + j * LW + i;
  return (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[LW] * (1 - u) + q[LW + 1] * u) * v;
}
int main(int c, char **a) {
  const char *d = a[1]; X0 = atof(a[2]); Z0 = atof(a[3]); W = atoi(a[4]); H = atoi(a[5]); S = atof(a[6]); LW = atoi(a[7]); LH = atoi(a[8]);
  long n, m; float *P = slurp(d, "pos", &n), *U = slurp(d, "uv", &m); u8 *C = slurp(d, "col", &m), *F = slurp(d, "fx", &m);
  unsigned *I = slurp(d, "idx", &m); long tris = m / 12; land = slurp(d, "land", &m); u8 *img = slurp(d, "ground", &m);
  float *T = slurp(d, "trees", &m); long trees = m / 20;
  long N = (long)W * H;
  // What each pixel shows: how high it is, where on the ground, and whether it is upright.
  float *top = malloc(N * 4), *plan = calloc(N, 4), *gz = malloc(N * 4); u8 *what = calloc(N, 1);
  for (long i = 0; i < N; i++) top[i] = 0.02f, gz[i] = (float)(i / W);
  // Once straight down for the shadows, once leaning for the picture.
  for (int pass = 0; pass < 2; pass++) for (long t = 0; t < tris; t++) {
    unsigned *q = I + t * 3; u8 *fx = F + q[0] * 4; int kind = fx[0]; if (kind > 7) continue;
    float sx[3], sy[3], h[3], z[3], wx[3], wy[3], wz[3]; int off = 0;
    for (int k = 0; k < 3; k++) {
      float *p = P + q[k] * 3; wx[k] = p[0]; wy[k] = p[1]; wz[k] = p[2];
      h[k] = p[1] - lie(p[0], p[2]); if (h[k] > 130 || h[k] < -30) off = 1;
      sx[k] = (p[0] - X0) * S; z[k] = (p[2] - Z0) * S; sy[k] = z[k] - (pass ? h[k] * K * S : 0);
    }
    if (off) continue;
    float x0 = fminf(sx[0], fminf(sx[1], sx[2])), x1 = fmaxf(sx[0], fmaxf(sx[1], sx[2])), y0 = fminf(sy[0], fminf(sy[1], sy[2])), y1 = fmaxf(sy[0], fmaxf(sy[1], sy[2]));
    if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) continue;
    float ar = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]); if (fabsf(ar) < 1e-4f) continue;
    float ax = wx[1] - wx[0], ay = wy[1] - wy[0], az = wz[1] - wz[0], bx = wx[2] - wx[0], by = wy[2] - wy[0], bz = wz[2] - wz[0];
    float nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = sqrtf(nx * nx + ny * ny + nz * nz) + 1e-9f; nx /= l; ny /= l; nz /= l;
    if (pass && ny < 0 && ny > -.98f && nz < .02f) continue;
    // Flat outlines can be wound either way. Undersides are covered anyway.
    if (ny < -.98f) ny = -ny;
    float lit = ny > .9f ? 1.05f : fmaxf(.5f, .74f - nx * .16f + ny * .3f + nz * .04f);
    u8 *co = C + q[0] * 4; float glow = co[3] / 255.f;
    int i0 = fmaxf(0, floorf(x0)), i1 = fminf(W - 1, x1), j0 = fmaxf(0, floorf(y0)), j1 = fminf(H - 1, y1);
    for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) {
      float px = i + .5f, py = j + .5f;
      float u = ((px - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (py - sy[0])) / ar, v = ((sx[1] - sx[0]) * (py - sy[0]) - (px - sx[0]) * (sy[1] - sy[0])) / ar;
      if (u < -.001f || v < -.001f || u + v > 1.001f) continue;
      float hh = h[0] + (h[1] - h[0]) * u + (h[2] - h[0]) * v; long at = (long)j * W + i;
      if (!pass) { if (hh > plan[at]) plan[at] = hh; continue; }
      if (hh <= top[at]) continue;
      top[at] = hh; gz[at] = z[0] + (z[1] - z[0]) * u + (z[2] - z[0]) * v;
      // The city is painted for dusk. The map is drawn at noon.
      float r = 255 * powf(co[0] / 255.f, .68f), g = 255 * powf(co[1] / 255.f, .68f), b = 255 * powf(co[2] / 255.f, .72f), s = lit;
      if (hh < 1.1f && ny > .9f && b > g + 6 && b > r - 14) {
        // Violet tarmac and paving, brought into line with the other streets.
        float y = (r * .3f + g * .59f + b * .11f - 84) / 76; y = fmaxf(0, fminf(1.1f, y));
        r = 112 + 104 * y; g = 106 + 98 * y; b = 126 + 60 * y;
      }
      if (kind == 1 && ny < .5f) {
        float *A = U + q[0] * 2, *B = U + q[1] * 2, *D = U + q[2] * 2, fu = A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, fv = A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v;
        fu -= floorf(fu); fv -= floorf(fv);
        if (fu > .26f && fu < .74f && fv > .26f && fv < .8f) { int warm = ((int)(wx[0] * 3 + floorf(px / 5) * 7 + floorf(py / 5) * 13) % 5) == 0; r = r * .45f + .55f * (warm ? 255 : 84); g = g * .45f + .55f * (warm ? 224 : 112); b = b * .45f + .55f * (warm ? 150 : 150); }
      }
      if (kind == 2 || glow > .8f) s = fmaxf(s, 1);
      u8 *o = img + at * 3; o[0] = fminf(255, r * s); o[1] = fminf(255, g * s); o[2] = fminf(255, b * s);
      what[at] = kind == 3 ? 1 : hh > 1.2f ? 2 : 1;
    }
  }
  // Trees, as round crowns in three greens.
  for (long t = 0; t < trees; t++) {
    float *q = T + t * 5; int tile = q[4]; if (tile > 7) continue;
    float r = q[3] * .27f, cx = (q[0] - X0) * S, base = (q[2] - Z0) * S, up = fmaxf(0, q[1] - lie(q[0], q[2])) ;
    if (cx < 3 || cx > W - 3 || base < 3 || base > H - 3) continue;
    for (int j = -r * S; j <= r * S; j++) for (int i = -r * S; i <= r * S; i++) { long x = cx + i, y = base + j; if (i * i + j * j > r * r * S * S || x < 0 || y < 0 || x >= W || y >= H) continue; float hh = r * 2; if (plan[y * W + x] < hh) plan[y * W + x] = hh; }
    static const u8 leaf[8][3] = {{44,92,74},{38,84,70},{52,100,76},{96,150,74},{112,162,78},{84,140,76},{132,172,84},{104,154,92}};
    const u8 *g = leaf[tile & 7]; float cy = base - (up + r * 1.5f) * K * S; int pine = tile < 3;
    for (int j = -r * S * 1.5f; j <= r * S * 1.1f; j++) for (int i = -r * S; i <= r * S; i++) {
      float e = r * S, u = i / e, v = j / e, in;
      if (pine) { float w = (v + 1.5f) / 2.6f; in = fabsf(u) - w * .8f; } else in = u * u + v * v - 1 + .22f * sinf(atan2f(v, u) * 6 + t);
      if (in > 0) continue;
      long x = cx + i, y = cy + j; if (x < 0 || y < 0 || x >= W || y >= H) continue; long at = y * W + x; float hh = up + r * (1.6f - v * .6f);
      if (hh <= top[at]) continue;
      float s = u * .55f + v * .75f, k = s < -.45f ? 1.22f : s < .12f ? 1 : s < .6f ? .8f : .64f;
      if (((x * 7 + y * 13 + t) % 11) == 0) k *= .88f;
      top[at] = hh; gz[at] = base; what[at] = 3; for (int e = 0; e < 3; e++) img[at * 3 + e] = fminf(255, g[e] * k);
    }
  }
  // Late sun from the south west.
  u8 *out = malloc(N * 3);
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    long at = (long)j * W + i; float h = top[at], k = 1, z = gz[at] ;
    for (float s = 1.5f; s < 60; s += 1.f) { int x = i - s * .8f, y = z + s * .6f; if (x < 0 || y >= H) break; if (plan[(long)y * W + x] > h + .7f + s / S * .85f) { k = .66f; break; } }
    float e = 1;
    // Edges, where something stands clear of what is behind it.
    if (j > 0 && i > 0 && i < W - 1 && what[at] > 1) { float o = fminf(top[at - W], fminf(top[at - 1], top[at + 1])); if (h - o > 3.2f && what[at] == 2) e = .62f; }
    for (int q = 0; q < 3; q++) { float v = img[at * 3 + q] * k * e; if (k < 1) v = q == 2 ? v * 1.16f + 8 : q == 0 ? v * .98f : v; out[at * 3 + q] = fminf(255, v); }
  }
  char p[512]; snprintf(p, 512, "%s/out.raw", d); FILE *f = fopen(p, "wb"); fwrite(out, 3, N, f); fclose(f); return 0;
}
