/* Bit, the guide. A tap on him opens a search over the whole site, with help for the page you are on.
   The loudspeaker next to him reads the question or the task aloud. */
(function () {
'use strict';
const U = UI, C = Course, { $, $$, esc, ic, fmt } = U, body = document.body, d = $('#guide'), bar = $('#reading');
const set = () => C.S.set, href = id => 'lesson-' + id.replace('.', '-'), testing = () => body.classList.contains('testing'), touch = () => matchMedia('(pointer:coarse)').matches;
const FAIL = { none: 'This browser has no voice. Try Chrome, Edge or Safari.', blocked: '' };
const talk = () => ({ rate: +set().rate || 1, fail: k => { if (FAIL[k]) U.toast(FAIL[k]); } });

/* The two buttons at the top of every lesson, test and mission. */
const keys = `<span class="gkeys"><button type="button" class="icon" data-read aria-label="Read this aloud">${ic('sound')}</button><button type="button" class="icon gkey" data-bit aria-label="Ask Bit: search and help">${Fx.bit('happy', 32)}</button></span>`;

/* ---------- Reading ---------- */
/* What should be read here? In a lesson it is the card and the answer to it. On other pages it starts with what is on the screen. */
function here() {
  const main = $('#main'), card = $('.card,.mpanel', main); if (card) return Say.read(card, $('.sfoot .feedback', main));
  const all = Say.read(main), seen = all.findIndex(p => p.el && p.el.getBoundingClientRect().bottom > 90 && p.el.getBoundingClientRect().height); return seen > 0 && scrollY > 200 ? all.slice(seen) : all;
}
function read() { if (Say.active) return Say.stop(); if (d.open) d.close(); if (!Say.speak(here(), talk()) && Say.can) U.toast('There is nothing to read here.'); }
/* A new card is on the screen, or something was added to it. With "every card" switched on, Bit reads it by himself. */
let due = 0; const self = () => set().read === true && Say.can && !document.hidden;
function fresh() { Say.stop(); clearTimeout(due); if (self()) due = setTimeout(() => { if (!d.open) Say.speak(here(), talk()); }, 180); }
function also(el) { if (self() && el && !d.open) setTimeout(() => { if (el.isConnected) Say.also(Say.read(el), talk()); }, 60); }
Say.on((on, text) => {
  body.classList.toggle('reading', on); $$('[data-read]').forEach(b => { const lab = b.querySelector('span'); b.querySelector('.ic').outerHTML = ic(on ? 'stop' : 'sound'); b.setAttribute('aria-label', on ? 'Stop reading' : 'Read this aloud'); if (lab) lab.textContent = on ? 'Stop' : b.dataset.read || 'Read it aloud'; });
  bar.hidden = !on || body.classList.contains('focus') || d.open; if (on && text) $('p', bar).textContent = text;
});

/* ---------- Where are we? ---------- */
const TIPS = {
  home: ['The front page', 'New here? Press Start learning. If you only want an answer, press Solve a K-map.'], learn: ['Your course', 'Each island is a chapter. Pass its test with 80%, and the next one opens.'], missions: ['Missions', 'Pick a story. You fill its table, group the map, and switch the machine on.'],
  calculator: ['The calculator', 'Tap a cell once for a 1 and twice for an X. The shortest answer appears by itself, and the tabs show every step.'], check: ['Check my work', 'Draw your groups on the map, type your answer, and press Check my work. You see the first step that is wrong.'], practice: ['Practice', 'Choose what to train and press Start. Nothing here counts for your grade.'],
  exam: ['The timed exam', 'Choose a length. The clock starts at once.'], daily: ['The daily puzzle', 'Tap the cells of a group, press Make a group, write the rule, and press Check.'], report: ['Your report card', 'Here you see your best test and your grade for every chapter.'], words: ['All words', 'Type a few letters to find a word, or ask me.'], start: ['Where to start', 'Choose one of the two. The questions stop as soon as they know enough.']
};
function place() {
  const h = location.hash.slice(1), m = /^(chapter|lesson|test|review|train)-(\d+)(?:-(\d+))?$/.exec(h), asks = !!$('.card .q'), press = asks ? 'Not sure? Press Hint, or let me read the question to you.' : 'Press the button at the bottom to go on. The cross brings you back, and your place is kept.';
  if (h.startsWith('mission-')) { const x = Missions.byId(h.slice(8)); return [x ? x.name : 'A mission', ['Read the story and play with the switches. Then press Build it.', 'Read the case and choose what the machine should do.', 'Group the 1s on the map. The rule writes itself.', 'Flip the switches and watch your machine. Then finish the mission.'][Math.max(0, $$('.steps4 li').findIndex(l => l.className === 'now'))] || 'Pick the next story.']; }
  if (!m) return TIPS[h] || TIPS.home; const n = +m[2], id = `${m[2]}.${m[3]}`, l = C.lesson(id), c = C.chapter(n);
  if (m[1] === 'lesson') return [`Lesson ${id}: ${l ? l.title.replace(/`/g, '') : ''}`, press]; if (m[1] === 'train') return ['Practice', press]; if (m[1] === 'review') return [`Review of chapter ${n}`, 'Three short questions, so that you do not forget.']; if (m[1] === 'test') return [`Test of chapter ${n}`, 'Ten questions, and eight right answers are enough.'];
  return [`Chapter ${n}: ${c ? c.title : ''}`, C.open(n) ? 'Do the lessons from top to bottom, and then take the test.' : `This chapter is locked. Pass the test of chapter ${n - 1} with ${C.PASS}% or more, and it opens.`];
}

/* ---------- The panel ---------- */
const TRY = ['prime implicant', 'don’t care', 'latch or flip-flop', 'binary to decimal', 'Verilog'], GO = ['Course', 'Calculator', 'Check my work', 'Missions', 'Practice', 'Timed exam', 'Daily puzzle', 'Report card', 'Words', 'Level check', 'Settings'];
const goTo = p => p.act ? `<button type="button" class="chip2" data-act="${p.act}">${p.t}</button>` : `<a class="chip2" href="#${p.go}">${p.t}</a>`, ask = w => `<button type="button" class="chip2 q" data-q="${esc(w)}">${esc(w)}</button>`;
const auto = () => Say.can ? `<button type="button" class="gswitch" role="switch" aria-checked="${set().read === true}" data-act="auto"><span><b>Read every card to me</b><small>Questions, tasks and answers, as soon as they appear</small></span><i></i></button>` : '';
const reader = text => Say.can ? `<button type="button" class="btn go" data-read="${text}">${ic(Say.active ? 'stop' : 'sound')} <span>${Say.active ? 'Stop' : text}</span></button>` : '';
function start() {
  if (testing()) return `<div class="gsay">${Fx.bit('think', 64)}<div><b>You are being tested</b><p>I can read the question to you. Looking things up has to wait until you are done.</p></div></div><div class="acts2">${reader('Read the question')}</div>${auto()}`;
  const [title, tip] = place(), next = App.next(), area = $('.card,.mpanel'), words = area ? Find.wordsIn(area.textContent).slice(0, 5).map(x => x.word) : [], onIt = location.hash === '#' + next.href, reads = area ? $('.q,.yn', area) ? 'Read the question' : 'Read this card' : 'Read this page';
  return `<div class="gsay">${Fx.bit('happy', 64)}<div><b>${esc(title)}</b><p>${esc(tip)}</p></div></div><div class="acts2">${reader(reads)}${onIt ? '' : `<a class="btn" href="#${next.href}">${esc(next.label)}</a>`}</div>${auto()}
    <h3>${words.length ? 'Words on this card' : 'Try one of these'}</h3><div class="chips2">${(words.length ? words : TRY).map(ask).join('')}</div><h3>Take me to</h3><div class="chips2">${GO.map(t => goTo(Find.PAGES.find(p => p.t === t))).join('')}</div>`;
}
/* A lesson of a locked chapter leads to the chapter, where it says how to open it. */
const shut = x => { const n = x.lesson ? C.chapterOf(x.lesson) : x.chapter; return n && !C.open(n) ? n : 0; };
const line = x => { const n = shut(x), inner = `<small>${x.kind}${n ? ` ${ic('lock')} after chapter ${n - 1}` : ''}</small><b>${fmt(x.title)}</b><span>${fmt(x.snip)}</span>`; return x.act ? `<button type="button" class="gitem" data-act="${x.act}">${inner}</button>` : x.go ? `<a class="gitem" href="#${n ? 'chapter-' + n : x.go}">${inner}</a>` : `<div class="gitem">${inner}</div>`; };
function results(q) {
  const r = Find.search(q), f = Find.asRule(q); let out = r.fixed ? `<p class="small">I looked for <b>${esc(r.fixed)}</b>.</p>` : '';
  if (f) out += `<button type="button" class="gitem calc1" data-act="solve"><small>Calculator</small><b>Solve <span class="t">Y = ${esc(f.text)}</span></b><span>See the map, the shortest rule and every step</span></button>`;
  out += r.defs.map((x, i) => { const l = x.lesson && C.lesson(x.lesson), n = shut(x); return `<section class="gdef"><h3>${esc(x.title)}</h3><p>${fmt(x.text)}</p><div class="acts2">${Say.can ? `<button type="button" class="btn quiet" data-say="${i}">${ic('sound')} Listen</button>` : ''}${l ? n ? `<span class="small">${ic('lock')} More in lesson ${l.id}, after the test of chapter ${n - 1}</span>` : `<a class="btn quiet" href="#${href(l.id)}">${ic('book')} Lesson ${l.id}: ${fmt(l.title)}</a>` : ''}</div></section>`; }).join('');
  if (r.items.length && !f) out += `${r.defs.length ? '<h3>More about it</h3>' : ''}${r.items.map(line).join('')}`;
  return out || `<div class="gsay">${Fx.bit('sad', 64)}<div><b>I did not find that here</b><p>I only know what is on this site. Try one word, such as a name from your lesson.</p></div></div><h3>Try one of these</h3><div class="chips2">${TRY.map(ask).join('')}</div><h3>Take me to</h3><div class="chips2">${GO.slice(0, 6).map(t => goTo(Find.PAGES.find(p => p.t === t))).join('')}</div>`;
}
let field = null, out = null;
function paint() { const q = field ? field.value.trim() : ''; out.innerHTML = q ? results(q) : start(); out.scrollTop = 0; d.classList.toggle('found', !!q); }
function look(q) { field.value = q; paint(); }
function open(q) {
  if (d.open) return; const dlg = $('#dialog'); if (dlg.open) dlg.close(); set().met = true; C.save(); hello(false);
  d.innerHTML = `<div class="ghead">${testing() ? '<h2 id="guide-title">Bit</h2>' : `<label class="gsearch">${ic('search')}<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Search words, lessons, help" aria-label="Search this site"></label>`}<button type="button" class="icon" data-shut aria-label="Close">${ic('close')}</button></div><div class="gbody" tabindex="-1" aria-live="polite"></div>`;
  field = $('input', d); out = $('.gbody', d); if (q && field) field.value = q; paint(); d.showModal(); fit(); if (field && !touch()) field.focus(); else out.focus({ preventScroll: true }); bar.hidden = true;
  if (field) field.oninput = () => { if (Say.active) Say.stop(); paint(); };
}
d.addEventListener('close', () => { if (Say.active && saying) Say.stop(); saying = false; d.innerHTML = ''; field = out = null; });
/* On a phone the panel ends above the keyboard. */
const vv = window.visualViewport, fit = () => { if (d.open && vv) { d.style.setProperty('--vh', vv.height + 'px'); d.style.setProperty('--vt', vv.offsetTop + 'px'); } }; if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
d.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target !== field) return; e.preventDefault(); if ($('.gdef', d) || touch()) return field.blur(); const a = $('.gitem', d); if (a) a.click(); });
let saying = false;
const ACT = {
  auto() { set().read = set().read !== true; C.save(); const b = $('[data-act=auto]', d); b.setAttribute('aria-checked', set().read === true); if (set().read === true) { saying = true; Say.speak([{ el: null, say: 'All right. I will read every card to you.' }], talk()); } else Say.stop(); },
  settings() { d.close(); App.settings(); }, install() { d.close(); if (Install.can()) Install.guide(); else U.toast('The app is already here, or this window cannot install it.'); },
  solve() { const f = Find.asRule(field.value); if (!f) return; Calc.use(f); d.close(); App.go('calculator'); }
};
d.addEventListener('click', e => {
  if (e.target === d || e.target.closest('[data-shut]')) return d.close(); const b = e.target.closest('[data-q],[data-act],[data-say],a[href^="#"]'); if (!b) return;
  if (b.dataset.q) return look(b.dataset.q); if (b.dataset.act) return ACT[b.dataset.act](); if (b.dataset.say) { if (Say.active) return Say.stop(); saying = true; const s = b.closest('.gdef'); return Say.speak(Say.read($('h3', s), $('p', s)), talk()); }
  d.close(); if (b.hash === location.hash || (!location.hash && b.hash === '#home')) { e.preventDefault(); App.go(b.hash.slice(1)); }
});

/* ---------- Everywhere on the site ---------- */
document.addEventListener('click', e => { if (e.target.closest('[data-bit]')) return open(); if (e.target.closest('[data-read]')) read(); });
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
/* Somebody new gets a short hello, once. */
let shy = 0; function hello(show) { clearTimeout(shy); const b = $('#hello'); if (!show) { b.classList.remove('on'); return; } shy = setTimeout(() => { if (!set().met && !body.classList.contains('focus')) { b.classList.add('on'); shy = setTimeout(() => b.classList.remove('on'), 9000); } }, 3500); }
function page() { Say.stop(); clearTimeout(due); if (d.open) d.close(); body.classList.remove('testing'); hello(!set().met); }

$$('[data-bit]').forEach(b => { b.insertAdjacentHTML('afterbegin', Fx.bit('happy', b.closest('.dock') ? 40 : 58)); }); if (!Say.can) body.classList.add('mute');
window.Guide = { keys, open, read, fresh, also, page };
})();
