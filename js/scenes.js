// scenes.js: the five places. Each one is drawn from vector paths built once
// per screen size, then moved per frame. Each has one small thing to do that
// mirrors the project it holds.
//
//   trailhead  About    Where the road ends. Sweep a headlamp to find cairns.
//   tepui      DFW      By air only. Hold to call 250 swifts (250 travelers).
//   bayou      Co-op    By water only. Connect dark homes to local helpers.
//   canyon     HeatWise On foot only. Drag the sun and watch the heat risk.
//   signal     Contact  A lookout on the ridge. Click the sky to send a flare.

import { rng, noise1, fbm, ridge, pine, lerp, clamp, smooth, mix, rgba, glow, drawGlow, vGrad } from './util.js';

const TAU = Math.PI * 2;
const withLayer = (g, off, d, fn) => {
  const o = off(d);
  g.save();
  g.translate(o.x, o.y);
  fn(o);
  g.restore();
};
const span = (env) => ({ X0: -env.W * 1.15, X1: env.W * 2.15 });
const kOf = (env) => clamp(Math.min(env.vh / 860, env.vw / 900), 0.55, 1.4);
const ellipseTo = (p, x, y, rx, ry) => { p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, 0, 0, TAU); };

function fireflies(n, r, box) {
  return Array.from({ length: n }, () => ({
    x: lerp(box.x0, box.x1, r()), y: lerp(box.y0, box.y1, r()),
    ph: r() * TAU, sp: 0.3 + r() * 0.6, ax: 10 + r() * 26, ay: 6 + r() * 14,
  }));
}
function drawFireflies(g, list, t, sprite, size) {
  for (const f of list) {
    const a = clamp(0.5 + 0.5 * Math.sin(t * f.sp * 2.2 + f.ph * 3)) ** 2;
    if (a < 0.03) continue;
    const x = f.x + Math.sin(t * f.sp + f.ph) * f.ax;
    const y = f.y + Math.cos(t * f.sp * 0.8 + f.ph) * f.ay;
    drawGlow(g, sprite, x, y, size, a);
  }
}

