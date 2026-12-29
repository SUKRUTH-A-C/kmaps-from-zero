/* Pictures: the flat map, the 3D map, the folding map, and circuits. */
(function () {
'use strict';
const L = Logic, { range, bin, GRAY } = L;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const P = 60, IN = 52;             // distance between cells, and the size of one cell
const colour = i => i < 0 ? 'var(--soft)' : `var(--g${i % 8})`;
let ids = 0;

/* Neighbouring rows or columns that belong together, also across the edge. */
function runs(at, size) {
  const s = new Set(at); if (s.size === size) return [[0, size]];
  return [...s].filter(i => !s.has((i - 1 + size) % size)).sort((a, b) => a - b).map(i => { let k = 1; while (s.has((i + k) % size)) k++; return [i, k]; });
}
/* The rectangles that draw one group on one map. A group that wraps gives pieces that stick out over the edge. */
function loops(cells, m, n) {
  const s = L.shape(n), R = 1 << s.rowBits, C = 1 << s.colBits, at = cells.map(c => L.place(c, n)).filter(p => p.map === m); if (!at.length) return [];
  const out = [];
  for (const [r, rl] of runs(at.map(p => p.r), R)) for (const [c, cl] of runs(at.map(p => p.c), C))
    for (const dr of r + rl > R ? [0, -R] : [0]) for (const dc of c + cl > C ? [0, -C] : [0]) out.push([(c + dc) * P, (r + dr) * P, cl * P, rl * P]);
  return out;
}
const labels = (bits, k) => bits > 1 ? bin(GRAY[k], 2) : String(k);

/* The map in words, for people who listen to it. */
function spoken(o) {
  const cells = a => `${a.length === 1 ? 'cell' : 'cells'} ${L.list(a)}`, on = o.on || [], xs = o.xs || [], G = (o.groups || []).filter(g => !g.dash); if (o.values === false) return `K-map with ${o.n} letters. The cells show their numbers.${o.sel && o.sel.length ? ` You chose ${cells(o.sel)}.` : ''}`;
  if (G.length === 1 && !xs.length && G[0].cells.length === on.length && G[0].cells.every(c => on.includes(c))) return `K-map with ${o.n} letters. One group of 1s: ${cells(on)}.`;
  return `K-map with ${o.n} letters. ${on.length === 1 << o.n ? 'Every cell is 1' : on.length ? `1s in ${cells(on)}` : 'No 1s'}.${xs.length ? ` Xs in ${cells(xs)}.` : ''}${G.map((g, i) => ` ${G.length > 1 ? `Group ${i + 1}` : 'The group'}: ${cells(g.cells)}.`).join('')}`;
}

/* ---------- The flat map ----------
   o: n, on, xs, groups [{cells, color, dash}], names, hl {cell: 'me'|'near'|'far'}, sel [cells],
   tap, zeros, numbers, values, title */
function map(o) {
  const n = o.n, s = L.shape(n), R = 1 << s.rowBits, C = 1 << s.colBits, names = o.names || L.LETTERS, on = new Set(o.on || []), xs = new Set(o.xs || []), sel = new Set(o.sel || []), hl = o.hl || {};
  const hx = 44, hy = 38, top = n > 4 || o.title ? 30 : 4, W = hx + C * P + 10, H = top + hy + R * P + 10, thin = innerWidth < 640, across = s.maps < 2 || (n === 5 && thin && o.tap) ? 1 : 2, down = s.maps / across, gx = 26, gy = 16;
  const letters = names.slice(n > 4 ? n - 4 : 0, n), rowName = letters.slice(0, s.rowBits).join(''), colName = letters.slice(s.rowBits).join('');
  const small = n > 4 && innerWidth < 640, big = small ? 25 : 22, tiny = small ? 15 : 12; let out = '';
  range(s.maps).forEach(m => {
    const id = 'c' + ++ids, title = n === 5 ? `${names[0]} = ${m}` : n === 6 ? `${names[0]} = ${m >> 1}, ${names[1]} = ${m & 1}` : o.title;
    let g = title ? `<text x="${hx + C * P / 2}" y="18" class="mt">${esc(title)}</text>` : '';
    g += `<g transform="translate(0,${top})"><path d="M8 6 L${hx - 4} ${hy - 4}" class="ln"/><text x="${hx - 6}" y="13" class="ax" text-anchor="end">${esc(colName)}</text><text x="2" y="${hy - 3}" class="ax">${esc(rowName)}</text>`;
    g += range(C).map(c => `<text x="${hx + c * P + 30}" y="${hy - 9}" class="lb">${labels(s.colBits, c)}</text>`).join('') + range(R).map(r => `<text x="${hx - 8}" y="${hy + r * P + 36}" class="lb" text-anchor="end">${labels(s.rowBits, r)}</text>`).join('');
    g += `<g transform="translate(${hx},${hy})">`;
    if (o.values !== false) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on.has(L.cellAt(m, r, c, n))) g += `<rect x="${c * P - 20}" y="${r * P - 20}" width="100" height="100" class="halo"/>`;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const cell = L.cellAt(m, r, c, n), v = on.has(cell) ? '1' : xs.has(cell) ? 'X' : '0', x = c * P + 4, y = r * P + 4, blank = o.values === false, show = !blank && (v !== '0' || o.zeros !== false);
      const cls = ['sq', blank ? 'blank' : v === '1' ? 'one' : v === 'X' ? 'ex' : 'zero', hl[cell] ? 'h-' + hl[cell] : '', sel.has(cell) ? 'sel' : '', o.probe === cell ? 'probe' : '', o.fresh && o.fresh.includes(cell) ? 'hit' : ''].join(' ');
      g += `<g class="${cls}"${o.tap ? ` data-cell="${cell}" tabindex="0" role="button" aria-label="Cell ${cell}, ${blank ? '' : v}"${sel.has(cell) ? ' aria-pressed="true"' : ''}` : ''}><rect x="${x}" y="${y + 5}" width="${IN}" height="${IN - 4}" rx="11" class="side"/><g class="up"><rect x="${x}" y="${y}" width="${IN}" height="${IN - 4}" rx="11" class="cap"/><path d="M${x + 11} ${y + 3.2}H${x + IN - 11}" class="shine"/>`;
      if (blank) g += `<text x="${x + 26}" y="${y + 32}" class="v" font-size="21">${cell}</text>`;
      else { if (show) g += `<text x="${x + 26}" y="${y + (o.numbers === false ? 32 : 26)}" class="v" font-size="${big}">${v}</text>`; if (o.numbers !== false) g += `<text x="${x + 26}" y="${y + 40}" class="k" font-size="${tiny}">${cell}</text>`; }
      g += '</g></g>';
    }
    const gs = (o.groups || []).map((q, i) => ({ q, i, boxes: loops(q.cells, m, n) })).filter(z => z.boxes.length);
    if (gs.length) {
      g += `<clipPath id="${id}"><rect x="-7" y="-7" width="${C * P + 14}" height="${R * P + 14}"/></clipPath><g clip-path="url(#${id})" class="loops">`;
      gs.forEach(({ q, i, boxes }) => { const d = 2.5 + i % 3 * 3.6, col = colour(q.color === undefined ? i : q.color); boxes.forEach(([x, y, w, h]) => { const box = `x="${x + d}" y="${y + d}" width="${w - 2 * d}" height="${h - 2 * d}" rx="${15 - i % 3 * 2.4}"`; g += q.dash ? `<rect ${box} class="hint" style="stroke:${col}"/>` : `<rect ${box} class="case${q.dim ? ' dim' : ''}"/><rect ${box} class="neon${q.dim ? ' dim' : ''}${q.fresh === false ? '' : ' new'}" style="stroke:${col};--d:${i}" pathLength="1"/><rect ${box} class="loop${q.dim ? ' dim' : ''}${q.fresh === false ? '' : ' new'}" style="stroke:${col};--d:${i}" pathLength="1" data-g="${i}"/>`; }); });
      g += '</g>';
    }
    out += `<g transform="translate(${m % across * (W + gx)},${Math.floor(m / across) * (H + gy)})">${g}</g></g></g>`;
  });
  const w = across * W + (across - 1) * gx, h = down * H + (down - 1) * gy;
  return `<svg class="kmap${o.tap ? ' tap' : ''} v${n}" viewBox="0 0 ${w} ${h}" style="--w:${w}" ${o.tap ? 'role="group"' : 'role="img"'} aria-label="${esc(o.label || spoken(o))}">${out}</svg>`;
}

