/* The calculator: put in a question, get the full solution. */
(function () {
'use strict';
const L = Logic, D = Draw, U = UI, C = Course, { range } = L, { $, $$, esc, ic, fmt } = U;
const EXAMPLES = [['The four corners', 4, [0, 2, 8, 10], []], ['Corners and middle', 4, [0, 2, 5, 7, 8, 10, 13, 15], []], ['Two of three votes', 3, [3, 5, 6, 7], []], ['Three equal answers or two?', 3, [0, 1, 2, 5, 6, 7], []], ['Seven-segment lamp a, with Xs', 4, [0, 2, 3, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15]], ['A must group and a trap', 4, [1, 5, 6, 7, 11, 12, 13, 15], []], ['Two maps', 5, [0, 2, 5, 7, 13, 15, 16, 18, 21, 23, 29, 31], []], ['Four maps', 6, [0, 2, 8, 10, 16, 18, 24, 26, 37, 39, 45, 47, 53, 55, 61, 63], []]];
const fresh = () => ({ n: 4, v: vec(4, EXAMPLES[1][2], []), names: null, out: 'Y', pos: false, example: true });
const vec = (n, on, xs) => range(1 << n).map(c => on.includes(c) ? '1' : xs.includes(c) ? 'X' : '0').join('');
let st = null, past = [], future = [], way = 'tap', tab = 'steps', which = 0, solid = false, view = null, focus = null, lang = 'verilog', style = 'rule', root = null, probe = 5, live = null, before = null, tick = 0;

const names = () => st.names || L.LETTERS.slice(0, st.n), at = v => range(1 << st.n).filter(c => st.v[c] === v);
const facts = () => { const on = at('1'), xs = at('X'), zeros = at('0'), res = L.solve(st.n, st.pos ? zeros : on, xs); return { on, xs, zeros, res }; };
let watcher = null;
const drop = () => { if (view && view.stop) view.stop(); view = null; };
function change(next, keep) { past.push(JSON.stringify(st)); if (past.length > 80) past.shift(); future = []; Object.assign(st, { example: false, src: '' }, next); if (names().includes(st.out)) st.out = ['Y', 'F', 'Q', 'G', 'H', 'Z', 'W'].find(x => !names().includes(x)); if (!keep) which = 0; store(); paint(); }
function store() { C.S.solve = Object.assign({}, st); C.save(); }
const cycle = c => { Fx.buzz(8); const v = st.v[c] === '0' ? '1' : st.v[c] === '1' ? 'X' : '0'; change({ v: st.v.slice(0, c) + v + st.v.slice(c + 1) }); };

/* With the live circuit open, a tap on the map does not change the cell. It sends its inputs into the wires. */
const tap = c => tab === 'circuit' && live ? send(c) : cycle(c), envOf = c => Object.fromEntries(names().map((x, i) => [x, c >> st.n - 1 - i & 1]));
/* The answer as coloured pieces, one for each group. */
function pieces(res, pos, k) { if (res.constant !== null) return `<b class="t">${pos ? 1 - res.constant : res.constant}</b>`; return res.answers[k].map((g, i) => `<button type="button" class="term" data-g="${i}" style="--c:${D.colour(i)};--i:${i}">${esc((pos ? L.bracket : L.term)(g, st.n, names()))}</button>`).join(pos ? '' : '<span> + </span>'); }
const listText = (f, zeros) => `${st.out}(${names().join(', ')}) = ${zeros ? 'ΠM' : 'Σm'}(${(zeros ? f.zeros : f.on).join(', ')})${f.xs.length ? ` ${zeros ? '·' : '+'} ${zeros ? 'D' : 'd'}(${f.xs.join(', ')})` : ''}`;

function open(host, at) {
  if (at) tab = at;   root = host; st = C.S.solve && C.S.solve.v && C.S.solve.n <= 5 && C.S.solve.v.length === 1 << C.S.solve.n ? Object.assign(fresh(), C.S.solve) : fresh(); which = 0; solid = !!C.S.set.solid; drop(); if (tab === 'try' && !at) tab = 'steps';
  host.innerHTML = `<div class="calc wrap"><section class="cin" aria-label="Your question"><h1>K-map calculator</h1><p class="lead" id="calc-note"></p>
    <div class="tools"><div class="seg" role="group" aria-label="Number of letters">${range(4).map(i => `<button type="button" data-n="${i + 2}">${i + 2}</button>`).join('')}<span>letters</span></div>
    <div class="acts2"><button type="button" class="icon" data-a="undo" aria-label="Undo">${ic('undo')}</button><button type="button" class="icon" data-a="redo" aria-label="Redo">${ic('redo')}</button><button type="button" class="btn quiet" data-a="clear">Clear</button><button type="button" class="btn quiet" data-a="more">Examples</button></div></div>
    <div class="tabs" role="tablist" aria-label="How to put it in">${[['tap', 'Tap the map'], ['list', 'Numbers'], ['rule', 'Rule'], ['table', 'Table']].map(([k, t]) => `<button type="button" role="tab" data-way="${k}">${t}</button>`).join('')}</div><div class="way"></div>
    <div class="board"><div class="mapbox"></div></div>
    <div class="under"><div class="seg" role="group" aria-label="View"><button type="button" data-view="flat">Flat</button><button type="button" data-view="solid">3D</button></div><span class="turns" hidden><button type="button" class="btn quiet" data-a="stack">Stack layers</button><button type="button" class="btn quiet" data-a="above">From above</button><button type="button" class="btn quiet" data-a="reset">Reset view</button></span><button type="button" class="btn quiet" data-a="fold">Fold it</button><button type="button" class="btn quiet" data-a="names">Rename letters</button>${U.framed ? '' : `<button type="button" class="btn quiet" data-a="image">Save picture</button>`}</div></section>
    <section class="cout" aria-label="The solution"><div class="result" aria-live="polite"></div><div class="tabs" role="tablist" aria-label="The solution">${[['steps', 'Steps'], ['circuit', 'Live circuit'], ['try', 'Check my work'], ['algebra', 'Algebra'], ['qm', 'QM method'], ['code', 'Code']].map(([k, t]) => `<button type="button" role="tab" data-tab="${k}">${t}</button>`).join('')}</div><div class="pane"></div></section><button type="button" class="floatans" data-a="goto" aria-label="Go to the answer"></button></div>`; if (window.IntersectionObserver) { watcher = new IntersectionObserver(e => { const f = $('.floatans', root); if (f) f.classList.toggle('off', e[e.length - 1].isIntersecting || e[e.length - 1].boundingClientRect.top < 0); }, { rootMargin: '0px 0px -140px 0px' }); watcher.observe($('.result', root)); }
  host.onclick = click; host.onkeydown = e => { const g = e.target.closest('.mapbox [data-cell]'); if (g && !solid && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(+g.dataset.cell); } };
  host.onpointerover = e => { const t = e.target.closest('.result .term, .pane [data-g]'); const g = t ? +t.dataset.g : null; if (g !== focus) { focus = g; mapOnly(); } };
  wayPane(); paint();
}
function click(e) {
  const b = e.target.closest('button,[data-cell]'); if (!b || !root.contains(b)) return; const d = b.dataset;
  if (d.cell !== undefined && b.closest('.mapbox')) return solid ? null : tap(+d.cell);
  if (d.n) { const n = +d.n; if (n !== st.n) { change({ n, v: n > st.n ? st.v.padEnd(1 << n, '0') : st.v.slice(0, 1 << n), names: null }); wayPane(); } return; }
  if (d.way) { way = d.way; wayPane(); return marks(); }
  if (d.tab) { tab = d.tab; clearInterval(tick); wayPane(); return paint(); }
  if (d.pr !== undefined) return send(+d.pr);
  if (d.view) { solid = d.view === 'solid'; C.S.set.solid = solid; C.save(); drop(); $('.mapbox', root).replaceWith(Object.assign(document.createElement('div'), { className: 'mapbox' })); marks(); return mapOnly(); }
  if (d.form) return change({ pos: d.form === 'pos', example: st.example });
  if (d.pick) { which = +d.pick; return paint(); }
  if (d.g !== undefined && b.classList.contains('term')) { focus = focus === +d.g ? null : +d.g; return mapOnly(); }
  if (d.lang) { lang = d.lang; return pane(facts()); } if (d.style) { style = d.style; return pane(facts()); }
  const f = facts();
  switch (d.a) {
    case 'undo': if (past.length) { future.push(JSON.stringify(st)); st = JSON.parse(past.pop()); store(); paint(); wayPane(); } break;
    case 'redo': if (future.length) { past.push(JSON.stringify(st)); st = JSON.parse(future.pop()); store(); paint(); wayPane(); } break;
    case 'clear': change({ v: '0'.repeat(1 << st.n) }); wayPane(); break;
    case 'more': U.dialog('Start from an example', `<div class="picks">${EXAMPLES.map((x, i) => `<button type="button" class="pickrow" data-do="${i}"><b>${esc(x[0])}</b><span>${x[1]} letters</span></button>`).join('')}<button type="button" class="pickrow" data-do="random"><b>Surprise me</b><span>${st.n} letters</span></button></div>`, { on: (k, _, dlg) => { dlg.close(); if (k === 'random') { const m = Make.mapFor(st.n, { xs: Math.random() < .3 && st.n > 2, easy: 1 }); change({ v: vec(st.n, m.on, m.xs) }); } else { const x = EXAMPLES[+k]; change({ n: x[1], v: vec(x[1], x[2], x[3]), names: null, pos: false }); } wayPane(); } }); break;
    case 'goto': $('.result', root).scrollIntoView({ block: 'center', behavior: Fx.calm() ? 'auto' : 'smooth' }); break;
    case 'fold': foldDialog(); break;
    case 'above': if (view) view.above(); break;
    case 'reset': if (view) view.reset(); break;
    case 'stack': C.S.set.stack = !C.S.set.stack; C.save(); if (view && view.stack) view.stack(C.S.set.stack); marks(); break;
    case 'names': rename(); break;
    case 'image': picture(); break;
    case 'copy': U.copy(`${st.out} = ${L.answerText(f.res, st.n, names(), st.pos, which)}`, 'Answer'); break;
    case 'how': player(f); break;
    case 'copycode': U.copy($('.pane pre', root).textContent, 'Code'); break;
    case 'savecode': U.save(style === 'test' ? lang === 'verilog' ? 'kmap_test.v' : 'kmap_test.vhd' : lang === 'verilog' ? 'kmap.v' : 'kmap.vhd', $('.pane pre', root).textContent); break;
    case 'load': readList(); break; case 'loadrule': readRule(); break;
    default: if (d.row !== undefined) { cycle(+d.row); wayPane(); const x = $(`[data-row="${d.row}"]`, root); x && x.focus({ preventScroll: true }); }
  }
}
const err = say => { const p = $('.way .err', root); if (p) p.textContent = say; };
function wayPane() {
  const W = $('.way', root), f = facts(), N = names();
  if (way === 'tap') W.innerHTML = tab === 'circuit' ? '<p class="legend"><span>Tap a cell. Its inputs run through the live circuit.</span></p>' : `<p class="legend"><span><i class="k0">0</i> off</span><span><i class="k1">1</i> on</span><span><i class="kx">X</i> does not matter</span></p>`;
  if (way === 'list') W.innerHTML = `<form class="fields" id="calc-list"><label>Cells with 1<input name="on" inputmode="text" autocomplete="off" value="${f.on.join(', ')}" placeholder="0, 2, 5"></label><label>Cells with X<input name="xs" autocomplete="off" value="${f.xs.join(', ')}" placeholder="none"></label><button class="btn go">Use these</button></form><p class="small">You can also paste a whole question into the first box, such as <span class="t">Σm(1, 3, 7) + d(0, 5)</span> or <span class="t">ΠM(0, 2)</span>.</p><p class="err" role="alert"></p>`;
  if (way === 'rule') { W.innerHTML = `<form class="fields" id="calc-rule"><div class="rf"></div><button class="btn go">Use this rule</button></form><p class="err" role="alert"></p>`; const i = Quiz.ruleField($('.rf', W), st.n, N, { label: st.out + ' =', pos: true }); i.value = st.src ? st.src : f.xs.length ? '' : L.answerText(f.res, st.n, N, st.pos, 0); i.placeholder = `${N[0]}${N[1]}' + ${N[st.n - 1]}`; }
  if (way === 'table') W.innerHTML = `<div class="scroll tall"><table class="truth"><thead><tr><th>Row</th>${N.map(x => `<th>${esc(x)}</th>`).join('')}<th class="o">${esc(st.out)}</th></tr></thead><tbody>${range(1 << st.n).map(r => `<tr><td class="small">${r}</td>${[...L.bin(r, st.n)].map(b => `<td>${b}</td>`).join('')}<td class="o"><button type="button" class="bit b${st.v[r]}" data-row="${r}" aria-label="Row ${r}: ${st.v[r]}">${st.v[r]}</button></td></tr>`).join('')}</tbody></table></div>`;
  const F = $('form', W); if (F) F.onsubmit = e => { e.preventDefault(); way === 'list' ? readList() : readRule(); };
}
function readList() {
  const F = $('#calc-list', root); let a = F.on.value, b = F.xs.value, zeros = false, given = st.names, size = st.n, title = ''; const nums = s => (s.match(/\d+/g) || []).map(Number);
  if (/[(=]|Σ|Π|m|M/.test(a)) { const h = /^\s*\w+\s*\(([^)0-9]+)\)\s*=/.exec(a), nm0 = /^\s*([A-Za-z])\s*[(=]/.exec(a), rest = a.replace(/^[^=]*=/, ''), dc = /[+·.,]?\s*[dD]\s*\(([^)]*)\)/.exec(rest); if (nm0 && /=/.test(a)) title = nm0[1].toUpperCase(); zeros = /Π|∏|pi|\bM\s*\(/i.test(rest.replace(/Σ\s*m/gi, '')) && !/Σ/.test(rest) && /Π|∏|M/.test(rest); b = dc ? dc[1] : ''; const main = dc ? rest.replace(dc[0], '') : rest; a = main; if (h) { const nm = h[1].split(/[\s,]+/).filter(Boolean); if (nm.length >= 2 && nm.length <= 6 && nm.every(x => /^[A-Za-z]$/.test(x)) && new Set(nm).size === nm.length) { size = nm.length; given = nm.map(x => x.toUpperCase()); } } }
  const on = nums(a), xs = nums(b), top = Math.max(0, ...on, ...xs); if (top > 31) return err(`${top} is too big. Five letters go up to 31.`); const both = on.find(x => xs.includes(x)); if (both !== undefined) return err(`Cell ${both} is in both lists. Take it out of one of them.`);
  let n = size; while (top >= 1 << n) n++; const v = range(1 << n).map(c => xs.includes(c) ? 'X' : on.includes(c) !== zeros ? '1' : '0').join(''); change({ n, v, names: given && given.length === n ? given : null, out: title || st.out }); wayPane(); U.toast(n > 0 && top ? 'The map is filled' : 'The map is empty');
}
function readRule() {
  const i = $('.rf input', root), text = i.value.replace(/^\s*\w+\s*=/, ''); if (!text.trim()) return err('Write a rule first, such as AB\' + C.'); const N = names(); let n = st.n, nm = st.names;
  try { if (!nm) { const top = Math.max(-1, ...L.lettersIn(L.parse(text, L.LETTERS)).map(x => typeof x === 'number' ? x : L.LETTERS.indexOf(x))); if (top > 4) return err('The calculator takes up to five letters: A, B, C, D and E.'); if (top >= n) n = top + 1; } const t = L.tableOf(L.parse(text, nm || L.LETTERS.slice(0, n)), n, nm || L.LETTERS.slice(0, n)); change({ n, v: t.join(''), src: text.trim() }); err(''); U.toast('The map is filled'); } catch (e) { err(e.message); }
}
function marks() { const on = (sel, f) => $$(sel, root).forEach(b => { const y = f(b.dataset); b.classList.toggle('on', y); b.getAttribute('role') === 'tab' ? b.setAttribute('aria-selected', y) : b.setAttribute('aria-pressed', y); }); on('[data-n]', d => +d.n === st.n); on('[data-way]', d => d.way === way); on('.cout > .tabs [data-tab]', d => d.tab === tab); on('[data-view]', d => (d.view === 'solid') === solid); $('.calc', root).classList.toggle('big2', st.n > 4); $('[data-a=undo]', root).disabled = !past.length; $('[data-a=redo]', root).disabled = !future.length; $('[data-a=fold]', root).hidden = st.n < 3 || st.n > 4; $('.turns', root).hidden = !solid; $('[data-a=stack]', root).hidden = st.n < 5; $('[data-a=stack]', root).textContent = C.S.set.stack ? 'Lay flat' : 'Stack layers'; }
const groupsNow = f => tab === 'try' || f.res.constant !== null ? [] : f.res.answers[which].map((g, i) => ({ cells: g.cells, color: i, dim: focus !== null && focus !== i }));
let o3 = null, no3D = false;
function mapOnly() {
  const f = facts(), B = $('.mapbox', root), o = { n: st.n, on: f.on, xs: f.xs, names: names(), groups: groupsNow(f), probe: tab === 'circuit' && live ? probe : undefined }; o3 = o; if (tab === 'try') focus = null;
  if (solid && !window.Board3D && !no3D) { Fx.load3D().catch(() => { no3D = true; }).then(() => { if (root && root.isConnected && solid && !view) { const M = $('.mapbox', root); if (M) M.replaceWith(Object.assign(document.createElement('div'), { className: 'mapbox' })); mapOnly(); } }); D.paint(B, Object.assign({}, o, { tap: true })); return; }
  if (solid) { if (!view) view = window.Board3D && Board3D.mount(B, () => o3 || o, c => tap(c), { calm: Fx.calm(), stacked: C.S.set.stack }); if (view && view.picture) { o3 = o; view.paint(); return; } if (!view) view = D.solidView(B, () => Object.assign({}, o, view ? view.now : {}), c => tap(c)); view.now = o; view.paint(); return; }
  D.paint(B, Object.assign(o, { tap: true }));
}
function paint() {
  const f = facts(), R = f.res; if (which >= R.answers.length) which = 0; clearInterval(tick); if (tab !== 'circuit' || R.constant !== null) live = null; marks(); mapOnly(); $('#calc-note', root).textContent = st.example ? 'This is an example. Tap a cell to change it, or press Clear.' : 'Put in your question. The solution follows at once.';
  $('.result', root).innerHTML = tab === 'try' ? `<h2>Check my work</h2><p>Draw the groups from your notebook and write your answer. You will see the first step that is wrong, and why. The right answer stays hidden.</p>` : `<div class="rhead"><h2>Shortest answer</h2><button type="button" class="btn quiet" data-a="copy">${ic('copy')} Copy</button></div><p class="big">${esc(st.out)} = ${pieces(R, st.pos, which)}</p><div class="seg wide" role="group" aria-label="Kind of answer"><button type="button" data-form="sop" class="${st.pos ? '' : 'on'}" aria-pressed="${!st.pos}">Group the 1s <small>SOP</small></button><button type="button" data-form="pos" class="${st.pos ? 'on' : ''}" aria-pressed="${st.pos}">Group the 0s <small>POS</small></button></div>${R.answers.length > 1 ? `<div class="equal"><span>${R.answers.length} answers are equally short:</span>${R.answers.slice(0, 8).map((_, i) => `<button type="button" class="chip2${i === which ? ' on' : ''}" data-pick="${i}" aria-pressed="${i === which}">${i + 1}</button>`).join('')}</div>` : ''}`;
  const fl = $('.floatans', root); fl.hidden = tab === 'try'; fl.innerHTML = `<span>${esc(st.out)} = ${R.constant !== null ? `<b>${st.pos ? 1 - R.constant : R.constant}</b>` : R.answers[which].map((g, i) => `<b class="term" style="--c:${D.colour(i)}">${esc((st.pos ? L.bracket : L.term)(g, st.n, names()))}</b>`).join(st.pos ? '' : ' + ')}</span>`;
  pane(f);
}
function gateLine(name, g, top) { return `<div class="gl"><span>${name}</span><div class="gb"><i style="width:${Math.max(3, g.total / top * 100)}%"></i></div><b>${g.total}</b></div>`; }
function pane(f) {
  const P = $('.pane', root), R = f.res, n = st.n, N = names(), G = R.constant === null ? R.answers[which] : []; P.onclick = null;
  if (tab === 'steps') {
    const ex = U.explain(R, n, N, st.pos, which), other = L.solve(n, st.pos ? f.on : f.zeros, f.xs);
    P.innerHTML = `${typeof ex[0] === 'string' ? `<p>${ex[0]}</p>` : `<button type="button" class="btn go" data-a="how">${ic('play')} Show me how, step by step</button><ol class="why">${ex.map((x, i) => `<li data-g="${i}"><p>${x.html}</p><p class="small">${x.why} ${x.must}</p></li>`).join('')}</ol>`}<details><summary>Other ways to write it</summary><dl class="ways"><dt>As a list of ones</dt><dd class="t">${f.on.length ? esc(listText(f, false)) : 'There is no 1.'}</dd><dt>As a list of zeros</dt><dd class="t">${f.zeros.length ? esc(listText(f, true)) : 'There is no 0.'}</dd><dt>${st.pos ? 'Shortest with the 1s (SOP)' : 'Shortest with the 0s (POS)'}</dt><dd class="t">${esc(st.out)} = ${esc(L.answerText(other, n, N, !st.pos, 0))}</dd></dl></details>`;
  }
  if (tab === 'circuit') return circuitPane(P, f, G);
  if (tab === 'algebra') return algebraPane(P, f);
  if (tab === 'code') {
    const S = [['rule', 'Rule'], ['gates', 'Gates'], ['table', 'Truth table'], ['test', 'Test']]; P.innerHTML = `<div class="tools"><div class="seg" role="group" aria-label="Language">${[['verilog', 'Verilog'], ['vhdl', 'VHDL']].map(([k, t]) => `<button type="button" data-lang="${k}" class="${lang === k ? 'on' : ''}" aria-pressed="${lang === k}">${t}</button>`).join('')}</div><div class="seg" role="group" aria-label="Style">${S.map(([k, t]) => `<button type="button" data-style="${k}" class="${style === k ? 'on' : ''}" aria-pressed="${style === k}">${t}</button>`).join('')}</div></div><pre tabindex="0"></pre><div class="acts2"><button type="button" class="btn" data-a="copycode">${ic('copy')} Copy</button>${U.framed ? '' : `<button type="button" class="btn quiet" data-a="savecode">${ic('down')} Save file</button>`}</div>`;
    $('pre', P).textContent = L.hardware(lang, style, { n, names: N, out: st.out, res: R, pos: st.pos, on: f.on, xs: f.xs, which });
  }
  if (tab === 'qm') {
    if (!G.length) { P.innerHTML = '<p>There is nothing to join here. Every cell is the same.</p>'; return; } const q = L.qm(n, R.on, f.xs), mark = st.pos ? '0' : '1';
    P.innerHTML = `<p>This method finds the same answer with lists, without a map. A computer does it this way.</p><h3>Join the rows</h3><p class="small">Two rows that differ in one digit become one row with a dash.</p>${U.qmTables(q.cols.map(c => c.map(r => ({ cells: r.cells, row: L.pattern(r, n), joined: r.used, name: r.name, count: r.count, x: r.cells.length === 1 && f.xs.includes(r.cells[0]) }))))}<h3>Choose the rows you need</h3><p class="small">A number with only one × needs that row. The Xs have no column.</p>${U.qmChart({ columns: q.columns, rows: q.rows.map(r => ({ name: r.name, row: L.pattern(r, n), gives: (st.pos ? L.bracket : L.term)(L.groupFrom(r.cells, n), n, N), covers: r.marks, essential: r.essential })) })}<p>So the answer is <b class="t">${esc(st.out)} = ${esc(L.answerText(R, n, N, st.pos, which))}</b>.</p>`;
  }
  if (tab === 'try') return checkPane(P, f, G);
}
/* ---------- The live circuit ----------
   Cell, table row, group, part of the rule and wires always show the same case. */
function circuitPane(P, f, G) {
  const R = f.res, n = st.n, N = names();
  if (!G.length) { P.innerHTML = `<p>${esc(st.out)} is always ${st.pos ? 1 - R.constant : R.constant}. That needs no gates at all.</p>`; return; }
  if (probe >= 1 << n) probe = Math.min(5, (1 << n) - 1); let src = null; if (st.src) try { src = L.parse(st.src, N); } catch (_) { src = null; }
  const full = R.on.map(c => ({ free: 0, val: c, cells: [c], letters: n })), old = src || Circuit.treeOf(full, n, N, st.pos), small = Circuit.treeOf(G, n, N, st.pos), draw = src || full.length <= 20, was = Circuit.make(old, { names: N, out: st.out, dense: true, label: 'The circuit before' });
  P.innerHTML = `<div class="livehost"></div><p class="probe-row"><span class="case-now"></span><button type="button" class="btn quiet" data-play>${ic('play')} Play every row</button></p><div class="scroll mt" style="max-height:210px"></div><div class="ab"><div><h3>Before the map <b>${was.gates} gates</b></h3>${draw ? `<div class="cbox was">${was.html}</div>` : `<p class="small">This circuit is too big to draw here.</p>`}<p class="small">${src ? 'Your rule, just as you typed it.' : `One gate for every ${st.pos ? 0 : 1} on the map.`}</p></div><div>${gateLine('Before', { total: was.gates }, Math.max(was.gates, 1))}<div class="gl" hidden></div>`;
  const c = Circuit.mount($('.livehost', P), small, { names: N, out: st.out, colors: G.map((_, i) => i), all: true, env: envOf(probe), change: env => send(N.reduce((t, x) => t * 2 + env[x], 0)) }); $('.ab', P).lastElementChild.innerHTML = `${gateLine('Before', { total: was.gates }, Math.max(was.gates, c.gates, 1))}${gateLine('After', { total: c.gates }, Math.max(was.gates, c.gates, 1))}<p>${was.gates > c.gates ? `The map saves <b>${was.gates - c.gates}</b> of ${was.gates} gates.` : 'This rule was already short.'}</p>`;
  live = { c, G, was: draw ? $('.was', P) : null, wasMake: was }; P.onclick = e => { if (e.target.closest('[data-play]')) { clearInterval(tick); const S = range(1 << n).map(i => i ^ i >> 1); let k = 0; tick = setInterval(() => { if (!P.isConnected || !live || tab !== 'circuit') return clearInterval(tick); send(S[k++], true); if (k >= S.length) clearInterval(tick); }, 620); } }; send(probe, true);
}
function send(cell, auto) {
  if (!live) return; if (!auto) clearInterval(tick); probe = cell; const env = envOf(cell), v = live.c.set(env), n = st.n, N = names(), P = $('.pane', root); if (live.was) live.wasMake.light(live.was, env); mapOnly();
  const hot = live.G.map(g => L.covers(g, cell) !== st.pos); $$('.result .term', root).forEach((t, i) => t.classList.toggle('hot', hot[i])); const on = live.G.filter((_, i) => hot[i]).map(g => (st.pos ? L.bracket : L.term)(g, n, N));
  $('.case-now', P).innerHTML = `Cell <b>${cell}</b>, row <b class="t">${L.bin(cell, n)}</b>: ${st.v[cell] === 'X' ? 'this case never happens. ' : ''}${st.pos ? v ? 'every bracket is 1' : 'one bracket is 0' : on.length ? `<b class="t">${on.map(esc).join('</b> and <b class="t">')}</b> ${on.length > 1 ? 'are' : 'is'} on` : 'no part is on'}, so <b class="t">${esc(st.out)} = ${v}</b>`;
  const T = $('.mt', P); T.innerHTML = `<table class="truth"><thead><tr><th>Cell</th>${N.map(x => `<th>${esc(x)}</th>`).join('')}<th class="o">${esc(st.out)}</th></tr></thead><tbody>${range(1 << n).map(r => `<tr class="${r === cell ? 'hl' : ''}" data-pr="${r}"><td class="small">${r}</td>${[...L.bin(r, n)].map(b => `<td>${b}</td>`).join('')}<td class="o"><i class="b${st.v[r]}">${st.v[r]}</i></td></tr>`).join('')}</tbody></table>`; const h = $('.hl', T); if (h) T.scrollTop = h.offsetTop - T.clientHeight / 2;
}
/* ---------- Algebra ---------- */
function algebraPane(P, f) {
  const n = st.n, N = names(), R = L.solve(n, f.on, f.xs); if (R.constant !== null) { P.innerHTML = `<p>${esc(st.out)} is always ${R.constant}. There is nothing to shorten.</p>`; return; }
  let s = null, own = null; if (st.src) try { const t = L.parse(st.src, N); own = Algebra.parts(t, n, N); s = Algebra.solveRule(t, n, N); if (!s.ok) s = null; } catch (_) { s = null; }
  if (!s && f.on.length > 20) { P.innerHTML = `<p>With ${f.on.length} ones the algebra gets very long. This is exactly why the map was invented.</p><p class="small">Choose a map with 20 ones or fewer to see it here.</p>`; return; }
  const G = R.answers[Math.min(which, R.answers.length - 1)], game = s && own.length > 1 && own.length < 7 && !Algebra.done(own, n) && Algebra.safe(own, n);
  P.innerHTML = `<p>The same answer without a map, one law at a time.${f.xs.length && !s ? ' Every X inside a group counts as 1 here.' : ''}${st.pos ? ' It works with the 1s.' : ''}</p>${game ? '<p><button type="button" class="btn" data-game>Let me choose the laws</button></p>' : ''}<div class="alghost"></div>${s ? '' : '<p class="small">Type your own rule under "Rule" to see how that one is shortened.</p>'}`; const H = $('.alghost', P); Laws.steps(H, s || Algebra.solveList(G, n), n, N, st.out);
  P.onclick = e => { if (e.target.closest('[data-game]')) { e.target.closest('p').remove(); Laws.game(H, { n, names: N, parts: own }); } };
}
/* ---------- Checking the learner's own work ---------- */
function checkPane(P, f, G) {
  const n = st.n, N = names(); if (!G.length) { P.innerHTML = '<p>Every cell is the same, so there is nothing to group. Change the map first.</p>'; return; }
  P.innerHTML = `<h3>Your groups</h3><div class="gp"></div><h3>Your answer</h3><div class="wr"></div><p class="small">You can also leave out the groups or the answer.</p><div class="acts2"><button type="button" class="btn go" data-t="check">Check my work</button><button type="button" class="btn quiet" data-t="hint">${ic('bulb')} Hint</button><button type="button" class="btn quiet" data-t="show">Show the answer</button></div><ol class="verdict" aria-live="polite"></ol>`;
  const pad = Quiz.groupPad($('.gp', P), { n, on: f.on, xs: f.xs, names: N }), i = Quiz.ruleField($('.wr', P), n, N, { label: st.out + ' =', pos: st.pos }), V = $('.verdict', P);
  P.onclick = e => {
    const t = e.target.closest('[data-t]'); if (!t) return; const k = t.dataset.t; if (k === 'hint') { if (!pad.hint(f.res)) U.toast('Every group is there. Now write the answer.'); return; }
    if (k === 'show') { pad.set(G.map(g => g.cells)); i.value = L.answerText(f.res, n, N, st.pos, which); V.innerHTML = `<li class="yes" style="--i:0"><i>${ic('bulb')}</i><b>One shortest answer</b><p>${esc(st.out)} = <b class="t">${esc(i.value)}</b></p></li>`; return; }
    if (pad.pending) return U.toast('Press "Make a group" first.'); const gs = pad.groups.map(c => c.slice()); if (!gs.length && !i.value.trim()) return U.toast('Draw a group or write your answer first.'); let r; try { r = L.review({ n, on: f.on, xs: f.xs, names: N, pos: st.pos }, gs, i.value.replace(/^\s*\w+\s*=/, '')); } catch (x) { V.innerHTML = `<li class="no" style="--i:0"><i>!</i><b>Your answer cannot be read</b><p>${esc(x.message)}</p></li>`; return; }
    V.innerHTML = r.steps.map((s, q) => `<li class="${s.ok === null ? 'rest' : s.ok ? 'yes' : 'no'}" style="--i:${q}"><i>${s.ok === null ? '' : ic(s.ok ? 'check' : 'close')}</i><b>${s.title}</b>${s.say ? `<p>${esc(s.say)}</p>` : ''}</li>`).join('') + (r.right ? `<li class="yes" style="--i:${r.steps.length}"><i>★</i><b>Everything is right.</b></li>` : ''); const bad = r.steps.find(s => s.ok === false); if (!gs.length && r.cells.length) pad.set(r.cells.filter(c => c.length)); if (bad && bad.group !== undefined) pad.flag(bad.group); if (r.right) { Fx.burst(t, { count: 26, far: 140 }); } V.scrollIntoView({ block: 'nearest', behavior: Fx.calm() ? 'auto' : 'smooth' });
  };
}
/* The solution as a small film: one group at a time. */
function player(f) {
  const R = f.res, n = st.n, N = names(), mark = st.pos ? '0' : '1', ex = U.explain(R, n, N, st.pos, which), S = [{ g: 0, t: 'Fill the map', b: `The ${mark}s are in ${R.on.length > 1 ? 'cells' : 'cell'} ${L.list(R.on)}.${f.xs.length ? ` The Xs are in ${L.list(f.xs)}. They may help a group to grow, but they need no group of their own.` : ''} Now cover every ${mark} with groups that are as big as possible.` }];
  ex.forEach((x, i) => { S.push({ g: i + 1, only: i, t: `Group ${i + 1}: ${x.group.cells.length} cell${x.group.cells.length > 1 ? 's' : ''}`, b: `It is ${L.where(x.group, n, N)}: ${L.list(x.group.cells)}. ${x.must}`, b2: letterTable(x.group, n, N) }); });
  S.push({ g: ex.length, t: st.pos ? 'Put the brackets together' : 'Put the parts together', b: `Every ${mark} is covered, and no group can be left out.`, b2: `<p class="big">${esc(st.out)} = ${R.answers[which].map((g, i) => `<span class="term" style="--c:${D.colour(i)}">${esc((st.pos ? L.bracket : L.term)(g, n, N))}</span>`).join(st.pos ? '' : ' + ')}</p>` });
  let k = 0; const draw = d => { const s = S[k]; $('.film', d).innerHTML = `<div class="maps">${D.map({ n, on: f.on, xs: f.xs, names: N, groups: R.answers[which].slice(0, s.g).map((g, i) => ({ cells: g.cells, color: i, fresh: i === s.g - 1 && s.only !== undefined, dim: s.only !== undefined && s.only !== i })) })}</div><div class="tell"><h3>${s.t}</h3><p>${s.b}</p>${s.b2 || ''}</div>`; $('[data-do=prev]', d).disabled = !k; $('[data-do=next]', d).textContent = k === S.length - 1 ? 'Close' : 'Next'; $('.count', d).textContent = `${k + 1} of ${S.length}`; };
  U.dialog('How it is solved', '<div class="film"></div><div class="filmbar"><button type="button" class="btn" data-do="prev">Back</button><span class="count small"></span><button type="button" class="btn go" data-do="next">Next</button></div>', { wide: true, ready: d => { draw(d); $('[data-do=next]', d).focus(); }, on: (a, _, d) => { if (a === 'prev') k--; else if (k === S.length - 1) return d.close(); else k++; draw(d); } });
}
function letterTable(g, n, N) { return `<table class="lt"><thead><tr><th>Letter</th><th>In this group</th><th>Write</th></tr></thead><tbody>${L.letters(g, n, N, st.pos).map(l => `<tr class="${l.keep ? '' : 'off'}"><td class="t">${esc(l.name)}</td><td>${l.keep ? `always ${l.value}` : 'changes'}</td><td class="t">${l.keep ? esc(l.write) : 'nothing'}</td></tr>`).join('')}</tbody></table>`; }
function foldDialog() { const f = facts(); let F; U.dialog('Fold the map', `<p>The left and right edges touch${st.n === 4 ? ', and so do the top and the bottom' : ''}. Move the slider and see it.</p><div class="foldbox"></div>`, { wide: true, ready: d => { F = D.fold($('.foldbox', d), st.n, f.on); setTimeout(() => F.glide(st.n === 3 ? 100 : 200), 500); }, closed: () => F && F.stop() }); }
function rename() {
  U.dialog('Rename the letters', `<form class="names" id="names-form">${names().map((x, i) => `<label>Letter ${i + 1}<input maxlength="1" name="n${i}" value="${esc(x)}" autocapitalize="characters" autocomplete="off"></label>`).join('')}<label>Result<input maxlength="1" name="out" value="${esc(st.out)}" autocapitalize="characters" autocomplete="off"></label><p class="err" role="alert"></p><div class="acts2"><button class="btn go">Save names</button><button type="button" class="btn quiet" data-do="reset">Back to A, B, C</button></div></form>`, { ready: d => { $('form', d).onsubmit = e => { e.preventDefault(); const F = e.target, a = range(st.n).map(i => F['n' + i].value.trim().toUpperCase()), out = F.out.value.trim().toUpperCase(), all = [...a, out]; const bad = all.some(x => !/^[A-Z]$/.test(x)) ? 'Use one letter from A to Z in each box.' : new Set(all).size < all.length ? 'Each letter can be used only once.' : ''; if (bad) { $('.err', d).textContent = bad; return; } d.close(); change({ names: a, out }, true); wayPane(); }; }, on: (k, _, d) => { if (k === 'reset') { d.close(); change({ names: null, out: 'Y' }, true); wayPane(); } } });
}
/* Turns the map into a picture file, with its colours written into it. */
function picture() {
  if (view && view.picture) { const css = getComputedStyle(document.documentElement), m = view.picture(css.getPropertyValue('--bg')), c = document.createElement('canvas'), k = m.width / 700, x = c.getContext('2d'), f = facts(); c.width = m.width; c.height = m.height + 70 * k; x.fillStyle = css.getPropertyValue('--bg'); x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0); x.fillStyle = css.getPropertyValue('--ink'); x.font = `600 ${26 * k}px Lexend, sans-serif`; x.textAlign = 'center'; x.fillText(`${st.out} = ${L.answerText(f.res, st.n, names(), st.pos, which)}`, c.width / 2, m.height + 40 * k, c.width - 30 * k); return c.toBlob(z => U.save('kmap-3d.png', z)); }
  const svg = $('.mapbox svg', root), copy = svg.cloneNode(true), a = [svg, ...svg.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')], css = getComputedStyle(document.documentElement);
  a.forEach((x, i) => { const c = getComputedStyle(x); ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-size', 'font-weight', 'text-anchor', 'opacity'].forEach(p => { let v = c.getPropertyValue(p); if (/url/.test(v)) { if (p !== 'fill') return; if (x.classList.contains('halo')) { b[i].style.display = 'none'; return; } v = css.getPropertyValue('--pale'); } b[i].style.setProperty(p, v); }); b[i].style.fontFamily = 'Lexend, Arial, sans-serif'; });
  const box = svg.viewBox.baseVal, k = 3; copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', box.width * k); copy.setAttribute('height', box.height * k); const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = (box.width + 24) * k; c.height = (box.height + 60) * k; const x = c.getContext('2d'); x.fillStyle = css.getPropertyValue('--bg'); x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 12 * k, 12 * k); x.fillStyle = css.getPropertyValue('--ink'); x.font = `600 ${17 * k}px Lexend, sans-serif`; x.textAlign = 'center'; const f = facts(); x.fillText(`${st.out} = ${L.answerText(f.res, st.n, names(), st.pos, which)}`, c.width / 2, (box.height + 42) * k, c.width - 20 * k); c.toBlob(z => U.save('kmap.png', z)); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
}
window.Calc = { open, redraw: () => { if (root && root.querySelector('.mapbox')) paint(); }, stop: () => { clearInterval(tick); drop(); if (watcher) watcher.disconnect(); watcher = null; }, colours: () => { if (view && view.colours) view.colours(); }, use(q) { C.S.solve = { n: q.vars, v: vec(q.vars, q.ones, q.xs), names: null, out: 'Y', pos: q.form === 'pos', example: false }; C.save(); }, letterTable };
})();
