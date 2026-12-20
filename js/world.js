// world.js: the canvas engine. It draws one place at a time, moves its layers
// with the pointer (parallax), and when you travel it slides the old land out
// and the new land in, with the way you got there (plane, canoe, on foot)
// crossing the screen. There are no roads, so you leave your own trail.

import { SCENES } from './scenes.js';
import { clamp, easeInOut, smooth, lerp, rgba } from './util.js';

export function createWorld(canvas, hooks) {
  const ctx = canvas.getContext('2d');
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const env = { W: 0, H: 0, dpr: 1, x0: 0, x1: 0, vw: 0, cx: 0, vh: 0, t: 0, reduce, mobile: false };
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, down: false, inside: false, moved: false, last: 0 };
  const built = new Map();
  let cur = null, from = null, trans = null;
  let hud = '', cursor = '';
  const trail = [];
  let dist = 0, distShown = -1;

  const state = (sc) => {
    if (!built.has(sc.id)) built.set(sc.id, sc.build(env, sc.mem));
    return built.get(sc.id);
  };

  function layout() {
    const W = innerWidth, H = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    Object.assign(env, { W, H, dpr });
    for (const c of [canvas, buf]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const r = hooks.panelRect();
    env.mobile = r.mobile;
    env.x0 = r.mobile ? 0 : r.width;
    env.x1 = W;
    env.vw = env.x1 - env.x0;
    env.cx = env.x0 + env.vw / 2;
    env.vh = r.mobile ? r.sceneH : H;
    built.clear();
  }

  // Parallax plus travel offset for a layer at depth d (0 = sky, 1 = nearest).
  const PX = reduce ? 0 : 26, PY = reduce ? 0 : 9;
  const parallax = (d) => ({ x: -ptr.sx * d * PX, y: -ptr.sy * d * PY });
  const shifted = (k) => (d) => {
    const p = parallax(d);
    p.x += k * env.vw * (0.1 + 0.95 * d);
    return p;
  };

  function drawScene(g, sc, off) {
    const s = state(sc);
    g.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
    s.off = off;
    sc.draw(g, env, s, off);
  }

  function travel(id, dir = 1) {
    const next = SCENES[id];
    if (!next || next === cur) return;
    if (!cur) { cur = next; return; }
    from = cur;
    cur = next;
    trans = { t: 0, dur: reduce ? 0.45 : 1.9, dir: Math.sign(dir) || 1, mode: next.access };
    trail.length = 0;
    hooks.onTravel?.(next.id);
  }

  // Pointer
  const pos = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; };
  const inScene = () => ptr.x >= env.x0 && ptr.y <= env.vh;
  canvas.addEventListener('pointerdown', (e) => {
    pos(e); ptr.down = true; ptr.inside = true;
    if (!trans && cur) cur.down?.(ptr, env, state(cur), api);
  });
  addEventListener('pointermove', (e) => {
    const px = ptr.x, py = ptr.y;
    pos(e);
    ptr.inside = e.target === canvas && inScene();
    ptr.moved = true; ptr.last = env.t;
    if (ptr.inside) {
      const d = Math.hypot(ptr.x - px, ptr.y - py);
      if (d < 200) dist += d;
      const lp = trail[trail.length - 1];
      if (!lp || Math.hypot(lp.x - ptr.x, lp.y - ptr.y) > 7) trail.push({ x: ptr.x, y: ptr.y, t: env.t });
      if (!trans && cur) cur.move?.(ptr, env, state(cur), api);
    }
  }, { passive: true });
  const up = () => {
    if (ptr.down && !trans && cur) cur.up?.(ptr, env, state(cur), api);
    ptr.down = false;
  };
  addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { ptr.inside = false; });

  // The trail you leave behind. It fades after a few seconds.
  function drawTrail(g) {
    while (trail.length && env.t - trail[0].t > 2.6) trail.shift();
    if (trail.length < 2 || !cur) return;
    g.save();
    g.lineCap = 'round';
    g.lineWidth = 1.6;
    g.setLineDash([2, 7]);
    for (let i = 1; i < trail.length; i++) {
      const a = 1 - (env.t - trail[i].t) / 2.6;
      g.strokeStyle = rgba(cur.ink, 0.55 * a);
      g.beginPath();
      g.moveTo(trail[i - 1].x, trail[i - 1].y);
      g.lineTo(trail[i].x, trail[i].y);
      g.stroke();
    }
    g.restore();
  }

  // How you got there: no roads, so it's a plane, a canoe, or your feet.
  function drawVehicle(g, tr) {
    const p = smooth(0.04, 0.96, tr.t);
    if (p <= 0 || p >= 1) return;
    let xa = env.x0 + env.vw * 0.02, xb = env.x1 - env.vw * 0.02;
    if (tr.dir < 0) [xa, xb] = [xb, xa];
    const face = tr.dir;
    const sc = clamp(env.vw / 820, 0.7, 1.35);
    const ink = cur.ink;
    g.save();
    if (tr.mode === 'air') {
      const x = lerp(xa, xb, p);
      const y = env.vh * (0.36 - 0.12 * Math.sin(Math.PI * p));
      g.translate(x, y);
      g.rotate(-0.08 * face * Math.cos(Math.PI * p));
      g.scale(sc * face, sc);
      g.fillStyle = rgba(ink, 0.92);
      g.beginPath();
      g.moveTo(-34, -2); g.quadraticCurveTo(-10, -7, 18, -4); g.quadraticCurveTo(26, -2, 27, 1);
      g.quadraticCurveTo(10, 5, -26, 2); g.lineTo(-38, -10); g.lineTo(-33, -11); g.closePath();
      g.fill();
      g.fillRect(-10, -9, 24, 2.6); // high wing
      g.fillRect(-6, -7, 1.5, 9); // strut
      g.fillRect(4, 3, 1.5, 6); g.fillRect(1, 8.5, 8, 2); // float
      g.globalAlpha = 0.35;
      g.fillRect(27, -8 + 6 * Math.sin(env.t * 60), 1.6, 9); // prop blur
    } else if (tr.mode === 'water') {
      const x = lerp(xa, xb, p);
      const y = env.vh * 0.9;
      g.translate(x, y);
      g.scale(sc * face, sc);
      g.strokeStyle = rgba(ink, 0.35);
      g.lineWidth = 1.2;
      for (let i = 1; i <= 3; i++) {
        g.beginPath(); g.moveTo(-30 - i * 14, 4 + i * 1.5); g.lineTo(-18 - i * 10, 3 + i * 0.8); g.stroke();
      }
      g.fillStyle = rgba(ink, 0.92);
      g.beginPath();
      g.moveTo(-34, -2); g.quadraticCurveTo(0, 7, 34, -2); g.quadraticCurveTo(0, 2, -34, -2); g.fill();
      g.beginPath(); g.arc(2, -16, 3.2, 0, Math.PI * 2); g.fill();
      g.fillRect(-1, -13, 6, 11);
      const sw = Math.sin(env.t * 7);
      g.lineWidth = 1.6;
      g.strokeStyle = rgba(ink, 0.92);
      g.beginPath(); g.moveTo(4 + sw * 8, -14); g.lineTo(-6 - sw * 10, 8); g.stroke();
    } else {
      // On foot: boot prints appear one by one and fade.
      const N = 12;
      g.fillStyle = ink;
      for (let i = 0; i < N; i++) {
        const q = i / (N - 1);
        const age = p - q * 0.82;
        if (age < 0) continue;
        const a = clamp(1 - age * 2.2) * 0.6;
        if (a <= 0) continue;
        const x = lerp(xa, xb, q);
        const y = env.vh * (0.9 + 0.025 * Math.sin(q * 5)) + (i % 2 ? 7 : -7) * sc;
        g.globalAlpha = a;
        g.save();
        g.translate(x, y);
        g.rotate(face > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.scale(sc, sc);
        g.beginPath(); g.ellipse(0, -4, 3.6, 5.2, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(0, 5.5, 3, 3.2, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
    g.restore();
  }

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    env.t += dt;

    // Smooth the parallax toward the pointer.
    const tx = ptr.inside ? clamp((ptr.x - env.cx) / (env.vw / 2), -1, 1) : 0;
    const ty = ptr.inside ? clamp((ptr.y - env.vh / 2) / (env.vh / 2), -1, 1) : 0;
    ptr.sx = lerp(ptr.sx, tx, 1 - Math.exp(-dt * 3));
    ptr.sy = lerp(ptr.sy, ty, 1 - Math.exp(-dt * 3));

    if (cur) {
      const s = state(cur);
      cur.update?.(dt, env, s, ptr, api);
      ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      if (trans) {
        trans.t = Math.min(1, trans.t + dt / trans.dur);
        const e = easeInOut(trans.t);
        const k = reduce ? 0 : trans.dir;
        drawScene(ctx, cur, shifted((1 - e) * k));
        drawScene(bctx, from, shifted(-e * k));
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - smooth(0.1, 0.85, e);
        ctx.drawImage(buf, 0, 0);
        ctx.globalAlpha = 1;
        ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
        if (!reduce) drawVehicle(ctx, trans);
        if (trans.t >= 1) { trans = null; from = null; }
      } else {
        drawScene(ctx, cur, parallax);
        cur.overlay?.(ctx, env, s, ptr);
        drawTrail(ctx);
      }
      const h = trans ? '' : (s.hud || '');
      if (h !== hud) { hud = h; hooks.onHud?.(hud); }
      const c = trans ? 'default' : (ptr.inside && cur.cursor?.(ptr, env, s)) || 'crosshair';
      if (c !== cursor) { cursor = c; canvas.style.cursor = c; }
    }
    const km = Math.round(dist / 2000 * 10) / 10;
    if (km !== distShown) { distShown = km; hooks.onDist?.(km); }
    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastT = performance.now(); requestAnimationFrame(frame); }
  });

  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });

  const api = {
    travel,
    navigate: (id) => hooks.onNavigate?.(id),
    sound: (name, opts) => hooks.onSound?.(name, opts),
    get scene() { return cur?.id; },
    relayout: layout,
  };
  layout();
  requestAnimationFrame(frame);
  return api;
}
