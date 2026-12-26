// Which dark squares can be lit AT THE SAME TIME? Adds the ones that are harmless alone, group by group, and keeps a group
// as long as the network still solves every maze. A group that breaks it is cut in half until the culprit is found.
// Same arithmetic as net.js, in C because this takes thousands of runs.
//   gcc -O3 -march=native -ffast-math -fopenmp measure/together.c -o together -lm
//   ./together input.txt SEED SECONDS MAZES                            (input.txt comes from measure/together.js)
//   ./together input.txt SEED SECONDS MAZES drawings.txt PART PARTS    tries whole drawings instead
#include <math.h>
#include <omp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define N 512
#define LOOPS 1415
typedef struct { double e0[7][12], e1[3][12], q[12][8], k[12][8], v[12][12], o[12][12], w1[12][9], b1[9], w2[9][12], b2[12], w[12][7], b[7]; } Net;
static const char SIGNS[] = "\0#\n oSG";
static double base[928], pale;
static char (*mazes)[N];
static int many, n;

static void head(int dk, int dv, double (*Q)[N], double (*K)[N], double (*V)[N], double (*M)[N], int back) {
  const double root = sqrt(dk);
  double s[N], w[N];
  for (int i = 0; i < n; i++) {
    const int m = back ? i + 1 : n;
    if (!back && i) {
      int same = 1;
      for (int d = 0; d < dk; d++) same &= Q[d][i] == Q[d][i - 1];
      if (same) { for (int v = 0; v < dv; v++) M[v][i] = M[v][i - 1]; continue; }
    }
    double top = -1e300, sum = 0;
    for (int d = 0; d < dk; d++) {
      const double x = Q[d][i] / root, *k = K[d];
      if (d) {
#pragma omp simd
        for (int j = 0; j < m; j++) s[j] += x * k[j];
      } else {
#pragma omp simd
        for (int j = 0; j < m; j++) s[j] = x * k[j];
      }
    }
#pragma omp simd reduction(max : top)
    for (int j = 0; j < m; j++) top = s[j] > top ? s[j] : top;
#pragma omp simd reduction(+ : sum)
    for (int j = 0; j < m; j++) { const double y = s[j] - top; w[j] = exp(y > -700 ? y : -700); sum += w[j]; }
    for (int v = 0; v < dv; v++) {
      const double *y = V[v];
      double x = 0;
#pragma omp simd reduction(+ : x)
      for (int j = 0; j < m; j++) x += w[j] * y[j];
      M[v][i] = x / sum;
    }
  }
}
static void times(const double *t, int rows, int cols, double (*from)[N], double (*to)[N]) {
  for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
    const double x = t[r * cols + c], *a = from[r];
    double *b = to[c];
    if (x != 0)
#pragma omp simd
      for (int i = 0; i < n; i++) b[i] += a[i] * x;
  }
}
static void run(const double *weights, const char *text, char *out) {
  const Net *t = (const Net *)weights;
  double h[12][N], Q[8][N], K[8][N], V[12][N], M[12][N], F[9][N];
  for (int i = 0; i < n; i++) for (int c = 0; c < 12; c++) h[c][i] = t->e0[text[i] % 7][c] + t->e1[i == 0 ? 0 : i % 2 ? 1 : 2][c];
  for (int loop = 0; loop < LOOPS; loop++) {
    memset(Q, 0, sizeof Q); memset(K, 0, sizeof K); memset(V, 0, sizeof V);
    times(t->q[0], 12, 8, h, Q); times(t->k[0], 12, 8, h, K); times(t->v[0], 12, 12, h, V);
    head(1, 6, Q, K, V, M, 1); head(2, 4, Q + 1, K + 1, V + 6, M + 6, 1); head(5, 2, Q + 3, K + 3, V + 10, M + 10, 0);
    times(t->o[0], 12, 12, M, h);
    for (int c = 0; c < 9; c++) for (int i = 0; i < n; i++) F[c][i] = t->b1[c];
    times(t->w1[0], 12, 9, h, F);
    for (int c = 0; c < 9; c++) for (int i = 0; i < n; i++) F[c][i] = F[c][i] > 0 ? F[c][i] : 0;
    times(t->w2[0], 9, 12, F, h);
    for (int c = 0; c < 12; c++) for (int i = 0; i < n; i++) h[c][i] += t->b2[c];
  }
  for (int i = 0; i < n; i++) {
    int best = 0;
    double most = -1e300;
    for (int c = 0; c < 7; c++) { double x = t->b[c]; for (int r = 0; r < 12; r++) x += h[r][i] * t->w[r][c]; if (x > most) most = x, best = c; }
    out[i] = SIGNS[best];
  }
}
// Exactly one shortest way marked and nothing else touched?
static int right(const char *text, const char *out) {
  int far[2][N], line[N], s = strchr(text, 'S') - text, g = strchr(text, 'G') - text, marks = 0, wide = strchr(text, '\n') - text + 1;
  for (int i = 0; i < n; i++) if (out[i] == 'o' && text[i] == ' ') marks++; else if (out[i] != text[i]) return 0;
  for (int only = 0; only < 2; only++) {
    int a = 0, b = 1;
    for (int i = 0; i < n; i++) far[only][i] = -1;
    far[only][line[0] = s] = 0;
    while (a < b) {
      const int i = line[a++], to[4] = { i - 1, i + 1, i - wide, i + wide };
      for (int d = 0; d < 4; d++) { const int j = to[d]; if (j >= 0 && j < n && far[only][j] < 0 && text[j] != '#' && text[j] != '\n' && (!only || j == g || out[j] == 'o')) { far[only][j] = far[only][i] + 1; line[b++] = j; } }
    }
  }
  return far[1][g] == far[0][g] && marks == far[0][g] - 1;
}
static int solves(const double *weights, int from, int count, int stop) {
  int good = 0, bad = 0;
#pragma omp parallel for schedule(dynamic, 1) reduction(+ : good)
  for (int m = from; m < from + count; m++) {
    int halt;
#pragma omp atomic read
    halt = bad;
    if (stop && halt) continue;
    char out[N];
    run(weights, mazes[m], out);
    if (right(mazes[m], out)) good++;
    else {
#pragma omp atomic write
      bad = 1;
    }
  }
  return good;
}
static double now[928], limit;
static int tests, lit, use;
static void add(const int *list, int count) {
  if (!count) return;
  if (omp_get_wtime() > limit) { printf("untried"); for (int i = 0; i < count; i++) printf(" %d", list[i]); puts(""); return; }
  for (int i = 0; i < count; i++) now[list[i]] = pale;
  tests++;
  if (solves(now, 0, use, 1) == use) { lit += count; printf("lit"); for (int i = 0; i < count; i++) printf(" %d", list[i]); puts(""); fflush(stdout); return; }
  for (int i = 0; i < count; i++) now[list[i]] = 0;
  if (count == 1) { printf("not %d\n", list[0]); return; }
  add(list, count / 2);
  add(list + count / 2, count - count / 2);
}
int main(int count, char **a) {
  FILE *f = fopen(a[1], "r");
  int free_ones[928], first, total;
  unsigned seed = atoi(a[2]);
  use = atoi(a[4]);
  for (int i = 0; i < 928; i++) if (fscanf(f, "%lf", base + i) != 1) return 1;
  if (fscanf(f, "%lf %d %d", &pale, &first, &total) != 3) return 1;
  for (int i = 0; i < total; i++) if (fscanf(f, "%d", free_ones + i) != 1) return 1;
  if (fscanf(f, "%d", &many) != 1 || fgetc(f) != 10) return 1;
  mazes = malloc(many * sizeof *mazes);
  for (int m = 0; m < many; m++) { if (!fgets(mazes[m], N, f)) return 1; mazes[m][strcspn(mazes[m], "\n")] = 0; for (char *c = mazes[m]; *c; c++) if (*c == '/') *c = '\n'; }
  n = strlen(mazes[0]);
  // STRESS=1.25 lights the squares a quarter stronger than the picture does. A drawing that survives that has room to spare.
  if (getenv("STRESS")) pale *= atof(getenv("STRESS"));
  double t = omp_get_wtime();
  limit = t + atof(a[3]);
  printf("untouched: %d of %d, %.2f s\n", solves(base, 0, use, 0), use, omp_get_wtime() - t);
  for (int i = total - 1; i > first; i--) { seed = seed * 1103515245u + 12345u; const int j = first + (seed >> 8) % (i - first + 1), x = free_ones[i]; free_ones[i] = free_ones[j]; free_ones[j] = x; }
  memcpy(now, base, sizeof base);
  if (count > 5) {
    // Whole drawings instead: every line of the file is a name, a count and the squares that get lit.
    FILE *g = fopen(a[5], "r");
    char name[64];
    int size, k = 0, part = atoi(a[6]), parts = atoi(a[7]);
    while (fscanf(g, "%63s %d", name, &size) == 2) {
      memcpy(now, base, sizeof base);
      for (int i = 0, x; i < size; i++) if (fscanf(g, "%d", &x) == 1) now[x] = pale;
      if (k++ % parts != part || omp_get_wtime() > limit) continue;
      const int good = solves(now, 0, use, 1);
      // With 60 mazes count them all, with more stop at the first one it gets wrong.
      if (good == use) { const more = solves(now, use, many - use, many > 60); printf(more == many - use || many <= 60 ? "drawing %s %d of %d\n" : "drawing %s failed after %d of %d\n", name, use + more, many); }
      else printf("broken %s\n", name);
      fflush(stdout);
    }
    return 0;
  }
  add(free_ones, first);
  for (int i = first; i < total; i += 10) add(free_ones + i, total - i < 10 ? total - i : 10);
  printf("together,%s,%d lit,%d tests,%.0f s\n", a[2], lit, tests, omp_get_wtime() - t);
  printf("new mazes: %d of %d\n", solves(now, use, many - use, 0), many - use);
}
