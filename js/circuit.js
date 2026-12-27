/* Live circuits: any rule becomes gates and wires, and the wires light up for the inputs you choose. */
(function () {
'use strict';
const L = Logic, { range } = L, esc = Draw.esc;
const lit = (v, neg) => neg ? { op: 'not', a: [{ op: 'v', v }] } : { op: 'v', v }, join = (op, a) => a.length > 1 ? { op, a } : a[0];
/* The groups of an answer as a rule tree. */
function treeOf(groups, n, names, pos) { return join(pos ? 'and' : 'or', groups.map(g => { const p = range(n).filter(i => !(g.free >> (n - 1 - i) & 1)).map(i => { const v = g.val >> (n - 1 - i) & 1; return lit(names[i], pos ? v : !v); }); return p.length ? join(pos ? 'or' : 'and', p) : { op: 'c', v: 1 }; })); }

const shapes = {
  and: (x, y, h) => `M${x} ${y}h${Math.max(12, 42 - h / 2)}a${Math.min(30, h / 2)} ${h / 2} 0 0 1 0 ${h}h-${Math.max(12, 42 - h / 2)}z`,
  or: (x, y, h) => `M${x} ${y}q10 ${h / 2} 0 ${h}q30 0 46 -${h / 2}q-16 -${h / 2} -46 -${h / 2}z`,
  xor: (x, y, h) => `M${x} ${y}q10 ${h / 2} 0 ${h}q30 0 46 -${h / 2}q-16 -${h / 2} -46 -${h / 2}zM${x - 6} ${y}q10 ${h / 2} 0 ${h}`,
  not: (x, y) => `M${x} ${y}L${x + 26} ${y + 11}L${x} ${y + 22}Z`
};
/* o: names (all letters to show), out, colors (one for each top part), tap (switches), dense */
function make(tree, o) {
  const names = o.names, P = o.dense ? 13 : 17, gap = o.dense ? 7 : 15; let id = 0, cur = 0; const gates = [], leaves = [];
  /* Leaves are letters, turned letters and constants. Everything else is a gate. */
  (function walk(e, up, k, color) {
    const L1 = e.op === 'v' ? { leaf: 'v:' + e.v, v: e.v } : e.op === 'not' && e.a[0].op === 'v' ? { leaf: 'n:' + e.a[0].v, v: e.a[0].v, neg: true } : e.op === 'c' ? { leaf: 'c:' + e.v, c: e.v } : null;
    if (L1) { L1.y = cur += P; L1.up = up; L1.k = k; L1.color = color; L1.lv = 0; leaves.push(L1); return L1; }
    const g = { id: 'g' + id++, op: e.op, up, k, color, kids: [] }; e.a.forEach((x, i) => { if (i && (x.a && !(x.op === 'not' && x.a[0].op === 'v') || g.kids[i - 1].op)) cur += gap; g.kids.push(walk(x, g, i, up ? color : o.colors ? o.colors[i] : undefined)); });
    g.lv = 1 + Math.max(...g.kids.map(c => c.lv)); g.h = g.op === 'not' ? 22 : Math.max(34, P * (g.kids.length - 1) + 20); const a = g.kids[0], z = g.kids[g.kids.length - 1], mid = (a.y + z.y) / 2; g.y = mid; g.pin = i => g.y + (i - (g.kids.length - 1) / 2) * P; gates.push(g); return g;
  })(tree, null, 0); const root = gates.length ? gates[gates.length - 1] : leaves[0];
  const lift = 62 - Math.min(...leaves.map(l => l.y), ...gates.map(g => g.y - g.h / 2)); leaves.forEach(l => { l.y += lift; }); gates.forEach(g => { g.y += lift; }); const H = Math.max(...leaves.map(l => l.y), ...gates.map(g => g.y + g.h / 2)) + 16;
  /* Rails for the letters. */
  const neg = new Set(leaves.filter(l => l.neg).map(l => l.v)), plain = new Set(leaves.filter(l => l.v && !l.neg).map(l => l.v)), used = names.filter(v => neg.has(v) || plain.has(v) || o.all); let x = 26; const rail = {}, sx = {}; used.forEach(v => { sx[v] = x; rail['v:' + v] = x; x += 34; if (neg.has(v)) { rail['n:' + v] = x; x += 26; } }); const gx = x + 6;
  const top = Math.max(1, ...gates.map(g => g.lv)), chan = range(top + 1).map(k => k ? 22 + 7 * Math.max(0, ...gates.filter(g => g.lv === k).map(g => g.kids.filter((c, i) => Math.abs(c.y - g.pin(i)) > .6).length)) : 0), cx = [0]; let q = gx; for (let k = 1; k <= top; k++) { q += chan[k]; cx[k] = q; q += 50; } gates.forEach(g => { g.x = cx[g.lv]; });
  let s = ''; const wire = (sig, d, color) => { s += `<g class="w" data-s="${sig}"${color === undefined ? '' : ` style="--wire:var(--g${color % 8})"`}><path d="${d}" class="wb"/><path d="${d}" class="wf"/></g>`; }, dot = (sig, a, b) => { s += `<circle cx="${a}" cy="${b}" r="3" class="dot" data-s="${sig}"/>`; };
  const end = {}; leaves.forEach(l => { if (!l.c && l.v) end[l.leaf] = Math.max(end[l.leaf] || 0, l.y); });
  used.forEach(v => { const a = rail['v:' + v], b = rail['n:' + v], far = Math.max(end['v:' + v] || 0, b ? 46 : 0); if (far) wire('v:' + v, `M${a} 34V${far}`); if (b) { wire('v:' + v, `M${a} 46H${a + 6}`); s += `<path d="M${a + 6} 40L${a + 16} 46L${a + 6} 52Z" class="gate mini" data-s="n:${v}"/><circle cx="${a + 18.4}" cy="46" r="2.4" class="gate mini" data-s="n:${v}"/>`; wire('n:' + v, `M${a + 21} 46H${b}V${end['n:' + v]}`); if (end['v:' + v]) dot('v:' + v, a, 46); } });
  const link = (c, g, i) => { const sig = c.op ? c.id : c.leaf, x0 = c.op ? c.x + (c.op === 'not' ? 32 : 45) : c.c !== undefined ? gx - 14 : rail[c.leaf], y1 = g.pin(i), x1 = g.x + (g.op === 'or' || g.op === 'xor' ? 5 : 0), n = g.kids.length, e = g.x - 9 - 7 * (c.y < y1 ? i : n - 1 - i); if (!c.op && c.c === undefined && end[c.leaf] > c.y + .5) dot(c.leaf, x0, c.y); if (c.c !== undefined) s += `<text x="${x0 - 8}" y="${c.y + 5}" class="cl" text-anchor="end">${c.c}</text>`; wire(sig, Math.abs(c.y - y1) < .6 ? `M${x0} ${c.y}H${x1}` : `M${x0} ${c.y}H${e}V${y1}H${x1}`, c.color); };
  gates.forEach(g => g.kids.forEach((c, i) => link(c, g, i)));
  gates.forEach(g => { s += `<path d="${shapes[g.op](g.x, g.y - g.h / 2, g.h)}" class="gate" data-s="${g.id}"${g.color === undefined ? '' : ` style="--wire:var(--g${g.color % 8})"`}/>`; if (g.op === 'not') s += `<circle cx="${g.x + 29}" cy="${g.y}" r="3" class="gate" data-s="${g.id}"/>`; });
  const rs = root.op ? root.id : root.leaf, rx = root.op ? root.x + (root.op === 'not' ? 32 : 45) : root.c !== undefined ? 40 : rail[root.leaf], lx = Math.max(rx + 34, gx + 60); if (!root.op && root.c === undefined && end[root.leaf] > root.y + .5) dot(root.leaf, rx, root.y); wire(rs, `M${rx} ${root.y}H${lx - 15}`);
  s += `<g class="bulb" data-s="${rs}"><circle cx="${lx}" cy="${root.y}" r="30" class="ray"/><circle cx="${lx}" cy="${root.y}" r="15" class="glass"/><path d="M${lx - 6} ${root.y + 3}l4 -7l4 7l4 -7" class="fil"/></g><text x="${lx + 24}" y="${root.y + 6}" class="cl big">${esc(o.out)}</text>`;
  used.forEach(v => { s += `<g class="sw" data-in="${v}" data-s="v:${v}"${o.tap ? ` role="switch" tabindex="0" aria-checked="false" aria-label="Input ${v}"` : ''}><rect x="${sx[v] - 14}" y="6" width="28" height="28" rx="8" class="side"/><rect x="${sx[v] - 14}" y="2" width="28" height="28" rx="8" class="cap"/><text x="${sx[v]}" y="22" text-anchor="middle">${esc(v)}</text></g>`; });
  const W = lx + 58, env0 = {}; names.forEach(v => { env0[v] = 0; });
  const values = env => { const out = {}; Object.keys(env).forEach(v => { out['v:' + v] = env[v]; out['n:' + v] = 1 - env[v]; }); out['c:0'] = 0; out['c:1'] = 1; gates.forEach(g => { const k = g.kids.map(c => out[c.op ? c.id : c.leaf]); out[g.id] = g.op === 'not' ? 1 - k[0] : g.op === 'and' ? +k.every(Boolean) : g.op === 'or' ? +k.some(Boolean) : k[0] ^ k[1]; }); return out; };
  const inner = new Set(leaves.filter(l => l.neg).map(l => l.v)).size;
  return { gates: gates.length + inner, W, H, html: `<svg class="live${o.dense ? ' dense' : ''}" viewBox="0 0 ${W} ${H}" style="--w:${W};--h:${H}" ${o.tap ? 'role="group"' : 'role="img"'} aria-label="${esc(o.label || `Circuit for ${o.out}`)}">${s}</svg>`,
    /* Lights the wires for these inputs. Gives the output. */
    light(host, env) { const v = values(Object.assign({}, env0, env)), svg = host.matches && host.matches('svg.live') ? host : host.querySelector('svg.live'); if (svg) svg.querySelectorAll('[data-s]').forEach(e => { const y = !!v[e.dataset.s]; e.classList.toggle('on', y); if (e.dataset.in && o.tap) e.setAttribute('aria-checked', y); }); return v[rs]; } };
}
/* A circuit with switches in `host`. o: change(env, value) */
function mount(host, tree, o) {
  const c = make(tree, Object.assign({ tap: true }, o)), env = Object.assign(Object.fromEntries(o.names.map(v => [v, 0])), o.env); host.innerHTML = `<div class="scroll cbox">${c.html}</div>`;
  const show = say => { const v = c.light(host, env); if (say && o.change) o.change(Object.assign({}, env), v); return v; }, flip = v => { env[v] ^= 1; show(true); };
  host.addEventListener('click', e => { const s = e.target.closest('[data-in]'); if (s) flip(s.dataset.in); }); host.addEventListener('keydown', e => { const s = e.target.closest('[data-in]'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(s.dataset.in); } }); show();
  return { gates: c.gates, get env() { return Object.assign({}, env); }, set(e) { Object.assign(env, e); return show(); }, make: c };
}
window.Circuit = { treeOf, make, mount };
})();