/* ------------------------------------------------------------------ */
/* Trailhead: where the road ends                                      */
/* ------------------------------------------------------------------ */
const trailhead = {
  id: 'trailhead', access: 'foot', ink: '#f4e7cf', mem: { found: new Set() },
  build(env) {
    const { W, H, vh, vw, cx, x0, x1 } = env;
    const { X0, X1 } = span(env);
    const k = kOf(env);
    const R = rng(11);
    const s = { k };
    s.stars = Array.from({ length: 190 }, () => ({ x: lerp(-W * 0.2, W * 1.2, R()), y: R() ** 1.4 * vh * 0.52, r: 0.4 + R() * 1.1, ph: R() * TAU }));
    s.moon = { x: cx - vw * 0.16, y: vh * 0.16, r: 15 * k };

    s.far = new Path2D();
    ridge(s.far, { x0: X0, x1: X1, base: vh * 0.58, amp: vh * 0.2, freq: 1 / 240, seed: 3, bottom: H + 40, peaky: 0.75, oct: 5 });

    s.mid = new Path2D();
    const hm = ridge(s.mid, { x0: X0, x1: X1, base: vh * 0.655, amp: vh * 0.08, freq: 1 / 300, seed: 5, bottom: H + 40 });
    for (let x = X0; x < X1; x += (7 + R() * 9) * k) { const h = (12 + R() * 15) * k; pine(s.mid, x, hm(x) + 3, h, h * 0.42, R); }

    s.forest = new Path2D();
    const hf = ridge(s.forest, { x0: X0, x1: X1, base: vh * 0.735, amp: vh * 0.04, freq: 1 / 220, seed: 8, bottom: H + 40 });
    for (let x = X0; x < X1; x += (9 + R() * 12) * k) { const h = (30 + R() * 38) * k; pine(s.forest, x, hf(x) + 4, h, h * 0.4, R); }

    s.near = new Path2D();
    const hn = ridge(s.near, { x0: X0, x1: X1, base: vh * 0.815, amp: vh * 0.014, freq: 1 / 500, seed: 9, bottom: H + 40 });
    for (let x = X0; x < X1; x += (22 + R() * 40) * k) {
      if (Math.abs(x - cx) < vw * 0.2) continue;
      const h = vh * (0.18 + R() * 0.3);
      pine(s.near, x, hn(x) + 6, h, h * 0.38, R);
    }
    // The tree line the road runs into.
    for (let x = cx - vw * 0.26; x < cx + vw * 0.26; x += (8 + R() * 12) * k) {
      const h = vh * (0.05 + R() * 0.07);
      pine(s.near, x, hn(x) + 6, h, h * 0.42, R);
    }

    // The road, in perspective, ending at the trees.
    const yEnd = vh * 0.84;
    s.road = { ex: cx - vw * 0.02, ew: vw * 0.035, bx: cx - vw * 0.2, bw: vw * 0.27, yEnd, yB: Math.max(vh, H * 0.6) };
    s.sign = { x: s.road.ex + s.road.ew + vw * 0.05, y: yEnd + 4 * k };

    s.cairns = [
      { id: 'dfw', x: cx - vw * 0.36, y: vh * 0.905, place: 'The Tepui', work: 'DFW Consumer Council' },
      { id: 'co-op', x: cx + vw * 0.2, y: vh * 0.955, place: 'The Bayou', work: 'Cooperative Connections' },
      { id: 'heatwise', x: cx + vw * 0.39, y: vh * 0.865, place: 'The Canyon', work: 'HeatWise' },
    ];
    s.grass = Array.from({ length: 170 }, () => ({ x: lerp(x0 - 40, x1 + 40, R()), y: lerp(vh * 0.83, vh * 1.02, R() ** 0.8), h: (5 + R() * 9) * k, ph: R() * TAU }));
    s.flies = fireflies(24, R, { x0: x0, x1: x1, y0: vh * 0.72, y1: vh * 0.95 });
    s.lamp = { x: s.sign.x, y: vh * 0.88 };
    s.sky = null;
    return s;
  },
  lampTarget(env, s, ptr) {
    if (ptr.inside && env.t - ptr.last < 4) return { x: ptr.x, y: ptr.y };
    return { x: env.cx + env.vw * 0.3 * Math.sin(env.t * 0.35), y: env.vh * 0.89 + env.vh * 0.035 * Math.cos(env.t * 0.6) };
  },
  update(dt, env, s, ptr) {
    const tg = this.lampTarget(env, s, ptr);
    const f = 1 - Math.exp(-dt * 9);
    s.lamp.x = lerp(s.lamp.x, tg.x, f);
    s.lamp.y = lerp(s.lamp.y, tg.y, f);
    const R = 170 * s.k;
    s.lit = s.cairns.map((c) => smooth(R * 1.05, R * 0.3, Math.hypot(s.lamp.x - c.x, s.lamp.y - c.y)));
    s.lit.forEach((v, i) => { if (v > 0.55) this.mem.found.add(s.cairns[i].id); });
    const n = this.mem.found.size;
    const hover = this.hit(ptr, s);
    s.hud = hover ? `Cairn: ${hover.place}. Click to go.`
      : n === 0 ? 'Sweep your headlamp. Three cairns mark the way.'
      : n < 3 ? `Cairns found: ${n} of 3. Click one to go.`
      : 'All three found. Click a cairn to go.';
  },
  hit(ptr, s) {
    if (!ptr.inside || !s.cairns) return null;
    const o = s.off ? s.off(1) : { x: 0, y: 0 };
    return s.cairns.find((c) => Math.hypot(ptr.x - c.x - o.x, ptr.y - c.y + 14 * s.k - o.y) < 32 * s.k) || null;
  },
  cursor(ptr, env, s) { return this.hit(ptr, s) ? 'pointer' : 'crosshair'; },
  down(ptr, env, s, api) { const c = this.hit(ptr, s); if (c) api.navigate(c.id); },
  draw(g, env, s, off) {
    const { W, H, vh, vw, t } = env;
    const k = s.k;
    withLayer(g, off, 0.02, () => {
      const sky = vGrad(g, 0, vh * 0.7, [[0, '#121a35'], [0.35, '#2a305e'], [0.62, '#695884'], [0.86, '#d68f78'], [1, '#f1b789']]);
      g.fillStyle = sky;
      g.fillRect(-W, -60, W * 3, H + 120);
      g.fillStyle = '#fff6e6';
      for (const st of s.stars) {
        g.globalAlpha = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.3 + st.ph))) * (1 - st.y / (vh * 0.6));
        g.fillRect(st.x, st.y, st.r, st.r);
      }
      g.globalAlpha = 1;
      drawGlow(g, glow('rgba(255,240,210,0.5)'), s.moon.x, s.moon.y, s.moon.r * 6, 0.5);
      g.fillStyle = '#f6ecd6';
      g.beginPath(); g.arc(s.moon.x, s.moon.y, s.moon.r, 0, TAU); g.fill();
      g.fillStyle = sky;
      g.beginPath(); g.arc(s.moon.x + s.moon.r * 0.45, s.moon.y - s.moon.r * 0.2, s.moon.r * 0.92, 0, TAU); g.fill();
    });
    withLayer(g, off, 0.12, () => { g.fillStyle = '#6a6e94'; g.fill(s.far); });
    withLayer(g, off, 0.2, () => {
      g.fillStyle = vGrad(g, vh * 0.5, vh * 0.68, [[0, 'rgba(235,170,140,0)'], [0.6, 'rgba(235,170,140,0.32)'], [1, 'rgba(235,170,140,0)']]);
      g.fillRect(-W, vh * 0.5, W * 3, vh * 0.18);
    });
    withLayer(g, off, 0.35, () => { g.fillStyle = '#474c71'; g.fill(s.mid); });
    withLayer(g, off, 0.45, () => {
      g.fillStyle = vGrad(g, vh * 0.62, vh * 0.76, [[0, 'rgba(150,130,170,0)'], [0.5, 'rgba(150,130,170,0.22)'], [1, 'rgba(150,130,170,0)']]);
      g.fillRect(-W, vh * 0.62, W * 3, vh * 0.14);
    });
    withLayer(g, off, 0.65, () => { g.fillStyle = '#2c3051'; g.fill(s.forest); });
    withLayer(g, off, 1, () => {
      g.fillStyle = '#181b2f';
      g.fill(s.near);
      // Road
      const r = s.road;
      g.fillStyle = '#272939';
      g.beginPath();
      g.moveTo(r.bx - r.bw, r.yB);
      g.lineTo(r.ex - r.ew, r.yEnd);
      const n = 7;
      for (let i = 1; i < n; i++) g.lineTo(lerp(r.ex - r.ew, r.ex + r.ew, i / n), r.yEnd + (i % 2 ? 3 : -1) * k);
      g.lineTo(r.ex + r.ew, r.yEnd);
      g.lineTo(r.bx + r.bw, r.yB);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(210,200,190,0.28)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(r.bx - r.bw * 0.93, r.yB); g.lineTo(r.ex - r.ew * 0.8, r.yEnd + 2);
      g.moveTo(r.bx + r.bw * 0.93, r.yB); g.lineTo(r.ex + r.ew * 0.8, r.yEnd + 2);
      g.stroke();
      g.fillStyle = 'rgba(230,190,80,0.55)';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) ** 1.7, b = a + 0.045 * (1 - a * 0.6);
        const yA = lerp(r.yB, r.yEnd, a), yB = lerp(r.yB, r.yEnd, Math.min(b, 0.97));
        const xA = lerp(r.bx, r.ex, a), xB = lerp(r.bx, r.ex, Math.min(b, 0.97));
        const w = lerp(3.2, 0.8, a) * k;
        g.beginPath(); g.moveTo(xA - w, yA); g.lineTo(xB - w * 0.7, yB); g.lineTo(xB + w * 0.7, yB); g.lineTo(xA + w, yA); g.fill();
      }
      // ROAD ENDS sign
      const sg = s.sign, ph = 62 * k, bw = 64 * k, bh = 26 * k;
      g.fillStyle = '#3a3128';
      g.fillRect(sg.x - 2 * k, sg.y - ph, 4 * k, ph);
      g.fillStyle = '#c9a63f';
      g.fillRect(sg.x - bw / 2, sg.y - ph - bh, bw, bh);
      g.strokeStyle = '#1b1a17'; g.lineWidth = 1.4 * k;
      g.strokeRect(sg.x - bw / 2 + 2.5 * k, sg.y - ph - bh + 2.5 * k, bw - 5 * k, bh - 5 * k);
      g.fillStyle = '#1b1a17';
      g.font = `700 ${9.5 * k}px "IBM Plex Mono", monospace`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ROAD ENDS', sg.x, sg.y - ph - bh / 2 + 0.5);
      // Object markers at the end of the asphalt
      for (const sx of [r.ex - r.ew * 0.9, r.ex + r.ew * 0.9]) {
        g.fillStyle = '#3a3128'; g.fillRect(sx - 1.2 * k, r.yEnd - 18 * k, 2.4 * k, 18 * k);
        g.fillStyle = '#c4473a';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(sx, r.yEnd - 16 * k + i * 4.2 * k, 1.5 * k, 0, TAU); g.fill(); }
      }
      // Cairns, faint until the headlamp finds them
      s.cairns.forEach((c, i) => {
        const lit = s.lit ? s.lit[i] : 0;
        g.globalAlpha = 0.22 + 0.78 * lit;
        g.fillStyle = mix('#3c3b4a', '#a59d92', lit);
        let y = c.y;
        [15, 12, 9, 6.5].forEach((w, j) => {
          const rw = w * k, rh = rw * 0.52;
          g.beginPath(); g.ellipse(c.x + (j % 2 ? 1.5 : -1) * k, y - rh, rw, rh, 0, 0, TAU); g.fill();
          y -= rh * 1.75;
        });
        g.globalAlpha = 1;
        if (lit > 0.25) {
          g.globalAlpha = smooth(0.25, 0.8, lit);
          g.fillStyle = '#f4e7cf';
          g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          g.font = `500 ${10.5 * k}px "IBM Plex Mono", monospace`;
          g.fillText(`→ ${c.place.toUpperCase()}`, c.x, y - 16 * k);
          g.font = `italic 400 ${13 * k}px Fraunces, Georgia, serif`;
          g.fillText(c.work, c.x, y - 2 * k);
          g.globalAlpha = 1;
        }
      });
      // Grass
      g.strokeStyle = '#2b3048';
      g.lineWidth = 1.2;
      g.beginPath();
      for (const gr of s.grass) {
        const sway = Math.sin(t * 1.4 + gr.ph) * 0.12;
        for (let j = -1; j <= 1; j++) {
          g.moveTo(gr.x + j * 2, gr.y);
          g.lineTo(gr.x + j * 3 + Math.sin(sway + j * 0.4) * gr.h, gr.y - gr.h * (1 - Math.abs(j) * 0.25));
        }
      }
      g.stroke();
    });
    withLayer(g, off, 0.9, () => drawFireflies(g, s.flies, t, glow('rgba(226,255,150,0.95)', 32), 7 * k));
    // Headlamp: warm light pooled on the ground and trees.
    const o = off(1);
    g.save();
    g.translate(o.x, o.y);
    g.clip(s.near);
    const L = { x: s.lamp.x - o.x, y: s.lamp.y - o.y };
    const R = 170 * k;
    const grd = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, R);
    grd.addColorStop(0, 'rgba(255,226,170,0.36)');
    grd.addColorStop(0.45, 'rgba(255,205,150,0.13)');
    grd.addColorStop(1, 'rgba(255,205,150,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = grd;
    g.fillRect(L.x - R, L.y - R, R * 2, R * 2);
    g.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Tepui: by air only. 250 swifts = 250 travelers.                      */
/* ------------------------------------------------------------------ */
function tepuiShape(p, xl, xr, top, base, seed) {
  const n = noise1(seed);
  const w = xr - xl, H = base - top;
  const steps = 30;
  // Sheer cliffs with stepped ledges, spreading into talus near the bottom.
  const side = (f, o) => (1 - smooth(0, 0.5, f)) * w * 0.2 + Math.round(n(f * 7 + o) * 2.2) * w * 0.014 + n(f * 31 + o * 3) * w * 0.006;
  p.moveTo(xl - side(0, 0), base);
  for (let i = 0; i <= steps; i++) { const f = i / steps; p.lineTo(xl - side(f, 0), lerp(base, top, f) + (f > 0.97 ? H * 0.006 : 0)); }
  for (let x = xl; x <= xr; x += 4) {
    const e = Math.min(x - xl, xr - x);
    const y = top + (1 - smooth(0, w * 0.07, e)) * H * 0.025 + n(x * 0.015 + 40) * H * 0.012 - Math.abs(n(x * 0.08)) * 4;
    p.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) { const f = i / steps; p.lineTo(xr + side(f, 50), lerp(base, top, f)); }
  p.closePath();
}
function cloudBand(p, X0, X1, top, rMin, rMax, bottom, r) {
  for (let x = X0; x < X1; x += rMin * 0.9) {
    const rr = lerp(rMin, rMax, r());
    ellipseTo(p, x, top + rr * 0.55 + r() * rMin * 0.4, rr, rr * 0.62);
  }
  p.rect(X0, top + rMax * 0.5, X1 - X0, bottom - top);
}

const tepui = {
  id: 'tepui', access: 'air', ink: '#252b3a', mem: { answered: false },
  build(env) {
    const { W, H, vh, vw, cx } = env;
    const { X0, X1 } = span(env);
    const k = kOf(env);
    const R = rng(23);
    const s = { k };
    s.sun = { x: cx - vw * 0.3, y: vh * 0.6 };
    s.far = new Path2D();
    for (let x = X0; x < X1; x += vw * (0.3 + R() * 0.2)) {
      const w = vw * (0.1 + R() * 0.16);
      tepuiShape(s.far, x, x + w, vh * (0.43 + R() * 0.12), vh * 0.85, 100 + Math.round(x));
    }
    s.cloudFar = new Path2D();
    cloudBand(s.cloudFar, X0, X1, vh * 0.66, 22 * k, 52 * k, H + 60, R);
    const m = { xl: cx - vw * 0.08, xr: cx + vw * 0.4, top: vh * 0.27 };
    s.main = new Path2D();
    tepuiShape(s.main, m.xl, m.xr, m.top, H + 60, 7);
    s.mainBox = m;
    s.stripes = new Path2D();
    for (let i = 0; i < 46; i++) {
      const x = lerp(m.xl + 6, m.xr - 6, R());
      const w = 1 + R() * 5;
      const y0 = m.top + R() * vh * 0.06;
      s.stripes.rect(x, y0, w, vh * (0.2 + R() * 0.5));
    }
    s.veg = new Path2D();
    for (let x = m.xl - 4; x < m.xr + 4; x += 4 + R() * 5) ellipseTo(s.veg, x, m.top - 5 - R() * 4, 4 + R() * 6, 3 + R() * 4);
    s.falls = { x: lerp(m.xl, m.xr, 0.24), top: m.top - 2, bottom: vh * 0.77 };
    s.left = new Path2D();
    tepuiShape(s.left, cx - vw * 0.66, cx - vw * 0.27, vh * 0.45, H + 60, 31);
    s.cloudNear = new Path2D();
    cloudBand(s.cloudNear, X0, X1, vh * 0.79, 40 * k, 92 * k, H + 60, R);
    s.wisps = Array.from({ length: 9 }, () => ({ x: lerp(X0 * 0.3, X1 * 0.6, R()), y: vh * (0.9 + R() * 0.1), rx: vw * (0.12 + R() * 0.2), ry: vh * (0.04 + R() * 0.04) }));

    // Swifts: they roost behind the falls, like real tepui swifts.
    const home = { x: s.falls.x, y: lerp(s.falls.top, s.falls.bottom, 0.4) };
    s.home = home;
    s.birds = Array.from({ length: 250 }, (_, i) => ({
      x: home.x + (R() - 0.5) * 200 * k, y: home.y + (R() - 0.5) * 120 * k,
      vx: (R() - 0.5) * 60, vy: (R() - 0.5) * 60, ph: R() * TAU, o: R() * TAU, hit: false, i,
    }));
    s.answered = 0;
    return s;
  },
  down(ptr, env, s) { s.birds.forEach((b) => (b.hit = false)); s.answered = 0; s.calling = true; },
  up(ptr, env, s) { s.calling = false; if (s.answered >= 240) this.mem.answered = true; },
  cursor(ptr, env, s) { return s.calling ? 'grabbing' : 'grab'; },
  update(dt, env, s, ptr) {
    const k = s.k;
    const B = s.birds;
    const call = s.calling && ptr.down;
    const max = 250 * k + (call ? 90 : 0), min = (call ? 50 : 80) * k;
    const t = env.t;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
      for (let j = 0; j < B.length; j++) {
        if (i === j) continue;
        const o = B[j];
        const dx = b.x - o.x, dy = b.y - o.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1600 * k * k) {
          n++; ax += o.vx; ay += o.vy; cx += o.x; cy += o.y;
          if (d2 < 120 * k * k && d2 > 0.01) { sx += dx / d2; sy += dy / d2; }
        }
      }
      let fx = 0, fy = 0;
      if (n) {
        fx += (ax / n - b.vx) * 0.9 + (cx / n - b.x) * 0.5;
        fy += (ay / n - b.vy) * 0.9 + (cy / n - b.y) * 0.5;
      }
      fx += sx * 2600 * k; fy += sy * 2600 * k;
      let tx, ty;
      if (call) { tx = ptr.x; ty = ptr.y; }
      else {
        tx = s.home.x + Math.cos(t * 0.45 + b.o * 0.3) * env.vw * 0.16 + Math.cos(b.o) * 30 * k;
        ty = s.home.y + Math.sin(t * 0.7 + b.o * 0.2) * env.vh * 0.09 + Math.sin(b.o) * 20 * k;
      }
      const dx = tx - b.x, dy = ty - b.y;
      const d = Math.hypot(dx, dy) || 1;
      if (call) {
        // Arrive at the pointer and circle it in a tight ball.
        const want = Math.min(max, d * 2.4), swirl = d < 140 * k ? 90 : 0;
        fx += ((dx / d) * want - (dy / d) * swirl - b.vx) * 2.6;
        fy += ((dy / d) * want + (dx / d) * swirl - b.vy) * 2.6;
      } else {
        fx += (dx / d) * 90;
        fy += (dy / d) * 90;
      }
      b.vx += fx * dt; b.vy += fy * dt;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const c = clamp(sp, min, max) / sp;
      b.vx *= c; b.vy *= c;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (call && !b.hit && d < 70 * k) { b.hit = true; s.answered++; }
    }
    if (call) s.hud = s.answered >= 240 ? '250 travelers answered. 10 days, not 2 months.' : `Travelers responding: ${s.answered} of 250`;
    else s.hud = this.mem.answered ? '250 travelers. 10 days, not 2 months. Hold to call them again.' : 'Press and hold to call the 250 swifts.';
  },
  draw(g, env, s, off) {
    const { W, H, vh, vw, t } = env;
    const k = s.k;
    withLayer(g, off, 0.02, () => {
      g.fillStyle = vGrad(g, 0, vh * 0.8, [[0, '#86a9c7'], [0.42, '#d5cfd2'], [0.7, '#f6d6bd'], [1, '#ffe3bd']]);
      g.fillRect(-W, -60, W * 3, H + 120);
      drawGlow(g, glow('rgba(255,236,200,0.95)', 128), s.sun.x, s.sun.y, 240 * k, 0.8);
      g.fillStyle = '#fff3dc';
      g.beginPath(); g.arc(s.sun.x, s.sun.y, 22 * k, 0, TAU); g.fill();
    });
    withLayer(g, off, 0.12, () => { g.fillStyle = '#a7aac6'; g.fill(s.far); });
    const drift = (d) => Math.sin(t * 0.05 + d * 3) * 40 * d;
    withLayer(g, off, 0.28, (o) => {
      g.translate(drift(0.28), 0);
      g.fillStyle = vGrad(g, vh * 0.64, vh * 0.85, [[0, '#fffaf4'], [1, '#e9d6d2']]);
      g.fill(s.cloudFar);
    });
    withLayer(g, off, 0.5, () => {
      const m = s.mainBox;
      const fg = g.createLinearGradient(m.xl, 0, m.xr, 0);
      fg.addColorStop(0, '#8f8ca0'); fg.addColorStop(0.35, '#6d7287'); fg.addColorStop(1, '#4a5267');
      g.fillStyle = fg;
      g.fill(s.main);
      g.save();
      g.clip(s.main);
      g.fillStyle = 'rgba(40,44,60,0.28)';
      g.fill(s.stripes);
      g.fillStyle = vGrad(g, m.top, m.top + vh * 0.12, [[0, 'rgba(255,220,190,0.25)'], [1, 'rgba(255,220,190,0)']]);
      g.fillRect(m.xl - 40, m.top - 10, m.xr - m.xl + 80, vh * 0.12);
      g.fillStyle = vGrad(g, m.top + vh * 0.15, vh * 0.8, [[0, 'rgba(236,214,212,0)'], [1, 'rgba(236,214,212,0.55)']]);
      g.fillRect(m.xl - vw * 0.3, m.top, m.xr - m.xl + vw * 0.6, vh);
      g.restore();
      g.fillStyle = '#4d6b52';
      g.fill(s.veg);
      // Waterfall
      const f = s.falls;
      const len = f.bottom - f.top;
      g.fillStyle = 'rgba(248,250,255,0.82)';
      g.beginPath();
      g.moveTo(f.x - 3 * k, f.top);
      g.quadraticCurveTo(f.x - 6 * k, f.top + len * 0.5, f.x - 13 * k, f.bottom);
      g.lineTo(f.x + 13 * k, f.bottom);
      g.quadraticCurveTo(f.x + 6 * k, f.top + len * 0.5, f.x + 3 * k, f.top);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.lineWidth = 1.1;
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const fx = (i / 15 - 0.5);
        const y = f.top + ((t * (110 + i * 9) * k + i * 53) % len);
        const w = lerp(3, 12, (y - f.top) / len) * k;
        g.moveTo(f.x + fx * w * 2, y);
        g.lineTo(f.x + fx * w * 2.1, Math.min(f.bottom, y + 26 * k));
      }
      g.stroke();
      const mist = glow('rgba(255,255,255,0.9)', 64);
      for (let i = 0; i < 5; i++) drawGlow(g, mist, f.x + Math.sin(t * 0.7 + i) * 14 * k + (i - 2) * 10 * k, f.bottom - 4, (38 + 10 * Math.sin(t + i)) * k, 0.55);
    });
    withLayer(g, off, 0.7, () => {
      g.fillStyle = '#3d4558';
      g.fill(s.left);
      g.save(); g.clip(s.left);
      g.fillStyle = vGrad(g, vh * 0.45, vh * 0.85, [[0, 'rgba(236,214,212,0)'], [1, 'rgba(236,214,212,0.45)']]);
      g.fillRect(-W, vh * 0.45, W * 3, vh * 0.5);
      g.restore();
    });
    // Swifts
    withLayer(g, off, 0.0, () => {
      g.strokeStyle = 'rgba(32,36,50,0.85)';
      g.lineWidth = 1.3;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      const sp = 6.4 * k;
      for (const b of s.birds) {
        const h = Math.atan2(b.vy, b.vx);
        const fl = Math.sin(t * 17 + b.ph) * 0.3;
        const cx = Math.cos(h), cy = Math.sin(h);
        // wing tips out to the sides, swept back; elbows a little forward
        const lx = b.x + Math.cos(h + 2.05 + fl) * sp, ly = b.y + Math.sin(h + 2.05 + fl) * sp;
        const rx = b.x + Math.cos(h - 2.05 - fl) * sp, ry = b.y + Math.sin(h - 2.05 - fl) * sp;
        g.moveTo(lx, ly);
        g.lineTo(b.x + Math.cos(h + 1.05) * sp * 0.5, b.y + Math.sin(h + 1.05) * sp * 0.5);
        g.lineTo(b.x + cx * 1.2, b.y + cy * 1.2);
        g.lineTo(b.x + Math.cos(h - 1.05) * sp * 0.5, b.y + Math.sin(h - 1.05) * sp * 0.5);
        g.lineTo(rx, ry);
        g.moveTo(b.x + cx * 1.2, b.y + cy * 1.2);
        g.lineTo(b.x - cx * 2.2, b.y - cy * 2.2);
      }
      g.stroke();
    });
    withLayer(g, off, 0.85, () => {
      g.translate(drift(0.85), 0);
      g.fillStyle = vGrad(g, vh * 0.76, vh * 1.0, [[0, '#ffffff'], [0.5, '#f4e8e4'], [1, '#e2d2d2']]);
      g.fill(s.cloudNear);
    });
    withLayer(g, off, 1, () => {
      g.translate(drift(1) * 1.5, 0);
      const wsp = glow('rgba(255,255,255,0.9)', 128);
      for (const w of s.wisps) drawGlow(g, wsp, w.x, w.y, w.rx, 0.35);
    });
  },
};

