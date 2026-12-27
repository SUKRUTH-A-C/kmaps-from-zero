/* Every kind of question: how it looks, how it is answered and how it is marked. */
(function () {
'use strict';
const L = Logic, D = Draw, U = UI, { range } = L, { $, $$, fmt, esc, ic } = U;
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), sorted = a => a.slice().sort((x, y) => x - y);
const tidy = s => String(s).toLowerCase().replace(/[`\s]/g, '').replace(/\.(?!\d)/g, '').replace(/[’‘′]/g, "'").replace(/−/g, '-').replace(/and/g, ',').replace(/,+/g, ',');

/* Blanks that are words become a small choice, so nobody fails because of spelling. */
const WORDCHOICE = { moves: ['moves', 'stops'], different: ['same', 'different'], same: ['same', 'different'], changes: ['changes', 'stays the same'], top: ['top', 'bottom'], last: ['first', 'second', 'last'], columns: ['rows', 'columns'], third: ['first', 'second', 'third', 'last'], right: ['left', 'right'], both: ['one', 'both'], upper: ['upper', 'lower'], lower: ['upper', 'lower'], plain: ['plain', "with a ' mark"], no: ['yes', 'no'], yes: ['yes', 'no'], essential: ['essential', 'not needed'] };

/* ---------- A field for rules, with its own keys ---------- */
function ruleKeys(n, names, pos) { return `<div class="keys" aria-label="Keys">${names.slice(0, n).map(x => `<button type="button" data-k="${x}">${x}</button>`).join('')}<button type="button" data-k="'" aria-label="NOT mark">'</button><button type="button" data-k=" + " aria-label="plus">+</button>${pos ? '<button type="button" data-k="(">(</button><button type="button" data-k=")">)</button>' : ''}<button type="button" data-k="back" aria-label="Delete">${ic('back')}</button></div>`; }
function ruleField(host, n, names, o) {
  o = o || {}; host.innerHTML = `<div class="rule"><label>${o.label || 'Y ='}<input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" ${matchMedia('(pointer:coarse)').matches ? 'inputmode="none"' : ''} aria-label="Your rule"></label>${ruleKeys(n, names, o.pos)}</div>`;
  const f = $('input', host); f.oninput = () => o.change && o.change();
  $('.keys', host).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || f.disabled) return; const k = b.dataset.k, a = f.selectionStart ?? f.value.length, z = f.selectionEnd ?? a; if (k === 'back') { const from = a === z ? (f.value.slice(0, a).endsWith(' + ') ? a - 3 : Math.max(0, a - 1)) : a; f.value = f.value.slice(0, from) + f.value.slice(z); f.setSelectionRange(from, from); } else { f.value = f.value.slice(0, a) + k + f.value.slice(z); f.setSelectionRange(a + k.length, a + k.length); } f.focus({ preventScroll: true }); o.change && o.change(); };
  return f;
}
/* Is a typed rule right? With `best`, it must also be as short as that. */
function markRule(text, n, names, want, best, pos) {
  let tree; try { tree = L.parse(text, names.slice(0, n)); } catch (e) { return { retry: true, say: e.message }; }
  const t = L.tableOf(tree, n, names), bad = want.findIndex((v, c) => v !== null && v !== t[c]);
  if (bad >= 0) return { right: false, say: `Your rule gives ${t[bad]} for ${L.bin(bad, n)} (cell ${bad}), but it should be ${want[bad]}.`, mistake: 'rule' };
  if (best) { const c = L.costOf(tree, pos); if (!c) return { retry: true, say: pos ? 'Write it as brackets, such as (A + B)(C + D).' : 'Write it without brackets, as parts joined by +.' }; if (c.groups > best.groups || c.letters > best.letters) return { right: false, say: 'Your rule is correct, but a shorter one exists.', mistake: 'longer' }; }
  return { right: true };
}

/* ---------- Drawing groups on a map ---------- */
function groupPad(host, o) {      // o: n, on, xs, names, change
  let sel = [], groups = [], hint = null, bad = null, over = false, drag = null;
  host.innerHTML = '<div class="padmap"></div><div class="padbar"></div>'; const M = $('.padmap', host), B = $('.padbar', host);
  function draw(msg) {
    const list = groups.map((c, i) => ({ cells: c, color: i, dim: bad !== null && bad !== i })); if (hint) list.push({ cells: hint, dash: true, color: groups.length });
    D.paint(M, { n: o.n, on: o.on, xs: o.xs, names: o.names, groups: list, sel, tap: !over });
    B.innerHTML = over ? '' : `<button type="button" class="btn go" data-p="add" ${sel.length ? '' : 'disabled'}>${sel.length ? `Make a group of ${sel.length}` : 'Make a group'}</button>${groups.map((c, i) => `<button type="button" class="chip" data-x="${i}" style="--c:${D.colour(i)}" aria-label="Remove group ${i + 1}">${c.length} ${ic('close')}</button>`).join('')}${msg ? `<span class="small">${msg}</span>` : !groups.length && !sel.length ? '<span class="small">Tap the cells of one group first.</span>' : ''}`;
  }
  const toggle = c => { hint = null; bad = null; sel = sel.includes(c) ? sel.filter(x => x !== c) : [...sel, c]; draw(); };
  const cellOf = e => { const g = e.target.closest && e.target.closest('[data-cell]'); return g ? +g.dataset.cell : null; };
  M.addEventListener('click', e => { if (over || drag) { drag = null; return; } const c = cellOf(e); if (c !== null) toggle(c); });
  M.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { const c = cellOf(e); if (c !== null) M.dataset.from = c; } });
  M.addEventListener('pointerover', e => { if (over || e.pointerType !== 'mouse' || !(e.buttons & 1) || M.dataset.from === undefined) return; const c = cellOf(e); if (c === null || c === +M.dataset.from && !drag) return; if (!drag) { drag = true; if (!sel.includes(+M.dataset.from)) sel.push(+M.dataset.from); } if (!sel.includes(c)) { sel.push(c); draw(); } });
  addEventListener('pointerup', () => { delete M.dataset.from; if (drag) setTimeout(() => { drag = null; }, 0); });
  M.addEventListener('keydown', e => { const c = cellOf(e); if (c !== null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(c); } });
  B.addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (x) { groups.splice(+x.dataset.x, 1); bad = null; draw(); return o.change && o.change(); } if (e.target.closest('[data-p=add]')) { const g = sorted(sel); sel = []; hint = null; bad = null; if (!groups.some(q => same(q, g))) groups.push(g); draw(); o.change && o.change(); } });
  draw();
  return { get groups() { return groups; }, get pending() { return sel.length; }, set(gs) { groups = gs.map(sorted); sel = []; hint = null; bad = null; draw(); }, flag(i) { bad = i; draw(); }, hint(res) { const g = L.hint(res, o.n, groups); if (!g) return false; hint = g.cells; sel = []; draw('Try the dotted group.'); return true; }, lock() { over = true; draw(); }, clear() { groups = []; sel = []; draw(); } };
}

