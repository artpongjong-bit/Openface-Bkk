(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const stage = $('#stage'), canvas = $('#view'), pen = canvas.getContext('2d', { alpha: false }), over = $('#ink'), ctx = over.getContext('2d'), labels = $('#labels'), panel = $('#room'), card = $('#card');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OPEN_AFTER = 260;          // ms the cursor rests on a part of the site before it opens
  const SITE = 0;                  // level 0 = whole site, 1 = arrival, 2 = café, 3 = garden
  const NIGHT = 'rgb(23 17 14)', RED = '#e2452f';

  /* ---------- the two isometric pictures: roof on and roof off ----------
     Both share the same frame, neighbours included. All positions are in pixels of these pictures; café and garden shapes were traced on an earlier roof-off picture and are moved into place here. */
  const PICS = { closed: 'assets/web/iso-closed.jpg', open: 'assets/web/iso-open.jpg' }, WIDE = 2688, TALL = 1520, FRAME = [WIDE, 1512];
  const MORE = [{ src: 'assets/web/iso-above.webp', y: -1630, h: 1700 }, { src: 'assets/web/iso-below.webp', y: 1450, h: 1700 }];     // more of the neighbourhood for upright screens; the inner edges fade into the pictures
  const FIT = (() => { const a = .98996, b = -.00409, c = -.00446, d = .98735, e = 2.89, f = 25.1, D = a * d - b * c; return [d / D, -b / D, -c / D, a / D, (c * f - d * e) / D, (b * e - a * f) / D]; })();   // tracing → picture
  const settle = (p, level) => level > 1 ? [FIT[0] * p[0] + FIT[2] * p[1] + FIT[4], FIT[1] * p[0] + FIT[3] * p[1] + FIT[5]] : p;
  const corners = (x0, y0, x1, y1) => [[x0, y0], [x1, y1]];
  const LEVEL = {                  // what has to fit in the picture
    0: { name: 'Whole site', fit: corners(345, 20, 2500, 1440) },
    1: { name: 'Arrival', fit: corners(300, 720, 1220, 1500) },
    2: { name: 'Café', fit: corners(860, 500, 1810, 1270) },
    3: { name: 'Garden', fit: corners(1390, 290, 2400, 990) }
  };
  const zones = {
    1: { level: 1, name: 'Arrival', at: [790, 1240], lead: 60, shape: [[0, 1180], [380, 985], [385, 1055], [562, 1182], [610, 1150], [610, 1030], [690, 940], [785, 872], [900, 962], [1190, 1130], [1145, 1170], [1145, 1355], [1060, 1400], [980, 1440], [900, 1520], [0, 1520]] },
    2: { level: 2, name: 'Café', at: [1235, 760], shape: [[365, 690], [1020, 325], [1020, 225], [1275, 82], [1415, 180], [1475, 330], [1485, 490], [1842, 745], [1800, 800], [1800, 985], [1150, 1350], [1145, 1170], [1190, 1130], [785, 872], [690, 940], [610, 1030], [610, 1150], [562, 1182], [385, 1055], [365, 880]] },
    3: { level: 3, name: 'Garden', at: [1840, 480], shape: [[1490, 487], [1478, 370], [1850, 180], [2035, 325], [2372, 475], [2372, 680], [1808, 985], [1808, 800], [1845, 745]] }
  };
  const ROUTE = [[0, 1300], [300, 1200], [640, 1320], [930, 1505], [1080, 1480], [1420, 1288]];       // the one-way route, as far as the car in the lane
  const middle = v => { let a = 0, x = 0, y = 0; v.forEach((p, i) => { const q = v[(i + 1) % v.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / (3 * a), y / (3 * a)]; };
  const rooms = (window.OPENFACE_ROOMS || []).map(r => { const shape = r.shape.map(p => settle(p, r.level)); return { ...r, shape, at: r.at ? settle(r.at, r.level) : middle(shape) }; });
  const PLAN = { 1: { src: 'plan-site', box: [-29, -.5, 67, 21] }, 2: { src: 'plan-cafe', box: [-1, -.5, 36, 21] } }; PLAN[3] = PLAN[2];
  const count = f => rooms.filter(r => r.level === f).length;

  /* ---------- state ---------- */
  let W = 0, H = 0, dpr = 1, ready = false, level = SITE, active = null, hovered = null, want = null, art = null;
  const move = { t: 1 }, s = { cam: [WIDE / 2, FRAME[1] / 2, WIDE], focus: 0, open: 0, px: 0, py: 0 };   // cam = centre x, centre y, picture pixels per screen width
  let parallax = [0, 0], tags = 0, lit = null, prevLit = null, fadeIn = 0, fadeOut = 0;
  const glow = new Map();          // hovered places, each easing in and out by itself

  /* ---------- animation helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10), glide = t => smooth(Math.pow(t, .78)), running = {};
  const tween = (key, ms, fn, ease = glide) => new Promise(done => { running[key] = { t0: performance.now(), ms: calm ? 1 : ms, fn, ease, done }; kick(); });
  const life = openfaceLife(() => kick()); const halted = calm; if (calm) life.still();
  const moving = () => ready && !halted && !stage.inert && !document.hidden;
  let raf = 0, clock = 0, last = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0; const dt = Math.min(60, now - last); last = now;
    for (const k in running) { const a = running[k], t = clamp((now - a.t0) / a.ms, 0, 1); a.fn(a.ease(t)); if (t === 1) { if (running[k] === a) delete running[k]; a.done(); } }
    let more = Object.keys(running).length > 0;
    s.px += (parallax[0] - s.px) * .06; s.py += (parallax[1] - s.py) * .06; if (Math.abs(parallax[0] - s.px) + Math.abs(parallax[1] - s.py) > .05) more = true;
    if (hovered && !glow.has(hovered)) glow.set(hovered, 0);
    for (const [k, v] of glow) { const goal = k === hovered ? 1 : 0, n = v + (goal - v) * (calm ? 1 : .16); if (Math.abs(goal - n) > .01) { glow.set(k, n); more = true; } else if (goal) glow.set(k, 1); else glow.delete(k); }
    if (!calm && !stage.inert && (lit?.route || [...glow.keys()].some(k => k.route))) { clock += dt / 1000; more = true; }      // only the route keeps moving
    if (moving()) { life.step(dt / 1000); more = true; } life.run(moving());
    draw(); if (more) kick();
  }

  /* Van Wijk & Nuij: the smoothest path between two views, the way a camera crane would travel */
  function flight(a, b) {
    const rho = 1.15, [x0, y0, w0] = a, [x1, y1, w1] = b, dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
    if (d < .01) { const S = Math.log(w1 / w0) / rho; return { S: Math.abs(S), at: t => [x0 + dx * t, y0 + dy * t, w0 * Math.exp(rho * t * S)] }; }
    const r2 = rho * rho, r4 = r2 * r2, b0 = (w1 * w1 - w0 * w0 + r4 * d2) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r4 * d2) / (2 * w1 * r2 * d);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / rho;
    return { S: Math.abs(S), at: t => { const q = t * S, c = Math.cosh(r0), u = w0 / (r2 * d) * (c * Math.tanh(rho * q + r0) - Math.sinh(r0)); return [x0 + u * dx, y0 + u * dy, w0 * c / Math.cosh(rho * q + r0)]; } };
  }
  function fly(to, ms) { const f = flight(s.cam, to); return tween('cam', ms || clamp(800 + f.S * 800, 1200, 2300), t => { s.cam = t === 1 ? to : f.at(t); }); }

  /* ---------- camera: pan and zoom over the picture ---------- */
  const small = () => W <= 860, filled = () => W / H > 1;                                        // a wide screen is always filled by the picture; on an upright one its edges melt into the background
  let eye = null;                  // scale and shift for this frame
  function within([x, y, w]) {     // keep the picture's edges off a wide screen
    if (!filled()) return [x, y, w]; w = Math.min(w, FRAME[0], FRAME[1] * W / H); const h = w * H / W; return [clamp(x, w / 2, FRAME[0] - w / 2), clamp(y, h / 2, FRAME[1] - h / 2), w];
  }
  const aim = () => { const [x, y, w] = s.cam, k = W / w, c = within([x - s.px / k, y - s.py / k, w]), z = W / c[2]; eye = [z, W / 2 - c[0] * z, H / 2 - c[1] * z]; };
  const toScreen = p => [p[0] * eye[0] + eye[1], p[1] * eye[0] + eye[2]];
  function freeRect(inRoom) {      // the part of the screen the controls leave free
    if (small()) return inRoom ? [10, 70, W - 10, Math.max(230, card.offsetTop - 14)] : level === SITE ? [6, 150, W - 6, $('#levels').offsetTop - 30] : [10, 190 + rows(true) * 42, W - 10, $('#levels').offsetTop - 24 - rows(false) * 42];
    return inRoom ? [card.offsetLeft + card.offsetWidth + 32, H * .1, W - 48, H * .9] : [W * .13, H * .1, W - 236 - W * .06, H * .93];
  }
  function frameOn(pts, inRoom) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), [l, t, r, b] = freeRect(inRoom);
    const k = Math.min((r - l) / (x1 - x0), (b - t) / (y1 - y0), inRoom ? 1.9 : 1.6);
    return within([(x0 + x1) / 2 - ((l + r) / 2 - W / 2) / k, (y0 + y1) / 2 - ((t + b) / 2 - H / 2) / k, W / k]);
  }
  const homeView = () => level === SITE && filled() ? within([FRAME[0] / 2, FRAME[1] / 2, Math.min(FRAME[0], FRAME[1] * W / H) * .975]) : frameOn(LEVEL[level].fit, false);
  const roomView = r => frameOn(r.shape, true);

  /* ---------- drawing ---------- */
  const veilArt = document.createElement('canvas'), vtx = veilArt.getContext('2d'), SOFT = 7;     // the darkening is painted small and enlarged, which softens its edge
  function draw() {
    if (!W || !art) return; aim();
    let hot = null, heat = 0; for (const [k, v] of glow) if (k.id && k !== lit && v > heat) { hot = k; heat = v; }
    const veil = Math.max(s.focus * .8, heat * (1 - s.focus) * .42), spots = [];
    if (lit) spots.push([lit.shape, fadeIn]);
    if (prevLit && fadeOut * s.focus > .01) spots.push([prevLit.shape, fadeOut * s.focus]); else if (hot) spots.push([hot.shape, heat * mix(1, .45, s.focus)]);
    const [z, x, y] = eye, d = canvas.width / W, lay = (im, a) => { pen.globalAlpha = a; pen.drawImage(im, 0, 0, WIDE, TALL); };
    pen.imageSmoothingQuality = 'high';
    if (!filled()) { pen.setTransform(d, 0, 0, d, 0, 0); pen.globalAlpha = 1; const g = pen.createLinearGradient(0, y, 0, y + TALL * z); g.addColorStop(0, SKY); g.addColorStop(.35, SKY); g.addColorStop(.75, GROUND); pen.fillStyle = g; pen.fillRect(0, 0, W, H); }
    pen.save(); pen.setTransform(d * z, 0, 0, d * z, d * x, d * y); pen.beginPath(); pen.rect(0, 0, WIDE, TALL); pen.clip();
    if (s.open < 1) lay(art.closed, 1); if (s.open > 0) lay(art.open, s.open); if (filled()) life.paint(pen, s.open); pen.restore();
    if (!filled()) {               // upright: the street goes on above and below, and melts into the background at the ends of the screen
      const more = i => { const m = MORE[i]; if (m.im) { pen.globalAlpha = 1; pen.drawImage(m.im, 0, m.y, WIDE, m.h); } }, whole = MORE[0].im && MORE[1].im, top = whole ? MORE[0].y : 0, end = whole ? MORE[1].y + MORE[1].h : TALL;
      pen.setTransform(d * z, 0, 0, d * z, d * x, d * y); more(1); life.paint(pen, s.open); more(0); pen.setTransform(d, 0, 0, d, 0, 0); pen.globalAlpha = 1;
      const melt = (tint, a, b, k = 'ff') => { const g = pen.createLinearGradient(0, a, 0, b); g.addColorStop(0, tint + k); g.addColorStop(.5, tint + (k === 'ff' ? '8c' : '70')); g.addColorStop(1, tint + '00'); pen.fillStyle = g; pen.fillRect(0, Math.min(a, b), W, Math.abs(b - a)); };
      melt(SKY, y + top * z - 1, y + (top + 300) * z); melt(GROUND, y + end * z + 1, y + (end - 300) * z); if (whole && s.focus < 1) { pen.globalAlpha = 1 - s.focus; melt(SKY, 0, H * .34, 'f2'); melt(GROUND, H, H * .72, 'f2'); pen.globalAlpha = 1; }
    }
    if (veil > .003) {
      vtx.setTransform(1, 0, 0, 1, 0, 0); vtx.globalCompositeOperation = 'copy'; vtx.globalAlpha = 1; vtx.fillStyle = NIGHT; vtx.fillRect(0, 0, veilArt.width, veilArt.height); vtx.globalCompositeOperation = 'destination-out'; vtx.setTransform(1 / SOFT, 0, 0, 1 / SOFT, 0, 0);
      for (const [v, a] of spots) { vtx.globalAlpha = clamp(a, 0, 1); vtx.beginPath(); v.map(toScreen).forEach((p, i) => vtx[i ? 'lineTo' : 'moveTo'](...p)); vtx.fill(); }
      pen.setTransform(d, 0, 0, d, 0, 0); pen.globalAlpha = veil; pen.drawImage(veilArt, 0, 0, veilArt.width * SOFT, veilArt.height * SOFT);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = ctx.lineCap = 'round';
    route(); for (const [k, v] of glow) if (move.t === 1 && (k.id ? k.level === level && k !== lit : level === SITE)) edge(k.shape.map(toScreen), v, k.id ? .06 : .16);
    if (tags > 0) leaders();
  }
  const trace = v => { ctx.beginPath(); v.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); };
  function edge(pts, v, tint) { trace(pts); ctx.closePath(); ctx.globalAlpha = v * tint; ctx.fillStyle = RED; ctx.fill(); ctx.globalAlpha = v; ctx.strokeStyle = '#f4f1ec'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
  function route() {               // the one-way route, drawn on the ground in front of the café
    let v = 0; for (const [k, g] of glow) if (k.route) v = Math.max(v, g * (1 - s.focus)); if (lit?.route) v = Math.max(v, fadeIn); if (prevLit?.route) v = Math.max(v, fadeOut * s.focus); if (v < .01) return;
    const p = ROUTE.map(toScreen), e = p[p.length - 1], f = p[p.length - 2]; ctx.beginPath(); ctx.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) ctx.arcTo(...p[i], ...p[i + 1], 110 * eye[0]); ctx.lineTo(...e);
    ctx.globalAlpha = v; ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.setLineDash([11, 9]); ctx.lineDashOffset = -clock * 26; ctx.stroke(); ctx.setLineDash([]);
    ctx.translate(...e); ctx.rotate(Math.atan2(e[1] - f[1], e[0] - f[0])); trace([[14, 0], [-3, -8], [-3, 8]]); ctx.closePath(); ctx.fillStyle = RED; ctx.fill(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
  }

  /* ---------- labels beside the picture, tied to their places by a dot and a line: lines only ever run level or upright ---------- */
  const rows = top => { const n = count(level), a = Math.ceil(n / 2); return Math.ceil((top ? a : n - a) / 2); };
  const ROW = 42, GAP = 40;
  function stack(set, allowed) {       // phone: rows of labels, each straight above or below its own dot, with no line running through another label
    const n = set.length, deep = Math.min(Math.max(n, 1), 3), put = []; let best = { cost: Infinity, list: [] };
    const clash = (a, b) => a.row === b.row ? a.x < b.x + b.el.w + 8 && b.x < a.x + a.el.w + 8 : (([far, near]) => far.el.dot[0] > near.x - 7 && far.el.dot[0] < near.x + near.el.w + 7)(a.row > b.row ? [a, b] : [b, a]);
    (function next(i, cost) {
      if (cost >= best.cost) return; if (i === n) { best = { cost, list: put.slice() }; return; }
      const el = set[i], d = el.dot[0], lo = Math.max(12, d + 11 - el.w), hi = Math.max(lo, Math.min(W - 12 - el.w, d - 11)), mid = clamp(d - el.w / 2, lo, hi);
      for (let row = 0; row < deep; row++) for (const x of [mid, lo, hi, mix(lo, hi, .2), mix(lo, hi, .4), mix(lo, hi, .6), mix(lo, hi, .8)]) {
        const one = { el, row, x }; if (put.some(o => clash(one, o))) continue;
        put.push(one); next(i + 1, cost + row * 30 + (row >= allowed ? 1000 : 0) + Math.abs(x + el.w / 2 - d)); put.pop();
      }
    })(0, 0);
    return best;
  }
  function arrange() {
    const els = [...labels.children].filter(el => el.offsetWidth); labels.style.transform = ''; if (!els.length || !W) return;
    const keep = [s.cam, s.px, s.py]; s.cam = homeView(); s.px = s.py = 0; aim();                                   // lay out for the resting view
    for (const el of els) { el.dot = toScreen(el.at); el.w = el.offsetWidth; el.h = el.offsetHeight; }
    const put = (el, x, y, exit) => { el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; el.exit = exit; };
    if (small()) {                                 // phone: rows above and rows below the picture, upright lines
      const top = $('#home').offsetTop + $('#home').offsetHeight + 12, floor = $('#levels').offsetTop - 12, list = els.sort((a, b) => a.dot[1] - b.dot[1]), n = list.length; let best = null;
      for (let cut = Math.max(0, n - 4); cut <= Math.min(4, n); cut++) { const up = stack(list.slice(0, cut), rows(true)), down = stack(list.slice(cut), rows(false)), cost = up.cost + down.cost + Math.abs(cut - Math.ceil(n / 2)) * 60; if (!best || cost < best.cost) best = { cost, up, down }; }
      const last = Math.max(rows(true), ...best.up.list.map(o => o.row + 1)) - 1, first = floor - Math.max(rows(false), ...best.down.list.map(o => o.row + 1)) * ROW;
      for (const { el, row, x } of best.up.list) { const y = top + (last - row) * ROW; put(el, x, y, [[el.dot[0], y + el.h]]); }
      for (const { el, row, x } of best.down.list) { const y = first + row * ROW; put(el, x, y, [[el.dot[0], y]]); }
    } else {                                       // wide screen: a column on each side, level lines
      const xs = LEVEL[level].fit.map(p => toScreen(p)[0]), left = Math.min(...xs), right = Math.max(...xs), list = els.sort((a, b) => a.dot[0] - b.dot[0]), n = list.length > 1 ? Math.ceil(list.length / 2) : 0, side = $('#home').offsetLeft;
      [list.slice(0, n), list.slice(n)].forEach((set, r) => {
        if (!set.length) return; set.sort((a, b) => a.dot[1] - b.dot[1]); const wide = Math.max(...set.map(el => el.w)), x = r ? Math.min(right + 18, $('#levels').offsetLeft - 18 - wide) : Math.max(left - 18, side + wide);
        const back = $("#up").getBoundingClientRect(), lo = r ? 40 : x - wide > back.right + 12 ? back.top - 4 : back.bottom + 10, hi = H - 90, ys = set.map(el => el.dot[1] - el.h / 2);
        ys[0] = Math.max(ys[0], lo); for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + GAP); for (let i = ys.length - 1, m = hi; i >= 0; i--, m -= GAP) ys[i] = Math.min(ys[i], m);
        set.forEach((el, i) => { const y = ys[i] + el.h / 2; put(el, r ? x : x - el.w, ys[i], Math.abs(y - el.dot[1]) < 1 ? [[x, el.dot[1]]] : [[x, y], [el.dot[0], y]]); });      // no room beside its dot: level first, then straight up or down
      });
    }
    [s.cam, s.px, s.py] = keep; aim();
  }
  function leaders() {
    const one = [...labels.children].find(el => el.exit && el.w); if (!one) return;
    const now = toScreen(one.at), dx = now[0] - one.dot[0], dy = now[1] - one.dot[1]; labels.style.transform = `translate(${dx}px,${dy}px)`;      // labels drift with the picture, so the lines stay straight
    for (const el of labels.children) {
      if (!el.exit || !el.w) continue;
      const on = el.target === hovered, d = toScreen(el.at), path = [d, ...el.exit.map(p => [p[0] + dx, p[1] + dy]).reverse()]; let total = 0; const len = path.slice(1).map((p, i) => { const l = Math.hypot(p[0] - path[i][0], p[1] - path[i][1]); total += l; return l; });
      let run = total * tags; ctx.beginPath(); ctx.moveTo(...d);        // the line grows from the place to its label
      for (let i = 0; i < len.length && run > 0; i++) { const f = Math.min(1, run / len[i]), a = path[i], b = path[i + 1]; ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); run -= len[i]; }
      ctx.globalAlpha = tags; ctx.strokeStyle = '#231a15'; ctx.lineWidth = on ? 1.6 : 1.1; ctx.stroke();
      ctx.beginPath(); ctx.arc(d[0], d[1], (on ? 6.5 : 4.5) * tags, 0, 7); ctx.fillStyle = on ? RED : '#231a15'; ctx.fill(); ctx.strokeStyle = '#f4f1ec'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  function showTags(on) { stage.classList.toggle('quiet', !on); if (on) { arrange(); const a = tags; tween('tags', 650, t => { tags = mix(a, 1, t); }); } else { delete running.tags; tags = 0; } }

  /* ---------- moving between the site, its parts and areas ---------- */
  function go(n) {
    if (!ready) return Promise.resolve(); if (move.t < 1) { want = n; return move.done; } if (n === level) return Promise.resolve();
    setHover(null); level = n; move.t = 0; paint(); showTags(false); if (!active) fly(homeView(), 1700);
    const o = s.open, o1 = n > 1 ? 1 : 0;                                // the roofs dissolve away, or come back
    move.done = tween('move', 1700, t => { move.t = t; s.open = mix(o, o1, t); }, t => t * t * (3 - 2 * t)).then(() => {
      if (want !== null && want !== level) { const w = want; want = null; return go(w); } want = null; if (!active) { showTags(true); restHover(); } });
    return move.done;
  }
  function light(r) { prevLit = lit === r ? null : lit; const start = fadeIn; lit = r; fadeOut = start; if (r) fadeIn = 0; return tween('light', 1100, t => { fadeOut = start * (1 - t); fadeIn = r ? t : 0; if (t === 1) prevLit = null; }); }
  function enter(r, byKey) {
    if (!ready || r === active) return; active = r; setHover(null); parallax = [0, 0]; showTags(false);
    $('#name').textContent = r.name; $('#level').textContent = LEVEL[r.level].name; $('#text').textContent = r.text; $('#includes').textContent = r.includes; $('#back span').textContent = LEVEL[r.level].name; $('#kind').textContent = r.route ? 'Layout' : 'Materials';
    $('#materials').replaceChildren(...r.materials.map(m => { const e = document.createElement('span'); e.textContent = m; return e; }));
    $('#count').textContent = `${rooms.indexOf(r) + 1} / ${rooms.length}`; $('#look').hidden = !r.stills.length; $('#look span').textContent = r.stills.length > 1 ? `${r.stills.length} still images` : 'Still image'; keyPlan(r);
    stage.classList.add('inside'); panel.inert = false; if (byKey) setTimeout(() => $('#back').focus({ preventScroll: true }), 60);
    history.replaceState(null, '', '#' + r.id); light(r); if (r.level !== level || move.t < 1) go(r.level);
    const f0 = s.focus; tween('focus', 1300, t => { s.focus = mix(f0, 1, t); }); fly(roomView(r));
  }
  function leave(byKey) {
    if (!active) return; const was = active; active = null; setHover(null); stage.classList.remove('inside'); panel.inert = true;
    if (byKey) setTimeout(() => $(`.tag[data-id="${was.id}"]`)?.focus(), 450);
    history.replaceState(null, '', location.pathname + location.search); light(null); const f0 = s.focus; tween('focus', 1100, t => { s.focus = f0 * (1 - t); });
    fly(homeView()).then(() => { if (!active && move.t === 1) { showTags(true); restHover(); } });
  }
  const step = d => { if (active) enter(rooms[(rooms.indexOf(active) + d + rooms.length) % rooms.length]); };

  /* ---------- pointer: hovering a part of the site opens it, hovering an area only highlights it ---------- */
  let timer = 0, mouse = null;
  const inside = (p, v) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i][1] > p[1]) !== (v[j][1] > p[1]) && p[0] < (v[j][0] - v[i][0]) * (p[1] - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) c = !c; return c; };
  function hit(...p) { const list = level === SITE ? Object.values(zones) : rooms.filter(r => r.level === level).sort((a, b) => !!b.high - !!a.high); return list.find(r => inside(p, r.shape.map(toScreen))) || null; }
  function setHover(o, open) {
    if (o === active) o = null; if (o === hovered && !(open && o && !timer)) return;
    hovered = o; clearTimeout(timer); timer = 0; stage.classList.toggle('over', !!o); for (const el of labels.children) el.classList.toggle('on', el.target === o);
    if (o && !o.id && open) timer = setTimeout(() => { timer = 0; if (hovered === o) go(o.level); }, OPEN_AFTER); kick();
  }
  function restHover() { if (mouse && !active) setHover(hit(...mouse)); }
  const choose = (o, byKey) => { if (o) o.id ? enter(o, byKey) : go(o.level); };
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; mouse = [e.clientX, e.clientY]; if (!ready || move.t < 1 || running.cam) return;
    if (!calm) parallax = [(e.clientX / W - .5) * 26, (e.clientY / H - .5) * 18];
    setHover(hit(...mouse), true); kick();
  });
  canvas.addEventListener('pointerleave', () => { mouse = null; setHover(null); });
  canvas.addEventListener('click', e => { if (!ready || move.t < 1) return; const o = hovered || hit(e.clientX, e.clientY); if (o) { if (o !== active) choose(o); } else if (active) leave(); });

  /* ---------- controls ---------- */
  function tag(o) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.target = o; b.at = o.at; b.append(o.name);
    if (o.id) b.dataset.id = o.id; else { b.classList.add('floor'); const n = document.createElement('small'); n.textContent = count(o.level) + (count(o.level) === 1 ? ' area' : ' areas'); b.append(n); }
    b.onpointerenter = e => { if (e.pointerType === 'mouse' && ready && move.t === 1 && !active) setHover(o, true); }; b.onpointerleave = () => setHover(null); b.onclick = e => choose(o, e.detail === 0); return b;
  }
  function paint() {
    labels.replaceChildren(...(level === SITE ? Object.values(zones) : rooms.filter(r => r.level === level)).map(tag));
    for (const b of $$('[data-level]')) b.setAttribute('aria-pressed', +b.dataset.level === level); $('#up').hidden = level === SITE; $('#hint').hidden = true;
  }
  for (const b of $$('[data-level]')) {
    const n = +b.dataset.level; let wait = 0; b.onclick = () => { clearTimeout(wait); go(n); };
    b.onpointerenter = e => { if (e.pointerType !== 'mouse' || !n || n === level) return; if (move.t === 1 && level === SITE) setHover(zones[n]); wait = setTimeout(() => go(n), OPEN_AFTER); };
    b.onpointerleave = () => { clearTimeout(wait); setHover(null); };
  }
  const make = (n, a, into) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); into?.append(e); return e; };
  function keyPlan(r) {
    const P = PLAN[r.level], im = $('#plan img'), src = `assets/web/${P.src}.png`; if (im.getAttribute('src') !== src) { im.src = src; im.width = P.box[2] * 10; im.height = P.box[3] * 10; $('#plan svg').setAttribute('viewBox', P.box.join(' ')); }
    $('#plan svg').replaceChildren(...rooms.filter(o => PLAN[o.level] === P).map(o => { const p = make('polygon', { points: o.plan.map(q => q.join()).join(' ') }); if (o === r) p.setAttribute('class', 'on'); make('title', {}, p).textContent = o.name; p.onclick = () => enter(o); return p; }));
  }
  $('#up').onclick = () => go(SITE); $('#back').onclick = e => leave(e.detail === 0); $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  $('#fold').onclick = () => { const open = $('#fold').getAttribute('aria-expanded') !== 'true'; $('#fold').setAttribute('aria-expanded', open); if (small()) setTimeout(() => { if (active) fly(roomView(active), 900); }, calm ? 0 : 620); };

  /* ---------- still images, each with its viewpoint on the plan ---------- */
  const stills = $('#stills'), pic = $('#pic'), mapSvg = $('#where svg'); let shot = -1, turnTo = 0, view = null, shutting = false;
  async function dissolve(open, el, ready) {       // opening waits until the first picture is ready, so it never fades to black
    const turn = el.turn = (el.turn || 0) + 1; if (open) { el.style.opacity = 0; await Promise.race([ready, new Promise(f => setTimeout(f, 1500))]); if (el.turn !== turn) return; }
    await el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: open ? 1 : 0 }], { duration: calm ? 1 : open ? 1100 : 800, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'both' }).finished.catch(() => {});
    if (el.turn === turn && open) { el.style.opacity = ''; el.getAnimations().forEach(a => a.cancel()); }
  }
  function viewKey(r) {
    const area = r.map, P = PLAN[r.level], xs = area.map(q => q[0]), ys = area.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, box = $('#where');
    const u = Math.max(w / (box.clientWidth || 300), h / (box.clientHeight || 400));                                // metres per screen pixel, so markers stay the same size everywhere
    mapSvg.replaceChildren(); mapSvg.setAttribute('viewBox', [x, y, w, h].join(' ')); mapSvg.style.setProperty('--ratio', w / h);
    const g = make('radialGradient', { id: 'beam', gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 125 * u }, make('defs', {}, mapSvg)); make('stop', { offset: 0, 'stop-color': RED, 'stop-opacity': .6 }, g); make('stop', { offset: 1, 'stop-color': RED, 'stop-opacity': 0 }, g);
    make('image', { href: `assets/web/${P.src}.png`, x: P.box[0], y: P.box[1], width: P.box[2], height: P.box[3], preserveAspectRatio: 'none' }, mapSvg);
    make('path', { d: `M${x} ${y}h${w}v${h}h${-w}ZM${r.plan.map(q => q.join()).join('L')}Z`, 'fill-rule': 'evenodd', class: 'outside' }, mapSvg);
    view = { beam: make('g', { class: 'move' }, mapSvg), u }; view.cone = make('path', { fill: 'url(#beam)' }, view.beam); view.arrow = make('g', { class: 'move arrow' }, mapSvg);
    make('path', { d: `M0 ${-11 * u}V${-40 * u}`, 'stroke-width': 3.4 * u }, view.arrow); make('path', { d: `M0 ${-50 * u}l${8 * u} ${15 * u}h${-16 * u}z`, class: 'head' }, view.arrow);
    view.dots = r.stills.map((v, i) => { if (!v.from) return null; const d = make('g', { class: 'spot' }, mapSvg);
      const same = r.stills.slice(0, i).filter(o => o.from && o.from.join() === v.from.join()).length; d.setAttribute('transform', `translate(${v.from[0] + same * 21 * u},${v.from[1]})`);   // two pictures from one spot: numbers side by side
      make('circle', { r: 17 * u, class: 'reach' }, d); make('circle', { r: 9.5 * u, style: `stroke-width:${1.2 * u}px` }, d); make('text', { 'font-size': 11.5 * u, y: 4 * u }, d).textContent = i + 1; d.onclick = () => show(i); return d; });
  }
  function show(i, first) {
    const list = active.stills, n = (i + list.length) % list.length; if (n === shot) return; const v = list[n], im = new Image(); shot = n; im.alt = `${active.name}: ${v.note}`; im.src = v.src;
    const put = () => { if (stills.hidden || shot !== n || im.parentNode) return; const old = [...pic.children]; pic.append(im); const shape = o => o.naturalWidth / o.naturalHeight;
      for (const o of old) if (Math.abs(shape(o) - shape(im)) > .03) o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 1000, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' });
      im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm || first ? 1 : 1000, easing: 'cubic-bezier(.45,0,.35,1)' }).finished.then(() => old.forEach(o => o.remove()), () => {}); };
    const ready = (im.decode ? im.decode() : Promise.resolve()).then(put, put);
    view.beam.style.opacity = view.arrow.style.opacity = v.from ? 1 : 0;
    if (v.from) {
      turnTo = first ? v.face : turnTo + ((v.face - turnTo) % 360 + 540) % 360 - 180;                                // the arrow turns the short way round
      const a = v.wide * Math.PI / 360, R = 125 * view.u; view.cone.setAttribute('d', `M0 0L${-R * Math.sin(a)} ${-R * Math.cos(a)}A${R} ${R} 0 0 1 ${R * Math.sin(a)} ${-R * Math.cos(a)}Z`);
      view.beam.style.transform = view.arrow.style.transform = `translate(${v.from[0]}px,${v.from[1]}px) rotate(${turnTo}deg)`;
    }
    view.dots.forEach((d, k) => d?.classList.toggle('on', k === n)); if (view.dots[n]) mapSvg.append(view.dots[n]);
    const box = $('#thumbs'), b = box.children[n]; [...box.children].forEach((e, k) => e.setAttribute('aria-current', k === n)); box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm || first ? 'auto' : 'smooth' });
    stills.querySelector('header strong').textContent = active.name; stills.querySelector('header span').textContent = v.note; $('#turn span').textContent = `${n + 1} / ${list.length}`;
    for (const d of [1, -1]) new Image().src = list[(n + d + list.length) % list.length].src; return ready;
  }
  function openStills() {
    if (!active || !active.stills.length || !stills.hidden) return; stills.hidden = false; stage.inert = true; shot = -1; $('#thumbs').hidden = $('#turn').hidden = $('#sides').hidden = active.stills.length < 2; pic.replaceChildren(); viewKey(active);
    $('#thumbs').replaceChildren(...active.stills.map((v, i) => { const b = document.createElement('button'), im = new Image(); b.type = 'button'; im.src = v.thumb; im.alt = ''; b.setAttribute('aria-label', `Image ${i + 1}: ${v.note}`); b.append(im); b.onclick = () => show(i); return b; }));
    dissolve(true, stills, show(0, true)); $('#shut').focus({ preventScroll: true });
  }
  async function closeStills() { if (stills.hidden || shutting) return; shutting = true; stage.inert = false; kick(); await dissolve(false, stills); stills.hidden = true; stills.style.opacity = ''; stills.getAnimations().forEach(a => a.cancel()); shutting = false; $('#look').focus({ preventScroll: true }); }
  $('#look').onclick = openStills; $('#shut').onclick = closeStills;
  for (const id of ['#turn', '#sides']) { $(id + ' button').onclick = () => show(shot - 1); $(id + ' button:last-child').onclick = () => show(shot + 1); }
  let grab = null;                                 // swipe on touch screens
  pic.onpointerdown = e => { grab = [e.clientX, e.clientY]; };
  pic.onpointerup = e => { if (!grab) return; const dx = e.clientX - grab[0], dy = e.clientY - grab[1]; grab = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(shot + (dx < 0 ? 1 : -1)); };
  addEventListener('keydown', e => {
    if (!stills.hidden) {
      if (e.key === 'Escape') closeStills(); if (e.key === 'ArrowRight') show(shot + 1); if (e.key === 'ArrowLeft') show(shot - 1);
      if (e.key === 'Tab') { const f = [...stills.querySelectorAll('button')].filter(b => b.offsetParent), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }   // keep Tab within the open view
      return;
    }
    if (e.key === 'Escape') active ? leave(true) : go(SITE); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1);
  });

  document.addEventListener("visibilitychange", () => { life.run(moving()); kick(); });

  /* ---------- start ---------- */
  const SKY = '#c9c8bc', GROUND = '#968b85';
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W) return; dpr = Math.min(devicePixelRatio || 1, 2); for (const c of [canvas, over]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } veilArt.width = Math.ceil(W / SOFT); veilArt.height = Math.ceil(H / SOFT); if (!filled()) surround();
    if (running.cam) { running.cam.done(); delete running.cam; } s.cam = active ? roomView(active) : homeView(); if (tags > 0) arrange(); draw();
  }
  const fetchPic = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; });
  const surround = () => Promise.all(MORE.map(m => m.im || (m.wait ||= fetchPic(m.src).then(im => { m.im = im; kick(); }, () => { m.wait = null; }))));        // fetched only where it can be seen
  stage.classList.add('quiet');
  Promise.all([fetchPic(PICS.closed), fetchPic(PICS.open), innerWidth <= innerHeight && surround()]).then(([closed, open]) => {
    art = { closed, open };
    paint(); size(); new ResizeObserver(size).observe(stage); ready = true; canvas.classList.add('on');
    const wanted = rooms.find(r => '#' + r.id === location.hash);
    if (wanted) enter(wanted); else { const to = homeView(); s.cam = [to[0], to[1], to[2] * (filled() ? .86 : 1.15)]; fly(to, 1900).then(() => { if (level === SITE && !active) showTags(true); }); }
    document.fonts?.ready.then(() => { if (tags > 0) { arrange(); kick(); } });
  }).catch(e => { console.error(e); $('#hint').textContent = 'The pictures could not be loaded. Please reload the page.'; });
})();