/* ------------------------------------------------------------------ */
/* Bayou: by water only. Connect dark homes to the help already there. */
/* ------------------------------------------------------------------ */
function cypress(p, x, base, h, r) {
  const w = h * (0.32 + r() * 0.2);
  const tw = h * 0.022, bw = h * 0.07;
  p.moveTo(x - bw, base);
  p.quadraticCurveTo(x - tw * 1.2, base - h * 0.12, x - tw, base - h * 0.3);
  p.lineTo(x - tw * 0.6, base - h * 0.82);
  p.lineTo(x + tw * 0.6, base - h * 0.82);
  p.lineTo(x + tw, base - h * 0.3);
  p.quadraticCurveTo(x + tw * 1.2, base - h * 0.12, x + bw, base);
  p.closePath();
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const lx = x + (r() - 0.5) * w, ly = base - h * (0.8 + r() * 0.17);
    const lw = w * (0.18 + r() * 0.2);
    p.moveTo(x, base - h * 0.8); p.lineTo(lx, ly); p.lineTo(x, base - h * 0.78); p.closePath();
    for (let j = 0; j < 7; j++) {
      ellipseTo(p, lx + (r() - 0.5) * lw * 1.6, ly + (r() - 0.6) * h * 0.05, lw * (0.25 + r() * 0.3), h * (0.022 + r() * 0.03));
    }
  }
  for (let i = 0; i < 9; i++) {
    const mx = x + (r() - 0.5) * w * 1.1, my = base - h * (0.74 + r() * 0.12), len = h * (0.06 + r() * 0.16);
    p.moveTo(mx - 1.6, my); p.lineTo(mx + 1.6, my); p.lineTo(mx + (r() - 0.5) * 3, my + len); p.closePath();
  }
}
const KIND = { church: 'Church', fire: 'Volunteer fire dept.', neighbor: 'Neighbor with a generator' };