/* ---------- Working by lists: join rows, then choose from the chart ---------- */
function qmPad(host, o) {         // o: n, on, xs, names, pos, change
  const full = L.qm(o.n, o.on, o.xs), key = r => r.free * 64 + r.val, all = full.cols.map(c => new Map(c.map(r => [key(r), r])));
  let have = [new Set(all[0].keys())], used = new Set(), pick = null, stage = 0, chosen = new Set(), over = false, say = '';
  const colList = k => full.cols[k] ? full.cols[k].filter(r => have[k] && have[k].has(key(r))) : [];
  function todo() { for (let k = 0; k < full.cols.length - 1; k++) { const rows = colList(k); for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const a = rows[i], b = rows[j], d = a.val ^ b.val; if (a.free === b.free && L.ones(d) === 1 && !(have[k + 1] && have[k + 1].has((a.free | d) * 64 + (a.val & ~d)))) return [k, i, j, a, b]; } } return null; }
  function join(k, a, b) { const d = a.val ^ b.val; if (a.free !== b.free) { say = 'The dashes must be in the same place.'; return false; } if (L.ones(d) !== 1) { say = `These rows differ in ${L.ones(d)} places. Only one may be different.`; return false; } (have[k + 1] = have[k + 1] || new Set()).add((a.free | d) * 64 + (a.val & ~d)); used.add(k + ':' + key(a)).add(k + ':' + key(b)); say = ''; return true; }
  const chart = () => ({ columns: full.columns, rows: full.rows.map(r => ({ name: r.name, row: L.pattern(r, o.n), gives: (o.pos ? L.bracket : L.term)(L.groupFrom(r.cells, o.n), o.n, o.names), covers: r.marks, essential: r.essential })) });
  function draw() {
    const covered = new Set([...chosen].flatMap(i => full.rows[i].marks));
    host.innerHTML = stage === 0 || over ? `${over ? '' : '<p class="small">Tap two rows that differ in one digit to join them.</p>'}${U.qmTables(have.map((_, k) => colList(k).map(r => ({ cells: r.cells, row: L.pattern(r, o.n), joined: used.has(k + ':' + key(r)), count: r.count, x: k === 0 && o.xs.includes(r.cells[0]), name: over ? r.name : '' }))), { tap: !over, picked: pick })}${say ? `<p class="small say" role="status">${say}</p>` : ''}${over ? '' : `<div class="padbar"><button type="button" class="btn go" data-q="done">Nothing more joins</button><button type="button" class="btn" data-q="one">Join one for me</button></div>`}` : `<p class="small">Tap the rows you need, until every number has a tick above it.</p>${U.qmChart(chart(), { pick: chosen, covered })}<div class="padbar"><button type="button" class="btn" data-q="back">Back to the lists</button></div>`;
    if (over) host.innerHTML += U.qmChart(chart());
  }
  host.onclick = e => {
    if (over) return; const r = e.target.closest('[data-qr]'), b = e.target.closest('[data-q]'), p = e.target.closest('[data-pick]');
    if (r) { const id = r.dataset.qr; if (pick === null) { pick = id; say = ''; } else if (pick === id) pick = null; else { const [k, i] = pick.split(':').map(Number), [k2, j] = id.split(':').map(Number); if (k !== k2) { pick = id; say = ''; } else { const rows = colList(k); join(k, rows[i], rows[j]); pick = null; } } }
    if (b && b.dataset.q === 'one') { const t = todo(); if (t) { join(t[0], t[3], t[4]); say = `${t[3].cells.join(', ')} and ${t[4].cells.join(', ')} are joined.`; } else say = 'Everything that can be joined is joined.'; pick = null; }
    if (b && b.dataset.q === 'done') { const t = todo(); if (t) say = `Look again at the ${['cells', 'pairs', 'fours', 'eights'][t[0]]}. Two rows can still be joined.`; else { stage = 1; say = ''; } pick = null; }
    if (b && b.dataset.q === 'back') stage = 0;
    if (p) { const i = +p.dataset.pick; chosen.has(i) ? chosen.delete(i) : chosen.add(i); }
    const at = document.activeElement && host.contains(document.activeElement) ? document.activeElement.dataset : null, back = at && (at.pick !== undefined ? `[data-pick="${at.pick}"]` : at.q ? `[data-q="${at.q}"]` : at.qr ? `[data-qr="${at.qr}"]` : null); draw(); const f = back && $(back, host); if (f) f.focus({ preventScroll: true }); o.change && o.change();
  };
  host.onkeydown = e => { const p = e.target.closest('[data-pick]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } };
  draw();
  return { get stage() { return stage; }, hint() { if (stage === 0) { const t = todo(); if (!t) { say = 'Nothing more joins. Go to the chart.'; } else { pick = null; say = `Compare ${t[3].cells.join(', ')} with ${t[4].cells.join(', ')}.`; } } else say = ''; draw(); }, lock() { over = true; draw(); }, draw };
}

/* ---------- One question on the page ----------
   Returns ready(), mark(), lock(show the right answer), hint(). */
function mount(host, q, o) {
  o = o || {}; const n = q.vars, names = o.names || L.LETTERS, change = () => o.change && o.change(); let val = null, A = {};
  const fig = q.picture ? `<div class="qfig">${U.visual(q.picture)}</div>` : '';
  const ask = q.type === 'fillBlanks' ? '' : `<p class="ask">${fmt(q.prompt)}</p>`;
  host.innerHTML = `<div class="q">${ask}${fig}<div class="in"></div></div>`; const I = $('.in', host);

  if (q.type === 'choice') {
    I.innerHTML = `<div class="opts${q.options.every(x => x.text.length < 16) ? ' short' : ''}">${q.options.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false">${fmt(x.text)}</button>`).join('')}</div>`;
    I.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || A.over) return; val = +b.dataset.i; $$('[data-i]', I).forEach(x => x.setAttribute('aria-pressed', x === b)); change(); };
    A.ready = () => val !== null; A.mark = () => ({ right: !!q.options[val].correct, say: q.options[val].whyWrong || '' });
    A.lock = () => $$('[data-i]', I).forEach((b, i) => { b.disabled = true; b.classList.add(q.options[i].correct ? 'yes' : i === val ? 'no' : 'rest'); });
  } else if (q.type === 'number' || q.type === 'shortText') {
    I.innerHTML = `<label class="line"><span class="vh">Your answer</span><input type="text" ${q.type === 'number' ? `inputmode="${Number.isInteger(q.answer) && q.answer >= 0 ? 'numeric' : 'text'}"` : ''} autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Your answer"></label>`; const f = $('input', I); f.oninput = change;
    A.ready = () => !!f.value.trim(); A.focus = () => f.focus({ preventScroll: true });
    A.mark = () => { if (q.type === 'number') { const x = tidy(f.value.replace(/,(?=\d{3}(\D|$))/g, '').replace(/,/g, '.')).replace(/[^\d.-]/g, ''), v = Number(x); if (!/\d/.test(x)) return { retry: true, say: 'Write a number.' }; return { right: v === q.answer }; } const strip = s => tidy(s).replace(/^(y=|σm|πm|m|[σπ])+/g, '').replace(/[(),]/g, ' ').replace(/\s+/g, ' ').trim(), t = strip(f.value); return { right: q.accept.some(a => strip(a) === t || strip(a).replace(/ /g, '') === t.replace(/ /g, '') && !/\d \d/.test(strip(a).replace(/\b[01]+\b/g, ''))) }; };
    A.lock = () => { f.disabled = true; };
  } else if (q.type === 'expression') {
    const f = ruleField(I, n, names, { change, label: q.map ? 'Y =' : '', pos: /\)/.test(q.answer) }); A.ready = () => !!f.value.trim(); A.focus = () => { if (!matchMedia('(pointer:coarse)').matches) f.focus({ preventScroll: true }); };
    const tree = L.parse(q.answer, names), want = L.tableOf(tree, n, names), count = s => (s.match(/[A-F]/gi) || []).length;
    A.mark = () => { const r = markRule(f.value, n, names, want); if (r.right && count(f.value) > count(q.answer)) return { right: false, say: 'That is correct, but it can be shorter.', mistake: 'longer' }; if (r.right && /canonical|in full/.test(q.prompt) && count(f.value) < count(q.answer)) return { right: false, say: 'Every part needs all the letters here.' }; return r; };
    A.lock = () => { f.disabled = true; $('.keys', I).remove(); };
  } else if (q.type === 'fillTable') {
    const k = Object.keys(q.table.outputs)[0], given = q.table.outputs[k]; val = given.map(v => v === '' ? null : v);
    const draw = () => { I.innerHTML = `<div class="scroll">${U.truth(q.table, { cell: (r, _, v) => v !== '' ? `<i class="b${v}">${v}</i>` : `<button type="button" class="bit b${val[r] === null ? 'q' : val[r]}" data-r="${r}" ${A.over ? 'disabled' : ''} aria-label="Row ${r}: ${val[r] === null ? 'empty' : val[r]}">${val[r] === null ? '?' : val[r]}</button>` })}</div>`; }; draw();
    I.onclick = e => { const b = e.target.closest('[data-r]'); if (!b || A.over) return; const r = +b.dataset.r; val[r] = val[r] === '1' ? '0' : '1'; draw(); $(`[data-r="${r}"]`, I).focus({ preventScroll: true }); change(); };
    A.ready = () => val.every(v => v !== null); A.mark = () => { const bad = val.findIndex((v, i) => v !== q.answer[i]); return { right: bad < 0, say: bad < 0 ? '' : `Look at row ${bad} again.` }; }; A.lock = () => { A.over = true; draw(); };
  } else if (q.type === 'fillMap' || q.type === 'cellList') {
    const one = q.type === 'fillMap'; val = [];
    const draw = hl => { I.innerHTML = `<div class="padmap">${one ? D.map({ n, on: val, zeros: true, tap: !A.over, hl }) : D.map({ n, values: false, sel: val, tap: !A.over, hl })}</div>`; }; draw();
    const tap = c => { val = val.includes(c) ? val.filter(x => x !== c) : [...val, c]; draw(); const g = $(`[data-cell="${c}"]`, I); g && g.focus({ preventScroll: true }); change(); };
    I.onclick = e => { const g = e.target.closest('[data-cell]'); if (g && !A.over) tap(+g.dataset.cell); }; I.onkeydown = e => { const g = e.target.closest('[data-cell]'); if (g && !A.over && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(+g.dataset.cell); } };
    A.ready = () => val.length > 0; A.mark = () => { const a = sorted(val), w = sorted(q.answer), miss = w.filter(c => !a.includes(c)), more = a.filter(c => !w.includes(c)); return { right: same(a, w), say: more.length ? `Cell ${more[0]} does not belong.` : miss.length ? `Cell ${miss[0]} is missing.` : '' }; };
    A.lock = right => { A.over = true; if (!right) val = q.answer.slice(); draw(); };
  } else if (q.type === 'kmap') {
    const pos = q.form === 'pos', zeros = range(1 << n).filter(c => !q.ones.includes(c) && !q.xs.includes(c)), on = pos ? zeros : q.ones, res = L.solve(n, on, q.xs), want = range(1 << n).map(c => q.xs.includes(c) ? null : +q.ones.includes(c));
    I.innerHTML = `<div class="solve${n > 4 ? ' tall' : ''}"><div class="gp"></div><div class="wr"></div></div>`; const pad = groupPad($('.gp', I), { n, on: q.ones, xs: q.xs, change: () => { if (o.auto) f.value = read(); change(); } });
    const read = () => { const g = pad.groups.map(c => L.groupFrom(c, n)); return g.length && g.every(Boolean) ? pos ? L.answerText({ constant: null, answers: [g] }, n, names, true) : g.map(x => L.term(x, n, names)).join(' + ') : ''; };
    const f = ruleField($('.wr', I), n, names, { change, pos }); if (o.auto) f.placeholder = 'Filled in from your groups';
    A.ready = () => !!f.value.trim(); A.res = res; A.pad = pad;
    A.mark = () => { if (pad.pending && !pad.groups.length) return { retry: true, say: 'Press "Make a group" to add the cells you tapped.' }; const c = L.check(n, on, q.xs, pad.groups, res), r = markRule(f.value, n, names, want, res.constant === null ? res.cost : null, pos); if (r.retry) return r; if (r.right) return r; return { right: false, say: pad.groups.length && c.code !== 'ok' ? c.say : pad.groups.length ? 'Your groups are right, but the rule does not match them. ' + r.say : r.say, mistake: pad.groups.length && c.code !== 'ok' ? c.code : 'read', at: c.at }; };
    A.hint = () => pad.hint(res) || (U.toast('Every group is there. Now write the rule.'), true);
    A.lock = right => { if (!right || !pad.groups.length) pad.set(res.constant === null ? res.answers[0].map(g => g.cells) : res.constant ? [range(1 << n)] : []); pad.lock(); f.disabled = true; const k = $('.keys', I); k && k.remove(); };
    A.solution = () => solution(res, n, names, pos);
  } else if (q.type === 'qm') {
    const pos = q.form === 'pos', zeros = range(1 << n).filter(c => !q.ones.includes(c) && !q.xs.includes(c)), on = pos ? zeros : q.ones, res = L.solve(n, on, q.xs), want = range(1 << n).map(c => q.xs.includes(c) ? null : +q.ones.includes(c));
    I.innerHTML = '<div class="qp"></div><div class="wr"></div>'; const pad = qmPad($('.qp', I), { n, on, xs: q.xs, names, pos, change }), f = ruleField($('.wr', I), n, names, { change, pos });
    A.ready = () => !!f.value.trim(); A.mark = () => markRule(f.value, n, names, want, res.cost, pos); A.hint = () => { pad.hint(); return true; }; A.lock = () => { pad.lock(); f.disabled = true; const k = $('.keys', I); k && k.remove(); }; A.solution = () => solution(res, n, names, pos);
  } else if (q.type === 'fillBlanks') {
    let k = 0; const parts = q.prompt.split(/\[\[\d*\]\]/), box = i => { const a = q.answer[i], w = WORDCHOICE[a]; return w ? `<select data-b="${i}" aria-label="Blank ${i + 1}"><option value="">choose</option>${w.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : `<input data-b="${i}" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" size="${Math.max(2, a.length)}" style="width:${Math.max(2.6, a.length * .72 + 1.6)}em" aria-label="Blank ${i + 1}">`; };
    if (q.table) { const kk = Object.keys(q.table.outputs)[0]; return mount(host, Object.assign({}, q, { type: 'fillTable', answer: String(q.answer), table: q.table, k: kk }), o); }
    /* A blank may stand inside a rule, so the back ticks are closed around it. */
    let open = false; const html = parts.map((p, i) => { let s = (open ? '`' : '') + p; if ((s.match(/`/g) || []).length % 2) { s += '`'; open = true; } else open = false; return fmt(s.replace(/``/g, '')) + (i < parts.length - 1 ? box(k++) : ''); }).join('');
    I.innerHTML = `<p class="ask blanks">${html}</p>`; const F = $$('[data-b]', I); F.forEach(f => { f.oninput = f.onchange = change; });
    const isRule = a => /[A-F]/.test(a) && !/^[A-F]$/.test(a) && !/^[0-9A-F]+$/.test(a), eq = (a, b) => { if (tidy(a) === tidy(b)) return true; if (!isRule(b)) return false; try { return same(L.tableOf(L.parse(a, names), 6, names), L.tableOf(L.parse(b, names), 6, names)); } catch (_) { return false; } };
    const pairs = q.answer.every(a => /^\d+$/.test(a)) && /neighbours are|, \[\[/.test(q.prompt);
    A.ready = () => F.every(f => f.value.trim()); A.focus = () => F[0].tagName === 'INPUT' && F[0].focus({ preventScroll: true });
    A.mark = () => { const v = F.map(f => f.value), ok = v.map((x, i) => eq(x, q.answer[i])); if (pairs && !ok.every(Boolean) && same(v.map(tidy).sort(), q.answer.map(tidy).sort())) return { right: true }; F.forEach((f, i) => f.classList.toggle('no', !ok[i])); return { right: ok.every(Boolean), say: ok.filter(Boolean).length ? `${ok.filter(Boolean).length} of ${ok.length} blanks are right.` : '' }; };
    A.lock = right => F.forEach((f, i) => { f.disabled = true; if (!right) { f.value = q.answer[i]; if (f.value !== q.answer[i]) f.value = q.answer[i]; } f.classList.toggle('yes', true); });
  }
  host.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && o.enter && A.ready()) { e.preventDefault(); o.enter(); } });
  A.q = q;
  A.given = () => { if (q.type === 'choice') return val === null ? '' : fmt(q.options[val].text); if (q.type === 'fillMap' || q.type === 'cellList') return val.length ? 'cells ' + L.list(sorted(val)) : ''; if (q.type === 'fillTable') return `<span class="t">${val.map(v => v === null ? '?' : v).join(' ')}</span>`; if (q.type === 'fillBlanks') return $$('[data-b]', I).map(f => `<b class="t">${esc(f.value || '?')}</b>`).join(', '); const f = $('.rule input,.line input', I); return f && f.value.trim() ? `<b class="t">${esc(f.value.trim())}</b>` : ''; };
  /* Marks by step, for the exam: 1s covered by proper groups (2), as few and as big as possible (1), the rule (1). */
  if (q.type === 'kmap') { const mark = A.mark; A.mark = () => { const r = mark(); if (!r.retry) { const gs = A.pad.groups, c = gs.length ? L.check(n, q.form === 'pos' ? A.res.on : q.ones, q.xs, gs, A.res).code : ''; r.points = r.right ? 4 : ['small', 'extra', 'longer', 'ok'].includes(c) ? c === 'ok' ? 3 : 2 : 0; } return r; }; }
  return A;
}
/* The right answer in words, for the feedback under a question. */
function answerLine(q) {
  if (q.type === 'choice') return fmt(q.options.find(x => x.correct).text);
  if (q.type === 'kmap' || q.type === 'qm') return `<b class="t">Y = ${esc(q.answer)}</b>`;
  if (q.type === 'fillTable') return `<span class="t">${String(q.answer).split('').join(' ')}</span> from top to bottom`;
  if (q.type === 'fillMap') return 'cells ' + L.list(q.answer); if (q.type === 'cellList') return 'cells ' + L.list(q.answer);
  if (q.type === 'fillBlanks') return Array.isArray(q.answer) ? q.answer.map(a => `<b class="t">${esc(a)}</b>`).join(', ') : `<span class="t">${esc(q.answer)}</span>`;
  if (q.type === 'expression') return `<b class="t">${esc(q.answer)}</b>`;
  return fmt(String(q.answer));
}
function solution(res, n, names, pos) { return `<ol class="sol">${U.explain(res, n, names, pos).map(x => typeof x === 'string' ? `<li>${x}</li>` : `<li>${x.html} ${x.why}</li>`).join('')}</ol>${res.answers.length > 1 ? `<p class="small">Just as short: ${res.answers.slice(1, 3).map((_, i) => `<span class="t">Y = ${esc(L.answerText(res, n, names, pos, i + 1))}</span>`).join(' or ')}</p>` : ''}`; }

window.Quiz = { mount, groupPad, qmPad, ruleField, markRule, answerLine, solution };
})();
