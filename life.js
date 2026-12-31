/* The moving parts of the isometric: wind in the tree, children and dog, café guests and barista, and the car that drops people off.
   Everything is placed in pixels of the isometric pictures (2688 × 1520). The clips were filmed from cut-outs of those pictures, so each lies exactly over its own place. */
window.openfaceLife = changed => {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- clips ---------- */
  const film = (src, box, loop, later) => {               // box = where the clip lies: x, y, width, height
    const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = later ? 'none' : 'auto'; v.loop = loop; v.src = 'assets/web/' + src; v.addEventListener('loadeddata', changed); v.addEventListener('seeked', changed); if (!later) v.load(); return { v, box, take: 0 };
  };
  const garden = film('life-garden.mp4', [1440, 0, 1248, 702], true), cafe = film('life-cafe.mp4', [860, 651.5, 1040, 585], true), arrival = film('life-arrival.mp4', [60, 792, 1280, 720], false), walkIn = film('life-walk-in.mp4', [60, 792, 1280, 720], false);
  /* a part of a clip with a soft outline; the outline is in picture pixels before the part is moved */
  const part = (clip, soft, outline, fit, k = 1.25) => {
    const [bx, by, bw, bh] = clip.box, c = document.createElement('canvas'), m = document.createElement('canvas'), xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    const x0 = Math.max(bx, Math.min(...xs) - soft * 2), y0 = Math.max(by, Math.min(...ys) - soft * 2), x1 = Math.min(bx + bw, Math.max(...xs) + soft * 2), y1 = Math.min(by + bh, Math.max(...ys) + soft * 2), w = x1 - x0, h = y1 - y0;
    c.width = m.width = Math.round(w * k); c.height = m.height = Math.round(h * k);
    const g = m.getContext('2d'), n = 14; g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.lineJoin = 'round'; g.beginPath(); outline.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath();
    g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .2; for (let i = 1; i <= n; i++) { g.lineWidth = soft * 2 * i / n; g.stroke(); }          // fades inwards from the outline
    const t = c.getContext('2d'), f = fit || { k: 1, x: 0, y: 0 }; let at = -1, on = false, take = 0;
    return (pen, a) => {
      const v = clip.v; if (a < .004) return; if (take !== clip.take) { take = clip.take; on = false; at = -1; }          // started again: forget the last picture
      if (v.readyState >= 2 && !v.seeking && v.currentTime !== at) { at = v.currentTime; on = true; t.globalCompositeOperation = 'copy'; const q = v.videoWidth / bw; t.drawImage(v, (x0 - bx) * q, (y0 - by) * q, w * q, h * q, 0, 0, c.width, c.height); t.globalCompositeOperation = 'destination-in'; t.drawImage(m, 0, 0); }
      if (on) { pen.globalAlpha = a; pen.drawImage(c, x0 * f.k + f.x, y0 * f.k + f.y, w * f.k, h * f.k); }
    };
  };
  const ring = (x, y, rx, ry) => Array.from({ length: 48 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 24), y + ry * Math.sin(i * Math.PI / 24)]);
  const tree = part(garden, 10, [[2060, -30], [2740, -30], [2740, 330], [2640, 430], [2570, 475], [2440, 445], [2360, 425], [2230, 432], [2110, 415], [2030, 340], [2005, 250], [2030, 110]]);
  const small = .7, play = part(garden, 46, ring(1862, 540, 212, 132), { k: small, x: 1850 - 1862 * small, y: 505 - 540 * small });      // the figures were filmed a little too large for the car and stools
  const people = [ring(1272, 806, 92, 82), ring(1448, 942, 100, 84), ring(1022, 1056, 84, 74)].map(r => part(cafe, 14, r, null, 1.85));      // two couples and the barista
  /* the drop-off is filmed in two halves that meet in one picture: out of the car to the long path, then along it and in behind the ribbed wall (the outline stops at that wall, so it always hides them) */
  const court = [[507, 1219], [590, 1190], [628, 1165], [645, 1070], [760, 1045], [915, 1075], [1010, 1130], [1072, 1172], [1072, 1392], [1010, 1392], [900, 1330], [780, 1300], [760, 1400], [690, 1410], [500, 1330]];
  const dropped = part(arrival, 6, court), walked = part(walkIn, 6, court);
  /* the visit goes on inside, seen with the roof off: in at the door and order, walk to the round table, then sit and drink (that one repeats). Fetched only when a car stops. */
  const INSIDE = [960, 900.9, 600, 337.5], order = film('life-order.mp4', INSIDE, false, true), settle = film('life-settle.mp4', INSIDE, false, true), stay = film('life-stay.mp4', INSIDE, true, true), visit = [order, settle, stay];
  const near = p => [960 + p[0] / 4.48, 900 + p[1] / 4.48], hall = [[60, 480], [330, 500], [640, 560], [740, 300], [1000, 270], [1300, 400], [1620, 450], [1960, 470], [2130, 580], [2260, 800], [2170, 1000], [1960, 1100], [1400, 1100], [1200, 1000], [800, 900], [560, 960], [200, 900], [60, 800]].map(near);
  const door = [[60, 480], [330, 500], [640, 560], [740, 300], [1000, 270], [1300, 420], [1500, 700], [1432, 850], [1432, 1010], [1200, 1000], [800, 900], [560, 960], [200, 900], [60, 800]].map(near);     // ends at the white wall, so they come into view from behind it
  const indoors = [part(order, 3, door, null, 2.4), part(settle, 5, hall, null, 2.4), part(stay, 5, hall, null, 2.4)], ENTER = 3.9;     // ENTER: the moment in the first clip when they reach the door

  /* ---------- the car ---------- */
  const sheet = new Image(); sheet.onload = changed; sheet.src = 'assets/web/car.webp';
  const CELL = [420, 330], COLS = 8, FIRST = -56, STEP = 2, COUNT = 52, SIZE = 1 / 1.5, FLAT = .621;            // directions are 2° apart; FLAT = how much the view foreshortens the ground
  const STOP = [640, 1318], CORNERS = [[-260, 1519, 0], [400, 1150, 150], [951, 1536, 190], [2590, 620, 130], [2960, 879, 0]], TOP = 125;
  const way = [], line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 0; i < n; i++) way.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  { let from = CORNERS[0];
    for (let i = 1; i < CORNERS.length; i++) {
      const p = CORNERS[i], q = CORNERS[i + 1], r = p[2]; if (!q) { line(from, p); way.push(p); break; }
      const toward = (o, d) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + (o[0] - p[0]) * d / l, p[1] + (o[1] - p[1]) * d / l]; }, a = toward(CORNERS[i - 1], r), b = toward(q, r); line(from, a);
      for (let j = 0; j < 40; j++) { const t = j / 40, u = 1 - t; way.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]); } from = b;
    } }
  const run = [0]; for (let i = 1; i < way.length; i++) run.push(run[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], (way[i][1] - way[i - 1][1]) / FLAT));
  const END = run[run.length - 1], HALT = run[way.reduce((b, p, i) => Math.hypot(p[0] - STOP[0], p[1] - STOP[1]) < Math.hypot(way[b][0] - STOP[0], way[b][1] - STOP[1]) ? i : b, 0)];
  const place = d => { let a = 0, b = run.length - 1; while (b - a > 1) { const m = a + b >> 1; run[m] <= d ? a = m : b = m; } const t = clamp((d - run[a]) / (run[b] - run[a]), 0, 1); return [way[a][0] + (way[b][0] - way[a][0]) * t, way[a][1] + (way[b][1] - way[a][1]) * t]; };
  let state = 'in', half = arrival, gone = 0, speed = TOP, wait = 0, seen = 0, inside = -1, sat = 0, shown = 0;          // inside: -1 nobody, 0 ordering, 1 walking to the table, 2 seated
  const cue = c => { c.take++; c.v.currentTime = c === order ? ENTER : 0; if (c === order) c.v.playbackRate = .85; c.v.play().catch(() => {}); };
  function guests(dt) {
    if (inside < 0) { shown = Math.max(0, shown - dt); if (!shown && !stay.v.paused) stay.v.pause(); return; }
    const v = visit[inside].v; sat += dt; if (v.readyState >= 2 && !v.seeking) shown = Math.min(1, shown + dt * 2);
    if (inside < 2) { if ((v.ended && sat > 8 && visit[inside + 1].v.readyState >= 2) || sat > 25) { inside++; sat = 0; cue(visit[inside]); } }
    else if (sat > 19 && state === 'away') { inside = -1; last = 2; }
  }
  let last = 0;
  function drive(dt) {
    if (state === 'in') { speed = Math.min(TOP, Math.sqrt(Math.max(0, HALT - gone) * 90) + 5); gone += speed * dt; if (gone >= HALT) { gone = HALT; state = 'stop'; wait = 0; half = arrival; arrival.v.currentTime = walkIn.v.currentTime = 0; for (const c of visit) if (c.v.preload === 'none') { c.v.preload = 'auto'; c.v.load(); } arrival.v.play().catch(() => {}); } }
    else if (state === 'stop') {
      wait += dt; const v = half.v; seen = Math.min(1, seen + dt * 5); if (!v.ended && !(wait > 3 && v.readyState < 2) && wait < 16) return;
      if (half === arrival) { half = walkIn; wait = 0; walkIn.v.play().catch(() => {}); } else { state = 'out'; speed = 0; inside = 0; sat = 0; cue(order); }
    }
    else if (state === 'out') { seen = Math.max(0, seen - dt * 5); if (seen) return; speed = Math.min(TOP, speed + 55 * dt); gone += speed * dt; if (gone >= END) { state = 'away'; wait = 0; } }
    else { wait += dt; if (wait > 5 && inside < 0 && !shown) { state = 'in'; gone = 0; speed = TOP; } }
  }
  /* wheels: only the right side of the car ever faces us. Each rim is a flat round picture laid on the wheel and turned by the distance driven.
     Car units: x forward, y up, z to the car's right, measured on the 3D car that the sheet was made from. */
  const rims = new Image(); rims.onload = changed; rims.src = 'assets/web/car-rims.png';
  const AXLES = [-100, 117], HUB = 28.5, SIDE = 67.8, RIM = 21.3, ART = 23, TYRE = 28.5, UP = Math.sqrt(1 - FLAT * FLAT);
  function wheels(pen, x, y, heading) {
    if (!rims.naturalWidth) return; const c = Math.cos(heading), s = Math.sin(heading), k = SIZE, turn = (gone - HALT) / (TYRE * SIZE);         // the wheels stand upright at the stop, as in the clip
    AXLES.forEach((ax, i) => {
      pen.save(); pen.transform(c * k, -s * FLAT * k, 0, UP * k, x + (ax * c + SIDE * s) * k, y + ((SIDE * c - ax * s) * FLAT - HUB * UP) * k);       // lays a drawing made in the plane of the wheel onto the picture
      pen.beginPath(); pen.arc(0, 0, RIM, 0, 7); pen.clip(); pen.rotate(turn); pen.drawImage(rims, i * 256, 0, 256, 256, -ART, -ART, ART * 2, ART * 2); pen.restore();
    });
  }
  let rest = null; const standing = pen => rest && wheels(pen, ...rest);          // the same rims stay on top of the clip while the car waits
  function car(pen) {
    if (!sheet.naturalWidth || state === 'away') return;
    const p = place(gone), a = place(Math.max(0, gone - 14)), b = place(Math.min(END, gone + 14)), turn = Math.atan2(-(b[1] - a[1]) / FLAT, b[0] - a[0]) * 180 / Math.PI, i = clamp(Math.round((turn - FIRST) / STEP), 0, COUNT - 1);
    pen.globalAlpha = 1; pen.drawImage(sheet, CELL[0] * (i % COLS), CELL[1] * Math.floor(i / COLS), ...CELL, p[0] - CELL[0] * SIZE / 2, p[1] - CELL[1] * SIZE / 2, CELL[0] * SIZE, CELL[1] * SIZE);
    rest = [p[0], p[1], (FIRST + STEP * i) * Math.PI / 180]; wheels(pen, ...rest);
  }

  let going = false;
  return {
    still() { state = 'in'; gone = HALT; },        // for people who prefer no motion: the car simply stands at the entrance
    run(on) {                                      // start or hold everything
      if (on === going) return; going = on;
      for (const c of [garden, cafe]) on ? c.v.play().catch(() => {}) : c.v.pause();
      if (state === 'stop') on ? half.v.play().catch(() => {}) : half.v.pause();
      if (inside >= 0) { const v = visit[inside].v; if (!on) v.pause(); else if (!v.ended) v.play().catch(() => {}); }
    },
    step(dt) { drive(dt); guests(dt); },
    paint(pen, open) { tree(pen, 1); play(pen, 1); for (const p of people) p(pen, open); if (shown) { last = inside < 0 ? last : inside; if (last && inside >= 0) indoors[last - 1](pen, shown * open); indoors[last](pen, shown * open); } car(pen); (half === walkIn ? walked : dropped)(pen, seen); if (seen) { pen.globalAlpha = 1; standing(pen); } pen.globalAlpha = 1; },
    get where() { return { state, gone, HALT, END, inside, shown }; }, set where(v) { gone = v; }
  };
};