const bayou = {
  id: 'bayou', access: 'water', ink: '#d3eadf', mem: { links: [] },
  build(env) {
    const { W, H, vh, vw, cx, x0, x1 } = env;
    const { X0, X1 } = span(env);
    const k = kOf(env);
    const R = rng(37);
    const s = { k };
    const wy = vh * 0.64;
    s.wy = wy;
    s.moon = { x: cx + vw * 0.27, y: vh * 0.17, r: 15 * k };
    s.stars = Array.from({ length: 70 }, () => ({ x: lerp(-W * 0.2, W * 1.2, R()), y: R() ** 1.5 * vh * 0.45, r: 0.5 + R() * 0.9, ph: R() * TAU }));
    s.far = new Path2D();
    ridge(s.far, { x0: X0, x1: X1, base: wy - vh * 0.05, amp: vh * 0.035, freq: 1 / 90, seed: 4, bottom: wy + 2, oct: 3 });
    s.mid = new Path2D();
    for (let x = X0; x < X1; x += vw * (0.06 + R() * 0.09)) cypress(s.mid, x, wy + 2, vh * (0.17 + R() * 0.17), R);
    s.near = new Path2D();
    for (const [x, wd] of [[x0 + vw * 0.02, 1], [x1 - vw * 0.03, 1.2], [x1 + vw * 0.1, 0.9], [x0 - vw * 0.12, 1]]) {
      const b = vh * 1.02, tw = 14 * k * wd;
      s.near.moveTo(x - tw * 3, b);
      s.near.quadraticCurveTo(x - tw, b - vh * 0.1, x - tw * 0.9, b - vh * 0.3);
      s.near.lineTo(x - tw * 0.7, -20); s.near.lineTo(x + tw * 0.7, -20);
      s.near.lineTo(x + tw * 0.9, b - vh * 0.3);
      s.near.quadraticCurveTo(x + tw, b - vh * 0.1, x + tw * 3, b);
      s.near.closePath();
      for (let i = 0; i < 16; i++) {
        const mx = x + (R() - 0.5) * vw * 0.16, my = -10 + R() * vh * 0.06, len = vh * (0.06 + R() * 0.22);
        s.near.moveTo(mx - 2 * k, my); s.near.lineTo(mx + 2 * k, my); s.near.lineTo(mx + (R() - 0.5) * 6, my + len); s.near.closePath();
      }
      s.near.moveTo(x, vh * 0.04); s.near.lineTo(x + (x < env.cx ? 1 : -1) * vw * 0.1, vh * 0.02); s.near.lineTo(x, vh * 0.06); s.near.closePath();
    }
    s.shimmer = Array.from({ length: 90 }, () => ({ x: lerp(x0, x1, R()), y: lerp(wy + 3, vh, R() ** 1.3), l: (8 + R() * 30) * k, ph: R() * TAU }));
    s.flies = fireflies(18, R, { x0, x1, y0: wy - vh * 0.08, y1: wy + vh * 0.06 });

    // Homes on stilts in three rows; one helper per row.
    const rows = [
      { n: 6, d: 0.55, y: wy + vh * 0.045, sc: 0.8 * k },
      { n: 5, d: 0.72, y: wy + vh * 0.135, sc: 1.08 * k },
      { n: 4, d: 0.88, y: wy + vh * 0.235, sc: 1.4 * k },
    ];
    const kinds = ['church', 'fire', 'neighbor'];
    s.homes = [];
    rows.forEach((row, ri) => {
      const helper = Math.floor(R() * row.n);
      for (let i = 0; i < row.n; i++) {
        const fx = (i + 0.5 + (R() - 0.5) * 0.5) / row.n;
        s.homes.push({
          x: lerp(x0 + vw * 0.1, x1 - vw * 0.1, fx), y: row.y + (R() - 0.5) * vh * 0.02,
          d: row.d, sc: row.sc, kind: i === helper ? kinds[ri] : 'home', ph: R() * TAU,
        });
      }
    });
    s.total = s.homes.filter((h) => h.kind === 'home').length;
    return s;
  },
  pos(s, h) { const o = s.off ? s.off(h.d) : { x: 0, y: 0 }; return { x: h.x + o.x, y: h.y + o.y - 14 * h.sc }; },
  hit(ptr, s) {
    if (!ptr.inside || !s.homes) return -1;
    let best = -1, bd = Infinity;
    s.homes.forEach((h, i) => {
      const p = this.pos(s, h);
      const d = Math.hypot(ptr.x - p.x, ptr.y - p.y);
      if (d < 26 * h.sc + 6 && d < bd) { bd = d; best = i; }
    });
    return best;
  },
  litSet() { return new Set(this.mem.links.map((l) => l.b)); },
  cursor(ptr, env, s) { return this.hit(ptr, s) >= 0 ? 'pointer' : 'crosshair'; },
  down(ptr, env, s, api) {
    const i = this.hit(ptr, s);
    if (i < 0) return;
    const h = s.homes[i];
    const lit = this.litSet();
    if (h.kind !== 'home') {
      if (lit.size >= s.total) { this.mem.links = []; api.sound('reset'); }
      return;
    }
    if (lit.has(i)) return;
    const p = this.pos(s, h);
    let best = -1, bd = Infinity;
    s.homes.forEach((o, j) => {
      if (o.kind === 'home') return;
      const q = this.pos(s, o);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = j; }
    });
    this.mem.links.push({ a: best, b: i, t: 0 });
    api.sound('connect');
  },
  update(dt, env, s, ptr) {
    for (const l of this.mem.links) l.t = Math.min(1, l.t + dt / 0.9);
    const lit = this.mem.links.filter((l) => l.t >= 1).length;
    const i = this.hit(ptr, s);
    const h = i >= 0 ? s.homes[i] : null;
    if (lit >= s.total) s.hud = 'Every home reached, with help that was already here.';
    else if (h && h.kind !== 'home') s.hud = `${KIND[h.kind]}: already helping. Connect a dark home.`;
    else if (h && this.litSet().has(i)) s.hud = 'Connected. Find another dark home.';
    else if (h) s.hud = 'Dark since the storm. Click to connect it.';
    else s.hud = `Homes reached: ${lit} of ${s.total}. Click a dark home.`;
  },
  drawHome(g, h, lit, t, k) {
    const sc = h.sc;
    const w = (h.kind === 'fire' ? 34 : h.kind === 'church' ? 22 : 26) * sc;
    const bh = (h.kind === 'church' ? 20 : 15) * sc;
    const st = 8 * sc;
    const x = h.x, y = h.y;
    const top = y - st - bh;
    g.fillStyle = '#0a1819';
    g.fillRect(x - w / 2 + 2 * sc, y - st, 1.6 * sc, st);
    g.fillRect(x + w / 2 - 3.6 * sc, y - st, 1.6 * sc, st);
    g.fillRect(x - 0.8 * sc, y - st, 1.6 * sc, st);
    g.fillRect(x - w / 2, top, w, bh);
    g.beginPath();
    g.moveTo(x - w / 2 - 3 * sc, top + 1);
    if (h.kind === 'church') {
      g.lineTo(x - 4 * sc, top - 9 * sc); g.lineTo(x - 2 * sc, top - 9 * sc); g.lineTo(x, top - 20 * sc);
      g.lineTo(x + 2 * sc, top - 9 * sc); g.lineTo(x + 4 * sc, top - 9 * sc);
    } else g.lineTo(x, top - (h.kind === 'fire' ? 6 : 10) * sc);
    g.lineTo(x + w / 2 + 3 * sc, top + 1);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(110,150,140,0.45)';
    g.lineWidth = 1;
    g.stroke();
    const on = lit > 0;
    const win = on ? mix('#1a2d2d', '#ffc46b', lit) : '#162828';
    g.fillStyle = win;
    if (h.kind === 'fire') {
      g.fillRect(x - w / 2 + 4 * sc, top + 5 * sc, 11 * sc, bh - 5 * sc);
      g.fillRect(x + 4 * sc, top + 4 * sc, 7 * sc, 5 * sc);
    } else {
      g.fillRect(x - w * 0.3, top + bh * 0.35, 5 * sc, 5 * sc);
      g.fillRect(x + w * 0.3 - 5 * sc, top + bh * 0.35, 5 * sc, 5 * sc);
    }
    if (on) {
      drawGlow(g, glow('rgba(255,196,107,0.9)', 64), x, top + bh * 0.5, 34 * sc, 0.55 * lit);
      // Light on the water
      const rl = g.createLinearGradient(0, y, 0, y + 40 * sc);
      rl.addColorStop(0, `rgba(255,196,107,${0.32 * lit})`);
      rl.addColorStop(1, 'rgba(255,196,107,0)');
      g.fillStyle = rl;
      for (let i = 0; i < 5; i++) {
        const yy = y + i * 7 * sc;
        g.fillRect(x - (6 - i) * sc + Math.sin(t * 2 + i + h.ph) * 2 * sc, yy, (12 - i * 1.6) * sc, 2 * sc);
      }
    }
    if (h.kind === 'church') {
      g.fillStyle = '#ffd890'; g.fillRect(x - 0.6 * sc, top - 26 * sc, 1.2 * sc, 6 * sc); g.fillRect(x - 2.2 * sc, top - 24.5 * sc, 4.4 * sc, 1.2 * sc);
    }
    if (h.kind === 'fire') {
      const b = 0.5 + 0.5 * Math.sin(t * 5 + h.ph);
      g.fillStyle = '#ff5a4a'; g.fillRect(x - 2 * sc, top - 9 * sc, 4 * sc, 3 * sc);
      drawGlow(g, glow('rgba(255,80,70,0.9)', 64), x, top - 7.5 * sc, 26 * sc, 0.3 + 0.5 * b);
    }
    if (h.kind === 'neighbor') {
      g.fillStyle = '#0a1819'; g.fillRect(x + w / 2 + 3 * sc, y - st - 6 * sc, 8 * sc, 6 * sc);
      g.strokeStyle = 'rgba(255,214,140,0.8)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x - w / 2 - 2 * sc, top + 1); g.quadraticCurveTo(x - w * 0.9, top + 10 * sc, x - w * 1.3, top - 2 * sc); g.stroke();
      for (let i = 1; i < 5; i++) {
        const q = i / 5;
        const lx = lerp(x - w / 2 - 2 * sc, x - w * 1.3, q), ly = lerp(top + 1, top - 2 * sc, q) + Math.sin(q * Math.PI) * 5 * sc;
        drawGlow(g, glow('rgba(255,214,140,0.95)', 32), lx, ly, 4 * sc, 0.9);
      }
    }
  },
  draw(g, env, s, off) {
    const { W, H, vh, vw, t } = env;
    const k = s.k;
    const wy = s.wy;
    withLayer(g, off, 0.02, () => {
      g.fillStyle = vGrad(g, 0, wy, [[0, '#071420'], [0.5, '#113039'], [0.9, '#28524d'], [1, '#356055']]);
      g.fillRect(-W, -60, W * 3, H + 120);
      g.fillStyle = '#dfeee0';
      for (const st of s.stars) { g.globalAlpha = 0.25 + 0.35 * Math.sin(t + st.ph); g.fillRect(st.x, st.y, st.r, st.r); }
      g.globalAlpha = 1;
      drawGlow(g, glow('rgba(205,232,210,0.7)', 128), s.moon.x, s.moon.y, 190 * k, 0.55);
      g.fillStyle = '#e6efdc';
      g.beginPath(); g.arc(s.moon.x, s.moon.y, s.moon.r, 0, TAU); g.fill();
    });
    withLayer(g, off, 0.18, () => { g.fillStyle = '#264b49'; g.fill(s.far); });
    withLayer(g, off, 0.42, () => { g.fillStyle = '#163234'; g.fill(s.mid); });
    // Water with reflections
    withLayer(g, off, 0.5, (o) => {
      g.fillStyle = vGrad(g, wy, vh, [[0, '#15353a'], [1, '#061512']]);
      g.fillRect(-W, wy, W * 3, H - wy + 80);
      g.save();
      g.translate(0, wy * 2);
      g.scale(1, -1);
      g.globalAlpha = 0.3;
      g.fillStyle = '#2a5050';
      g.fill(s.mid);
      g.restore();
      g.fillStyle = vGrad(g, wy, wy + vh * 0.25, [[0, 'rgba(6,21,18,0)'], [1, 'rgba(6,21,18,0.9)']]);
      g.fillRect(-W, wy, W * 3, vh * 0.25 + 2);
      g.strokeStyle = '#a7d0c4';
      g.lineWidth = 1;
      for (const sh of s.shimmer) {
        g.globalAlpha = clamp(0.04 + 0.12 * Math.sin(t * 1.3 + sh.ph));
        const dx = Math.sin(t * 0.4 + sh.ph) * 8;
        g.beginPath(); g.moveTo(sh.x + dx, sh.y); g.lineTo(sh.x + dx + sh.l, sh.y); g.stroke();
      }
      g.globalAlpha = 1;
    });
    withLayer(g, off, 0.45, () => drawFireflies(g, s.flies, t, glow('rgba(226,255,160,0.95)', 32), 6 * k));
    // Links of light from helpers to homes
    const lit = new Map();
    for (const l of this.mem.links) lit.set(l.b, l.t >= 1 ? 1 : 0);
    const pos = (h) => { const o = off(h.d); return { x: h.x + o.x, y: h.y + o.y - 18 * h.sc }; };
    const rows = [0.55, 0.72, 0.88];
    for (const d of rows) {
      for (const h of s.homes) {
        if (h.d !== d) continue;
        withLayer(g, off, d, () => {
          const i = s.homes.indexOf(h);
          const l = h.kind !== 'home' ? 1 : lit.has(i) ? (this.mem.links.find((q) => q.b === i).t >= 1 ? 1 : 0) : 0;
          this.drawHome(g, h, l, t, k);
        });
      }
    }
    g.save();
    g.lineCap = 'round';
    this.mem.links.forEach((l, li) => {
      const A = s.homes[l.a], B = s.homes[l.b];
      if (!A || !B) return;
      const a = pos(A), b = pos(B);
      const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - Math.hypot(b.x - a.x, b.y - a.y) * 0.25;
      const at = (q) => ({ x: (1 - q) ** 2 * a.x + 2 * (1 - q) * q * mx + q * q * b.x, y: (1 - q) ** 2 * a.y + 2 * (1 - q) * q * my + q * q * b.y });
      const N = 28, end = Math.round(N * l.t);
      for (const [wid, al] of [[6, 0.1], [1.4, 0.8]]) {
        g.strokeStyle = `rgba(255,207,122,${al})`;
        g.lineWidth = wid * k;
        g.beginPath();
        for (let i = 0; i <= end; i++) { const p = at(i / N); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
        g.stroke();
      }
      const q = l.t < 1 ? l.t : (t * 0.35 + li * 0.37) % 1;
      const p = at(q);
      drawGlow(g, glow('rgba(255,220,150,0.95)', 32), p.x, p.y, 7 * k, 0.9);
    });
    g.restore();
    withLayer(g, off, 1, () => { g.fillStyle = '#050e0f'; g.fill(s.near); });
  },
};

