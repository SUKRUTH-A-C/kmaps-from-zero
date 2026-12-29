/* Shared pieces of the pages: text, course blocks, dialogs, small helpers. */
(function () {
'use strict';
const L = Logic, D = Draw, { range } = L, { esc } = D;
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];

/* `AB'` is a rule or a binary number, **word** is bold. A colour name at the start becomes a dot in the colour of that group. */
const HUE = { Blue: 0, Orange: 1, Green: 2, Purple: 3, Pink: 4 };
function fmt(s) {
  return esc(s).replace(/^\*\*(Blue|Orange|Green|Purple|Pink):\*\* (.)/, (_, c, a) => `<i class="dot" style="background:${D.colour(HUE[c])}"></i>${a.toUpperCase()}`).replace(/&quot;/g, '"').replace(/\d-(?:variable|bit|digit)\b/g, '<span class="nw">$&</span>').replace(/`([^`]+)`/g, (_, a) => `<span class="t${a.length > 30 ? ' long' : ''}">${a}</span>`).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}
const icon = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12M18 6L6 18', lock: 'M7 11V8a5 5 0 0110 0v3M5.5 11h13v9h-13z', play: 'M8 5.5v13l10.5-6.5z', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 7m-2 0a2 2 0 104 0 2 2 0 10-4 0M9 17m-2 0a2 2 0 104 0 2 2 0 10-4 0', book: 'M4 5.5c3-1.4 6-1.4 8 .3 2-1.7 5-1.7 8-.3V19c-3-1.4-6-1.4-8 .3-2-1.7-5-1.7-8-.3zM12 5.8v13.5', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', copy: 'M9 9h10v11H9zM6 15H5V4h10v2', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z', down: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14', search: 'M11 4.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM16 16l4.5 4.5', sound: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.200 4.200 0 010 6M18 6.300a8 8 0 010 11.400', stop: 'M6.500 6.500h11v11h-11z'
};
const ic = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[name]}"/></svg>`;

/* ---------- Dialog and short messages ---------- */
let timer;
function toast(say) { const t = $('#toast'); t.textContent = say; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2800); }
function dialog(title, body, o) {
  o = o || {}; const d = $('#dialog'); d.innerHTML = `<div class="dhead"><h2 id="dialog-title">${title}</h2><button type="button" class="icon" data-close aria-label="Close">${ic('close')}</button></div><div class="dbody">${body}</div>`; d.className = o.wide ? 'wide' : '';
  d.onclick = e => { if (e.target === d || e.target.closest('[data-close]')) return d.close(); const b = e.target.closest('[data-do]'); if (b && o.on) o.on(b.dataset.do, b, d); };
  d.onclose = () => { if (o.closed) o.closed(); }; if (!d.open) d.showModal(); if (o.ready) o.ready(d); return d;
}
async function copy(text, what) {
  let ok = true; try { await navigator.clipboard.writeText(text); } catch (_) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; ($('#dialog').open ? $('#dialog') : document.body).append(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } t.remove(); }
  toast(ok ? `${what} copied` : 'Copying is blocked here. Select the text and copy it yourself.');
}
const framed = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
function save(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/* ---------- Words that can be tapped ---------- */
const WORDS = CONTENT.words.filter(w => w.w.length > 2);
const wordRe = new RegExp('(^|[^\\w-])(' + WORDS.map(w => w.w.replace(/ \((SOP|POS)\)/, '')).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(s?)(?![\\w-])', 'i');
const findWord = t => { t = t.toLowerCase(); return WORDS.find(w => w.w.replace(/ \((SOP|POS)\)/, '').toLowerCase() === t); };
const isLater = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]); };
/* Marks each special word once per card, but only words from earlier lessons. */
function markWords(el, lesson) {
  const seen = new Set();
  $$('p,li', el).forEach(p => { if (p.closest('.word,.q,.play')) return; [...p.childNodes].forEach(node => {
    if (node.nodeType !== 3) return; const m = wordRe.exec(node.data); if (!m) return; const w = findWord(m[2]); if (!w || seen.has(w.w) || !w.l || !isLater(lesson, w.l)) return; if (/^(and|or|not|set|reset)$/i.test(m[2])) return; seen.add(w.w);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wd'; b.dataset.word = w.w; b.textContent = m[2] + m[3]; const rest = node.splitText(m.index + m[1].length); rest.data = rest.data.slice(m[2].length + m[3].length); p.insertBefore(b, rest);
  }); });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-word]'); if (!b) return; const w = WORDS.find(x => x.w === b.dataset.word); if (w) dialog(esc(w.w[0].toUpperCase() + w.w.slice(1)), `<p>${fmt(w.m)}</p>`); });

