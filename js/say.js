/* Reading aloud. The first half turns what is on the page into words that can be spoken:
   A'B + C becomes "not A and B, or C". The second half speaks them, one sentence at a time.
   The voice is recorded: every sentence of the course is a small file in voice/. New questions are put together
   from recorded pieces. Only if a piece is missing, or without internet, the voice of the device helps out. */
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
  (s.match(/[CB][io]\b'?|[A-Za-z]\d*'?|\d+|\s+|[^\sA-Za-z\d]/g) || []).forEach(t => {
    const name = /^(?:[CB][io]|[A-Za-z]\d*)'?$/.test(t); if (name && (last === 'name' || last === ')')) out += ' and ';
    out += name ? `${/'$/.test(t) ? 'not ' : ''}${t[0]} ${t.slice(1).replace("'", '')} ` : { '+': ', or ', '⊕': ' ex-or ', '&': ' and ', '|': ' or ', '~': ' not ', '¬': ' not ', '>': ' is bigger than ', '<': ' is smaller than ', '(': ' open bracket, ', ')': ', close bracket ', '·': ' and ', "'": ' not ', '-': ' dash ', '=': ' equals ' }[t] || t + (/^\d+$/.test(t) ? ' ' : ''); last = name ? 'name' : /^\s+$/.test(t) ? ' ' : t;
  }); return out;
}
/* What stands in the special letters: a rule, a binary number, a list of cells or a piece of code. */
function rule(s) {
  s = quotes(s).replace(/;$/, ''); if (!s) return '';
  if (/^[01-]{2,}$/.test(s) || /^[01]$/.test(s)) return digits(s); if (/^[01][01 ]+$/.test(s)) return s.split(' ').map(digits).join(', '); if (/^[01]*\.[01]+$/.test(s)) return s.split('.').map(digits).join(' point ');
  if (/^[01]{2,}(?: [+-] [01]{2,})+$/.test(s)) return s.split(' ').map(x => x === '+' ? 'plus' : x === '-' ? 'minus' : digits(x)).join(' '); if (/^[A-F]{2} = [01]{2}$/.test(s)) return `${s[0]} ${s[1]} equals ${digits(s.slice(5))}`;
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
  s = String(s).replace(/[’‘′]/g, "'").replace(/Σm?\(([\d, ]+)\)/g, 'sigma m of $1').replace(/ΠM?\(([\d, ]+)\)/g, 'pi M of $1').replace(/Σm(?=\W|$)/g, 'sigma m').replace(/ΠM(?=\W|$)/g, 'pi M').replace(/\b1\/(2|4|8|10|100)\b/g, (_, n) => ({ 2: 'one half', 4: 'one quarter', 8: 'one eighth', 10: 'one tenth', 100: 'one hundredth' })[n]);
  /* Numbers such as 0110 are binary. If one of them starts with 0, the others in the same text are binary too. */
  const two = /(^|[^\d.,])0[01]+(?!\d|[.,]\d)/.test(s); s = s.replace(/(^|[^\d.,])([01]{2,})(?![\d]|[.,]\d)/g, (m, p, t) => two || (t.length > 3 && !/^10+$/.test(t)) ? p + digits(t) : m).replace(/\bfor ([01]{2,6}) \(cell/g, (_, t) => `for ${digits(t)} (cell`).replace(/\b([A-F])([A-F]) = ([01]) ?([01])\b/g, '$1 $2 equals $3 $4').replace(/\b(one|a|single|two|three|each|with|the) ×/gi, '$1 cross');
  return inside(s.replace(/\(([A-F])([A-F])\)'/g, 'not, open bracket, $1 and $2, close bracket').replace(/\(([A-F]) \+ ([A-F])\)'/g, 'not, open bracket, $1 or $2, close bracket')).replace(/\bK-maps?\b/gi, m => m.replace('-', ' ')).replace(/\b([CB])([io])\b(?!-)/g, '$1 $2').replace(/(\d) ?GHz\b/g, '$1 gigahertz').replace(/\bHz\b/g, 'hertz').replace(/(\d) ms\b/g, '$1 milliseconds').replace(/(\d) V\b/g, '$1 volts').replace(/\(V\)/g, '').replace(/%/g, ' percent').replace(/\b1's complement/g, "ones complement").replace(/\b2's complement/g, "twos complement").replace(/\b1s\b/g, 'ones').replace(/\b0s\b/g, 'zeros').replace(/\bXs\b/g, "exes")
    .replace(/\b(SOP|POS|QM|BCD|HDL|VHDL|SR|JK|LSI|MSI|SSI|VLSI)\b/g, m => m.split('').join(' ')).replace(/\bXNOR\b/g, 'ex-nor').replace(/\bXOR\b/g, 'ex-or').replace(/\bNAND\b/g, 'nand').replace(/\bNOR\b/g, 'nor').replace(/\b(\d+)-(\d+)\b/g, '$1 to $2')
    .replace(/(^|\s)'(?=\s)/g, ' ').replace(/(^|\s)&(?=\s)/g, '$1ampersand').replace(/(^|\s)\|(?=[\s.,]|$)/g, '$1the bar').replace(/ > /g, ' is bigger than ').replace(/ < /g, ' is smaller than ').replace(/(^|\s)~(?=\s)/g, '$1the tilde').replace(/Σ/g, 'sigma').replace(/Π/g, 'pi').replace(/⊕/g, ' ex-or ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/ [−-] (?=\d)/g, ' minus ').replace(/−/g, 'minus ').replace(/ \+ /g, ' plus ').replace(/(^|\s)\+(?=[\s.,:]|$)/g, '$1plus').replace(/ = /g, ' equals ').replace(/[★•]/g, ' ')
    .replace(/(^|[^\w'])A(?= (?:is|equals|and|or|changes|stays|drops|chooses|means|has|gives|was|would|may|must|should|gets|in the) )/g, '$1the letter A').replace(/the the letter/g, 'the letter');
}
const tidy = s => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ([.,!?:;])/g, '$1').replace(/([,:;])(?:[,;]\s*)+/g, '$1 ').replace(/,\s*([.!?])/g, '$1').replace(/([.!?])(?:\s*\.)+/g, '$1').trim();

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
  if (skip(el)) return; const add = (e, s) => { s = tidy(s); if (/[\p{L}\d]/u.test(s)) out.push({ el: e, say: /[.!?:]['")]*$/.test(s) ? s : s + '.' }); };
  if (el.matches('.opts,.yn,.laws')) return [...el.querySelectorAll('button')].forEach((b, i) => add(b, `Choice ${i + 1}: ${el.matches('.laws') ? plain(b.querySelector('b').textContent) : word(b)}`));
  if (el.matches('svg')) return label(el) ? add(el, el.matches('.pic') ? `Picture: ${plain(label(el))}` : plain(label(el))) : undefined;
  if (el.matches('table')) return table(el, out); if (el.matches('.word')) return add(el, `${inline(el.querySelector('b'))}: ${inline(el.querySelector('span'))}`); if (el.matches('.answer')) return add(el, `Answer: ${rule(el.querySelector('.t').textContent)}`); if (el.matches('pre')) return add(el, 'Here is a piece of code. You can read it on the screen.'); if (el.matches('.qr')) return add(el, `${el.querySelector('span').textContent}: ${rule(el.querySelector('.t').textContent)}`);
  if (el.matches('details') && !el.open) return; if (![...el.children].some(k => !skip(k) && (k.matches(BLOCK) || k.matches('.qr') || k.querySelector(BLOCK)))) return add(el, inline(el));
  let buf = ''; const flush = () => { if (buf.trim()) add(el.matches('.card,main,section') ? null : el, buf); buf = ''; };
  el.childNodes.forEach(c => { if (c.nodeType === 3) buf += plain(c.data); else if (c.nodeType === 1 && !skip(c)) { if (c.matches(BLOCK) || c.matches('.qr') || c.querySelector(BLOCK)) { flush(); walk(c, out); } else if (c.matches('.t')) buf += ` ${rule(c.textContent)} `; else buf += inline(c) + (c.matches('small') ? '. ' : ''); } }); flush();
}
const read = (...els) => { const out = []; els.filter(Boolean).forEach(e => walk(e, out)); return out; };

/* Short pieces, one after the other. */
function cut(s) { const out = []; (s.match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g) || []).map(x => x.trim()).filter(Boolean).forEach(x => { while (x.length > 210) { let k = x.lastIndexOf(', ', 200); if (k < 60) k = x.lastIndexOf(' ', 200); if (k < 1) break; out.push(x.slice(0, k + 1).trim()); x = x.slice(k + 1).trim(); } if (x) out.push(x); }); return out; }
/* ---------- The recorded voice ----------
   A sentence is one file if it was recorded as a whole. Otherwise it is cut into words, numbers, binary numbers and terms.
   Each piece ends like the middle of a sentence (,) or like its end (. or ?). */
const code = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return ((4294967296 * (2097151 & b) + (a >>> 0)) % 78364164096).toString(36).padStart(7, '0'); };
const count = n => n < 100 ? [String(n)] : n < 1000 ? [`${Math.floor(n / 100)} hundred`, ...(n % 100 ? count(n % 100) : [])] : n < 100000 ? [...count(Math.floor(n / 1000)).slice(0, -1), `${count(Math.floor(n / 1000)).pop()} thousand`, ...(n % 1000 ? count(n % 1000) : [])] : null;
function units(s) {
  const W = s.match(/\d+-[A-Za-z][\w-]*|\d+(?:[.,]\d+)*|[A-Za-z][\w'-]*|[^\sA-Za-z\d]/g) || [], items = []; let i = 0; const bit = w => w === '0' || w === '1' || w === 'dash', last = () => items[items.length - 1];
  while (i < W.length) {
    const w = W[i]; if (/^[.,!?:;]$/.test(w)) { if (last()) last().end = w; i++; continue; } if (/^[^\w]$/.test(w)) { i++; continue; }
    let k = i; while (bit(W[k])) k++; if (k - i > 1) { items.push({ k: 'bin', v: W.slice(i, k) }); i = k; continue; }
    if (/^\d+$/.test(w)) { items.push({ k: 'num', v: w }); i++; continue; } if (/^\d/.test(w) && !/-/.test(w)) { items.push({ k: 'dec', v: w }); i++; continue; }
    k = i; while (W[k] === 'not') k++; const long = W[k] === 'the' && W[k + 1] === 'letter' && W[k + 2] === 'A'; if (long || (/^[A-F]$/.test(W[k] || '') && !(W[k] === 'A' && k === i && (!last() || last().end) && /^[a-z]/.test(W[k + 1] || '') && !/^(and|or|equals|is|ex-or|plus|change|changes|stays|gives|comes)$/.test(W[k + 1])))) { items.push({ k: 'lit', v: [...W.slice(i, k), long ? 'A' : W[k]].join(' ') }); i = k + (long ? 3 : 1); continue; }
    if (last() && last().k === 'txt' && !last().end) last().v += ' ' + w; else items.push({ k: 'txt', v: w }); i++;
  }
  const out = [], put = (t, end) => out.push(t + (end === '.' || end === '!' ? '.' : end === '?' ? '?' : ',')); let join = '';
  items.forEach((x, n) => {
    const end = x.end || (n === items.length - 1 ? '.' : ','), nx = items[n + 1]; let v = x.v;
    if (x.k === 'txt') { const m = /^(.*?) ?\b(and|or)$/.exec(v); if (m && !x.end && nx && (nx.k === 'lit' || nx.k === 'num')) { if (m[1]) put(m[1], ','); join = m[2] + ' '; return; } return put(v, end); }
    if (x.k === 'lit' || (x.k === 'num' && +v < 100)) { put(join + v, end); join = ''; return; } if (join) { put(join.trim(), ','); join = ''; }
    if (x.k === 'num') { const c = +v < 100000 ? count(+v) : null; if (!c) return put(v, end); return c.forEach((t, j) => put(t, j < c.length - 1 ? ',' : end)); }
    if (x.k === 'dec') { const [a, b] = v.split('.'); if (!b || /,/.test(v)) return put(v, end); put(a, ','); put('point', ','); return b.split('').forEach((t, j) => put(t, j < b.length - 1 ? ',' : end)); }
    const chunks = []; for (let j = 0; j < v.length;) { const size = v.length - j > 6 ? 4 : v.length - j; chunks.push(v.slice(j, j + size)); j += size; } chunks.forEach((c, j) => put(c.join(' '), j < chunks.length - 1 ? ',' : end));
  });
  /* Letters joined by AND become one piece, such as "not A and B", and so does "A equals 1". */
  const joined = []; out.forEach(u => { const p = joined[joined.length - 1]; if (/^and (?:not )*[A-F][,.?]$/.test(u) && p && /^(?:or )?(?:not )*[A-F](?: and (?:not )*[A-F])*,$/.test(p)) joined[joined.length - 1] = p.slice(0, -1) + ' ' + u; else if (/^[01][,.?]$/.test(u) && p === 'equals,' && /^(?:not )*[A-F],$/.test(joined[joined.length - 2] || '')) { joined.pop(); joined[joined.length - 1] = joined[joined.length - 1].slice(0, -1) + ' equals ' + u; } else joined.push(u); }); return joined;
}
/* Which files are needed for a sentence? null: it cannot be said with the recorded voice. */
function files(s, has) {
  if (has(s)) return [s]; const pick = u => { const t = u.slice(0, -1), e = u.slice(-1); return has(u) ? u : [',', '.', '?'].filter(x => x !== e).map(x => t + x).find(has); }, out = [];
  for (const u of units(s)) { let f = pick(u); if (f) { out.push(f); continue; } const P = u.slice(0, -1).split(/ (?=and )/), e = u.slice(-1), bits = /^(?:[01]|dash)(?: (?:[01]|dash))+$/.test(u.slice(0, -1)); const parts = bits ? u.slice(0, -1).split(' ') : P; if (parts.length < 2) return null; for (let i = 0; i < parts.length; i++) { f = pick(parts[i] + (i < parts.length - 1 ? ',' : e)); if (!f) return null; out.push(f); } } return out.length ? out : null;
}
const DIR = 'voice/1/', local = root.location && root.location.protocol === 'file:'; let book = null, opening = null; const store = new Map();
function openBook() {
  if (!opening) opening = new Promise(ok => { const s = document.createElement('script'); s.src = 'voice/list.js'; s.onload = () => { const t = root.VOICE || ''; book = new Set(); for (let i = 0; i < t.length; i += 7) book.add(t.slice(i, i + 7)); ok(); }; s.onerror = () => { opening = null; ok(); }; document.head.append(s); }); return opening;
}
const known = s => book && book.has(code(s));
/* One piece of sound, from the net or from the copy on the device. */
function piece(s) { const c = code(s); if (!store.has(c)) { if (store.size > 260) store.delete(store.keys().next().value); store.set(c, root.fetch(DIR + c + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { store.delete(c); return null; })); } return store.get(c); }
async function sound(s) { await openBook(); const f = book && files(s, known); if (!f) return null; if (local) return f.map(x => DIR + code(x) + '.mp3'); const b = await Promise.all(f.map(piece)); return b.every(Boolean) ? [URL.createObjectURL(new Blob(b, { type: 'audio/mpeg' }))] : null; }

const synth = root.speechSynthesis, spoken = !!(synth && root.SpeechSynthesisUtterance), can = !!root.Audio || spoken, listeners = [], box = root.Audio ? new root.Audio() : null; let run = 0, list = [], active = false, lit = null, keep = null, dog = 0, free = false;
if (box) { box.preservesPitch = box.webkitPreservesPitch = box.mozPreservesPitch = true; }
/* A phone allows sound only after a tap. So something silent starts right at the tap, and the voice follows. */
function unlock() { if (free || !box) return; free = true; const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); box.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); const p = box.play(); if (p) p.catch(() => { free = false; }); }
const tell = text => listeners.forEach(f => f(active, text || ''));
function voice() {
  const V = synth.getVoices().filter(v => /^en\b/i.test(v.lang)), nice = v => /natural|neural|enhanced|premium|siri/i.test(v.name) ? 8 : /google/i.test(v.name) ? 5 : /samantha|ava|allison|serena|karen|moira|aria|jenny|sonia|neerja/i.test(v.name) ? 4 : 0;
  return V.map(v => [v, nice(v) + (v.default ? 1 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || null;
}
function light(el) {
  if (lit) lit.classList.remove('speaking'); lit = el || null; if (!el || !el.isConnected) return; el.classList.add('speaking'); const r = el.getBoundingClientRect();
  if ((r.top < 70 || r.bottom > root.innerHeight - 130) && r.height && el.scrollIntoView) el.scrollIntoView({ block: r.height > root.innerHeight * .6 ? 'start' : 'center', behavior: root.matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('calm') ? 'auto' : 'smooth' });
}
function stop() { run++; clearTimeout(dog); list = []; keep = null; light(null); if (box) { box.onended = box.onerror = null; if (!box.paused) box.pause(); } if (spoken && (synth.speaking || synth.pending)) synth.cancel(); if (active) { active = false; tell(); } }
/* o: {rate, fail(kind)}. fail is called when the browser cannot or may not speak. */
function speak(parts, o) {
  o = o || {}; stop(); const id = run; if (!can) { if (o.fail) o.fail('none'); return false; }
  list = parts.flatMap(p => cut(p.say).map(s => ({ el: p.el, s }))); if (!list.length) return false; active = true; unlock(); const rate = o.rate || 1, mine = () => id === run;
  const bad = kind => { if (!mine()) return; stop(); if (o.fail) o.fail(kind); }, get = p => p.sound || (p.sound = sound(p.s));
  const after = (p, f) => { clearTimeout(dog); dog = setTimeout(f, (p && /^H\d$/.test(p.el && p.el.tagName) ? 430 : 230) / rate); };
  /* The voice of the device */
  const device = (p, done) => {
    if (!spoken) return bad('none'); const v = voice(), u = new root.SpeechSynthesisUtterance(p.s); let over = false, heard = false; keep = u; u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; u.rate = rate * .95; const on = () => { if (over || !mine()) return; over = true; clearTimeout(dog); done(); }; u.onstart = () => { heard = true; }; u.onend = on;
    u.onerror = e => { if (over || !mine() || e.error === 'interrupted' || e.error === 'canceled') return; if (e.error === 'not-allowed') return bad('blocked'); if (!heard) return bad('none'); on(); }; clearTimeout(dog); dog = setTimeout(() => heard ? on() : bad('none'), 6000 + p.s.length * 170 / rate); synth.speak(u);
  };
  const next = async () => {
    if (!mine()) return; const p = list.shift(); if (!p) return stop(); light(p.el); tell(p.s); const urls = box ? await get(p) : null; if (!mine()) return; list.slice(0, 2).forEach(get); const done = () => after(p, next); if (!urls) return device(p, done);
    const play = k => { if (!mine()) return; box.onended = () => { if (!local) URL.revokeObjectURL(urls[k]); k < urls.length - 1 ? play(k + 1) : done(); }; box.onerror = () => { box.onerror = box.onended = null; device(p, done); }; box.src = urls[k]; box.playbackRate = rate; const t = box.play(); if (t) t.catch(e => { if (mine() && e.name === 'NotAllowedError') { free = false; bad('blocked'); } }); }; play(0);
  };
  next(); return true;
}
/* Puts something at the end of what is being read. */
function also(parts, o) { if (!active) return speak(parts, o); list.push(...parts.flatMap(p => cut(p.say).map(s => ({ el: p.el, s })))); return true; }
if (spoken) synth.getVoices(); if (can) root.addEventListener('pagehide', stop); if (box) root.addEventListener('pointerdown', openBook, { once: true });

const api = { rule, plain, tidy, cut, read, units, files, code, speak, also, stop, can, on: f => listeners.push(f), get active() { return active; } };
if (typeof module !== 'undefined') module.exports = api; else root.Say = api;
})(typeof window !== 'undefined' ? window : globalThis);
