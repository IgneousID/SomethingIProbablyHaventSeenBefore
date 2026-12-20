// util.js: small helpers shared by the scenes. Randomness is seeded so every
// visit draws the same land.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1D value noise, -1..1.
export function noise1(seed) {
  const r = rng(seed);
  const N = 1024;
  const v = new Float32Array(N);
  for (let i = 0; i < N; i++) v[i] = r() * 2 - 1;
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = v[((i % N) + N) % N];
    const b = v[(((i + 1) % N) + N) % N];
    const u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  };
}

export function fbm(n, x, oct = 4) {
  let s = 0, a = 1, f = 1, t = 0;
  for (let i = 0; i < oct; i++) { s += a * n(x * f + i * 17.3); t += a; a *= 0.5; f *= 2.03; }
  return s / t;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Mix two #rrggbb colours. Returns an rgb() string.
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
export function rgba(c, a) {
  const A = hex(c);
  return `rgba(${A[0]},${A[1]},${A[2]},${a})`;
}

// A ridge line filled down to `bottom`. Returns the height function so trees
// can stand on it.
export function ridge(p, { x0, x1, base, amp, freq, seed, bottom, step = 4, oct = 4, peaky = 0, flat = null }) {
  const n = noise1(seed);
  const h = (x) => {
    let v = fbm(n, x * freq, oct);
    if (peaky) v = lerp(v, 1 - Math.abs(v) * 2, peaky);
    let y = base - amp * v;
    if (flat) y = lerp(y, flat.y, flat.w(x));
    return y;
  };
  p.moveTo(x0, bottom);
  for (let x = x0; x <= x1 + step; x += step) p.lineTo(x, h(x));
  p.lineTo(x1 + step, bottom);
  p.closePath();
  return h;
}

// A pine silhouette standing at (x, y).
export function pine(p, x, y, h, w, r = Math.random) {
  const k = 4 + Math.floor(r() * 3);
  const top = y - h;
  const body = h * 0.92;
  const lean = (r() - 0.5) * w * 0.08;
  const pts = [];
  for (let i = 1; i <= k; i++) {
    const yy = top + (body * i) / k;
    const ww = (w * 0.5 * i) / k * (0.85 + r() * 0.3);
    pts.push([ww, yy]);
  }
  p.moveTo(x + lean, top);
  for (let i = 0; i < k; i++) {
    const [ww, yy] = pts[i];
    p.lineTo(x + ww, yy);
    if (i < k - 1) p.lineTo(x + ww * 0.34, yy - (body / k) * 0.08);
  }
  const tw = Math.max(1, w * 0.06);
  p.lineTo(x + tw, top + body);
  p.lineTo(x + tw, y + 3);
  p.lineTo(x - tw, y + 3);
  p.lineTo(x - tw, top + body);
  for (let i = k - 1; i >= 0; i--) {
    const [ww, yy] = pts[i];
    p.lineTo(x - ww, yy);
    if (i > 0) p.lineTo(x - pts[i - 1][0] * 0.34, pts[i - 1][1] - (body / k) * 0.08);
  }
  p.closePath();
}

// Pre-rendered soft glow, drawn with drawImage (much cheaper than shadowBlur).
const glowCache = new Map();
export function glow(color, size = 64) {
  const key = color + size;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, color);
  grd.addColorStop(0.25, color.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.45})`));
  grd.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  glowCache.set(key, c);
  return c;
}
export function drawGlow(ctx, sprite, x, y, r, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

export function vGrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