/* ------------------------------------------------------------------ */
/* Canyon: on foot only. Drag the sun and watch the heat risk.          */
/* ------------------------------------------------------------------ */
function mesaRidge(p, o) {
  const n = noise1(o.seed);
  const h = (x) => {
    const v = (fbm(n, x * o.freq, 3) + 1) * 0.5 * o.levels;
    const fl = Math.floor(v), fr = v - fl;
    return o.base - o.amp * ((fl + smooth(0.78, 1, fr)) / o.levels);
  };
  p.moveTo(o.x0, o.bottom);
  for (let x = o.x0; x <= o.x1 + 3; x += 3) p.lineTo(x, h(x));
  p.lineTo(o.x1 + 3, o.bottom);
  p.closePath();
  return h;
}
function boulder(p, x, base, w, h, seed) {
  const n = noise1(seed);
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI + (i / N) * Math.PI;
    const rr = 1 + n(i * 0.6) * 0.12;
    const px = x + Math.cos(a) * w * 0.5 * rr;
    const py = base + Math.sin(a) * h * rr;
    i ? p.lineTo(px, py) : p.moveTo(px, py);
  }
  p.lineTo(x + w * 0.5, base + 3);
  p.lineTo(x - w * 0.5, base + 3);
  p.closePath();
}
function bandOf(T) { return T < 91 ? 'Low' : T < 100 ? 'Moderate' : T < 106 ? 'High' : 'Extreme'; }