/* Draws a map in `host` again. Only cells and groups that are new get their little animation. */
function paint(host, o) {
  const v = cell => (o.on || []).includes(cell) ? 1 : (o.xs || []).includes(cell) ? 2 : 0, now = range(1 << o.n).map(v), key = g => o.n + ':' + g.cells.slice().sort((a, b) => a - b).join(), was = host._was, held = host.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.cell : undefined;
  host.innerHTML = map(Object.assign({}, o, { fresh: was && was.v.length === now.length ? range(now.length).filter(i => was.v[i] !== now[i]) : [], groups: (o.groups || []).map(g => Object.assign({}, g, { fresh: !(was && was.g.includes(key(g))) })) }));
  host._was = { v: now, g: (o.groups || []).map(key) }; if (held !== undefined) { const g = host.querySelector(`[data-cell="${held}"]`); if (g) g.focus({ preventScroll: true }); }
}

/* ---------- The 3D map ----------
   Every cell is a block: tall for 1, half for X, flat for 0. Five and six letters are drawn as floors. */
function solid(o, turn, tilt, lift) {
  const n = o.n, s = L.shape(n), R = 1 << s.rowBits, C = 1 << s.colBits, on = new Set(o.on), xs = new Set(o.xs), names = o.names || L.LETTERS, W = C * P, H = R * P, two = n === 6;
  const ca = Math.cos(turn), sa = Math.sin(turn), st = Math.sin(tilt), ct = Math.cos(tilt), midX = two ? W + 65 : W / 2, floors = n > 4 ? 2 : 1;
  const spot = m => n === 5 ? [0, m * lift] : n === 6 ? [(m & 1) * (W + 130), (m >> 1) * lift] : [0, 0];
  const pt = (x, y, z) => { const a = x - midX, b = y - H / 2; return [a * ca - b * sa, (a * sa + b * ca) * st - z * ct]; };
  const f = a => a.map(v => v.toFixed(1)).join(' '), poly = p => 'M' + p.map(f).join('L') + 'Z', flat = (x, y, z) => { const e = pt(x, y, z); return `matrix(${[ca, sa * st, -sa, ca * st, e[0], e[1]].map(v => v.toFixed(3)).join(' ')})`; };
  const box = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, see = p => { box.x0 = Math.min(box.x0, p[0]); box.x1 = Math.max(box.x1, p[0]); box.y0 = Math.min(box.y0, p[1]); box.y1 = Math.max(box.y1, p[1]); return p; };
  const order = range(s.maps).sort((a, b) => spot(a)[1] - spot(b)[1] || (spot(a)[0] - spot(b)[0]) * (sa > 0 ? 1 : -1)); let out = '';
  order.forEach(m => {
    const [dx, z0] = spot(m), base = [[-10, -10], [W + 10, -10], [W + 10, H + 10], [-10, H + 10]].map(([x, y]) => see(pt(x + dx, y, z0)));
    [[-46, H / 2], [W / 2, -40], [W + 10, H + 10]].forEach(([x, y]) => see(pt(x + dx, y, z0)));
    let g = `<path d="${poly(base)}" class="plate"/>`;
    const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) cells.push([r, c]);
    cells.sort((a, b) => ((a[1] * sa + a[0] * ca) - (b[1] * sa + b[0] * ca)));
    cells.forEach(([r, c]) => {
      const cell = L.cellAt(m, r, c, n), v = on.has(cell) ? '1' : xs.has(cell) ? 'X' : '0', h = v === '1' ? 17 : v === 'X' ? 10 : 5, x0 = c * P + 4 + dx, y0 = r * P + 4, x1 = x0 + IN, y1 = y0 + IN;
      const T = (x, y) => pt(x, y, z0 + h), B = (x, y) => pt(x, y, z0), cls = v === '1' ? 'one' : v === 'X' ? 'ex' : 'zero'; let q = '';
      const side = (a, b, vis, name) => { if (vis) q += `<path d="${poly([T(...a), T(...b), B(...b), B(...a)])}" class="${name}"/>`; };
      side([x0, y1], [x1, y1], ca > 0, 's1'); side([x0, y0], [x1, y0], ca < 0, 's1'); side([x1, y0], [x1, y1], sa > 0, 's2'); side([x0, y0], [x0, y1], sa < 0, 's2');
      see(T(x0, y0)); see(B(x1, y1));
      g += `<g class="sq ${cls}${o.probe === cell ? ' probe' : ''}"${o.tap ? ` data-cell="${cell}" role="button" tabindex="0" aria-label="Cell ${cell}, ${v}"` : ''}>${q}<path d="${poly([T(x0, y0), T(x1, y0), T(x1, y1), T(x0, y1)])}" class="top"/><g transform="${flat(x0, y0, z0 + h)}"><text x="26" y="29" class="v" font-size="23">${v}</text><text x="26" y="45" class="k" font-size="12.5">${cell}</text></g></g>`;
    });
    (o.groups || []).forEach((q, i) => loops(q.cells, m, n).forEach(([x, y, w, h]) => {
      const d = 3 + i % 3 * 5, rad = 14, a = [x + d, y + d, x + w - d, y + h - d], pts = [];
      const arc = (cx, cy, from) => range(6).forEach(k => { const t = from + k / 5 * Math.PI / 2; pts.push([cx + rad * Math.cos(t), cy + rad * Math.sin(t)]); });
      arc(a[2] - rad, a[1] + rad, -Math.PI / 2); arc(a[2] - rad, a[3] - rad, 0); arc(a[0] + rad, a[3] - rad, Math.PI / 2); arc(a[0] + rad, a[1] + rad, Math.PI); pts.push(pts[0]);
      const fine = []; pts.forEach((p, k) => { if (!k) return fine.push(p); const u = pts[k - 1], len = Math.hypot(p[0] - u[0], p[1] - u[1]), m2 = Math.max(1, Math.ceil(len / 12)); range(m2).forEach(j => fine.push([u[0] + (p[0] - u[0]) * (j + 1) / m2, u[1] + (p[1] - u[1]) * (j + 1) / m2])); });
      let d2 = '', pen = false; fine.forEach(([u, v]) => { const inside = u > -8 && u < W + 8 && v > -8 && v < H + 8; if (inside) { d2 += (pen ? 'L' : 'M') + f(pt(u + dx, v, z0 + 19)); } pen = inside; });
      g += `<path d="${d2}" class="case"/><path d="${d2}" class="loop" style="stroke:${colour(q.color === undefined ? i : q.color)}"/>`;
    }));
    g += range(C).map(c => `<g transform="${flat(c * P + 30 + dx, -18, z0)}"><text class="lb">${labels(s.colBits, c)}</text></g>`).join('') + range(R).map(r => `<g transform="${flat(-30 + dx, r * P + 36, z0)}"><text class="lb">${labels(s.rowBits, r)}</text></g>`).join('');
    if (n > 4) { const e = pt(W + 18 + dx, H * .55, z0); see([e[0] + 62, e[1]]); g += `<text x="${e[0].toFixed(1)}" y="${e[1].toFixed(1)}" class="fl">${esc(n === 5 ? `${names[0]} = ${m}` : `${names[0]}${names[1]} = ${bin(m, 2)}`)}</text>`; }
    out += `<g class="floor">${g}</g>`;
  });
  const pad = 26, w = box.x1 - box.x0 + 2 * pad, h = box.y1 - box.y0 + 2 * pad;
  return `<svg class="kmap solid" viewBox="${(box.x0 - pad).toFixed(0)} ${(box.y0 - pad).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" role="${o.tap ? 'group' : 'img'}" aria-label="The map in 3D">${out}</svg>`;
}
/* Puts a 3D map in `host`. Dragging turns it. */
function solidView(host, get, onTap) {
  const start = () => get().n > 4 ? [-.2, .8, 262] : [0, 1.02, 0]; let [turn, tilt, lift] = start(), n0 = get().n, from = null, moved = false;
  const paint = () => { if (get().n !== n0) { n0 = get().n; [turn, tilt, lift] = start(); } host.innerHTML = solid(Object.assign({ tap: !!onTap }, get()), turn, tilt, lift); };
  host.classList.add('turn');
  const down = e => { from = [e.clientX, e.clientY, turn, tilt]; moved = false; }, move = e => {
    if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.hypot(dx, dy) > 5) { moved = true; try { host.setPointerCapture(e.pointerId); } catch (_) { /* the pointer is gone */ } }
    if (moved) { turn = Math.max(-1.5, Math.min(1.5, from[2] + dx / 160)); tilt = Math.max(.35, Math.min(1.5, from[3] + dy / 200)); paint(); }
  }, up = e => { if (from && !moved && onTap) { const c = document.elementFromPoint(e.clientX, e.clientY); const g = c && c.closest('[data-cell]'); if (g && host.contains(g)) onTap(+g.dataset.cell); } from = null; };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', () => { from = null; });
  host.addEventListener('keydown', e => { const g = e.target.closest('[data-cell]'); if (g && onTap && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onTap(+g.dataset.cell); } });
  paint(); return { paint, above() { turn = 0; tilt = 1.5; paint(); }, reset() { [turn, tilt, lift] = start(); paint(); } };
}

