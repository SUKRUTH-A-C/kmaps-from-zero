/* Simplifying with the rules of logic, one named law at a time. */
(function (root) {
'use strict';
const L = root.Logic || require('./logic.js'), { range } = L;
const LAWS = {
  unite: { name: 'Combine', form: "XY + XY' = X", why: 'Two parts differ in one letter only. That letter drops out.' },
  absorb: { name: 'Swallow', form: 'X + XY = X', why: 'The bigger part already covers the smaller one.' },
  drop: { name: 'Trim', form: "X + X'Y = X + Y", why: 'One letter in the longer part is not needed.' },
  dup: { name: 'Same twice', form: 'X + X = X', why: 'Writing a part twice changes nothing.' },
  extra: { name: 'Left over', form: "XY + X'Z + YZ = XY + X'Z", why: 'The other two parts already cover this one.' },
  morgan: { name: 'De Morgan', form: "(X + Y)' = X'Y'", why: 'A mark over a bracket goes to each letter, and the sign changes.' },
  open: { name: 'Multiply out', form: 'X(Y + Z) = XY + XZ', why: 'The part in front goes to each part in the bracket.' },
  exor: { name: 'Write XOR in full', form: "X ⊕ Y = XY' + X'Y", why: 'XOR means that exactly one of the two is 1.' }
};
const same = (a, b) => a.free === b.free && a.val === b.val, inside = (big, small) => (small.free & ~big.free) === 0 && (small.val & ~big.free) === big.val, one = x => x && !(x & x - 1);
/* The shared part of two groups that touch: XY and X'Z give YZ. */
function bridge(p, q, n) { const all = (1 << n) - 1, fp = all & ~p.free, fq = all & ~q.free, d = (p.val ^ q.val) & fp & fq; if (!one(d)) return null; const fix = (fp | fq) & ~d; return { free: all & ~fix, val: (p.val | q.val) & fix }; }
/* Where can this law be used? Gives the parts it needs, the parts that go and the parts that come. */
function find(T, law, n) {
  const all = (1 << n) - 1, out = [];
  T.forEach((p, i) => T.forEach((q, j) => {
    if (i === j) return;
    if (law === 'dup' && i < j && same(p, q)) out.push({ use: [i, j], gone: [j], put: [] });
    if (law === 'unite' && i < j && p.free === q.free && one(p.val ^ q.val)) out.push({ use: [i, j], gone: [i, j], put: [{ free: p.free | p.val ^ q.val, val: p.val & q.val }], at: i });
    if (law === 'absorb' && !same(p, q) && inside(p, q)) out.push({ use: [i, j], gone: [j], put: [] });
    if (law === 'drop') { const fp = all & ~p.free, d = (p.val ^ q.val) & fp & ~q.free; if (one(d) && p.free !== q.free && (fp & ~d & q.free) === 0) out.push({ use: [i, j], gone: [j], put: [{ free: q.free | d, val: q.val & ~d }], at: j }); }
    if (law === 'extra' && i < j) { const b = bridge(p, q, n); if (b) T.forEach((r, k) => { if (k !== i && k !== j && inside(b, r)) out.push({ use: [i, j, k], gone: [k], put: [] }); }); }
  }));
  return out;
}
function apply(T, m) { const out = []; T.forEach((t, i) => { if (m.put.length && i === m.at) out.push(...m.put); if (!m.gone.includes(i)) out.push(t); }); return out; }
const ORDER = ['dup', 'unite', 'absorb', 'drop', 'extra'], cost = (T, n) => [T.length, T.reduce((s, g) => s + L.letterCount(g, n), 0)];
const minimal = (T, n) => { const on = range(1 << n).filter(c => T.some(g => L.covers(g, c))), r = L.solve(n, on, []); return r.constant !== null ? [1, 0] : [r.cost.groups, r.cost.letters]; };
const done = (T, n, best) => { const c = cost(T, n), b = best || minimal(T, n); return c[0] <= b[0] && c[1] <= b[1]; };
/* Does every order of laws lead to a shortest answer? */
function safe(T, n) { const best = minimal(T, n), seen = new Set(), key = t => t.map(g => g.free + '.' + g.val).sort().join(); let ok = true; (function go(t) { if (!ok || seen.has(key(t))) return; seen.add(key(t)); if (seen.size > 1500) { ok = false; return; } if (done(t, n, best)) return; const ms = ORDER.flatMap(l => find(t, l, n)); if (!ms.length) { ok = false; return; } ms.forEach(m => go(apply(t, m))); })(T); return ok; }

/* ---------- Any rule to a sum of parts ---------- */
const neg = e => e.op === 'not' ? e.a[0] : { op: 'not', a: [e] }, flat = (op, a) => { const k = a.flatMap(x => x.op === op ? x.a : [x]); return k.length === 1 ? k[0] : { op, a: k }; };
const has = (e, f) => f(e) || !!e.a && e.a.some(x => has(x, f)), xorOut = e => !e.a ? e : e.op === 'xor' ? (([a, b]) => ({ op: 'or', a: [flat('and', [a, neg(b)]), flat('and', [neg(a), b])] }))(e.a.map(xorOut)) : { op: e.op, a: e.a.map(xorOut) };
const push = e => { if (!e.a) return e; if (e.op !== 'not') return flat(e.op, e.a.map(push)); const x = e.a[0]; if (x.op === 'v') return e; if (x.op === 'c') return { op: 'c', v: 1 - x.v }; if (x.op === 'not') return push(x.a[0]); return flat(x.op === 'and' ? 'or' : 'and', x.a.map(y => push(neg(y)))); };
/* A list of parts; a part with X and X' is always 0 and falls away. */
function parts(e, n, names) {
  const all = (1 << n) - 1; if (e.op === 'c') return e.v ? [{ free: all, val: 0 }] : []; const bit = v => 1 << n - 1 - names.indexOf(v); if (e.op === 'v') return [{ free: all & ~bit(e.v), val: bit(e.v) }]; if (e.op === 'not') return [{ free: all & ~bit(e.a[0].v), val: 0 }];
  if (e.op === 'or') return e.a.flatMap(x => parts(x, n, names)); return e.a.map(x => parts(x, n, names)).reduce((A, B) => A.flatMap(p => B.map(q => { const both = ~p.free & ~q.free & all; return (p.val ^ q.val) & both ? null : { free: p.free & q.free, val: p.val | q.val }; }).filter(Boolean)));
}
const strength = { or: 1, xor: 2, and: 3 };
function text(e) { if (e.op === 'v') return e.v; if (e.op === 'c') return String(e.v); if (e.op === 'not') return e.a[0].op === 'v' ? e.a[0].v + "'" : `(${text(e.a[0])})'`; return e.a.map(x => strength[x.op] && strength[x.op] <= strength[e.op] ? `(${text(x)})` : text(x)).join(e.op === 'or' ? ' + ' : e.op === 'xor' ? ' ⊕ ' : ''); }
const isSum = e => !has(e, x => x.op === 'xor' || x.op === 'not' && x.a[0].op !== 'v' || x.op === 'and' && x.a.some(y => y.op === 'or' || y.op === 'and'));

/* The whole way from a typed rule to a shortest answer.
   Gives lines: {parts or text, law, use, hue} where law and use tell how the line came from the one before. */
function solveRule(tree, n, names) {
  const lines = [{ text: text(tree) }]; let e = tree;
  if (has(e, x => x.op === 'xor')) { e = xorOut(e); lines.push({ text: text(e), law: 'exor' }); }
  if (has(e, x => x.op === 'not' && x.a[0].op !== 'v')) { e = push(e); lines.push({ text: text(e), law: 'morgan' }); }
  e = push(e); let T = parts(e, n, names); if (!isSum(e)) lines.push({ parts: T, law: 'open' }); else if (lines.length === 1) lines[0] = { parts: T }; else { const l = lines.pop(); lines.push({ parts: T, law: l.law }); }
  if (!T.length) return { lines, ok: true, end: T }; const best = minimal(T, n);
  for (let guard = 0; guard < 60 && !done(T, n, best); guard++) { let m = null, law; for (law of ORDER) { m = find(T, law, n)[0]; if (m) break; } if (!m) break; lines[lines.length - 1].use = m.use; T = apply(T, m); lines.push({ parts: T, law }); }
  return { lines, ok: done(T, n, best), end: T };
}
/* The same from the list of 1s. Each group of the map is combined step by step, in its own colour. */
function solveList(groups, n) {
  const count = {}; groups.forEach(g => g.cells.forEach(c => { count[c] = (count[c] || 0) + 1; })); const all = Object.keys(count).map(Number).sort((a, b) => a - b), lines = [{ parts: all.map(c => ({ free: 0, val: c })) }]; let S = groups.map(g => g.cells.map(c => ({ free: 0, val: c })));
  const line = law => { const p = [], hue = []; S.forEach((t, i) => t.forEach(x => { p.push(x); hue.push(i); })); lines.push({ parts: p, hue, law }); }; line(all.some(c => count[c] > 1) ? 'dup' : 'sort');
  while (S.some(t => t.length > 1)) { S = S.map((t, i) => { if (t.length < 2) return t; const bits = range(n).filter(b => groups[i].free >> b & 1 && !(t[0].free >> b & 1)), b = 1 << bits[0]; return t.filter(x => !(x.val & b)).map(x => ({ free: x.free | b, val: x.val })); }); line('unite'); }
  return { lines, ok: true, end: S.flat() };
}
/* A start for the game: every order of laws must reach the end. */
function puzzle(level, rand) {
  const r = rand || Math.random, int = (a, b) => a + Math.floor(r() * (b - a + 1)), n = level > 1 ? 4 : 3;
  for (let k = 0; k < 4000; k++) { const all = L.allGroups(n).filter(g => g.letters && g.letters <= 3), T = range(level > 0 ? int(3, 4) : 3).map(() => { const g = all[int(0, all.length - 1)]; return { free: g.free, val: g.val }; }); if (T.some((a, i) => T.some((b, j) => i < j && same(a, b)))) continue; const best = minimal(T, n); if (!best[1] || done(T, n, best)) continue; const s = solveRuleParts(T, n); if (!s || s < (level > 0 ? 2 : 1) || s > 5) continue; if (safe(T, n)) return { n, parts: T }; }
  return { n: 3, parts: [{ free: 0, val: 7 }, { free: 0, val: 6 }, { free: 4, val: 1 }] };
}
function solveRuleParts(T, n) { let k = 0; const best = minimal(T, n); for (; k < 9 && !done(T, n, best); k++) { const m = ORDER.map(l => find(T, l, n)[0]).find(Boolean); if (!m) return 0; T = apply(T, m); } return done(T, n, best) ? k : 0; }

const api = { LAWS, ORDER, find, apply, done, minimal, safe, solveRule, solveList, puzzle, text, parts: (tree, n, names) => parts(push(xorOut(tree)), n, names) };
root.Algebra = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