const canyon = {
  id: 'canyon', access: 'foot', ink: '#4a1c0d', mem: { s: 0.3, target: 0.3 },
  build(env) {
    const { W, H, vh, vw, cx, x0, x1 } = env;
    const { X0, X1 } = span(env);
    const k = kOf(env);
    const R = rng(53);
    const s = { k };
    s.hz = vh * 0.6;
    s.far = new Path2D();
    mesaRidge(s.far, { x0: X0, x1: X1, base: s.hz + vh * 0.01, amp: vh * 0.13, freq: 1 / 520, seed: 6, bottom: s.hz + vh * 0.1, levels: 3 });
    s.mid = new Path2D();
    mesaRidge(s.mid, { x0: X0, x1: X1, base: s.hz + vh * 0.08, amp: vh * 0.24, freq: 1 / 340, seed: 12, bottom: H + 60, levels: 3 });
    s.slick = new Path2D();
    ridge(s.slick, { x0: X0, x1: X1, base: vh * 0.77, amp: vh * 0.055, freq: 1 / 170, seed: 14, bottom: H + 60, oct: 2 });
    s.floor = new Path2D();
    s.floorY = vh * 0.8;
    ridge(s.floor, { x0: X0, x1: X1, base: s.floorY, amp: vh * 0.012, freq: 1 / 600, seed: 15, bottom: H + 60, oct: 2 });
    s.boulders = [
      { x: cx - vw * 0.33, y: vh * 0.85, w: vw * 0.12, h: vh * 0.09 },
      { x: cx - vw * 0.06, y: vh * 0.905, w: vw * 0.085, h: vh * 0.07 },
      { x: cx + vw * 0.22, y: vh * 0.865, w: vw * 0.17, h: vh * 0.16 },
      { x: cx + vw * 0.44, y: vh * 0.95, w: vw * 0.09, h: vh * 0.08 },
    ];
    s.boulders.forEach((b, i) => { b.p = new Path2D(); boulder(b.p, b.x, b.y, b.w, b.h, 70 + i); });
    s.plants = new Path2D();
    const ocotillo = (x, y, h) => {
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI / 2 + (i / 10 - 0.5) * 1.1 + (R() - 0.5) * 0.15;
        const l = h * (0.7 + R() * 0.3);
        const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
        s.plants.moveTo(x - 1, y);
        s.plants.quadraticCurveTo((x + ex) / 2 + (R() - 0.5) * 8, (y + ey) / 2, ex, ey);
        s.plants.lineTo(ex + 1.4, ey + 2);
        s.plants.quadraticCurveTo((x + ex) / 2 + 2, (y + ey) / 2, x + 1, y);
      }
    };
    const agave = (x, y, h) => {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.6;
        const l = h * (0.6 + R() * 0.4);
        s.plants.moveTo(x - 3, y);
        s.plants.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        s.plants.lineTo(x + 3, y);
      }
    };
    ocotillo(cx - vw * 0.17, vh * 0.9, vh * 0.17);
    ocotillo(cx + vw * 0.35, vh * 0.86, vh * 0.12);
    agave(cx + vw * 0.05, vh * 0.975, vh * 0.05);
    agave(cx - vw * 0.42, vh * 0.96, vh * 0.045);
    agave(cx + vw * 0.12, vh * 0.885, vh * 0.03);
    s.hiker = { x: cx + vw * 0.06, y: vh * 0.875, walk: 0, face: 1 };
    s.drag = false;
    return s;
  },
  sunPos(env, sv) {
    return { x: env.x0 + env.vw * (0.08 + 0.84 * sv), y: env.vh * (0.6 - 0.48 * Math.sin(Math.PI * sv)) };
  },
  setFrom(ptr, env) { this.mem.target = clamp((ptr.x - env.x0 - env.vw * 0.08) / (env.vw * 0.84), 0.02, 0.98); },
  down(ptr, env, s) { s.drag = true; this.setFrom(ptr, env); },
  move(ptr, env, s) { if (s.drag && ptr.down) this.setFrom(ptr, env); },
  up(ptr, env, s) { s.drag = false; },
  cursor(ptr, env, s) { return s.drag ? 'grabbing' : 'grab'; },
  update(dt, env, s) {
    const m = this.mem;
    m.s = lerp(m.s, m.target, 1 - Math.exp(-dt * 5));
    const a = Math.sin(Math.PI * m.s);
    s.alt = a;
    s.T = Math.round(82 + 27 * a);
    s.band = bandOf(s.T);
    s.sun = this.sunPos(env, m.s);
    // The hiker heads for shade when the risk is high.
    const hot = s.band === 'High' || s.band === 'Extreme';
    const b = s.boulders[2];
    const dir = s.sun.x < b.x ? 1 : -1;
    const L = b.h * (0.25 + 2.6 * (1 - a));
    const shadeX = b.x + dir * (b.w * 0.3 + L * 0.35);
    s.shade = { x: b.x + dir * (b.w * 0.2 + L * 0.5), y: b.y + 2, rx: b.w * 0.45 + L * 0.5, ry: b.h * 0.13 + 2, dir, L };
    const target = hot ? shadeX : env.cx + env.vw * 0.06;
    const h = s.hiker;
    const dx = target - h.x;
    const step = 46 * s.k * dt;
    if (Math.abs(dx) > 2) { h.x += Math.sign(dx) * Math.min(step, Math.abs(dx)); h.walk += dt * 8; h.face = Math.sign(dx); }
    else h.walk = 0;
    h.y = lerp(env.vh * 0.875, b.y + 4, smooth(env.cx + env.vw * 0.06, shadeX, h.x) || 0);
    const tip = hot ? ' Head for the shade.' : s.band === 'Moderate' ? ' Drink water, take breaks.' : '';
    s.hud = `Feels like ${s.T}°F. Heat risk: ${s.band}.${tip}`;
  },
  draw(g, env, s, off) {
    const { W, H, vh, vw, t } = env;
    const k = s.k;
    const a = s.alt ?? 0.9;
    const sun = s.sun || this.sunPos(env, this.mem.s);
    const lo = 1 - a ** 0.55;
    withLayer(g, off, 0.02, () => {
      g.fillStyle = vGrad(g, 0, s.hz, [
        [0, mix('#efe0c2', '#566fa2', lo)], [0.55, mix('#f8ecd4', '#e79d63', lo)], [1, mix('#fff5e0', '#ffcd88', lo)],
      ]);
      g.fillRect(-W, -60, W * 3, H + 120);
      const sunC = lo > 0.5 ? 'rgba(255,190,120,0.95)' : 'rgba(255,250,228,1)';
      drawGlow(g, glow(sunC, 128), sun.x, sun.y, (170 + 120 * a) * k, 0.95);
      g.fillStyle = mix('#fffdf2', '#ffd59a', lo);
      g.beginPath(); g.arc(sun.x, sun.y, 24 * k, 0, TAU); g.fill();
    });
    // Far mesas wobble in the heat.
    withLayer(g, off, 0.12, () => {
      g.fillStyle = mix('#e7b68e', '#b77b74', lo);
      const top = s.hz - vh * 0.16, bot = s.hz + vh * 0.1;
      const N = env.reduce ? 1 : 22;
      const amp = 2.6 * a;
      for (let i = 0; i < N; i++) {
        const y0 = lerp(top, bot, i / N), y1 = lerp(top, bot, (i + 1) / N);
        g.save();
        g.beginPath(); g.rect(-W, y0, W * 3, y1 - y0 + 0.6); g.clip();
        g.translate(Math.sin(y0 * 0.13 + t * 5) * amp, 0);
        g.fill(s.far);
        g.restore();
      }
      g.fillStyle = vGrad(g, s.hz - vh * 0.1, s.hz + vh * 0.06, [[0, 'rgba(255,240,215,0)'], [0.7, `rgba(255,240,215,${0.38 * a})`], [1, 'rgba(255,240,215,0)']]);
      g.fillRect(-W, s.hz - vh * 0.1, W * 3, vh * 0.16);
    });
    withLayer(g, off, 0.32, () => {
      g.fillStyle = mix('#c86b42', '#a14f3e', lo);
      g.fill(s.mid);
      g.save();
      g.clip(s.mid);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = `rgba(90,30,15,${0.07 + (i % 2) * 0.06})`;
        g.fillRect(-W, s.hz - vh * 0.16 + i * vh * 0.035, W * 3, vh * 0.012);
      }
      g.fillStyle = vGrad(g, s.hz - vh * 0.1, s.hz + vh * 0.2, [[0, 'rgba(255,230,200,0.18)'], [1, 'rgba(255,230,200,0)']]);
      g.fillRect(-W, s.hz - vh * 0.1, W * 3, vh * 0.3);
      g.restore();
    });
    withLayer(g, off, 0.55, () => { g.fillStyle = mix('#a8552f', '#7d3c2a', lo); g.fill(s.slick); });
    withLayer(g, off, 0.85, () => {
      g.fillStyle = vGrad(g, s.floorY, vh, [[0, mix('#e3a96f', '#b77655', lo)], [1, mix('#c98653', '#8f5640', lo)]]);
      g.fill(s.floor);
      // Shadows lengthen as the sun drops.
      for (const b of s.boulders) {
        const dir = sun.x < b.x ? 1 : -1;
        const L = b.h * (0.25 + 2.6 * (1 - a));
        g.fillStyle = 'rgba(80,28,14,0.34)';
        g.beginPath();
        g.ellipse(b.x + dir * (b.w * 0.2 + L * 0.5), b.y + 2, b.w * 0.45 + L * 0.5, b.h * 0.13 + 2, 0, 0, TAU);
        g.fill();
      }
      for (const b of s.boulders) {
        const lg = g.createLinearGradient(b.x - b.w / 2, 0, b.x + b.w / 2, 0);
        const litL = sun.x < b.x;
        lg.addColorStop(0, litL ? mix('#b4572c', '#9b4a30', lo) : '#6a2c18');
        lg.addColorStop(1, litL ? '#6a2c18' : mix('#b4572c', '#9b4a30', lo));
        g.fillStyle = lg;
        g.fill(b.p);
      }
      if ((s.band === 'High' || s.band === 'Extreme') && s.shade) {
        const sh = s.shade;
        g.globalAlpha = 0.85;
        g.fillStyle = '#fff4e4';
        g.font = `500 ${10.5 * k}px "IBM Plex Mono", monospace`;
        g.textAlign = 'center';
        g.fillText('SHADE · COOL DOWN HERE', sh.x + sh.dir * sh.L * 0.15, sh.y - s.boulders[2].h - 14 * k);
        g.globalAlpha = 1;
      }
      // Hiker
      const h = s.hiker;
      const sw = Math.sin(h.walk) * 0.5;
      g.save();
      g.translate(h.x, h.y);
      g.scale(k * 1.35 * h.face, k * 1.35);
      g.strokeStyle = '#2b140a'; g.fillStyle = '#2b140a'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -14); g.lineTo(Math.sin(sw) * 7, 0); g.moveTo(0, -14); g.lineTo(-Math.sin(sw) * 7, 0); g.stroke();
      g.fillRect(-2.5, -27, 5, 14);
      g.fillRect(-7, -25, 5, 10);
      g.beginPath(); g.arc(0, -31, 3.6, 0, TAU); g.fill();
      g.fillRect(-6, -34, 12, 1.6);
      g.beginPath(); g.moveTo(2, -24); g.lineTo(8, -2); g.stroke();
      g.restore();
    });
    withLayer(g, off, 1, () => { g.fillStyle = '#4b2312'; g.fill(s.plants); });
    // Heat wash over everything when the sun is high.
    g.fillStyle = `rgba(255,236,200,${0.1 * a})`;
    g.fillRect(0, 0, W, H);
  },
};

