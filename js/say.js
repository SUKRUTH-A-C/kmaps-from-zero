/* Reading aloud. The first half turns what is on the page into words that can be spoken:
   A'B + C becomes "not A and B, or C". The second half speaks them, one sentence at a time.
   The voice comes from the device, so nothing is sent anywhere. */
(function (root) {
'use strict';
const L = typeof require === 'function' && typeof module !== 'undefined' ? require('./logic.js') : root.Logic;

/* ---------- Rules and binary numbers ---------- */
const digits = s => s.split('').map(c => c === '-' ? 'dash' : c).join(' '), quotes = s => String(s).replace(/[’‘′`]/g, "'").replace(/−/g, '-').replace(/\s+/g, ' ').trim();
const small = e => e.op === 'v' || e.op === 'c' || (e.op === 'not' && small(e.a[0]));
function tree(e) {
  if (e.op === 'v' || e.op === 'c') return String(e.v);
  if (e.op === 'not') return small(e.a[0]) ? `not ${tree(e.a[0])}` : `not, open bracket, ${tree(e.a[0])}, close bracket`;
  if (e.op === 'and') return e.a.map(x => x.op === 'or' || x.op === 'xor' ? `open bracket, ${tree(x)}, close bracket` : tree(x)).join(' and ').replace(/bracket and open/g, 'bracket, and, open');
  return e.a.map(tree).join(e.op === 'xor' ? ' ex-or ' : e.a.every(small) ? ' or ' : ', or ');
}
/* Names with numbers, such as Q1Q0 or S1 S0, are not letters of a map. They are read piece by piece. */
function pieces(s) {
  let out = '', last = '';
  (s.match(/[A-Za-z]\d*'?|\d+|\s+|[^\sA-Za-z\d]/g) || []).forEach(t => {
    const name = /^[A-Za-z]\d*'?$/.test(t); if (name && (last === 'name' || last === ')')) out += ' and ';
    out += name ? `${/'$/.test(t) ? 'not ' : ''}${t[0]} ${t.slice(1).replace("'", '')} ` : { '+': ', or ', '⊕': ' ex-or ', '&': ' and ', '|': ' or ', '~': ' not ', '(': ' open bracket, ', ')': ', close bracket ', '·': ' and ', "'": ' not ', '-': ' dash ', '=': ' equals ' }[t] || t + (/^\d+$/.test(t) ? ' ' : ''); last = name ? 'name' : /^\s+$/.test(t) ? ' ' : t;
  }); return out;
}
/* What stands in the special letters: a rule, a binary number, a list of cells or a piece of code. */
function rule(s) {
  s = quotes(s); if (!s) return '';
  if (/^[01-]{2,}$/.test(s) || /^[01]$/.test(s)) return digits(s); if (/^[01][01 ]+$/.test(s)) return s.split(' ').map(digits).join(', '); if (/^[01]*\.[01]+$/.test(s)) return s.split('.').map(digits).join(' point ');
  s = s.replace(/^([A-Z])\+(?= =|$)/, '$1 next'); if (/ = /.test(s)) return s.split(' = ').map(x => / next$/.test(x) ? x : rule(x)).join(' equals ');
  if (/[ΣΠ]/.test(s)) return s.replace(/Σm?\(/g, 'sigma m of ').replace(/ΠM?\(/g, 'pi M of ').replace(/\+ ?d\(/g, ', and d of ').replace(/\)/g, '').replace(/Σm?/g, 'sigma m').replace(/ΠM?/g, 'pi M');
  if (/^[A-Z01'()+⊕· ]+$/.test(s) && !/[A-Z]\d|\d[A-Z]|\d\d/.test(s) && (/['+⊕·(]/.test(s) || /^[A-F]+$/.test(s) || s.length < 3)) { try { return tree(L.parse(s)); } catch (_) { /* read it piece by piece */ } }
  if (/^[A-Z]{3,}$/.test(s) && !/^[A-F]+$/.test(s)) return plain(s);
  if (/[a-z]{2,}/.test(s)) return plain(s.replace(/[;{}]/g, ' ').replace(/&/g, ' and ').replace(/\|/g, ' or ').replace(/~/g, ' not ')).replace(/ +/g, ' ').replace(/ ([,;])/g, '$1').trim();
  return pieces(s).replace(/ +/g, ' ').replace(/ ,/g, ',').trim();
}

/* ---------- Everyday text ---------- */
/* A rule can also stand in a sentence without special letters. There + means OR, if a mark or a = shows that it is logic. */
const inside = s => (/[A-F]'|[A-F] = [A-F]/.test(s) ? s.replace(/([A-F]'?\)?) \+ (?=\(?[A-F])/g, '$1 or ') : s).replace(/(^|[^\w'])((?:[A-Z]\d?'?){1,6})(?![\w'])/g, (m, p, t) => /'/.test(t) || (/^[A-F]{2,}$/.test(t) && t !== 'BCD') || /^(?:[A-Z]\d){2,}$/.test(t) ? p + pieces(t).replace(/ +/g, ' ').trim() : m);
function plain(s) {
  return inside(String(s).replace(/[’‘′]/g, "'").replace(/\(([A-F])([A-F])\)'/g, 'not, open bracket, $1 and $2, close bracket').replace(/\(([A-F]) \+ ([A-F])\)'/g, 'not, open bracket, $1 or $2, close bracket')).replace(/\bK-maps?\b/gi, m => m.replace('-', ' ')).replace(/\b1's complement/g, "ones complement").replace(/\b2's complement/g, "twos complement").replace(/\b1s\b/g, 'ones').replace(/\b0s\b/g, 'zeros').replace(/\bXs\b/g, "exes")
    .replace(/\b(SOP|POS|QM|BCD|HDL|VHDL|SR|JK|LSI|MSI|SSI|VLSI)\b/g, m => m.split('').join(' ')).replace(/\bXNOR\b/g, 'ex-nor').replace(/\bXOR\b/g, 'ex-or').replace(/\bNAND\b/g, 'nand').replace(/\bNOR\b/g, 'nor').replace(/\b(\d+)-(\d+)\b/g, '$1 to $2')
    .replace(/(^|\s)'(?=\s)/g, ' ').replace(/(^|\s)&(?=\s)/g, '$1ampersand').replace(/(^|\s)\|(?=\s)/g, '$1the bar').replace(/(^|\s)~(?=\s)/g, '$1the tilde').replace(/Σ/g, 'sigma').replace(/Π/g, 'pi').replace(/⊕/g, ' ex-or ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/ [−-] (?=\d)/g, ' minus ').replace(/−/g, 'minus ').replace(/ \+ /g, ' plus ').replace(/ = /g, ' equals ').replace(/[★•]/g, ' ')
    .replace(/(^|[^\w'])A(?= (?:is|equals|and|or|changes|stays|drops|chooses|means|has|gives|was|would|may|must|should|gets|in the) )/g, '$1the letter A').replace(/the the letter/g, 'the letter');
}
const tidy = s => s.replace(/\s+/g, ' ').replace(/ ([.,!?:;])/g, '$1').replace(/([,:;])(?:[,;]\s*)+/g, '$1 ').replace(/,\s*([.!?])/g, '$1').replace(/([.!?])(?:\s*\.)+/g, '$1').trim();

/* ---------- From the page to a list of things to say ----------
   Each thing keeps its place on the page, so that it can light up while it is read. */
const NO = '[hidden],[aria-hidden=true],script,style,.bit,.keys,.padbar,.rule,.line,.acts,.acts2,.macts,.hacts,.tools,.tabs,.sub,.up,.cmap,.journey,.mcards,.connect,.says,.legend,.steps4,.namef,.find,.filmbar,.mid,.tilebig,.tick,.stiles,.livehost,.err', YES = '.term,.wd', BLOCK = 'p,ul,ol,li,dl,dt,dd,table,svg[role],figure,figcaption,div,section,h1,h2,h3,h4,pre,details,summary,label,footer,.opts,.yn';
const skip = e => e.matches(NO) || ((e.matches('button,a.btn')) && !e.matches(YES)), label = e => e.getAttribute('aria-label') || '';
function inline(el) {
  let out = ''; el.childNodes.forEach(c => {
    if (c.nodeType === 3) { out += plain(c.data); return; } if (c.nodeType !== 1 || skip(c)) return;
    if (c.matches('input,select')) out += ` ${c.value ? rule(c.value) : 'blank'} `; else if (c.matches('.t')) out += ` ${rule(c.textContent)} `; else if (c.matches('br')) out += '. '; else if (c.matches('svg')) out += label(c) ? ` ${plain(label(c))} ` : ''; else out += inline(c) + (c.matches('.is,small,.case span') ? '. ' : '');
  }); return out;
}
const word = b => { let s = ''; b.childNodes.forEach(c => { s += c.nodeType === 3 ? plain(c.data) : c.matches('i,svg') ? '' : c.matches('.t') ? ' ' + rule(c.textContent) : ' ' + word(c); }); return tidy(s); };
function table(t, out) {
  const H = [...t.querySelectorAll('thead th')], rows = [...t.querySelectorAll('tbody tr')], cell = d => tidy(inline(d)) || (d.querySelector('button') ? (/\d/.test(d.textContent) ? d.textContent.trim() : 'empty') : '');
  if (t.matches('.truth')) {
    const inputs = H.filter(h => !h.matches('.o')).length, heads = H.map(h => h.textContent.split(': ').map(rule).join(': ')), outs = heads.slice(inputs); if (!outs.length) return out.push({ el: t, say: `A table with every row for ${L.list(heads)}.` });
    out.push({ el: t.querySelector('thead') || t, say: `Table. The inputs are ${L.list(heads.slice(0, inputs))}. ${outs.length > 1 ? 'The outputs are' : 'The output is'} ${L.list(outs)}.` }); let open = 0; rows.forEach(r => { const c = [...r.children], v = c.slice(inputs).map(d => cell(d) || 'empty'); if (v.every(x => x === 'empty')) { open++; return; } out.push({ el: r, say: `${c.slice(0, inputs).map(d => d.textContent.trim()).join(' ')} gives ${v.join(', ')}.` }); }); if (open) out.push({ el: t, say: open === rows.length ? 'All rows are still empty.' : `${open} ${open > 1 ? 'rows are' : 'row is'} still empty.` }); return;
  }
  if (t.matches('.chart')) return rows.forEach(r => { const c = [...r.children]; out.push({ el: r, say: `Row ${c.filter(d => !d.matches('.x')).map(d => d.querySelector('.t') ? rule(d.textContent) : tidy(plain(d.textContent))).join(', ')}. It covers ${L.list(c.map((d, i) => d.matches('.x') && d.textContent.trim() ? H[i].textContent.trim() : '').filter(Boolean))}.` }); });
  const head = H.map(cell).filter(Boolean); if (head.length) out.push({ el: t.querySelector('thead') || t, say: `Table. ${head.join(', ')}.` }); rows.forEach(r => { const s = [...r.children].map(c => cell(c).replace(/\.$/, '')).filter(Boolean).join(', '); if (s) out.push({ el: r, say: s + '.' }); });
}
function walk(el, out) {
  if (skip(el)) return; const add = (e, s) => { s = tidy(s); if (/[\p{L}\d]/u.test(s)) out.push({ el: e, say: /[.!?:]$/.test(s) ? s : s + '.' }); };
  if (el.matches('.opts,.yn,.laws')) return [...el.querySelectorAll('button')].forEach((b, i) => add(b, `Choice ${i + 1}: ${el.matches('.laws') ? plain(b.querySelector('b').textContent) : word(b)}`));
  if (el.matches('svg')) return label(el) ? add(el, el.matches('.pic') ? `Picture: ${plain(label(el))}` : plain(label(el))) : undefined;
  if (el.matches('table')) return table(el, out); if (el.matches('pre')) return add(el, 'Here is a piece of code. You can read it on the screen.'); if (el.matches('.qr')) return add(el, `${el.querySelector('span').textContent}: ${rule(el.querySelector('.t').textContent)}`);
  if (el.matches('details') && !el.open) return; if (![...el.children].some(k => !skip(k) && (k.matches(BLOCK) || k.matches('.qr') || k.querySelector(BLOCK)))) return add(el, inline(el));
  let buf = ''; const flush = () => { if (buf.trim()) add(el.matches('.card,main,section') ? null : el, buf); buf = ''; };
  el.childNodes.forEach(c => { if (c.nodeType === 3) buf += plain(c.data); else if (c.nodeType === 1 && !skip(c)) { if (c.matches(BLOCK) || c.matches('.qr') || c.querySelector(BLOCK)) { flush(); walk(c, out); } else if (c.matches('.t')) buf += ` ${rule(c.textContent)} `; else buf += inline(c) + (c.matches('small') ? '. ' : ''); } }); flush();
}
const read = (...els) => { const out = []; els.filter(Boolean).forEach(e => walk(e, out)); return out; };

/* ---------- Speaking ----------
   Short pieces, one after the other: some browsers stop in the middle of a long text. */
function cut(s) { const out = []; (s.match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g) || []).map(x => x.trim()).filter(Boolean).forEach(x => { while (x.length > 210) { let k = x.lastIndexOf(', ', 200); if (k < 60) k = x.lastIndexOf(' ', 200); if (k < 1) break; out.push(x.slice(0, k + 1).trim()); x = x.slice(k + 1).trim(); } if (x) out.push(x); }); return out; }
const synth = root.speechSynthesis, can = !!(synth && root.SpeechSynthesisUtterance), listeners = []; let run = 0, list = [], active = false, lit = null, keep = null, dog = 0;
const tell = text => listeners.forEach(f => f(active, text || ''));
function voice() {
  const V = synth.getVoices().filter(v => /^en\b/i.test(v.lang)), mine = (root.navigator.language || '').toLowerCase(), nice = v => /natural|neural|enhanced|premium|google|samantha|daniel|karen|rishi|veena/i.test(v.name) ? 2 : 0;
  return V.map(v => [v, (v.lang.replace('_', '-').toLowerCase() === mine ? 4 : 0) + nice(v) + (v.default ? 1 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || null;
}
function light(el) {
  if (lit) lit.classList.remove('speaking'); lit = el || null; if (!el || !el.isConnected) return; el.classList.add('speaking'); const r = el.getBoundingClientRect();
  if ((r.top < 70 || r.bottom > root.innerHeight - 130) && r.height && el.scrollIntoView) el.scrollIntoView({ block: r.height > root.innerHeight * .6 ? 'start' : 'center', behavior: root.matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('calm') ? 'auto' : 'smooth' });
}
function stop() { run++; clearTimeout(dog); list = []; keep = null; light(null); if (can && (synth.speaking || synth.pending)) synth.cancel(); if (active) { active = false; tell(); } }
/* o: {rate, fail(kind)}. fail is called when the browser cannot or may not speak. */
function speak(parts, o) {
  o = o || {}; const late = can && (synth.speaking || synth.pending); stop(); const id = run; if (!can) { if (o.fail) o.fail('none'); return false; }
  list = parts.flatMap(p => cut(p.say).map(s => ({ el: p.el, s }))); if (!list.length) return false; active = true; let heard = false; const v = voice(), rate = o.rate || 1;
  const bad = kind => { if (id !== run) return; stop(); if (o.fail) o.fail(kind); };
  const next = () => {
    if (id !== run) return; const p = list.shift(); if (!p) { stop(); return; } const u = new root.SpeechSynthesisUtterance(p.s); let over = false; keep = u; u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; u.rate = rate; light(p.el); tell(p.s);
    const on = () => { if (over || id !== run) return; over = true; clearTimeout(dog); next(); }; u.onstart = () => { heard = true; }; u.onend = () => { heard = true; on(); };
    u.onerror = e => { if (over || id !== run || e.error === 'interrupted' || e.error === 'canceled') return; if (e.error === 'not-allowed') return bad('blocked'); if (!heard) return bad('none'); on(); };
    clearTimeout(dog); dog = setTimeout(() => heard ? on() : bad('none'), (heard ? 5000 : 6000) + p.s.length * 170 / rate); synth.speak(u);
  };
  if (late) setTimeout(next, 80); else next(); return true;
}
/* Puts something at the end of what is being read. */
function also(parts, o) { if (!active) return speak(parts, o); list.push(...parts.flatMap(p => cut(p.say).map(s => ({ el: p.el, s })))); return true; }
if (can) { synth.getVoices(); root.addEventListener('pagehide', stop); }

const api = { rule, plain, tidy, cut, read, speak, also, stop, can, on: f => listeners.push(f), get active() { return active; } };
if (typeof module !== 'undefined') module.exports = api; else root.Say = api;
})(typeof window !== 'undefined' ? window : globalThis);