/* ---------- Course blocks ---------- */
const rowsOf = n => range(1 << n);
function mapOf(m, o) {
  return D.map(Object.assign({ n: m.vars, on: m.ones, xs: m.xs, zeros: m.zeros === 0 ? false : undefined, numbers: m.nums === 0 ? false : undefined, values: m.vals === 0 ? false : undefined, title: m.title, hl: m.hl, groups: (m.groups || []).map((c, i) => ({ cells: c, color: m.colors ? m.colors[i] : i })) }, o));
}
function visual(b) {
  if (b.maps) return `<div class="maps n${b.maps.length}${b.maps.length > 6 ? ' many' : ''}">${b.maps.map(m => mapOf(m)).join('')}</div>`;
  return b.map ? `<div class="maps">${mapOf(b.map)}</div>` : D.picture(b.pic, b.alt);
}
function truth(b, o) {
  o = o || {}; const n = b.inputs.length, outs = Object.keys(b.outputs);
  return `<table class="truth"><thead><tr>${b.inputs.map(x => `<th>${esc(x)}</th>`).join('')}${outs.map(k => `<th class="o">${fmt(k)}</th>`).join('')}</tr></thead><tbody>${rowsOf(n).map(r => `<tr class="${(b.highlight || []).includes(r) ? 'hl' : ''}">${L.bin(r, n).split('').map(v => `<td>${v}</td>`).join('')}${outs.map(k => { const v = b.outputs[k][r]; return `<td class="o">${o.cell ? o.cell(r, k, v) : v === '' ? '' : `<i class="b${v}">${v}</i>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}
const table = b => `<div class="scroll"><table><thead><tr>${b.head.map(x => `<th>${fmt(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const QCOL = ['Cells', 'Pairs', 'Fours', 'Eights', 'Sixteens', 'Thirty-twos'];
function qmTables(cols, o) {      // cols: lists of {cells, row, joined, name, count, x}
  o = o || {};
  return `<div class="scroll"><div class="qmcols">${cols.map((c, k) => { let last = null; return `<div><h4>${QCOL[k]}</h4>${c.map((r, i) => { const cut = last !== null && r.count !== last; last = r.count; const tag = r.joined ? ic('check') : r.name || ''; return `<${o.tap ? 'button type="button"' : 'div'} class="qr${cut ? ' cut' : ''}${r.joined ? ' joined' : ''}${o.picked === k + ':' + i ? ' pick' : ''}" ${o.tap ? `data-qr="${k}:${i}"` : ''}><span>${r.cells.join(', ')}${r.x ? ' <em>X</em>' : ''}</span><b class="t">${r.row}</b><i>${tag}</i></${o.tap ? 'button' : 'div'}>`; }).join('')}</div>`; }).join('')}</div></div>`;
}
const withCount = cols => cols.map(c => c.map(r => Object.assign({ count: (r.row.match(/1/g) || []).length }, r)));
function qmChart(b, o) {          // b: {columns, rows:[{name,row,gives,covers,essential}]}
  o = o || {}; const alone = c => b.rows.filter(r => r.covers.includes(c)).length === 1;
  return `<div class="scroll"><table class="chart"><thead><tr><th></th><th>Row</th>${o.hide ? '' : '<th>Gives</th>'}${b.columns.map(c => `<th class="x${o.covered && o.covered.has(c) ? ' done' : ''}">${c}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r, i) => `<tr class="${r.essential && !o.hide ? 'must' : ''}${o.pick && o.pick.has(i) ? ' pick' : ''}" ${o.pick ? `data-pick="${i}" tabindex="0" role="button" aria-pressed="${o.pick.has(i)}"` : ''}><td><b>${r.name}${r.essential && !o.hide ? ' ★' : ''}</b></td><td><span class="t">${r.row}</span></td>${o.hide ? '' : `<td><span class="t">${esc(r.gives)}</span></td>`}${b.columns.map(c => `<td class="x${!o.hide && r.covers.includes(c) && alone(c) ? ' one' : ''}">${r.covers.includes(c) ? '×' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function block(b) {
  switch (b.type) {
    case 'text': return `<p>${fmt(b.text)}</p>`;
    case 'heading': return `<h3>${fmt(b.text)}</h3>`;
    case 'list': return `<ul>${b.items.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
    case 'steps': return `<ol>${b.items.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>`;
    case 'table': return table(b);
    case 'truthTable': return `<div class="scroll">${truth(b)}</div>`;
    case 'newWord': return `<p class="word"><b>${esc(b.word)}</b><span>${fmt(b.meaning)}</span></p>`;
    case 'answer': return `<p class="answer"><span>Answer</span> <b class="t">${esc(b.text)}</b></p>`;
    case 'code': return `<pre>${esc(b.text)}</pre>`;
    case 'picture': return `<figure>${visual(b)}${b.caption ? `<figcaption>${fmt(b.caption)}</figcaption>` : ''}</figure>`;
    case 'pictureWithText': return `<div class="beside">${visual(b)}<div>${b.text.map(x => `<p>${fmt(x)}</p>`).join('')}</div></div>`;
    case 'pictureWithSteps': return `<div class="beside">${visual(b)}<ol>${b.steps.map((x, i) => `<li>${groupLine(x, i)}</li>`).join('')}</ol></div>`;
    case 'group': return `<div class="beside even">${b.items.map(block).join('')}</div>`;
    case 'qmTables': return qmTables(withCount(b.columns)) + (b.caption ? `<p class="small">${fmt(b.caption)}</p>` : '');
    case 'qmChart': return qmChart(b);
    case 'remember': return `<div class="note keep"><b>Remember</b>${b.items.map(x => `<p>${fmt(x)}</p>`).join('')}</div>`;
    case 'commonMistake': return `<div class="note care"><b>Watch out</b><p><b>${fmt(b.mistake)}</b> ${fmt(b.why)}</p><p>${fmt(b.fix)}</p></div>`;
    default: return '';
  }
}
const groupLine = (x, i) => /^\*\*(Blue|Orange|Green|Purple|Pink):/.test(x) ? fmt(x) : `<i class="dot" style="background:${D.colour(i)}"></i>${fmt(x)}`;

/* One line for each group of an answer: where it is, which letters stay, what it gives. */
function explain(res, n, names, pos, which) {
  if (res.constant !== null) { const v = pos ? 1 - res.constant : res.constant; return [`Every cell is ${v}${res.xs.length ? ' or X' : ''}, so the answer is simply ${v}.`]; }
  const G = res.answers[which || 0], word = pos ? '0' : '1';
  return G.map((g, i) => {
    const ls = L.letters(g, n, names, pos), stay = ls.filter(l => l.keep), go = ls.filter(l => !l.keep).map(l => l.name), alone = res.on.filter(c => L.covers(g, c) && res.choices[c].length === 1);
    const t = (pos ? L.bracket : L.term)(g, n, names);
    return { group: g, term: t, color: i, html: `<i class="dot" style="background:${D.colour(i)}"></i><b class="t">${esc(t)}</b> comes from ${L.where(g, n, names)}: ${g.cells.length > 1 ? 'cells' : 'cell'} ${L.list(g.cells)}.`,
      why: `${stay.map(l => `${esc(l.name)} is always ${l.value}, so write <b class="t">${esc(l.write)}</b>.`).join(' ')}${go.length ? ` ${esc(L.list(go))} ${go.length > 1 ? 'change' : 'changes'}, so ${go.length > 1 ? 'they drop' : 'it drops'} out.` : ''}`,
      must: alone.length && res.primes.length > 1 ? `This group is a must: no other group can cover the ${word} in cell ${alone[0]}.` : '' };
  });
}

window.UI = { $, $$, fmt, esc, ic, toast, dialog, copy, save, framed, block, mapOf, visual, truth, table, qmTables, withCount, qmChart, explain, groupLine, markWords, isLater };
})();