/* ------------------------------------------------------------------ */
/* Signal: a fire lookout. Click the sky to send a flare.              */
/* ------------------------------------------------------------------ */
const MORSE = (() => {
  const seq = [];
  const on = (n) => { for (let i = 0; i < n; i++) seq.push(1); };
  const off = (n) => { for (let i = 0; i < n; i++) seq.push(0); };
  [4, 2].forEach((dots, li) => { for (let i = 0; i < dots; i++) { on(1); off(1); } off(li ? 10 : 2); });
  return seq;
})();

const signal = {
  id: 'signal', access: 'foot', ink: '#f1e4c9', mem: { sent: 0 },
  build(env) {
    const { W, H, vh, vw, cx, dpr } = env;
    const { X0, X1 } = span(env);
    const k = kOf(env);
    const R = rng(71);
    const s = { k, flares: [], sparks: [], flash: 0 };
    // Milky Way, pre-rendered once.
    const sky = document.createElement('canvas');
    const sw = W * 1.4, sh = vh;
    sky.width = Math.round(sw * dpr); sky.height = Math.round(sh * dpr);
    const c = sky.getContext('2d');
    c.scale(dpr, dpr);
    const ax = env.x0 + vw * 0.02 + W * 0.2, ay = vh * 0.8, bx = env.x1 - vw * 0.05 + W * 0.2, by = vh * 0.02;
    const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny);
    const haze = glow('rgba(170,180,235,0.5)', 128);
    for (let i = 0; i < 70; i++) {
      const q = R(), o = (R() - 0.5) * vh * 0.12;
      const r = vh * (0.06 + R() * 0.1);
      c.globalAlpha = 0.05 + R() * 0.06;
      c.drawImage(haze, lerp(ax, bx, q) + (nx / nl) * o - r, lerp(ay, by, q) + (ny / nl) * o - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
    const gauss = () => (R() + R() + R() - 1.5) / 1.5;
    for (let i = 0; i < 1500; i++) {
      const q = R(), o = gauss() * vh * 0.1;
      const x = lerp(ax, bx, q) + (nx / nl) * o, y = lerp(ay, by, q) + (ny / nl) * o;
      c.fillStyle = `rgba(240,238,255,${0.15 + R() * 0.55})`;
      const r = 0.3 + R() ** 3 * 1.4;
      c.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 380; i++) {
      c.fillStyle = `rgba(255,250,240,${0.2 + R() * 0.7})`;
      const r = 0.4 + R() ** 4 * 1.8;
      c.fillRect(R() * sw, R() ** 1.3 * vh * 0.75, r, r);
    }
    s.skyImg = sky; s.skyW = sw;
    s.far = new Path2D();
    ridge(s.far, { x0: X0, x1: X1, base: vh * 0.7, amp: vh * 0.1, freq: 1 / 400, seed: 21, bottom: H + 60, peaky: 0.5 });
    s.mid = new Path2D();
    const hm = ridge(s.mid, { x0: X0, x1: X1, base: vh * 0.79, amp: vh * 0.06, freq: 1 / 260, seed: 22, bottom: H + 60 });
    for (let x = X0; x < X1; x += (8 + R() * 14) * k) { const h = (14 + R() * 20) * k; pine(s.mid, x, hm(x) + 3, h, h * 0.4, R); }
    const tx = cx + vw * 0.16;
    s.near = new Path2D();
    const n = noise1(9);
    const hn = (x) => vh * 1.0 - vh * 0.27 * Math.exp(-(((x - tx) / (vw * 0.32)) ** 2)) + n(x * 0.02) * 6 * k + n(x * 0.004) * 14 * k;
    s.near.moveTo(X0, H + 60);
    for (let x = X0; x < X1; x += 4) s.near.lineTo(x, hn(x));
    s.near.lineTo(X1, H + 60);
    s.near.closePath();
    for (let x = tx - vw * 0.5; x < tx + vw * 0.6; x += (12 + R() * 22) * k) {
      if (Math.abs(x - tx) < 50 * k) continue;
      const h = (20 + R() * 34) * k; pine(s.near, x, hn(x) + 4, h, h * 0.4, R);
    }
    s.tower = { x: tx, y: hn(tx) + 2, h: 78 * k, w: 34 * k };
    s.top = { x: tx, y: s.tower.y - s.tower.h - 12 * k };
    return s;
  },
  down(ptr, env, s, api) {
    const to = { x: ptr.x, y: Math.min(ptr.y, env.vh * 0.62) };
    s.flares.push({ from: { ...s.top }, to, t: 0 });
    this.mem.sent++;
    api.sound('flare');
  },
  cursor() { return 'crosshair'; },
  update(dt, env, s, ptr, api) {
    s.flash = Math.max(0, s.flash - dt / 1.4);
    for (const f of s.flares) {
      f.t += dt / 0.95;
      if (f.t >= 1 && !f.burst) {
        f.burst = true;
        s.flash = 1;
        s.flashAt = { ...f.to };
        api?.sound('pop');
        const R = Math.random;
        for (let i = 0; i < 80; i++) {
          const a = R() * TAU, v = (50 + R() * 130) * s.k;
          s.sparks.push({ x: f.to.x, y: f.to.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 1.6 + R() * 1.4, age: 0, hue: R() });
        }
      }
    }
    s.flares = s.flares.filter((f) => !f.burst);
    for (const p of s.sparks) {
      p.age += dt; p.vy += 38 * s.k * dt; p.vx *= 1 - dt * 0.9; p.vy *= 1 - dt * 0.6;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    s.sparks = s.sparks.filter((p) => p.age < p.life);
    const sent = this.mem.sent;
    s.hud = sent === 0 ? 'Click the sky to send up a flare.' : sent === 1 ? 'Signal seen. Email reaches me faster, though.' : `Flares sent: ${sent}. I'm on my way.`;
  },
  draw(g, env, s, off) {
    const { W, H, vh, vw, t } = env;
    const k = s.k;
    withLayer(g, off, 0.02, () => {
      g.fillStyle = vGrad(g, 0, vh * 0.85, [[0, '#04060f'], [0.5, '#0a1128'], [0.85, '#1a2042'], [1, '#2a2a47']]);
      g.fillRect(-W, -60, W * 3, H + 120);
      g.drawImage(s.skyImg, -W * 0.2, 0, s.skyW, vh);
    });
    withLayer(g, off, 0.18, () => { g.fillStyle = '#161c38'; g.fill(s.far); });
    withLayer(g, off, 0.4, () => { g.fillStyle = '#0e1328'; g.fill(s.mid); });
    withLayer(g, off, 0.75, () => {
      g.fillStyle = '#070915';
      g.fill(s.near);
      const tw = s.tower;
      const topY = tw.y - tw.h;
      g.strokeStyle = '#070915';
      g.lineWidth = 2.2 * k;
      g.beginPath();
      g.moveTo(tw.x - tw.w / 2, tw.y); g.lineTo(tw.x - tw.w * 0.28, topY);
      g.moveTo(tw.x + tw.w / 2, tw.y); g.lineTo(tw.x + tw.w * 0.28, topY);
      g.stroke();
      g.lineWidth = 1.1 * k;
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const y0 = lerp(tw.y, topY, i / 3), y1 = lerp(tw.y, topY, (i + 1) / 3);
        const w0 = lerp(tw.w / 2, tw.w * 0.28, i / 3), w1 = lerp(tw.w / 2, tw.w * 0.28, (i + 1) / 3);
        g.moveTo(tw.x - w0, y0); g.lineTo(tw.x + w1, y1);
        g.moveTo(tw.x + w0, y0); g.lineTo(tw.x - w1, y1);
      }
      g.stroke();
      // Cab, with a light that blinks "HI" in Morse.
      const cw = 30 * k, ch = 18 * k;
      const unit = Math.floor(t / 0.2) % MORSE.length;
      const on = MORSE[unit];
      const br = 0.5 + 0.5 * on;
      g.fillStyle = '#070915';
      g.fillRect(tw.x - cw / 2, topY - ch, cw, ch);
      g.fillStyle = mix('#7a5a32', '#ffd585', br);
      g.fillRect(tw.x - cw / 2 + 3 * k, topY - ch + 4 * k, cw - 6 * k, 7 * k);
      g.fillStyle = '#070915';
      for (let i = 1; i < 4; i++) g.fillRect(tw.x - cw / 2 + 3 * k + i * (cw - 6 * k) / 4 - 0.6 * k, topY - ch + 4 * k, 1.2 * k, 7 * k);
      g.beginPath();
      g.moveTo(tw.x - cw / 2 - 5 * k, topY - ch); g.lineTo(tw.x, topY - ch - 9 * k); g.lineTo(tw.x + cw / 2 + 5 * k, topY - ch);
      g.fill();
      g.fillRect(tw.x - cw / 2 - 4 * k, topY, cw + 8 * k, 1.6 * k);
      drawGlow(g, glow('rgba(255,210,130,0.9)', 64), tw.x, topY - ch + 7 * k, (40 + 30 * on) * k, 0.35 + 0.4 * on);
    });
    // Flares and sparks
    const o = off(0.75);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const f of s.flares) {
      const a = { x: f.from.x + o.x, y: f.from.y + o.y };
      const cpx = lerp(a.x, f.to.x, 0.25), cpy = Math.min(a.y, f.to.y) - 70 * k;
      const at = (q) => ({ x: (1 - q) ** 2 * a.x + 2 * (1 - q) * q * cpx + q * q * f.to.x, y: (1 - q) ** 2 * a.y + 2 * (1 - q) * q * cpy + q * q * f.to.y });
      const q = f.t ** 0.8;
      g.strokeStyle = 'rgba(255,150,110,0.5)';
      g.lineWidth = 1.4 * k;
      g.beginPath();
      for (let i = 0; i <= 20; i++) { const p = at(Math.max(0, q - 0.25) + (i / 20) * Math.min(q, 0.25)); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
      g.stroke();
      const p = at(q);
      drawGlow(g, glow('rgba(255,140,100,1)', 64), p.x, p.y, 16 * k, 1);
    }
    const sp = glow('rgba(255,170,120,1)', 32);
    const sp2 = glow('rgba(255,225,190,1)', 32);
    for (const p of s.sparks) {
      const a = clamp(1 - p.age / p.life);
      drawGlow(g, p.hue > 0.6 ? sp2 : sp, p.x, p.y, (3 + 5 * a) * k, a);
    }
    if (s.flash > 0 && s.flashAt) {
      const R = vw * 0.9;
      const grd = g.createRadialGradient(s.flashAt.x, s.flashAt.y, 0, s.flashAt.x, s.flashAt.y, R);
      grd.addColorStop(0, `rgba(255,120,90,${0.28 * s.flash})`);
      grd.addColorStop(1, 'rgba(255,120,90,0)');
      g.fillStyle = grd;
      g.fillRect(s.flashAt.x - R, s.flashAt.y - R, R * 2, R * 2);
    }
    g.restore();
  },
};

export const SCENES = { trailhead, tepui, bayou, canyon, signal };
