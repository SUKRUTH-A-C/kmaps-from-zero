/* The maths behind the maps: groups, shortest answers, the QM method,
   reading typed rules, and writing Verilog and VHDL. Nothing here touches the page. */
(function (root) {
'use strict';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const GRAY = [0, 1, 3, 2];
const range = n => Array.from({ length: n }, (_, i) => i);
const bin = (v, n) => (v >>> 0).toString(2).padStart(n, '0');
const ones = v => { let c = 0; while (v) { v &= v - 1; c++; } return c; };
const byNumber = (a, b) => a - b;

/* ---------- Groups ----------
   A group has `free` letters (they change) and fixed letters with the values in `val`.
   Bit n-1 is the first letter. */
const cellsOf = (g, n) => range(1 << n).filter(c => (c & ~g.free) === g.val);
const maskOf = cells => cells.reduce((m, c) => m | (1n << BigInt(c)), 0n);
const letterCount = (g, n) => n - ones(g.free);
const sameGroup = (a, b) => a.free === b.free && a.val === b.val;
const covers = (g, cell) => (cell & ~g.free) === g.val;

const cache = {};
function allGroups(n) {
  if (!cache[n]) {
    const list = [];
    for (let free = 0; free < 1 << n; free++) for (let val = 0; val < 1 << n; val++) {
      if (val & free) continue;
      const cells = cellsOf({ free, val }, n);
      list.push({ free, val, cells, mask: maskOf(cells), letters: letterCount({ free }, n) });
    }
    cache[n] = list;
  }
  return cache[n];
}

/* The group made of exactly these cells, or null if they do not form one block. */
function groupFrom(cells, n) {
  if (!cells.length) return null;
  const and = cells.reduce((a, b) => a & b), or = cells.reduce((a, b) => a | b), free = and ^ or;
  if (cells.length !== 1 << ones(free)) return null;
  return allGroups(n).find(g => g.free === free && g.val === and);
}

const letterOrder = (g, n) => range(n).filter(i => !(g.free >> (n - 1 - i) & 1)).map(i => i * 2 + (g.val >> (n - 1 - i) & 1 ? 0 : 1));
function compareGroups(a, b, n) {
  if (a.cells.length !== b.cells.length) return b.cells.length - a.cells.length;
  const x = letterOrder(a, n), y = letterOrder(b, n);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}

/* ---------- The shortest answer ----------
   Fewest groups first, then fewest letters. Every equally short answer is kept, up to `cap`. */
function solve(n, on, xs, cap) {
  cap = cap || 24; xs = xs || [];
  const need = maskOf(on), may = need | maskOf(xs), all = (1n << BigInt(1 << n)) - 1n;
  const out = { n, on: on.slice().sort(byNumber), xs: xs.slice().sort(byNumber), constant: null, primes: [], must: [], answers: [[]], cost: { groups: 0, letters: 0 } };
  if (need === 0n) { out.constant = 0; return out; }
  if (may === all) { out.constant = 1; out.answers = [[allGroups(n).find(g => g.letters === 0)]]; out.primes = out.must = out.answers[0]; out.cost.groups = 1; return out; }

  const fits = allGroups(n).filter(g => (g.mask & ~may) === 0n);
  const primes = fits.filter(g => (g.mask & need) !== 0n && !fits.some(h => h !== g && (g.mask & ~h.mask) === 0n)).sort((a, b) => compareGroups(a, b, n));
  const choices = {}; out.on.forEach(c => { choices[c] = primes.filter(g => covers(g, c)); });
  const must = primes.filter(g => out.on.some(c => choices[c].length === 1 && choices[c][0] === g));
  const has = (mask, c) => mask >> BigInt(c) & 1n;
  const left0 = must.reduce((m, g) => m & ~g.mask, need);
  let best = [Infinity, Infinity]; const found = [], keys = new Set();

  const loneliest = left => { let pick = -1, k = Infinity; for (const c of out.on) if (has(left, c) && choices[c].length < k) { k = choices[c].length; pick = c; } return pick; };
  function atLeast(left) {           // groups and letters that are still needed, at the very least
    let g = 0, l = 0;
    while (left) { const c = loneliest(left); g++; l += Math.min(...choices[c].map(p => p.letters)); for (const p of choices[c]) left &= ~p.mask; }
    return [g, l];
  }
  const worse = (g, l, strict) => g > best[0] || (g === best[0] && (strict ? l > best[1] : l >= best[1]));
  function search(left, chosen, g, l, collect) {
    if (collect && found.length >= cap) return;
    if (!left) {
      if (!collect) { if (!worse(g, l)) best = [g, l]; return; }
      const key = chosen.map(p => p.free * 64 + p.val).sort(byNumber).join();
      if (g === best[0] && l === best[1] && !keys.has(key)) { keys.add(key); found.push(chosen.slice().sort((a, b) => compareGroups(a, b, n))); }
      return;
    }
    const more = atLeast(left); if (worse(g + more[0], l + more[1], collect)) return;
    const size = p => ones(Number(p.mask & left & 0xffffffffn)) + ones(Number((p.mask & left) >> 32n));
    choices[loneliest(left)].slice().sort((a, b) => size(b) - size(a) || a.letters - b.letters).forEach(p => search(left & ~p.mask, chosen.concat(p), g + 1, l + p.letters, collect));
  }
  const letters0 = must.reduce((t, g) => t + g.letters, 0);
  search(left0, must, must.length, letters0, false); search(left0, must, must.length, letters0, true);
  Object.assign(out, { primes, must, answers: found, cost: { groups: best[0], letters: best[1] }, choices });
  return out;
}

/* ---------- Writing answers ---------- */
function term(g, n, names) {
  names = names || LETTERS; let s = '';
  for (let i = 0; i < n; i++) { const b = n - 1 - i; if (!(g.free >> b & 1)) s += names[i] + (g.val >> b & 1 ? '' : "'"); }
  return s || '1';
}
function bracket(g, n, names) {
  names = names || LETTERS; const t = [];
  for (let i = 0; i < n; i++) { const b = n - 1 - i; if (!(g.free >> b & 1)) t.push(names[i] + (g.val >> b & 1 ? "'" : '')); }
  return t.length > 1 ? '(' + t.join(' + ') + ')' : t[0] || '0';
}
function answerText(res, n, names, pos, which) {
  if (res.constant !== null) return String(pos ? 1 - res.constant : res.constant);
  const a = res.answers[which || 0];
  if (!pos) return a.map(g => term(g, n, names)).join(' + ');
  const t = a.map(g => bracket(g, n, names)), singles = t.filter(x => x[0] !== '(').sort(), rest = t.filter(x => x[0] === '(');
  return singles.concat(rest).length === 1 ? t[0].replace(/^\(|\)$/g, '') : singles.concat(rest).join('');
}

/* ---------- Plain words ---------- */
const list = (a, w) => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' ' + (w || 'and') + ' ' + a[a.length - 1];
/* Rows, columns and maps: 2 letters give a 2 by 2 map, 6 letters give four maps of 4 by 4. */
const shape = n => ({ maps: n > 4 ? 1 << (n - 4) : 1, rowBits: n > 3 ? 2 : 1, colBits: n > 2 ? 2 : 1 });
function place(cell, n) {
  const s = shape(n), col = cell & (1 << s.colBits) - 1, row = cell >> s.colBits & (1 << s.rowBits) - 1;
  return { map: cell >> (s.colBits + s.rowBits), r: s.rowBits > 1 ? GRAY.indexOf(row) : row, c: s.colBits > 1 ? GRAY.indexOf(col) : col };
}
function cellAt(map, r, c, n) { const s = shape(n); return map << (s.colBits + s.rowBits) | (s.rowBits > 1 ? GRAY[r] : r) << s.colBits | (s.colBits > 1 ? GRAY[c] : c); }
function where(g, n, names) {
  names = names || LETTERS; const s = shape(n), P = cellsOf(g, n).map(c => place(c, n)), set = k => [...new Set(P.map(p => p[k]))].sort(byNumber);
  const R = set('r'), C = set('c'), M = set('map'), rows = 1 << s.rowBits, cols = 1 << s.colBits, ends = a => a.length === 2 && a[0] === 0 && a[1] === 3;
  let t;
  if (R.length === rows && C.length === cols) t = 'the whole map';
  else if (R.length === 1 && C.length === 1) t = 'a single cell';
  else if (ends(R) && ends(C)) t = 'the four corners';
  else if (C.length === cols) t = R.length === 1 ? 'a full row' : ends(R) ? 'the top and bottom rows, which touch' : 'two full rows';
  else if (R.length === rows) t = C.length === 1 ? 'a full column' : ends(C) ? 'the left and right columns, which touch' : 'two full columns';
  else if (R.length === 1) t = ends(C) ? 'a pair that wraps from the left edge to the right edge' : 'a pair side by side';
  else if (C.length === 1) t = ends(R) ? 'a pair that wraps from the top edge to the bottom edge' : 'a pair, one above the other';
  else t = 'a block of four' + (ends(C) ? ' that wraps from left to right' : ends(R) ? ' that wraps from top to bottom' : '');
  if (n > 4) { const name = m => n === 5 ? `${names[0]} = ${m}` : `${names[0]}${names[1]} = ${bin(m, 2)}`; t += M.length === s.maps ? (n === 5 ? ', on both maps' : ', on all four maps') : ', on ' + (M.length > 1 ? 'the maps ' : 'the map ') + list(M.map(name)); }
  return t;
}
/* One line for each letter: does it stay or drop out? */
function letters(g, n, names, pos) {
  names = names || LETTERS;
  return range(n).map(i => { const b = n - 1 - i, name = names[i]; if (g.free >> b & 1) return { name, keep: false }; const v = g.val >> b & 1; return { name, keep: true, value: v, write: name + ((pos ? v : !v) ? "'" : '') }; });
}
const neighbours = (cell, n) => range(n).map(i => cell ^ (1 << i)).sort(byNumber);

/* ---------- Checking someone's groups ----------
   Seven checks from basic to advanced. The first problem is the one to talk about. */
function check(n, on, xs, groups, res) {
  const isOn = new Set(on), ok = new Set([...on, ...xs]);
  res = res || solve(n, on, xs);
  if (res.constant === 0) return groups.length ? { code: 'zero', at: 0, say: 'There is no 1 on this map, so no group is needed.' } : { code: 'ok', say: 'Right. No group is needed.' };
  for (let i = 0; i < groups.length; i++) {
    const cells = groups[i], bad = cells.filter(c => !ok.has(c)), and = cells.reduce((a, b) => a & b), or = cells.reduce((a, b) => a | b), free = and ^ or;
    if (bad.length) return { code: 'zero', at: i, cells: bad, say: `This group covers a 0 in cell ${bad[0]}. A group may contain only 1s and Xs.` };
    if (cells.length & (cells.length - 1)) return { code: 'size', at: i, say: `This group has ${cells.length} cells. Groups have 1, 2, 4, 8 or 16 cells.` };
    if (cells.length !== 1 << ones(free)) return { code: 'block', at: i, say: `These ${cells.length} cells do not form one full block.` };
    for (let b = n - 1; b >= 0; b--) if (!(free >> b & 1) && cells.every(c => ok.has(c ^ 1 << b))) {
      const more = cells.map(c => c ^ 1 << b), a = place(cells[0], n), z = place(more[0], n), edge = Math.abs(a.r - z.r) > 1 || Math.abs(a.c - z.c) > 1;
      return { code: 'small', at: i, cells: more, say: 'Almost! This group can be twice as big. ' + (a.map !== z.map ? 'Look at the same place on the other map.' : edge ? 'Look across the edge.' : 'Look next to it.') };
    }
  }
  const covered = new Set(groups.flat()), missing = on.filter(c => !covered.has(c));
  if (missing.length) return { code: 'left', cells: missing, say: groups.length ? `The 1 in cell ${missing[0]} is not in a group yet.` : 'Draw a group around the 1s first.' };
  for (let i = 0; i < groups.length; i++) { const rest = new Set(groups.filter((_, j) => j !== i).flat()); if (on.every(c => rest.has(c))) return { code: 'extra', at: i, say: 'One group is not needed. All its 1s are covered by the others.' }; }
  const cost = groups.reduce((t, c) => t + letterCount(groupFrom(c, n), n), 0);
  if (groups.length > res.cost.groups || cost > res.cost.letters) return { code: 'longer', say: 'This works, but a shorter answer exists. Try to use fewer groups.' };
  return { code: 'ok', say: res.answers.length > 1 ? 'Right! There is another answer that is just as short.' : 'Right! These are the best groups.' };
}
/* The next group worth drawing, given what is already there. */
function hint(res, n, have) {
  const key = c => c.slice().sort(byNumber).join(), done = new Set((have || []).map(key));
  const score = a => a.filter(g => done.has(key(g.cells))).length, best = res.answers.reduce((x, y) => score(y) > score(x) ? y : x);
  return best.find(g => !done.has(key(g.cells))) || null;
}

/* ---------- Reading a typed rule ---------- */
class RuleError extends Error { constructor(say, at) { super(say); this.at = at; } }
function parse(text, names) {
  const T = [], src = String(text).replace(/[’‘`′]/g, "'").replace(/\bAND\b/gi, '&').replace(/\bXOR\b/gi, '^').replace(/\bOR\b/gi, '+').replace(/\bNOT\b/gi, '~');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]; if (/\s/.test(ch)) continue;
    if (/[a-z]/i.test(ch)) {
      const up = ch.toUpperCase(); if (names && !names.includes(up)) throw new RuleError(`${up} is not one of the letters here. Use ${list(names, 'or')}.`, i);
      T.push({ t: 'v', v: up, i });
    } else if ('01'.includes(ch)) T.push({ t: 'c', v: +ch, i });
    else if ("'()".includes(ch)) T.push({ t: ch, i });
    else if ('+|'.includes(ch)) { if (src[i + 1] === ch) i++; T.push({ t: '+', i }); }
    else if ('*&·.'.includes(ch)) { if (src[i + 1] === ch) i++; T.push({ t: '&', i }); }
    else if ('~!¬'.includes(ch)) T.push({ t: '~', i });
    else if ('^⊕'.includes(ch)) T.push({ t: '^', i });
    else throw new RuleError(`"${ch}" cannot be used in a rule.`, i);
  }
  if (!T.length) throw new RuleError('Type a rule first, such as AB + C.', 0);
  let k = 0; const at = () => T[k] ? T[k].i : src.length;
  const or = () => { const a = [xor()]; while (T[k] && T[k].t === '+') { k++; a.push(xor()); } return a.length > 1 ? { op: 'or', a } : a[0]; };
  const xor = () => { let a = and(); while (T[k] && T[k].t === '^') { k++; a = { op: 'xor', a: [a, and()] }; } return a; };
  const and = () => { const a = [not()]; while (T[k] && 'vc(~&'.includes(T[k].t)) { if (T[k].t === '&') k++; a.push(not()); } return a.length > 1 ? { op: 'and', a } : a[0]; };
  function not() {
    if (T[k] && T[k].t === '~') { k++; return { op: 'not', a: [not()] }; }
    let x; const t = T[k];
    if (!t) throw new RuleError('Something is missing at the end.', at());
    if (t.t === '(') { k++; x = or(); if (!T[k] || T[k].t !== ')') throw new RuleError('A bracket is not closed.', t.i); k++; }
    else if (t.t === 'v') { k++; x = { op: 'v', v: t.v }; }
    else if (t.t === 'c') { k++; x = { op: 'c', v: t.v }; }
    else throw new RuleError(t.t === ')' ? 'There is a ) without a (.' : 'A letter is missing here.', t.i);
    while (T[k] && T[k].t === "'") { k++; x = { op: 'not', a: [x] }; }
    return x;
  }
  const tree = or(); if (T[k]) throw new RuleError(T[k].t === ')' ? 'There is a ) without a (.' : 'This part cannot be read.', T[k].i);
  return tree;
}
function value(e, env) {
  if (e.op === 'v') return env[e.v]; if (e.op === 'c') return e.v; if (e.op === 'not') return 1 - value(e.a[0], env);
  const v = e.a.map(x => value(x, env)); return e.op === 'and' ? +v.every(Boolean) : e.op === 'or' ? +v.some(Boolean) : v[0] ^ v[1];
}
const envOf = (c, n, names) => Object.fromEntries(range(n).map(i => [names[i], c >> (n - 1 - i) & 1]));
const tableOf = (tree, n, names) => range(1 << n).map(c => value(tree, envOf(c, n, names || LETTERS)));
const lettersIn = e => e.op === 'v' ? [e.v] : e.a ? [...new Set(e.a.flatMap(lettersIn))].sort() : [];
/* Terms and letters of a sum of products (or a product of sums); null for any other form. */
function costOf(e, pos) {
  const outer = pos ? 'and' : 'or', inner = pos ? 'or' : 'and', lit = x => x.op === 'v' || (x.op === 'not' && x.a[0].op === 'v'), parts = e.op === outer ? e.a : [e]; let l = 0;
  for (const p of parts) { if (p.op === 'c') continue; const q = p.op === inner ? p.a : [p]; if (!q.every(lit)) return null; l += q.length; }
  return { groups: parts.length, letters: l };
}

/* ---------- The Quine-McCluskey method ---------- */
const pattern = (g, n) => range(n).map(i => g.free >> (n - 1 - i) & 1 ? '-' : g.val >> (n - 1 - i) & 1).join('');
function qm(n, on, xs) {
  let col = [...on, ...(xs || [])].sort(byNumber).map(c => ({ free: 0, val: c, cells: [c] })); const cols = [];
  const order = (a, b) => ones(a.val) - ones(b.val) || a.cells[0] - b.cells[0] || a.cells[1] - b.cells[1] || 0;
  while (col.length) {
    col.sort(order); const next = new Map();
    col.forEach(r => { r.count = ones(r.val); r.used = false; });
    col.forEach((a, i) => col.slice(i + 1).forEach(b => {
      const d = a.val ^ b.val; if (a.free !== b.free || ones(d) !== 1) return;
      a.used = b.used = true; const free = a.free | d, val = a.val & ~d, key = free * 64 + val;
      if (!next.has(key)) next.set(key, { free, val, cells: [...a.cells, ...b.cells].sort(byNumber) });
    }));
    cols.push(col); col = [...next.values()];
  }
  const want = new Set(on), rows = cols.flat().filter(r => !r.used && r.cells.some(c => want.has(c))).sort((a, b) => b.cells.length - a.cells.length || a.cells[0] - b.cells[0]);
  rows.forEach((r, i) => { r.name = 'PQRSTUVW'[i] || 'P' + (i + 1); r.marks = r.cells.filter(c => want.has(c)); });
  on.forEach(c => { const w = rows.filter(r => r.marks.includes(c)); if (w.length === 1) { w[0].essential = true; (w[0].alone = w[0].alone || []).push(c); } });
  return { cols, rows, columns: on.slice().sort(byNumber) };
}

/* ---------- Gates ---------- */
function gates(groups, n, pos) {
  const marked = new Set(); let and = 0;
  groups.forEach(g => { range(n).forEach(i => { const b = n - 1 - i; if (!(g.free >> b & 1) && (g.val >> b & 1) === (pos ? 1 : 0)) marked.add(i); }); if (letterCount(g, n) > 1) and++; });
  const or = groups.length > 1 ? 1 : 0; return { not: marked.size, and, or, total: marked.size + and + or };
}

/* ---------- Verilog and VHDL ---------- */
function hardware(lang, style, o) {
  const { n, names, out, res, pos, on, xs } = o, V = lang === 'verilog', mod = o.module || 'kmap', cm = V ? '//' : '--', bit = V ? '&' : 'and';
  const groups = res.constant === null ? res.answers[o.which || 0] : [], lit = (i, plain) => plain ? names[i] : V ? '~' + names[i] : `(not ${names[i]})`;
  const pins = g => range(n).filter(i => !(g.free >> (n - 1 - i) & 1)).map(i => { const v = g.val >> (n - 1 - i) & 1; return lit(i, pos ? !v : v); });
  const AND = V ? ' & ' : ' and ', OR = V ? ' | ' : ' or ', rule = `${out} = ${answerText(res, n, names, pos, o.which)}`;
  const body = groups.map(g => { const p = pins(g); return p.length > 1 && groups.length > 1 ? `(${p.join(pos ? OR : AND)})` : p.join(pos ? OR : AND); }).join(pos ? AND : OR);
  const fixed = res.constant === null ? null : pos ? 1 - res.constant : res.constant, zeros = range(1 << n).filter(c => !on.includes(c) && !xs.includes(c));
  const head = `${cm} ${rule}\n`;
  if (V) {
    const open = reg => `${head}module ${mod} (\n    input  wire ${names.slice(0, n).join(', ')},\n    output ${reg ? 'reg ' : 'wire'} ${out}\n);\n`;
    if (style === 'rule' || (style === 'gates' && fixed !== null)) return `${open()}    assign ${out} = ${fixed === null ? body : "1'b" + fixed};\nendmodule\n`;
    if (style === 'gates') {
      const used = range(n).filter(i => groups.some(g => pins(g).includes('~' + names[i]))), w = [], L = []; used.forEach(i => { w.push('n' + names[i]); L.push(`    not (n${names[i]}, ${names[i]});`); });
      const p = g => pins(g).map(x => x.replace('~', 'n')), ends = groups.map((g, k) => { const q = p(g); if (q.length === 1) return q[0]; const t = groups.length > 1 ? 't' + (k + 1) : out; if (groups.length > 1) w.push(t); L.push(`    ${pos ? 'or ' : 'and'} (${t}, ${q.join(', ')});`); return t; });
      if (groups.length > 1) L.push(`    ${pos ? 'and' : 'or '} (${out}, ${ends.join(', ')});`); else if (ends[0] !== out) L.push(`    buf (${out}, ${ends[0]});`);
      return `${open()}${w.length ? `    wire ${w.join(', ')};\n` : ''}${L.join('\n')}\nendmodule\n`;
    }
    const few = on.length <= zeros.length, rows = few ? on : zeros;
    if (style === 'table') return `${open(true)}    always @(*) begin\n        case ({${names.slice(0, n).join(', ')}})\n${rows.map(c => `            ${n}'b${bin(c, n)}: ${out} = 1'b${+few};`).join('\n')}${rows.length ? '\n' : ''}${xs.map(c => `            ${n}'b${bin(c, n)}: ${out} = 1'bx;`).join('\n')}${xs.length ? '\n' : ''}            default: ${out} = 1'b${+!few};\n        endcase\n    end\nendmodule\n`;
    return `${cm} Test for ${mod}: tries all ${1 << n} rows\n\`timescale 1ns/1ps\nmodule ${mod}_test;\n    reg  [${n - 1}:0] in;\n    wire ${out}_seen;\n    integer i, wrong;\n    localparam [${(1 << n) - 1}:0] WANT = ${1 << n}'b${range(1 << n).reverse().map(c => +on.includes(c)).join('')};\n    localparam [${(1 << n) - 1}:0] CARE = ${1 << n}'b${range(1 << n).reverse().map(c => +!xs.includes(c)).join('')};\n\n    ${mod} dut (${range(n).map(i => `.${names[i]}(in[${n - 1 - i}])`).join(', ')}, .${out}(${out}_seen));\n\n    initial begin\n        wrong = 0;\n        for (i = 0; i < ${1 << n}; i = i + 1) begin\n            in = i[${n - 1}:0]; #10;\n            if (CARE[i] && ${out}_seen !== WANT[i]) begin\n                wrong = wrong + 1;\n                $display("Row %0d is %b, but should be %b", i, ${out}_seen, WANT[i]);\n            end\n        end\n        if (wrong == 0) $display("All rows are right.");\n        $finish;\n    end\nendmodule\n`;
  }
  const lib = `${head}library ieee;\nuse ieee.std_logic_1164.all;\n\n`, port = `entity ${mod} is\n    port (${names.slice(0, n).join(', ')} : in  std_logic;\n          ${(out + ' ').padEnd(Math.max(1, (n - 1) * 3 + 1))} : out std_logic);\nend entity ${mod};\n\n`;
  if (style === 'rule' || (style === 'gates' && fixed !== null)) return `${lib}${port}architecture rule of ${mod} is\nbegin\n    ${out} <= ${fixed === null ? body : `'${fixed}'`};\nend architecture rule;\n`;
  if (style === 'gates') {
    const w = groups.length > 1 ? groups.map((g, k) => 't' + (k + 1)) : [];
    return `${lib}${port}architecture gates of ${mod} is\n${w.length ? `    signal ${w.join(', ')} : std_logic;\n` : ''}begin\n${groups.map((g, k) => `    ${w.length ? w[k] : out} <= ${pins(g).join(pos ? OR : AND)};`).join('\n')}${w.length ? `\n    ${out} <= ${w.join(pos ? AND : OR)};` : ''}\nend architecture gates;\n`;
  }
  const few = on.length <= zeros.length, rows = few ? on : zeros;
  if (style === 'table') return `${lib}${port}architecture truth_table of ${mod} is\n    signal row : std_logic_vector(${n - 1} downto 0);\nbegin\n    row <= ${names.slice(0, n).join(' & ')};\n    with row select ${out} <=\n${rows.map(c => `        '${+few}' when "${bin(c, n)}",\n`).join('')}${xs.map(c => `        '-' when "${bin(c, n)}",\n`).join('')}        '${+!few}' when others;\nend architecture truth_table;\n`;
  return `-- Test for ${mod}: tries all ${1 << n} rows\nlibrary ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity ${mod}_test is\nend entity ${mod}_test;\n\narchitecture sim of ${mod}_test is\n    signal row  : std_logic_vector(${n - 1} downto 0) := (others => '0');\n    signal seen : std_logic;\n    constant WANT : std_logic_vector(0 to ${(1 << n) - 1}) := "${range(1 << n).map(c => +on.includes(c)).join('')}";\n    constant CARE : std_logic_vector(0 to ${(1 << n) - 1}) := "${range(1 << n).map(c => +!xs.includes(c)).join('')}";\nbegin\n    dut : entity work.${mod}\n        port map (${range(n).map(i => `${names[i]} => row(${n - 1 - i})`).join(', ')}, ${out} => seen);\n\n    process\n    begin\n        for i in 0 to ${(1 << n) - 1} loop\n            row <= std_logic_vector(to_unsigned(i, ${n}));\n            wait for 10 ns;\n            assert CARE(i) = '0' or seen = WANT(i)\n                report "Row " & integer'image(i) & " is wrong" severity error;\n        end loop;\n        report "Test finished.";\n        wait;\n    end process;\nend architecture sim;\n`;
}

/* ---------- Random numbers that can be repeated ---------- */
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- Checking someone's own work ----------
   q: {n, on, xs, names, pos}. groups: lists of cells, or empty. text: the written answer, or empty.
   Goes through the work in order and stops at the first wrong step. */
function review(q, groups, text) {
  const { n, pos } = q, names = q.names || LETTERS, xs = q.xs || [], zero = range(1 << n).filter(c => !q.on.includes(c) && !xs.includes(c)), want = pos ? zero : q.on, bad = pos ? q.on : zero, a = pos ? '0' : '1', b = pos ? '1' : '0', res = solve(n, want, xs), W = pos ? bracket : term, steps = []; let typed = null, tree = null;
  if (text && text.trim()) {
    tree = parse(text, names.slice(0, n)); const outer = pos ? 'and' : 'or', inner = pos ? 'or' : 'and', ps = tree.op === outer ? tree.a : [tree];
    if (costOf(tree, pos)) { typed = ps.map(p => { if (p.op === 'c') return { free: (1 << n) - 1, val: 0, odd: p.v === (pos ? 1 : 0) }; let free = (1 << n) - 1, val = 0, odd = false; (p.op === inner ? p.a : [p]).forEach(x => { const neg = x.op === 'not', bit = 1 << n - 1 - names.indexOf(neg ? x.a[0].v : x.v), v = pos ? neg : !neg; if (!(free & bit) && !!(val & bit) !== v) odd = true; free &= ~bit; if (v) val |= bit; }); return { free, val, odd }; }); }
  }
  const own = groups && groups.length, G = own ? groups.map(c => c.slice().sort(byNumber)) : typed ? typed.map(g => g.odd ? [] : cellsOf(g, n)) : [], add = (title, ok, say, more) => { steps.push(Object.assign({ title, ok, say }, more)); return ok; }, name = i => own ? `The group ${list(G[i])}` : `Your part ${W(typed[i], n, names)}`;
  const finish = () => { ['Every group is allowed', `Every ${a} is covered`, 'The groups are as big as possible', 'No group is too many', 'Every group is read correctly', 'The answer is right and short'].slice(steps.length).forEach(t => { if (!(t === 'Every group is read correctly' && !own)) steps.push({ title: t, ok: null, say: '' }); }); return { steps, res, cells: G, tree }; };
  if (!G.length) { if (!tree) return finish(); const t = tableOf(tree, n, names), i = range(1 << n).find(c => !xs.includes(c) && t[c] !== +q.on.includes(c)); add('The answer gives the right table', i === undefined, i === undefined ? `Your rule is right, but it is not written as ${pos ? 'brackets, such as (A + B)(C + D)' : 'parts joined by +'}. So the groups cannot be checked.` : `For cell ${i} (${bin(i, n)}) your rule gives ${t[i]}, but it should be ${+q.on.includes(i)}.`, { cells: i === undefined ? [] : [i] }); return { steps, res, cells: [], tree }; }
  const B = G.map(c => groupFrom(c, n)); let i = B.findIndex(g => !g); if (i >= 0) { add('Every group is allowed', false, G[i].length ? `${name(i)} is not a full block of 1, 2, 4, 8 or more cells.` : 'One part has a letter and its opposite, so it can never be 1.', { group: i, cells: G[i] }); return finish(); }
  i = G.findIndex(c => c.some(x => bad.includes(x))); if (i >= 0) { const x = G[i].filter(c => bad.includes(c)); add('Every group is allowed', false, `${name(i)} covers the ${b}${x.length > 1 ? 's' : ''} in ${x.length > 1 ? 'cells' : 'cell'} ${list(x)}.${own ? '' : ` A letter is missing or wrong.`}`, { group: i, cells: x }); return finish(); } add('Every group is allowed', true, `${G.length} group${G.length > 1 ? 's' : ''}, and each one is a full block without a ${b}.`);
  const miss = want.filter(c => !G.some(g => g.includes(c))); if (miss.length) { add(`Every ${a} is covered`, false, `The ${a}${miss.length > 1 ? 's' : ''} in ${miss.length > 1 ? 'cells' : 'cell'} ${list(miss)} ${miss.length > 1 ? 'are' : 'is'} in no group.${(() => { const k = B.findIndex(g => res.primes.some(p => !sameGroup(p, g) && g.cells.every(c => covers(p, c)) && miss.some(c => covers(p, c)))); if (k < 0) return ''; const p = res.primes.find(p => !sameGroup(p, B[k]) && B[k].cells.every(c => covers(p, c)) && miss.some(c => covers(p, c))); return ` ${name(k)} can grow to ${list(p.cells)}.`; })()}`, { cells: miss }); return finish(); } add(`Every ${a} is covered`, true, `All ${want.length} are in a group.`);
  if (res.constant === null) {
    i = B.findIndex(g => !res.primes.some(p => sameGroup(p, g))); if (i >= 0) { const p = res.primes.find(x => G[i].every(c => covers(x, c))); add('The groups are as big as possible', false, `${name(i)} can grow to ${list(p.cells)}. Then it loses ${letterCount(B[i], n) - p.letters > 1 ? 'more letters' : 'a letter'}: ${W(B[i], n, names)} becomes ${W(p, n, names)}.`, { group: i, cells: p.cells }); return finish(); } add('The groups are as big as possible', true, 'No group can be doubled.');
    i = B.findIndex((g, k) => want.every(c => G.some((h, m) => m !== k && h.includes(c)))); if (i >= 0) { add('No group is too many', false, `${name(i)} is not needed. The other groups cover all its ${a}s.`, { group: i, cells: G[i] }); return finish(); }
    const c = [B.length, B.reduce((s, g) => s + letterCount(g, n), 0)]; if (c[0] > res.cost.groups || c[1] > res.cost.letters) { add('No group is too many', false, `Your groups are allowed, but ${res.cost.groups} group${res.cost.groups > 1 ? 's' : ''} with ${res.cost.letters} letters are enough. Start with a ${a} that fits in only one big group.`, { cells: [] }); return finish(); } add('No group is too many', true, 'Each group covers something that no other group covers.');
  } else { add('The groups are as big as possible', true, ''); add('No group is too many', G.length === 1, G.length === 1 ? '' : 'One group is enough for the whole map.'); if (G.length > 1) return finish(); }
  if (own) {
    if (!tree) return finish(); if (!typed) { const t = tableOf(tree, n, names), r = range(1 << n).every(c => xs.includes(c) || t[c] === +q.on.includes(c)); add('Every group is read correctly', r, r ? '' : 'Your rule does not match the groups. Write one part for each group.'); if (!r) return finish(); }
    else {
      const left = typed.map((t, k) => k).filter(k => !B.some(g => sameGroup(g, typed[k]))); i = B.findIndex(g => !typed.some(t => sameGroup(g, t)));
      if (i >= 0) { const near = left.slice().sort((x, y) => ones(typed[x].free ^ B[i].free) + ones((typed[x].val ^ B[i].val)) - ones(typed[y].free ^ B[i].free) - ones((typed[y].val ^ B[i].val)))[0], t = near === undefined ? null : typed[near], why = t ? letters(B[i], n, names, pos).map((l, k) => { const bit = 1 << n - 1 - k, has = !(t.free & bit); return !l.keep && has ? `${l.name} changes inside this group, so it drops out.` : l.keep && !has ? `${l.name} is always ${l.value} in this group, so ${l.write} must be there.` : l.keep && has && !!(t.val & bit) !== !!l.value ? `${l.name} is always ${l.value} in this group, so write ${l.write}.` : ''; }).filter(Boolean).join(' ') : 'Its part is missing in your answer.'; add('Every group is read correctly', false, `The group ${list(G[i])} gives ${W(B[i], n, names)}${t ? `, but you wrote ${t.odd ? 'something else' : W(t, n, names)}` : ''}. ${why}`, { group: i, cells: G[i] }); return finish(); }
      if (left.length) { add('Every group is read correctly', false, `Your answer has the part ${W(typed[left[0]], n, names)}, but there is no group for it.`, { cells: typed[left[0]].odd ? [] : cellsOf(typed[left[0]], n) }); return finish(); } add('Every group is read correctly', true, 'Each part fits its group.');
    }
  }
  add('The answer is right and short', true, 'No shorter answer exists.'); return { steps, res, cells: G, tree, right: true };
}

const api = { LETTERS, GRAY, range, bin, ones, cellsOf, groupFrom, letterCount, sameGroup, covers, allGroups, solve, term, bracket, answerText, list, shape, place, cellAt, where, letters, neighbours, check, hint, RuleError, parse, value, tableOf, lettersIn, costOf, pattern, qm, gates, hardware, rng, review };
if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(typeof window !== 'undefined' ? window : globalThis);