/* ---------- The folding map ----------
   t from 0 to 1 rolls the map into a tube; from 1 to 2 the tube becomes a ring. */
function fold(host, n, on) {
  host.innerHTML = `<canvas role="img" aria-label="A K-map that rolls up"></canvas><div class="slide"><label for="fold-t">Flat</label><input id="fold-t" type="range" min="0" max="${n === 3 ? 100 : 200}" value="0" aria-label="Fold the map"><span>${n === 3 ? 'Tube' : 'Ring'}</span></div>`;
  const cv = host.querySelector('canvas'), sl = host.querySelector('input'), ctx = cv.getContext('2d'), R = n === 3 ? 2 : 4, C = 4, picked = new Set(on && on.length ? on : n === 3 ? [0, 2] : [0, 2, 8, 10]);
  let yaw = 0, pitch = 0, from = null, tops = [], run = 0;
  const css = name => getComputedStyle(host).getPropertyValue(name).trim();
  /* The sheet rolls into a tube with its side edges at the back. Then the tube bends towards the viewer,
     so that the top and bottom edges, and with them the four corners, meet in front. */
  function point(u, v, t) {      // u, v from 0 to 1 on the flat map
    const a = Math.min(1, t), b = Math.max(0, t - 1), W = 4, H = (n === 3 ? 2.4 : 4) * (1 + 1.5 * b); let x = W * (u - .5), y = H * (v - .5), z = 0;
    if (a > .001) { const g = a * 2 * Math.PI, r = W / g, q = g * (u - .5); x = r * Math.sin(q); z = r * Math.cos(q) - r; }
    if (b > .001) { const g = b * 2 * Math.PI, R = H / g, q = g * (v - .5), c = -W / (2 * Math.PI), far = R - (z - c); y = far * Math.sin(q); z = c + R - far * Math.cos(q); }
    return [x, y, z];
  }
  const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function paint() {
    const t = sl.value / 100, w = host.clientWidth || 400, h = Math.min(420, Math.max(260, w * .62)), dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const b = Math.max(0, t - 1), a = Math.min(1, t), spin = yaw + 2.75 * soft(a * 2 - 1) + 3.31 * soft(b), tilt = pitch - (.1 + .4 * a) * (1 - b) - .16 * b, cy = Math.cos(spin), sy = Math.sin(spin), cp = Math.cos(tilt), sp = Math.sin(tilt);
    let k = 1;
    const see = p => { const [x, y, z] = p, X = x * cy + z * sy, z1 = -x * sy + z * cy, Y = y * cp - z1 * sp, D = y * sp + z1 * cp; return [w / 2 + X * k, h / 2 + Y * k, D]; };
    const pts = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) pts.push(see(point(i / 12, j / 12, t))); const px = pts.map(p => p[0] - w / 2), py = pts.map(p => p[1] - h / 2), x0 = Math.min(...px), x1 = Math.max(...px), y0 = Math.min(...py), y1 = Math.max(...py);
    k = Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0), 92); const cen = [(x0 + x1) / 2 * k, (y0 + y1) / 2 * k];
    const at = (u, v) => { const p = see(point(u, v, t)); return [p[0] - cen[0], p[1] - cen[1], p[2]]; }, S = 6, quads = []; tops = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const cell = L.cellAt(0, r, c, n); for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const u0 = (c + i / S) / C, u1 = (c + (i + 1) / S) / C, v0 = (r + j / S) / R, v1 = (r + (j + 1) / S) / R, q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], nz = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]), edge = [j === 0 && [0, 1], i === S - 1 && [1, 2], j === S - 1 && [2, 3], i === 0 && [3, 0]].filter(Boolean); quads.push({ q, cell, edge, front: nz > 0, d: (q[0][2] + q[2][2]) / 2 }); } }
    quads.sort((x, y) => x.d - y.d); const lit = css('--lit'), off = css('--zero'), back = css('--line'), ink = css('--on-lit'), ink2 = css('--ink');
    const gap = css('--bg'); quads.forEach(({ q, cell, front, edge }) => { ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = front ? picked.has(cell) ? lit : off : back; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = .8; ctx.fill(); ctx.stroke(); if (edge.length) { ctx.beginPath(); edge.forEach(([m, o]) => { ctx.moveTo(q[m][0], q[m][1]); ctx.lineTo(q[o][0], q[o][1]); }); ctx.strokeStyle = gap; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke(); } if (front) tops.push({ q, cell }); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const cell = L.cellAt(0, r, c, n), m = at((c + .5) / C, (r + .5) / R), ex = at((c + .7) / C, (r + .5) / R), ey = at((c + .5) / C, (r + .7) / R), nz = (ex[0] - m[0]) * (ey[1] - m[1]) - (ex[1] - m[1]) * (ey[0] - m[0]); const hid = quads.some(z => z.front && z.cell !== cell && z.d > m[2] + .35 && inside(z.q, m)); if (nz > 9 && !hid) { ctx.fillStyle = picked.has(cell) ? ink : ink2; ctx.font = `600 ${Math.max(11, Math.min(22, Math.sqrt(nz) * 1.15))}px Lexend, sans-serif`; ctx.fillText(cell, m[0], m[1]); } }
  }
  const inside = (q, p) => { let s = false; for (let i = 0, j = 3; i < 4; j = i++) if (q[i][1] > p[1] !== q[j][1] > p[1] && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) s = !s; return s; };
  sl.oninput = () => { cancelAnimationFrame(run); paint(); };
  cv.onpointerdown = e => { from = [e.clientX, e.clientY, yaw, pitch, false]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.hypot(dx, dy) > 5) from[4] = true; if (from[4]) { yaw = from[2] + dx / 130; pitch = Math.max(-.9, Math.min(1.1, from[3] - dy / 160)); paint(); } };
  cv.onpointerup = e => { if (from && !from[4]) { const b = cv.getBoundingClientRect(), p = [e.clientX - b.left, e.clientY - b.top], hit = tops.slice().reverse().find(z => inside(z.q, p)); if (hit) { picked.has(hit.cell) ? picked.delete(hit.cell) : picked.add(hit.cell); paint(); } } from = null; };
  const ro = new ResizeObserver(paint); ro.observe(host);
  const glide = to => { cancelAnimationFrame(run); const a = +sl.value, t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('calm') ? 1 : 900; const go = now => { const q = Math.min(1, (now - t0) / ms), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; sl.value = a + (to - a) * e; paint(); if (q < 1 && cv.isConnected) run = requestAnimationFrame(go); }; run = requestAnimationFrame(go); };
  paint(); if (document.fonts) document.fonts.ready.then(paint); return { glide, paint, stop: () => ro.disconnect() };
}

/* A drawing from the course. */
function picture(key, alt) { const p = CONTENT.pictures[key]; return p ? `<svg class="pic" viewBox="-4 -4 ${p.w + 8} ${p.h + 8}" style="--w:${p.w + 8}" role="img" aria-label="${esc(alt || '')}">${p.s}</svg>` : ''; }

window.Draw = { esc, colour, loops, map, paint, solid, solidView, fold, picture };
})();
