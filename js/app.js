/* The pages of the site and how one leads to the next. */
(function () {
'use strict';
const L = Logic, D = Draw, U = UI, C = Course, { range } = L, { $, $$, esc, ic, fmt } = U;
const main = $('#main'), root = document.documentElement;
let leave = null;                                // tidies up the page before the next one opens
const S = () => C.S, plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, clean = t => t.replace(/`/g, '');
const link = (href, t, cls) => `<a class="btn ${cls || ''}" href="#${href}">${t}</a>`, lessonHref = id => 'lesson-' + id.replace('.', '-');

const lightOut = matchMedia('(prefers-color-scheme:light)');
function applySettings() {
  const t = S().set.look, light = t === 'light' || (t === 'auto' && lightOut.matches); root.dataset.theme = light ? 'light' : 'dark'; root.classList.toggle('calm', !!S().set.calm); $('meta[name=theme-color]').content = light ? '#f2f6ff' : '#04060e'; if (stage3) stage3.colours(); if (trip) trip.colours(); Calc.colours();
}
let stage3 = null, trip = null; lightOut.addEventListener('change', () => applySettings());
const status = n => C.passed(n) ? 'passed' : C.known(n) ? 'known' : n === C.current() || S().tests[n] || C.lessonsDone(n) ? 'open' : 'later';
const SAY = { passed: n => `Passed with ${C.best(n)}%`, known: () => 'Skipped by the level check', open: n => { const d = C.lessonsDone(n); return S().tests[n] ? `Best test: ${C.best(n)}%` : d ? `${d} of ${C.chapter(n).lessons.length} lessons done` : 'Next for you'; }, later: () => 'Not started yet' };
function go(hash) { if (location.hash === '#' + hash) route(); else location.hash = hash; }

/* What should the learner do next? */
function nextStep() {
  const n = C.current(), c = C.chapter(n), l = C.nextLesson(n);
  if (C.passed(C.LAST)) return { href: 'practice', label: 'Practise more', say: 'You have passed every chapter.' };
  return l ? { href: lessonHref(l.id), label: C.lessonsDone(n) || n > 1 ? `Continue with lesson ${l.id}` : 'Start lesson 1.1', say: `Chapter ${n}: ${c.title}. ${clean(l.title)}` } : { href: 'test-' + n, label: `Take the test of chapter ${n}`, say: `${c.title}: all lessons are done.` };
}

/* ---------- The course as a path of keys ----------
   Chapter 1 sits on cell 0 of a K-map. Each next chapter is a neighbour, in Gray code order. */
const spot = n => { const k = n - 1; return L.place(k ^ k >> 1, 4); }, SWING = [0, 34, 52, 34, 0, -34, -52, -34];
const ICON = ['<path d="M14 26a10 10 0 1 1 20 0c0 4-4 5-4 9H18c0-4-4-5-4-9zM19 40h10"/>', '<path d="M8 14h14a10 10 0 0 1 0 20H8zM2 19h6M2 29h6M32 24h12"/>', '<path d="M34 10H14l12 14-12 14h20"/>', '<path d="M10 24a14 14 0 0 1 24-10M38 24a14 14 0 0 1-24 10M34 6v8h-8M14 42v-8h8"/>', '<rect x="8" y="8" width="14" height="14" rx="4" class="f"/><rect x="26" y="8" width="14" height="14" rx="4"/><rect x="8" y="26" width="14" height="14" rx="4"/><rect x="26" y="26" width="14" height="14" rx="4" class="f"/>', '<rect x="4" y="12" width="9" height="10" rx="3"/><rect x="14.500" y="12" width="9" height="10" rx="3" class="f"/><rect x="25" y="12" width="9" height="10" rx="3" class="f"/><rect x="35.500" y="12" width="9" height="10" rx="3"/><rect x="4" y="25" width="9" height="10" rx="3"/><rect x="14.500" y="25" width="9" height="10" rx="3" class="f"/><rect x="25" y="25" width="9" height="10" rx="3" class="f"/><rect x="35.500" y="25" width="9" height="10" rx="3"/>', '<rect x="6" y="6" width="36" height="36" rx="8"/><path d="M15 6v36M24 6v36M33 6v36M6 15h36M6 24h36M6 33h36"/>', '<path d="M12 12l24 24M36 12L12 36"/>', '<path d="M8 32l16-9 16 9-16 9zM8 18l16-9 16 9-16 9z"/>', '<rect x="6" y="6" width="15" height="15" rx="4"/><rect x="27" y="6" width="15" height="15" rx="4"/><rect x="6" y="27" width="15" height="15" rx="4"/><rect x="27" y="27" width="15" height="15" rx="4"/>', '<path d="M6 12h14l10 12h12M6 36h14l10-12"/><circle cx="42" cy="24" r="3" class="f"/>', '<path d="M4 32h8V16h10v16h8V16h10v16h4"/>', '<path d="M8 12h12a12 12 0 0 1 0 24H8z"/><circle cx="36" cy="24" r="4"/>', '<path d="M24 8v32M8 24h32"/>', '<rect x="10" y="8" width="28" height="32" rx="6"/><path d="M10 27l8 5-8 5M4 16h6M38 16h6"/>', '<path d="M6 34h9v-7h9v-7h9v-7h9"/><circle cx="39" cy="33" r="3" class="f"/>'];
function courseMap() {
  const here = C.current(), all = C.passed(C.LAST);
  return `<div class="cmap" role="list" aria-label="The 16 chapters"><svg class="cwire" aria-hidden="true"></svg>${C.CH.map(c => { const p = spot(c.id), s = status(c.id), me = c.id === here && !all; return `<a role="listitem" href="#chapter-${c.id}" class="ch ${s}${me && s !== 'passed' ? ' here' : ''}" style="--r:${p.r + 1};--c:${p.c + 1};--x:${SWING[(c.id - 1) % 8]}px"><b>${c.id}</b><span>${esc(c.title)}</span><small>${SAY[s](c.id)}</small><svg class="ci" viewBox="0 0 48 48" aria-hidden="true">${ICON[c.id - 1]}</svg>${s === 'passed' ? `<em>${C.grade(C.best(c.id))}</em>` : ''}${me ? Fx.bit(S().begun ? 'happy' : 'wow', 74) : ''}</a>`; }).join('')}</div>`;
}
/* The wire behind the keys. It is lit up to the chapter you are in. */
function drawCourseWire() {
  const m = $('.cmap'), s = m && $('.cwire', m); if (!s) return; const box = m.getBoundingClientRect(); if (!box.width) return; s.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); const upto = C.passed(C.LAST) ? 16 : C.current(), at = $$('.ch', m).map(e => { let x = e.offsetLeft + e.offsetWidth / 2; const y = e.offsetTop + e.offsetHeight / 2; if (innerWidth <= 760) x += parseFloat(getComputedStyle(e).getPropertyValue('--x')) || 0; return [x, y]; });
  const path = a => a.map((p, i) => { if (!i) return `M${p[0]} ${p[1]}`; const q = a[i - 1]; return Math.abs(q[1] - p[1]) < 4 || Math.abs(q[0] - p[0]) < 4 ? `L${p[0]} ${p[1]}` : `C${q[0]} ${(q[1] + p[1]) / 2} ${p[0]} ${(q[1] + p[1]) / 2} ${p[0]} ${p[1]}`; }).join(''); const lit = path(at.slice(0, upto)); s.innerHTML = `<path d="${path(at)}"/>${upto > 1 ? `<path d="${lit}" class="hot"/><path d="${lit}" class="spark2"/>` : ''}`;
}
const watch = new ResizeObserver(drawCourseWire);
function mapReady() { const m = $('.cmap'); if (m) { watch.observe(m); drawCourseWire(); } }

/* ---------- The journey ----------
   The same path in 3D. Without 3D, or if somebody prefers a list, the keys above are shown. */
function journey(host, o) {
  o = o || {}; const list = C.CH.map(c => ({ id: c.id, title: c.title, state: status(c.id) })), here = C.passed(C.LAST) ? C.LAST - 1 : C.current() - 1, first = t => (/^.*?[.!?](?= |$)/.exec(t) || [t])[0]; let io = null, dead = false;
  const flat = () => { host.className = ''; host.innerHTML = courseMap(); mapReady(); }; if (S().set.list || !window.WebGLRenderingContext) { flat(); return () => 0; }
  host.className = `journey${o.wide ? ' wide' : ''}`; host.innerHTML = `<div class="jgl"></div><div class="jtags" aria-hidden="true">${list.map(c => `<div class="jtag ${c.state}"><b>${esc(c.title)}</b>${c.state === 'passed' ? `<em>${C.grade(C.best(c.id))}</em>` : ''}</div>`).join('')}</div><div class="jcard" aria-live="polite"></div><button type="button" class="jnav prev" aria-label="Chapter before">${ic('back')}</button><button type="button" class="jnav next" aria-label="Next chapter">${ic('next')}</button><div class="jdots" role="group" aria-label="All chapters">${list.map((c, i) => `<button type="button" class="${c.state}${i === here ? ' here' : ''}" data-j="${i}" aria-label="Chapter ${c.id}: ${esc(c.title)}, ${SAY[c.state](c.id)}">${c.id}</button>`).join('')}</div>`;
  const tags = $$('.jtag', host), card = $('.jcard', host); let now = here;
  function show(i) {
    now = i; const c = C.chapter(i + 1), s = list[i].state, nl = C.nextLesson(c.id), n = c.lessons.length, d = C.lessonsDone(c.id); $$('[data-j]', host).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); const B = $(`[data-j="${i}"]`, host), W = B.parentNode; W.scrollTo({ left: B.offsetLeft - W.clientWidth / 2 + 22, behavior: Fx.calm() ? 'auto' : 'smooth' }); $('.prev', host).disabled = !i; $('.next', host).disabled = i === list.length - 1;
    card.className = 'jcard'; void card.offsetWidth; card.className = 'jcard in ' + s; card.innerHTML = `<small>Chapter ${c.id} of ${C.LAST}</small><h3>${esc(c.title)}</h3><p>${fmt(first(c.intro))}</p><div class="jprog"><i style="width:${s === 'passed' ? 100 : d / n * 100}%"></i></div><p class="jstate">${s === 'passed' ? `Passed with ${C.best(c.id)}%, grade ${C.grade(C.best(c.id))}` : s === 'known' ? SAY.known() : `${d} of ${n} lessons done`}</p><div class="acts2">${s === 'later' && nl ? link(lessonHref(nl.id), 'Start', 'go') + link('chapter-' + c.id, 'Open chapter', 'quiet') : s === 'open' && i === here ? (nl ? link(lessonHref(nl.id), d ? 'Continue' : 'Start', 'go') : link('test-' + c.id, 'Take the test', 'go')) + link('chapter-' + c.id, 'Open chapter', 'quiet') : link('chapter-' + c.id, 'Open chapter', 'go')}</div>`;
  }
  host.addEventListener('click', e => { const b = e.target.closest('[data-j],.jnav,[data-home]'); if (!b || !trip) return; trip.to(b.dataset.j !== undefined ? +b.dataset.j : b.dataset.home !== undefined ? here : now + (b.classList.contains('next') ? 1 : -1)); }); host.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k && trip) { e.preventDefault(); trip.to(now + k); } });
  const begin = () => { if (dead || trip || !host.isConnected) return; trip = window.Journey && Journey.mount($('.jgl', host), { calm: Fx.calm(), at: here, list, focus: show, open: i => go('chapter-' + (i + 1)), tag: (i, s, x = 0, y = 0, near = 0) => { const t = tags[i]; s *= 1 - .96 * near; if (s < .47 && near < .5 || s < .06) { if (t.style.visibility !== 'hidden') t.style.visibility = 'hidden'; return; } t.style.visibility = 'visible'; t.style.opacity = Math.min(1, s * 1.5).toFixed(2); t.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%) scale(${(.62 + s * .38).toFixed(3)})`; t.style.zIndex = 20 - i + (near > .5 ? 20 : 0); } }); if (!trip) flat(); };
  show(here); const ready = () => { if (!window.IntersectionObserver) return begin(); io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); begin(); } }, { rootMargin: '500px' }); io.observe(host); }; Fx.load3D().then(ready, () => { if (!dead) flat(); });
  return () => { dead = true; if (io) io.disconnect(); if (trip) trip.stop(); trip = null; };
}

/* ---------- Home ---------- */
function home() {
  const back = S().begun, next = nextStep(), due = C.due();
  main.innerHTML = `<section class="show"><div class="view"><div class="gl3"></div><div class="says"><p aria-live="polite"></p></div></div>
    <div class="pass"><div class="pane3 shown" data-scene="0"><div class="wrap"><div class="htext"><div class="hero-bit">${Fx.bit(back ? 'happy' : 'wow', 84)}<p class="bubble">${back ? 'Good to see you again!' : 'Hi, I am Bit. Press the keys!'}</p></div><h1>${back ? 'Ready for the next lights?' : 'Play with lights.<br>Learn K-maps.'}</h1><p>${back ? esc(next.say) : 'Start with 0 and 1. No science needed. One small step at a time, until you build machines of your own.'}</p>
      <div class="hacts">${back ? link(next.href, next.label, 'go') : link('start', 'Start learning', 'go')}${link('calculator', 'Solve a K-map')}</div>${due.length ? `<p class="due small">${plural(due.length, 'short review')} ${due.length > 1 ? 'are' : 'is'} waiting: ${due.map(n => `<a href="#review-${n}">chapter ${n}</a>`).join(', ')}</p>` : ''}</div></div></div>
    <div class="pane3" data-scene="1"><div class="wrap"><div class="htext"><h2>Light finds its group</h2><p>Every lit key is a 1. Neighbours that are lit join under one neon tube. The bigger the group, the shorter the rule on the screen.</p><p class="small">Press a key and watch the tubes change.</p></div></div></div>
    <div class="pane3" data-scene="2"><div class="wrap"><div class="htext"><h2>Under every map is a circuit</h2><p>Lift the lid. The rule on the screen is built from real gates, and the current runs through them to the lamp. Fewer groups mean fewer parts.</p></div></div></div>
    <div class="pane3" data-scene="3"><div class="wrap"><div class="htext"><h2>The edges touch</h2><p>The left side is next to the right side, and the top is next to the bottom. Roll the map up and join its ends: the four corners meet and make one group.</p></div></div></div></div></section>
    <section class="wrap sec"><h2 data-in-view>One idea, four pictures</h2><p class="lead" data-in-view>A cell, a row, a rule and a wire all say the same thing. Flip a switch, or tap a cell, and watch them light up together.</p><div class="run" data-in-view><div class="connect"></div></div></section>
    <section class="wrap sec"><h2 data-in-view>Build machines that work</h2><p class="lead" data-in-view>Six missions from real life. You decide what the machine should do, and your K-map makes it happen.</p>${Missions.cards()}</section>
    <section class="sec trip"><div class="wrap"><h2 data-in-view>Your journey from one bit to a counter</h2><p class="lead" data-in-view>Sixteen islands on one track. Pass a chapter test with 80%, its island lights up, and the track goes on.</p></div><div id="trip"></div></section>
    <section class="wrap sec two"><div class="block blue" data-in-view><h2>Homework done?</h2><p>Put in the question, your groups and your answer. You see the first step that is wrong, and why.</p>${link('check', 'Check my work')}</div><div class="block" data-in-view><h2>Puzzle of the day</h2><p>${esc(C.daily(C.day()).name)}. Everyone gets the same map today.</p>${link('daily', S().daily[C.day()] ? 'See the puzzle' : 'Solve it', 'go')}</div><div class="block appcard" data-install hidden><img src="icons/icon-192.png" width="92" height="92" alt="" loading="lazy"><div><h2>Take it with you</h2><p>Put K-maps on your phone like any other app. It opens full screen and works without internet.</p></div><button type="button" class="btn go">${ic('down')} Install app</button></div></section><footer class="wrap foot">Created by <b>Sukruth A C</b>. Contributor: <a href="https://github.com/Bhajanth13" target="_blank" rel="noopener">Bhajanth13</a>. © 2026</footer>`;
  const H = $('.gl3'), say = $('.says p'), rule = (on, res) => { say.innerHTML = `<b class="t">Y = ${res.constant !== null ? res.constant : res.answers[0].map((g, i) => `<span class="term" style="--c:${D.colour(i)}">${esc(L.term(g, 4))}</span>`).join(' + ')}</b>`; };
  const calm = Fx.calm(), pill = $('.says'), begin = () => { if (!H.isConnected || stage3) return; stage3 = window.Scene3D && window.GL && Scene3D.mount(H, { calm, area: $('.view'), room: () => { const t = $('.htext', main).getBoundingClientRect().height, v = H.clientHeight; return innerWidth > 760 ? null : [66, Math.max(150, v - 66 - t - 108)]; }, scene: i => pill.classList.toggle('on', i === 3), change: (res, on) => rule(on, res) }); if (stage3) seen(); else flat(); };
  /* Without 3D the same map is drawn flat. */
  function flat() { H.className = 'flat3'; pill.classList.add('on'); let on = [0, 2, 5, 7, 8, 10, 13, 15]; const draw = () => { const q = L.solve(4, on, []); D.paint(H, { n: 4, on, tap: true, groups: q.constant === null ? q.answers[0].map(g => ({ cells: g.cells })) : [] }); rule(on, q); }, tap = e => { const g = e.target.closest('[data-cell]'); if (!g || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); const c = +g.dataset.cell; on = on.includes(c) ? on.filter(x => x !== c) : [...on, c]; draw(); }; H.onclick = tap; H.onkeydown = tap; draw(); }
  /* Each part of the tour asks for its own scene. The movement itself never depends on the scrolling. */
  const panes = $$('[data-scene]'); let part = 0; const seen = () => { if (stage3) stage3.go(part); }, tour = new IntersectionObserver(es => { es.forEach(e => { e.target._r = e.intersectionRatio; }); const best = panes.reduce((a, b) => (b._r || 0) > (a._r || 0) ? b : a), i = +best.dataset.scene; if (i !== part) { part = i; seen(); } panes.forEach(x => x.classList.toggle('shown', x === best)); }, { threshold: [0, .2, .4, .5, .6, .8, 1] }); panes.forEach(x => tour.observe(x));
  requestAnimationFrame(() => setTimeout(() => Fx.load3D().then(begin, () => { if (H.isConnected) flat(); })));
  const stopRun = connected($('.connect')), stopTrip = journey($('#trip'), { wide: true }); Missions.play(main); Fx.reveal(main); leave = () => { tour.disconnect(); if (stage3) stage3.stop(); stage3 = null; stopRun(); stopTrip(); };
}
/* A map, a rule and a circuit that always show the same case. It plays by itself until somebody touches it. */
function connected(host) {
  const n = 3, on = [1, 3, 5, 6, 7], G = L.solve(n, on, []).answers[0], N = L.LETTERS.slice(0, 3); let cell = 5, mine = false; host.innerHTML = `<div class="maps"></div><div class="wires"></div><p class="rule-now big">Y = ${G.map((g, i) => `<span class="term" style="--c:${D.colour(i)};--i:${i}">${esc(L.term(g, n))}</span>`).join(' + ')} = <span class="val"></span></p>`;
  const c = Circuit.mount($('.wires', host), Circuit.treeOf(G, n, N, false), { names: N, out: 'Y', colors: [0, 1], all: true, change: e => { mine = true; go(e.A * 4 + e.B * 2 + e.C); } }), M = $('.maps', host);
  function go(x) { cell = x; const v = c.set({ A: x >> 2 & 1, B: x >> 1 & 1, C: x & 1 }); D.paint(M, { n, on, tap: true, probe: x, groups: G.map((g, i) => ({ cells: g.cells, color: i })) }); $$('.term', host).forEach((t, i) => t.classList.toggle('hot', L.covers(G[i], x))); $('.val', host).textContent = v; }
  const tap = e => { const g = e.target.closest('[data-cell]'); if (!g || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); mine = true; go(+g.dataset.cell); }; M.onclick = tap; M.onkeydown = tap; go(5);
  let k = 0; const t = setInterval(() => { const b = host.getBoundingClientRect(); if (mine || Fx.calm() || document.hidden || b.top > innerHeight || b.bottom < 0) return; k = (k + 1) % 8; go(k ^ k >> 1); }, 1300); return () => clearInterval(t);
}

/* ---------- Missions ---------- */
function missions() { const k = Missions.list.reduce((t, m) => t + Missions.got(m.id), 0); main.innerHTML = `<section class="wrap" style="padding-top:26px"><div class="hero-bit">${Fx.bit(k > 9 ? 'cheer' : 'happy', 84)}<p class="bubble">${k ? `You have ${k} of ${Missions.list.length * 3} stars.` : 'Pick one. I will act it out!'}</p></div><h1>Missions</h1><p class="lead">A story becomes a table, the table a map, and the map a machine. Then you switch it on.</p>${Missions.cards()}</section>`; Missions.play(main); Fx.reveal(main); }

/* ---------- Course, chapter ---------- */
function sub(at) { return `<nav class="sub wrap" aria-label="Learning">${[['learn', 'Course'], ['lessons', 'All lessons'], ['practice', 'Practice'], ['exam', 'Exam'], ['daily', 'Daily puzzle'], ['report', 'Report card'], ['words', 'Words']].map(([h, t]) => `<a href="#${h}"${h === at ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`; }
function learn() {
  const next = nextStep(), due = C.due();
  main.innerHTML = `${sub('learn')}<section class="wrap"><div class="chead"><div><h1>Your course</h1><p class="lead">${esc(next.say)}</p></div><div class="acts2">${S().begun ? link(next.href, next.label, 'go') : link('start', 'Find my starting point', 'go')}${link('lessons', 'All lessons')}</div></div>${due.length ? `<div class="note keep"><b>Time for a short review</b><p>Three questions each, so that you do not forget. ${due.map(n => link('review-' + n, `Chapter ${n}`)).join(' ')}</p></div>` : ''}<div id="trip"></div><div class="acts2 legend2"><button type="button" class="btn quiet" id="trip-list">${S().set.list ? 'Show the 3D journey' : 'Show as a list'}</button>${S().begun ? link('start', 'Do the level check again', 'quiet') : ''}</div></section>`; const stop = journey($('#trip')); leave = stop; $('#trip-list').onclick = () => { S().set.list = !S().set.list; C.save(); route(); };
}
function chapter(n) {
  const c = C.chapter(n); if (!c) return go('learn'); const s = status(n), T = S().tests[n], weak = T && T.last && !C.passed(n) ? T.last.weak : [], nl = C.nextLesson(n);
  main.innerHTML = `${sub('')}<section class="wrap narrow"><a class="up" href="#learn">${ic('back')} Course</a><div class="chtitle"><i class="tilebig ${s}">${n}</i><div><h1>${esc(c.title)}</h1><p class="small">${SAY[s](n)}</p></div></div><p class="lead">${fmt(c.intro)}</p>
    <h2>After this chapter you can</h2><ul class="goals">${c.goals.map(g => `<li>${fmt(g)}</li>`).join('')}</ul>
    <h2>Lessons</h2><ol class="lessons">${c.lessons.map(l => { const done = S().done[l.id], cls = done ? 'done' : nl && l.id === nl.id ? 'now' : ''; const inner = `<i class="tick">${done ? ic('check') : ''}</i><span><b>${fmt(l.title)}</b><small>${fmt(l.goal.replace(/^You will /, '').replace(/^./, a => a.toUpperCase()))}</small></span>${weak.includes(l.id) ? '<em>Look at this again</em>' : ''}`; return `<li class="${cls}"><a href="#${lessonHref(l.id)}">${inner}</a></li>`; }).join('')}</ol>
    <div class="testbox"><div><h2>Chapter test</h2><p>Ten questions, no hints. With ${C.PASS}% or more the chapter is passed. ${T ? `You have tried ${plural(T.tries, 'time')}. Your best is ${C.best(n)}%.` : 'You can take it now, even without the lessons.'}</p></div>${link('test-' + n, T ? 'Take it again' : 'Take the test', nl && !T ? '' : 'go')}</div></section>`;
}

/* ---------- All lessons ----------
   Every lesson on one page, open for everybody, in any order. */
const PARTS = [['First steps', 1, 4], ['K-maps', 5, 11], ['Digital circuits', 12, 16]];
function lessons() {
  const all = C.LESSONS.length, done = C.LESSONS.filter(l => S().done[l.id]).length;
  main.innerHTML = `${sub('lessons')}<section class="wrap"><h1>All lessons</h1><p class="lead">Every chapter is open. Start wherever you like, and learn in any order.</p><div class="lbar"><div class="jprog"><i style="width:${done / all * 100}%"></i></div><span class="small">${done} of ${all} lessons done</span></div><div class="lnums" role="group" aria-label="Go to a chapter">${C.CH.map(c => `<button type="button" class="${status(c.id)}" data-to="${c.id}" aria-label="Chapter ${c.id}: ${esc(c.title)}">${c.id}</button>`).join('')}</div>
    ${PARTS.map(([name, a, z]) => `<h2 class="lpart">${name}</h2>${C.CH.slice(a - 1, z).map(c => { const s = status(c.id); return `<section class="lch" data-ch="${c.id}" tabindex="-1"><header><i class="tilebig ${s}">${c.id}</i><div><h3><a href="#chapter-${c.id}">${esc(c.title)}</a></h3><p class="small">${SAY[s](c.id)}</p></div>${link('test-' + c.id, 'Test', 'quiet')}</header><ol>${c.lessons.map(l => `<li><a href="#${lessonHref(l.id)}" class="${S().done[l.id] ? 'done' : ''}"><i>${S().done[l.id] ? ic('check') : l.id}</i><span>${fmt(l.title)}</span></a></li>`).join('')}</ol></section>`; }).join('')}`).join('')}</section>`;
  $('.lnums').onclick = e => { const b = e.target.closest('[data-to]'); if (!b) return; const s = $(`[data-ch="${b.dataset.to}"]`); s.scrollIntoView({ block: 'start', behavior: Fx.calm() ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); };
}

/* ---------- One question with its buttons ----------
   In a test nothing is marked until the end. Everywhere else the feedback comes at once. */
let stopClock = null;
function clock() { let t = 0, from = performance.now(); const vis = () => { if (document.hidden) { t += performance.now() - from; from = null; } else if (from === null) from = performance.now(); }; document.addEventListener('visibilitychange', vis); stopClock && stopClock(); stopClock = () => document.removeEventListener('visibilitychange', vis); return () => Math.max(1, (t + (from === null ? 0 : performance.now() - from)) / 1000); }
function stage(o) {
  document.body.classList.add('focus');
  main.innerHTML = `<div class="stage"><header class="shead"><a class="icon" href="#${o.back}" aria-label="Close">${ic('close')}</a><div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="where"></span>${Guide.keys}</header><div class="card" id="card" tabindex="-1"></div><footer class="sfoot"><div class="feedback" role="status"></div><div class="acts"></div></footer></div>`;
  const card = $('.card', main), fb = $('.sfoot .feedback', main), acts = $('.sfoot .acts', main);
  return { card, fb, acts, where: t => { $('.where', main).innerHTML = t; }, progress: p => { const b = $('.bar', main); b.setAttribute('aria-valuenow', Math.round(p * 100)); $('i', b).style.width = Math.round(p * 100) + '%'; },
    say(kind, html) { fb.className = 'feedback ' + (kind || ''); fb.innerHTML = html || ''; const F = $('.sfoot', main), b = $('.bit', F); if (b) b.remove(); F.className = 'sfoot'; void F.offsetWidth; F.className = 'sfoot ' + (kind || ''); if (html) Guide.also(fb); },
    buttons(list) { acts.innerHTML = list.map((b, i) => `<button type="button" class="btn ${b.go ? 'go' : b.quiet ? 'quiet' : ''}" data-b="${i}" ${b.off ? 'disabled' : ''}>${b.label}</button>`).join(''); acts.onclick = e => { const b = e.target.closest('[data-b]'); if (b && !b.disabled) list[+b.dataset.b].do(b); }; return $$('button', acts); },
    fresh() { card.scrollTop = 0; scrollTo(0, 0); card.focus({ preventScroll: true }); this.say(''); Guide.fresh(); } };
}
const praise = ['Right.', 'Yes, that is it.', 'Correct.', 'Well done.'];
function explained(q, A) { return `${q.explanation ? `<p>${fmt(q.explanation)}</p>` : ''}${A.solution ? `<details${q.explanation ? '' : ' open'}><summary>How it is solved</summary>${A.solution()}</details>` : q.steps && q.steps.length ? `<details><summary>Step by step</summary><ol>${q.steps.map(s => `<li>${fmt(s)}</li>`).join('')}</ol></details>` : ''}`; }
/* o: {st, head, free: not counted, done(path, right)} */
function ask(q, o) {
  const st = o.st, secs = clock(); let hints = 0, tries = 0, over = false; st.card.innerHTML = `${o.head || ''}<div class="qhost"></div>`; st.fresh();
  const A = Quiz.mount($('.qhost', st.card), q, { change: () => { if (over) return; bar(); if (tries) st.say(''); }, enter: () => check(), auto: o.auto });
  const texts = q.hints || [], canHint = () => A.hint ? true : hints < texts.length;
  const bar = () => st.buttons([{ label: `${ic('bulb')} Hint`, quiet: true, off: !canHint(), do: hint }, ...(tries ? [{ label: 'Show the answer', do: () => reveal() }] : []), { label: 'Check', go: true, off: !A.ready(), do: check }]);
  function hint() { hints++; if (A.hint) { A.hint(); if (texts[hints - 1]) st.say('tip', fmt(texts[hints - 1])); } else st.say('tip', fmt(texts[hints - 1] || '')); bar(); }
  function check() {
    if (over || !A.ready()) return; const r = A.mark(); if (r.retry) return st.say('tip', esc(r.say));
    if (r.right) return end(true, r);
    tries++; const last = tries > 1 || q.type === 'choice'; if (tries === 1) first = { right: false, secs: secs(), hints, mistake: r.mistake || q.type }; if (last) return end(false, r); st.say('bad', `<b>Not yet.</b> ${fmt(r.say || 'Have another look.')}`); bar();
  }
  let first = null; const reveal = () => end(false, { say: '' });
  function end(right, r) {
    over = true; const path = o.free ? right ? 'quick' : 'lost' : C.record(q, first || { right, secs: secs(), hints }), fine = !first && right; A.lock(right);
    st.say(right ? 'good' : 'bad', `<b>${right ? first ? 'Right this time.' : praise[Math.floor(Math.random() * praise.length)] : 'The answer is'}</b> ${right ? '' : Quiz.answerLine(q)}${!right && r.say ? `<p>${fmt(r.say)}</p>` : ''}${explained(q, A)}`);
    $('.sfoot', main).insertAdjacentHTML('beforeend', Fx.bit(right ? 'cheer' : 'think', 84)); Fx.buzz(right ? 14 : [18, 60, 18]); if (right) Fx.burst($('.sfoot .bit', main), { count: first ? 8 : 18, far: 90 }); const [b] = st.buttons([{ label: 'Continue', go: true, do: () => o.done(path, fine) }]); b.focus({ preventScroll: true });
  }
  bar(); if (A.focus && innerWidth > 800) A.focus();
}

/* ---------- A lesson ---------- */
const WEIGHT = { text: 1, list: 1.5, steps: 1.5, newWord: 1, answer: .5, picture: 2, pictureWithText: 3, pictureWithSteps: 3, table: 2, truthTable: 2, group: 3, qmTables: 3, qmChart: 3, code: 2 };
function cardsOf(l) {
  const out = []; let cur = null, w = 0; const flush = () => { const last = out[out.length - 1]; if (cur && w <= 1.5 && last && last.kind === 'learn') last.blocks.push(...cur); else if (cur) out.push({ kind: 'learn', blocks: cur }); cur = null; w = 0; }, toys = range(Play.count(l.id)).map(k => ({ kind: 'play', k })); let put = false; const end = [];
  l.blocks.forEach(b => {
    if (b.type === 'question') return; if (b.type === 'remember' || b.type === 'commonMistake') return end.push(b);
    if (b.type === 'tryFirst') { flush(); out.push({ kind: 'try', b }); out.push(...toys); put = true; return; } if (b.type === 'solvedExample') { flush(); return out.push({ kind: 'solved', b }); } if (b.type === 'halfSolved') { flush(); return out.push({ kind: 'half', q: b.question }); }
    const k = WEIGHT[b.type] || 1; if (b.type === 'heading' || (cur && w + k > 4.5 && b.type !== 'newWord')) flush(); (cur = cur || []).push(b); w += k;
  }); flush(); if (!put && toys.length) out.splice(1, 0, ...toys); out.push({ kind: 'practice' }, { kind: 'end', blocks: end }); return out;
}
/* A solved example, opened one piece at a time. */
function frames(blocks) { const out = []; blocks.forEach((b, i) => { if (b.type === 'steps') b.items.forEach((x, j) => out.push({ html: `<p class="stepline"><i>${j + 1}</i><span>${fmt(x)}</span></p>` })); else if (b.type === 'pictureWithSteps') { const g = b.map && b.map.groups || [], grow = g.length === b.steps.length; out.push({ map: b, upto: grow ? 0 : null, html: `<div class="maps" data-map="${i}">${U.visual(grow ? { map: Object.assign({}, b.map, { groups: [] }) } : b)}</div>` }); b.steps.forEach((x, j) => out.push({ grow: grow ? { at: i, map: b.map, upto: j + 1 } : null, html: `<p class="stepline"><span>${U.groupLine(x, j)}</span></p>` })); } else out.push({ html: U.block(b) }); }); return out; }
function lesson(id) {
  const l = C.lesson(id); if (!l) return go('learn'); const n = C.chapterOf(id); if (!C.open(n)) return go('chapter-' + n);
  if (!S().begun) { S().begun = true; C.save(); } const cards = cardsOf(l), st = stage({ back: 'chapter-' + n }); let k = 0; const solved = l.blocks.filter(b => b.type === 'solvedExample');
  st.where(`Lesson ${id}`); if (S().where && S().where.id === id && S().where.k < cards.length - 1) k = S().where.k;
  const prog = extra => st.progress((k + (extra || 0)) / (cards.length - 1)), next = () => { k++; show(); }, prev = () => { k--; show(); };
  const nav = (label, off, run) => st.buttons([...(k ? [{ label: 'Back', quiet: true, do: prev }] : []), { label: label || 'Continue', go: true, off, do: run || next }]);
  function show() {
    const c = cards[k]; S().where = { id, k }; C.save(); prog(); const head = k ? '' : `<h1>${fmt(l.title)}</h1><p class="lead">${fmt(l.goal)}</p>`; if (toy && toy.stop) toy.stop(); toy = null;
    if (c.kind === 'try') {
      const b = c.b, q = b.blocks ? b.blocks.slice(0, -1).map(U.block).join('') : `<p class="ask">${fmt(b.question)}</p>${b.pic || b.map ? `<figure>${U.visual(b)}</figure>` : ''}`, a = b.blocks ? U.block(b.blocks[b.blocks.length - 1]) : `<p>${fmt(b.reveal)}</p>`;
      st.card.innerHTML = `${head}<div class="try">${Fx.bit('think', 76)}<h2>Think first</h2>${q}<div class="after" hidden>${a}</div></div>`; st.fresh(); const open = () => { $('.after', st.card).hidden = false; Guide.also($('.after', st.card)); nav()[k ? 1 : 0].focus({ preventScroll: true }); }; nav('Show me', false, open);
    } else if (c.kind === 'play') {
      let done = false; st.card.innerHTML = `${head}<h2>Try it</h2><div class="toyhost"></div>`; st.fresh(); toy = Play.mount($('.toyhost', st.card), id, c.k, () => { done = true; nav(); }); st.buttons([...(k ? [{ label: 'Back', quiet: true, do: prev }] : []), { label: 'Skip', do: () => next() }]);
    } else if (c.kind === 'learn') { st.card.innerHTML = head + c.blocks.map(U.block).join(''); U.markWords(st.card, id); st.fresh(); nav(); }
    else if (c.kind === 'solved') {
      const f = frames(c.b.blocks); let i = 0; st.card.innerHTML = `${head}<div class="solved"><h2>Watch one being solved</h2>${c.b.title ? `<p class="ask">${fmt(c.b.title.replace(/^./, a => a.toUpperCase()))}</p>` : ''}<div class="fr"></div></div>`; st.fresh(); const F = $('.fr', st.card);
      const more = () => { const x = f[i++]; if (x.grow) { const m = $(`[data-map="${x.grow.at}"]`, F); m.innerHTML = U.visual({ map: Object.assign({}, x.grow.map, { groups: x.grow.map.groups.slice(0, x.grow.upto) }) }).replace(/^<div class="maps">|<\/div>$/g, ''); } F.insertAdjacentHTML('beforeend', `<div class="frame">${x.html}</div>`); if (i > 1) Guide.also(F.lastElementChild); if (i > 1) F.lastElementChild.scrollIntoView({ block: 'nearest', behavior: root.classList.contains('calm') ? 'auto' : 'smooth' }); const b = i < f.length ? nav('Next step', false, more) : nav(); if (i > 1) b[b.length - 1].focus({ preventScroll: true }); }; more();
    } else if (c.kind === 'half') ask(Object.assign({ lesson: id }, c.q), { st, head: '<h2>Finish this one</h2><p class="small">Most of it is done. Fill in the rest.</p>', done: next });
    else if (c.kind === 'practice') { const P = C.practice(l); let started = false; const turn = () => { if (started && P.over) return next(); const q = P.next(); if (!q) return next(); started = true; prog(Math.min(.9, P.count / P.plan.max)); ask(q, { st, head: `<h2>Now you</h2>${P.count ? '' : '<p class="small">You are done as soon as the answers come easily. That can take a few questions or some more.</p>'}`, done: path => { const r = P.answer(q, path); if (r.stuck && r.wrong === 2 && solved.length) return again(solved[0], turn); turn(); } }); }; turn(); }
    else finish(c);
  }
  /* Two mistakes in a row: look at the example once more. */
  function again(ex, back) { st.card.innerHTML = `<div class="solved"><h2>Let us look at the example again</h2><p class="small">Read it slowly. Then try a new question.</p>${ex.title ? `<p class="ask">${fmt(ex.title.replace(/^./, a => a.toUpperCase()))}</p>` : ''}${ex.blocks.map(U.block).join('')}</div>`; st.fresh(); st.buttons([{ label: 'Try a new question', go: true, do: back }]); }
  function finish(c) {
    C.finishLesson(id); st.progress(1); const nl = C.nextLesson(n, id), all = !nl; st.card.innerHTML = `<div class="fin">${Fx.bit('cheer', 104)}<h1>Lesson ${id} is done</h1></div>${c.blocks.map(U.block).join('')}${all ? `<p class="lead">That was the last lesson of this chapter. The test has ten questions, and you need ${C.PASS}%.</p>` : ''}`; st.fresh(); Fx.burst($('.fin .bit', st.card), { count: 30, far: 170 });
    st.buttons([{ label: 'Back to the chapter', quiet: true, do: () => go('chapter-' + n) }, all ? { label: 'Take the chapter test', go: true, do: () => go('test-' + n) } : { label: `Next lesson: ${clean(nl.title)}`, go: true, do: () => go(lessonHref(nl.id)) }]);
  }
  let toy = null; leave = () => { if (toy && toy.stop) toy.stop(); }; show();
}

/* ---------- Tests ---------- */
/* Asks a list of questions without feedback. done([{q, right, given, points}]) */
function silent(list, st, o) {
  const marks = []; let k = 0; document.body.classList.add('testing');
  (function turn() {
    if (k >= list.length) { document.body.classList.remove('testing'); return o.done(marks); } const q = list[k]; st.progress(k / list.length); st.where(o.where ? o.where(k) : `${k + 1} of ${list.length}`); st.card.innerHTML = '<div class="qhost"></div>'; st.fresh();
    const push = (right, r) => { marks.push({ q, right, given: A.given(), say: r.say || '', points: r.points }); k++; turn(); }, ok = () => { if (!A.ready()) return; const r = A.mark(); if (r.retry) return st.say('tip', esc(r.say)); push(!!r.right, r); };
    const A = Quiz.mount($('.qhost', st.card), q, { change: () => { bar(); st.say(''); }, enter: ok }), bar = () => st.buttons([{ label: 'I do not know', quiet: true, do: () => push(false, {}) }, { label: k === list.length - 1 ? 'Finish' : 'Next', go: true, off: !A.ready(), do: ok }]); bar(); if (A.focus && innerWidth > 800) A.focus();
  })(); return { marks };
}
function reviewList(marks, pts) { return `<ol class="marks">${marks.map(m => { const s = m.q.type === 'kmap' ? L.solve(m.q.vars, m.q.form === 'pos' ? range(1 << m.q.vars).filter(c => !m.q.ones.includes(c) && !m.q.xs.includes(c)) : m.q.ones, m.q.xs) : null; return `<li class="${m.right ? 'yes' : 'no'}"><details${m.right ? '' : ' open'}><summary><i>${ic(m.right ? 'check' : 'close')}</i><span>${fmt(m.q.type === 'fillBlanks' ? m.q.prompt.replace(/\[\[\d*\]\]/g, '…') : m.q.prompt)}</span>${pts ? `<b>${pts(m)}</b>` : ''}</summary><div>${m.q.ones && m.q.type !== 'choice' ? `<div class="maps">${D.map({ n: m.q.vars, on: m.q.ones, xs: m.q.xs, groups: s && s.constant === null ? s.answers[0].map(g => ({ cells: g.cells })) : [] })}</div>` : m.q.picture ? `<div class="maps">${U.visual(m.q.picture)}</div>` : ''}${m.right ? '' : `<p>Your answer: ${m.given || 'none'}</p>`}<p>Right answer: ${Quiz.answerLine(m.q)}</p>${m.say && !m.right ? `<p>${fmt(m.say)}</p>` : ''}${m.q.explanation ? `<p>${fmt(m.q.explanation)}</p>` : s && s.constant === null ? Quiz.solution(s, m.q.vars, L.LETTERS, m.q.form === 'pos') : ''}</div></details></li>`; }).join('')}</ol>`; }
function test(n) {
  const c = C.chapter(n); if (!c) return go('learn'); if (!C.open(n)) return go('chapter-' + n); const st = stage({ back: 'chapter-' + n }), T = S().tests[n]; st.where(''); st.progress(0);
  st.card.innerHTML = `${Fx.bit('happy', 92)}<h1>Test: ${esc(c.title)}</h1><p class="lead">Ten questions. With eight right answers you pass the chapter.</p><ul class="goals"><li>There are no hints, and you see the results at the end.</li><li>Take as much time as you like.</li><li>If you miss it, you see what to repeat, and the next test has other questions.</li></ul>${T && T.last && T.last.weak.length && !C.passed(n) ? `<div class="note care"><b>Before you try again</b><p>These lessons will help: ${T.last.weak.map(id => `<a href="#${lessonHref(id)}">${fmt(C.lesson(id).title)}</a>`).join(', ')}.</p></div>` : ''}`; st.fresh();
  st.buttons([{ label: 'Start the test', go: true, do: () => Fx.wipe(() => silent(C.testFor(n), st, { done: m => Fx.wipe(() => end(m)) })) }]);
  function end(marks) {
    const r = C.finishTest(n, marks), good = marks.filter(m => m.right).length; st.progress(1); st.where('Result');
    const win = r.pass ? `<div class="winbox"><div class="wintile"><span class="rays"></span>${n}</div><h1>${r.first ? `Chapter ${n} is passed` : 'Passed again'}</h1><p class="lead"><b class="pc">0%</b>, ${good} of ${marks.length} right. Your grade is <b>${r.grade}</b>.</p>${scoreTiles(marks)}${n < C.LAST ? `<a class="next-key" href="#chapter-${n + 1}" style="color:inherit;text-decoration:none"><i>${n + 1}</i><span><b>${esc(C.chapter(n + 1).title)}</b><br><small>comes next</small></span></a>` : '<p>You have finished the whole course.</p>'}<p class="small">A short review will wait for you tomorrow.</p></div>`
      : `<div class="score">${Fx.bit('think', 110)}<div><h1>Not yet</h1><p class="lead">${good} of ${marks.length} right, <b class="pc">0%</b>. You need ${C.PASS}%.</p>${scoreTiles(marks)}</div></div>${r.weak.length ? `<div class="note care"><b>Repeat these lessons</b><ul>${r.weak.map(id => `<li><a href="#${lessonHref(id)}">${fmt(C.lesson(id).title)}</a></li>`).join('')}</ul><p>The next test will have other questions.</p></div>` : ''}`;
    st.card.innerHTML = `${win}<h2>Your answers</h2>${reviewList(marks)}`; st.fresh(); Fx.count($('.pc', st.card), r.percent, '%'); if (r.pass) Fx.rain(r.first ? 3400 : 1800);
    st.buttons(r.pass ? [{ label: 'Report card', quiet: true, do: () => go('report') }, n < C.LAST ? { label: `Open chapter ${n + 1}`, go: true, do: () => go('chapter-' + (n + 1)) } : { label: 'Practise more', go: true, do: () => go('practice') }] : [{ label: 'Try again', do: () => { test(n); } }, { label: r.weak.length ? `Repeat lesson ${r.weak[0]}` : 'Back to the chapter', go: true, do: () => go(r.weak.length ? lessonHref(r.weak[0]) : 'chapter-' + n) }]);
  }
}
const scoreTiles = marks => `<div class="stiles" aria-hidden="true">${marks.map((m, i) => `<i class="${m.right ? 'on' : ''}" style="--i:${i}">${m.right ? 1 : 0}</i>`).join('')}</div>`;
function review(n) {
  const c = C.chapter(n); if (!c || !S().review[n]) return go('learn'); const st = stage({ back: 'learn' }), list = C.reviewFor(n); let k = 0, right = 0; st.where(`Review: chapter ${n}`);
  (function turn() { st.progress(k / list.length); if (k >= list.length) { C.finishReview(n, right === list.length); const r = S().review[n]; st.card.innerHTML = `<div class="fin"><h1>${right === list.length ? 'You still know it' : 'Good that you looked again'}</h1><p class="lead">${right} of ${list.length} right. ${r.due ? `The next review comes on ${new Date(r.due + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}.` : 'This chapter needs no more reviews.'}</p></div>`; st.fresh(); const more = C.due()[0]; return st.buttons([more ? { label: `Review chapter ${more}`, go: true, do: () => go('review-' + more) } : { label: 'Back to the course', go: true, do: () => go('learn') }]); } const q = list[k++]; ask(q, { st, done: (_, ok) => { if (ok) right++; turn(); } }); })();
}

/* ---------- Finding the starting point ---------- */
function start() {
  const st = stage({ back: S().begun ? 'learn' : 'home' }); st.where(''); st.progress(0);
  st.card.innerHTML = `<h1>Where should you start?</h1><p class="lead">Is all of this new to you? Then start at the beginning. If you know some of it, a few questions will find the right chapter.</p><div class="choices"><button type="button" class="bigpick" data-w="new">${Fx.bit('wow', 74)}<b>This is new to me</b><span>Start with chapter 1. You need no knowledge at all.</span></button><button type="button" class="bigpick" data-w="check">${Fx.bit('think', 74)}<b>I know a little</b><span>Answer up to 12 short questions. It stops as soon as it knows enough.</span></button></div>`; st.fresh(); st.buttons([]);
  st.card.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; st.card.onclick = null; if (b.dataset.w === 'new') { C.placeAt(1); return go(lessonHref((C.nextLesson(C.current()) || C.chapter(1).lessons[0]).id)); } run(); };
  function run() {
    const T = C.levelCheck(); let asked = 0; document.body.classList.add('testing');
    (function turn() {
      if (T.end) return result(T); const q = T.question(), secs = clock(); st.progress(T.at / T.names.length); st.where(T.names[T.at]); st.card.innerHTML = '<div class="qhost"></div>'; st.fresh();
      const answer = sure => { if (!A.ready()) return; const r = A.mark(); if (r.retry) return st.say('tip', esc(r.say)); C.record(Object.assign({}, q, { lesson: '' }), { right: r.right, secs: secs(), hints: 0 }); asked++; T.answer(r.right ? sure ? 'sure' : 'unsure' : 'wrong'); turn(); };
      const A = Quiz.mount($('.qhost', st.card), q, { change: () => bar(), enter: () => answer(true) }), bar = () => st.buttons([{ label: 'I do not know this', quiet: true, do: () => { asked++; T.answer('none'); turn(); } }, { label: 'I guessed', off: !A.ready(), do: () => answer(false) }, { label: 'I am sure', go: true, off: !A.ready(), do: () => answer(true) }]); bar(); if (A.focus && innerWidth > 800) A.focus();
    })();
  }
  function result(T) {
    const n = T.end, c = C.chapter(n); document.body.classList.remove('testing'); st.progress(1); st.where('Your level'); S().answers = []; st.card.innerHTML = `<h1>Start with chapter ${n}</h1><p class="lead">${esc(c.title)}. ${n > 1 ? 'You already know what comes before it. All chapters are open, so you can always look something up.' : 'You begin at the very start, and every step is explained.'}</p><ol class="levels">${T.names.map((x, i) => `<li class="${i < T.at ? 'on' : ''}" style="--i:${i}"><i>${i < T.at ? 1 : 0}</i>${x}</li>`).join('')}</ol>`; st.fresh();
    st.buttons([...(n > 1 ? [{ label: 'Start at chapter 1 instead', quiet: true, do: () => { C.placeAt(1); go('chapter-1'); } }] : []), { label: `Open chapter ${n}`, go: true, do: () => { C.placeAt(n); go('chapter-' + n); } }]);
  }
}

/* ---------- Practice, exam, daily puzzle ---------- */
const KINDS = [['map', 'Solve a map', 'Group the 1s and write the answer', [2, 3, 4, 5, 6]], ['xs', 'Maps with Xs', 'Some cells do not matter', [3, 4, 5, 6]], ['pos', 'Group the zeros', 'Find the shortest POS answer', [3, 4, 5]], ['read', 'Read one group', 'Which term does it give?', [3, 4, 5, 6]], ['fault', 'Find the mistake', 'Someone solved it wrongly', [3, 4]], ['qm', 'QM method', 'Join rows, then choose', [3, 4]], ['fill', 'Fill the map', 'From a rule to the cells', [3, 4]], ['laws', 'Choose the law', 'Shorten a rule with algebra', [3, 4]], ['number', 'Binary numbers', 'Change them back and forth', null]];
const READ = { 3: ['6.3', '6.4', '6.5'], 4: ['7.4', '7.5'], 5: ['9.4'], 6: ['10.4'] }, any = a => a[Math.floor(Math.random() * a.length)];
const kindQ = (k, n) => k === 'map' ? Make.mapQ(n, { easy: n < 4, max: n > 4 ? 3 : 4 }) : k === 'xs' ? Make.mapQ(n, { xs: 1, max: n > 4 ? 3 : 4 }) : k === 'pos' ? Make.mapQ(n, { pos: 1, max: 3 }) : k === 'read' ? Make.make(any(READ[n])) : k === 'fault' ? Make.brokenQ(n) : k === 'qm' ? Make.qmQ(n) : k === 'fill' ? Make.make(n === 3 ? '6.2' : '7.2') : Make.make(any(['1.3', '1.5', '1.6', '1.7', '3.2']));
let kindN = { map: 4, xs: 4, pos: 4, read: 4, fault: 4, qm: 3, fill: 4, laws: 3 };
function practice() {
  const wrong = S().answers.filter(a => !a.right && a.l && C.open(C.chapterOf(a.l))).map(a => a.l), weak = [...new Set(wrong.reverse())].filter(id => Make.has(id)).slice(0, 3);
  main.innerHTML = `${sub('practice')}<section class="wrap"><h1>Practice</h1><p class="lead">Choose what you want to train. There is always a new question, and nothing here counts for your grade.</p>${weak.length ? `<div class="note keep"><b>This went wrong lately</b><p>${weak.map(id => `<a class="btn" href="#train-${id.replace('.', '-')}">${fmt(C.lesson(id).title)}</a>`).join(' ')}</p></div>` : ''}<ul class="kinds">${KINDS.map(([k, t, d, ns]) => `<li><div><b>${t}</b><span>${d}</span></div>${ns ? `<div class="seg" role="group" aria-label="Letters">${ns.map(n => `<button type="button" data-kn="${k}:${n}" class="${kindN[k] === n ? 'on' : ''}" aria-pressed="${kindN[k] === n}">${n}</button>`).join('')}<span>letters</span></div>` : '<span></span>'}<button type="button" class="btn go" data-kind="${k}">Start</button></li>`).join('')}</ul></section>`;
  main.onclick = e => { const a = e.target.closest('[data-kn]'), b = e.target.closest('[data-kind]'); if (a) { const [k, n] = a.dataset.kn.split(':'); kindN[k] = +n; $$(`[data-kn^="${k}:"]`).forEach(x => { x.classList.toggle('on', x === a); x.setAttribute('aria-pressed', x === a); }); } if (b) { main.onclick = null; const k = b.dataset.kind, n = kindN[k]; if (k === 'laws') return lawGame(n > 3 ? 2 : 0); endless(() => kindQ(k, n), KINDS.find(x => x[0] === k)[1]); } };
}
function endless(make, title) { const st = stage({ back: 'practice' }), marks = []; $('.shead a', main).onclick = e => { if (location.hash === '#practice') { e.preventDefault(); route(); } }; (function turn() { st.where(`${title}: ${marks.filter(Boolean).length} of ${marks.length} right`); st.progress(marks.length % 10 / 10); ask(make(), { st, done: (_, ok) => { marks.push(ok); turn(); } }); })(); }
function lawGame(level) {
  const st = stage({ back: 'practice' }); let won = 0, all = 0; $('.shead a', main).onclick = e => { e.preventDefault(); route(); };
  (function turn() { st.where(`Choose the law: ${won} of ${all} without a slip`); st.progress(all % 10 / 10); st.card.innerHTML = '<div class="lawhost"></div>'; st.fresh(); const p = Algebra.puzzle(level), g = Laws.game($('.lawhost', st.card), { n: p.n, parts: p.parts, done: slips => { all++; if (!slips) won++; const [b] = st.buttons([{ label: 'Next one', go: true, do: turn }]); b.focus({ preventScroll: true }); } }); st.buttons([{ label: `${ic('bulb')} Hint`, quiet: true, do: () => g.hint() }, { label: 'Another one', do: turn }]); })();
}
function train(id) { const l = C.lesson(id); if (!l || !Make.has(id) || !C.open(C.chapterOf(id))) return go('practice'); endless(() => Make.make(id), clean(l.title)); }

const EXAMS = { short: { n: 5, min: 10, name: 'Short', say: '5 questions in 10 minutes' }, full: { n: 10, min: 25, name: 'Full', say: '10 questions in 25 minutes' }, hard: { n: 6, min: 30, name: 'Hard', say: '6 questions in 30 minutes, with 5 letters and the QM method' } };
function examList(k) { return k === 'short' ? [kindQ('read', 4), kindQ('map', 3), kindQ('map', 4), kindQ('xs', 4), kindQ('fault', 4)] : k === 'full' ? [Make.make('3.2'), kindQ('read', 3), kindQ('fill', 4), kindQ('map', 3), kindQ('map', 4), kindQ('fault', 4), kindQ('xs', 4), kindQ('pos', 4), kindQ('map', 4), kindQ('xs', 4)] : [kindQ('read', 5), kindQ('map', 4), kindQ('xs', 4), kindQ('pos', 4), kindQ('qm', 3), kindQ('map', 5)]; }
function exam() {
  main.innerHTML = `${sub('exam')}<section class="wrap narrow"><h1>Timed exam</h1><p class="lead">Like in class: the clock runs, and there are no hints. Maps are marked by step, so good groups earn marks even if the rule is wrong.</p><div class="choices three">${Object.entries(EXAMS).map(([k, x]) => `<button type="button" class="bigpick" data-ex="${k}"><b>${x.name}</b><span>${x.say}</span></button>`).join('')}</div></section>`;
  main.onclick = e => { const b = e.target.closest('[data-ex]'); if (b) { main.onclick = null; sit(b.dataset.ex); } };
}
function sit(k) {
  const X = EXAMS[k], list = examList(k), st = stage({ back: 'exam' }), endAt = Date.now() + X.min * 60000; let run = null, at = 0, over = false; $('.shead a', main).onclick = e => { e.preventDefault(); clearInterval(tick); route(); };
  const show = () => { const s = Math.max(0, Math.round((endAt - Date.now()) / 1000)); st.where(`${at + 1} of ${list.length} <b class="time${s < 60 ? ' low' : ''}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>`); if (!s && !over) end(run.marks, true); }, tick = setInterval(show, 1000); leave = () => clearInterval(tick);
  run = silent(list, st, { where: i => { at = i; setTimeout(show); return ''; }, done: m => end(m) });
  function end(marks, late) {
    over = true; clearInterval(tick); document.body.classList.remove('testing'); marks = marks.slice(); list.slice(marks.length).forEach(q => marks.push({ q, right: false, given: '', points: 0 })); const worth = m => m.q.type === 'kmap' || m.q.type === 'qm' ? 4 : 2, got = m => m.right ? worth(m) : m.points || 0, total = marks.reduce((t, m) => t + worth(m), 0), sum = marks.reduce((t, m) => t + got(m), 0), p = Math.round(100 * sum / total); S().exams = [...(S().exams || []), { k, p, d: C.day() }].slice(-20); C.save();
    st.progress(1); st.where('Result'); st.card.innerHTML = `<div class="score ${p >= C.PASS ? 'pass' : ''}">${scoreTiles(marks)}<div><h1>${sum} of ${total} marks</h1><p class="lead">${late ? 'The time is over. ' : ''}That is ${p}%.</p></div></div><h2>Marks for each question</h2>${reviewList(marks, m => `${got(m)} of ${worth(m)}`)}`; st.fresh(); st.buttons([{ label: 'Another exam', go: true, do: () => route() }]);
  }
}
function daily() {
  const d = C.day(), P = C.daily(d), done = S().daily[d], run = (() => { let k = 0, x = done ? d : C.later(d, -1); while (S().daily[x]) { k++; x = C.later(x, -1); } return k; })();
  main.innerHTML = `${sub('daily')}<section class="wrap narrow"><h1>Puzzle of ${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h1><p class="lead">${esc(P.name)}. ${run > 1 ? `You have solved ${run} days in a row.` : 'A new map comes every day.'}</p><div class="dhost"></div><div class="feedback" role="status"></div><div class="acts2 dacts"></div></section>`;
  const A = Quiz.mount($('.dhost'), P.q, {}), fb = $('.feedback', main), bar = $('.dacts', main), end = (right, now) => { A.lock(right); if (right && now) Fx.rain(1800); fb.className = 'feedback ' + (right ? 'good' : ''); fb.innerHTML = `<b>${right ? 'Solved.' : 'One shortest answer:'}</b> <span class="t">Y = ${esc(P.q.answer)}</span>${A.solution()}`; bar.innerHTML = link('practice', 'Practise more') + '<button type="button" class="btn quiet" data-d="open">Open it in the calculator</button>'; };
  Guide.fresh(); if (done) return end(true), bar.onclick = act; bar.innerHTML = '<button type="button" class="btn go" data-d="check">Check</button><button type="button" class="btn" data-d="hint">Hint</button><button type="button" class="btn quiet" data-d="show">Show the answer</button>'; bar.onclick = act;
  function act(e) { const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d; if (k === 'hint') return A.hint(); if (k === 'open') { Calc.use(P.q); return go('calculator'); } if (k === 'show') return end(false); const r = A.ready() ? A.mark() : { say: 'Draw your groups and write the rule. Then press Check.' }; if (r.right) { S().daily[d] = 1; C.save(); end(true, true); } else { fb.className = 'feedback bad'; fb.textContent = r.say; } }
}

/* ---------- Report card, words, folding ---------- */
const MISTAKES = { small: 'Groups that could be bigger', zero: 'Groups that cover a 0', left: 'Cells that were left out', extra: 'Groups that are not needed', block: 'Groups that are not a full block', longer: 'Answers that could be shorter', read: 'Reading the letters of a group', rule: 'Writing the rule' };
function report() {
  const ps = C.CH.filter(c => C.passed(c.id)), avg = ps.length ? Math.round(ps.reduce((t, c) => t + C.best(c.id), 0) / ps.length) : 0, cnt = {}; S().answers.forEach(a => { if (MISTAKES[a.m]) cnt[a.m] = (cnt[a.m] || 0) + 1; }); const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3), ex = (S().exams || []).slice(-3).reverse();
  main.innerHTML = `${sub('report')}<section class="wrap narrow"><h1>Report card</h1><label class="namef">Name<input id="report-name" value="${esc(S().name)}" maxlength="60" autocomplete="off" placeholder="Write your name"></label><p class="lead">${ps.length ? `${ps.length} of ${C.LAST} chapters passed, with ${avg}% on average.` : 'No chapter is passed yet. Your grades will appear here.'}</p>
    <div class="scroll"><table class="report"><thead><tr><th>Chapter</th><th>Best test</th><th>Tries</th><th>Grade</th></tr></thead><tbody>${C.CH.map(c => { const T = S().tests[c.id], s = status(c.id); return `<tr class="${s}"><td><a href="#chapter-${c.id}">${c.id}. ${esc(c.title)}</a></td><td>${T ? `<span class="pb"><i style="width:${C.best(c.id)}%"></i></span>${C.best(c.id)}%` : ''}</td><td>${T ? T.tries : ''}</td><td><b>${T ? C.grade(C.best(c.id)) : s === 'known' ? 'Skipped' : ''}</b></td></tr>`; }).join('')}</tbody></table></div>
    <p class="small">A+ is 100%, A is 90% or more, and B is 80% or more.</p>${top.length ? `<h2>Watch out for these</h2><ul>${top.map(([k, v]) => `<li>${MISTAKES[k]}, ${plural(v, 'time')} lately</li>`).join('')}</ul>` : ''}${ex.length ? `<h2>Last exams</h2><ul>${ex.map(x => `<li>${EXAMS[x.k].name}: ${x.p}%</li>`).join('')}</ul>` : ''}<div class="acts2"><button type="button" class="btn" id="copy-report">${ic('copy')} Copy as text</button></div></section>`;
  $('#report-name').oninput = e => { S().name = e.target.value; C.save(); }; $('#copy-report').onclick = () => U.copy(`${S().name || 'My'} K-map report card\n${C.CH.map(c => `${c.id}. ${c.title}: ${S().tests[c.id] ? `${C.best(c.id)}%, ${C.grade(C.best(c.id))}` : status(c.id) === 'known' ? 'skipped' : 'open'}`).join('\n')}`, 'Report');
}
function words() {
  main.innerHTML = `${sub('words')}<section class="wrap narrow"><h1>Words</h1><label class="find">Find a word<input id="word-find" type="search" autocomplete="off" placeholder="minterm"></label><dl class="words">${CONTENT.words.slice().sort((a, b) => a.w.localeCompare(b.w)).map(w => `<div data-w="${esc((w.w + ' ' + w.m).toLowerCase())}"><dt>${esc(w.w)}</dt><dd>${fmt(w.m)}${w.l && C.open(C.chapterOf(w.l)) ? ` <a href="#${lessonHref(w.l)}">Lesson ${w.l}</a>` : ''}</dd></div>`).join('')}</dl><p class="none" hidden>No word like that. Try fewer letters.</p></section>`;
  $('#word-find').oninput = e => { const q = e.target.value.trim().toLowerCase(); let k = 0; $$('[data-w]').forEach(x => { x.hidden = !x.dataset.w.includes(q); if (!x.hidden) k++; }); $('.none').hidden = !!k; };
}

/* ---------- Settings ---------- */
function settings() {
  const s = S().set, seg = (key, list) => `<div class="seg wide" role="group">${list.map(([v, t]) => `<button type="button" data-do="${key}:${v}" class="${String(s[key]) === v ? 'on' : ''}" aria-pressed="${String(s[key]) === v}">${t}</button>`).join('')}</div>`; let sure = false;
  U.dialog('Settings', `<h3>Look</h3>${seg('look', [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Same as device']])}<h3>Amount of practice</h3><p class="small">Automatic follows your own answers and pace.</p>${seg('amount', [['auto', 'Automatic'], ['short', 'Less'], ['long', 'More']])}<h3>Movement</h3>${seg('calm', [['false', 'Normal'], ['true', 'Calm']])}${Say.can ? `<h3>Reading aloud</h3>${seg('read', [['false', 'When I press the loudspeaker'], ['true', 'Every card']])}<h3>Reading speed</h3>${seg('rate', [['0.8', 'Slow'], ['1', 'Normal'], ['1.25', 'Fast']])}` : ''}<div data-install hidden><h3>App</h3><button type="button" class="btn">${ic('down')} Install app</button></div><h3>Your progress</h3><p class="small">It is kept in this browser only. Copy it to move it to another device.</p><div class="acts2"><button type="button" class="btn" data-do="backup">${ic('copy')} Copy progress</button><button type="button" class="btn" data-do="paste">Paste progress</button><button type="button" class="btn danger" data-do="reset">Start all over</button></div><div class="pastebox" hidden><label>Paste the copied text<textarea id="paste-text" rows="4" spellcheck="false"></textarea></label><button type="button" class="btn go" data-do="use">Use this progress</button><p class="err" role="alert"></p></div>`, { ready: Install.paint, on: (k, b, d) => {
    if (k === 'backup') return U.copy(JSON.stringify(S()), 'Progress'); if (k === 'paste') { $('.pastebox', d).hidden = false; return $('#paste-text').focus(); }
    if (k === 'use') { try { const o = JSON.parse($('#paste-text').value); if (!o || o.v !== 1 || typeof o.tests !== 'object' || typeof o.done !== 'object') throw 0; C.load(o); C.save(); applySettings(); d.close(); route(); U.toast('Your progress is back'); } catch (_) { $('.err', d).textContent = 'This is not a progress text. Copy it again from the other device.'; } return; }
    if (k === 'reset') { if (!sure) { sure = true; b.textContent = 'Tap again to delete all progress'; return; } C.reset(); applySettings(); d.close(); go('home'); return U.toast('Everything is back at the start'); }
    const [key, v] = k.split(':'); s[key] = v === 'true' ? true : v === 'false' ? false : v; C.save(); applySettings(); $$(`[data-do^="${key}:"]`, d).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  } });
}

/* ---------- Which page? ---------- */
const PAGES = { '': home, home, learn, lessons, missions, calculator: () => Calc.open(main), check: () => Calc.open(main, 'try'), start, practice, exam, daily, report, words };
function route() {
  if (leave) leave(); leave = null; Guide.page(); Calc.stop(); if (stopClock) stopClock(); stopClock = null; watch.disconnect(); document.body.classList.remove('focus'); $$('.rain,.spark').forEach(x => x.remove()); for (const k of ['onclick', 'onkeydown', 'onpointerover']) main[k] = null; const d = $('#dialog'); if (d.open) d.close();
  const h = location.hash.slice(1), m = /^(chapter|lesson|test|review|train)-(\d+)(?:-(\d+))?$/.exec(h); main.className = '';
  if (m) ({ chapter: () => chapter(+m[2]), lesson: () => lesson(`${m[2]}.${m[3]}`), test: () => test(+m[2]), review: () => review(+m[2]), train: () => train(`${m[2]}.${m[3]}`) })[m[1]](); else if (h.startsWith('mission-')) leave = Missions.open(h.slice(8), main, go) || null; else (PAGES[h] || home)();
  const at = h === 'calculator' || h === 'check' ? '#calculator' : h.startsWith('mission') ? '#missions' : h === 'practice' || h.startsWith('train') ? '#practice' : !h || h === 'home' ? '' : h === 'lessons' ? '#lessons' : '#learn'; $$('.top nav a,.dock a').forEach(a => { const y = a.hash === at || (at === '#practice' && a.hash === '#learn' && a.closest('.top')) || (at === '#lessons' && a.hash === '#learn' && a.closest('.dock')); y ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  Install.paint(); const t = $('h1', main); document.title = `${t && h && h !== 'home' ? t.textContent + ' | ' : ''}K-maps from zero`; scrollTo(0, 0);
}
addEventListener('hashchange', route); $('#open-set').onclick = settings; $('#open-look').onclick = () => { S().set.look = root.dataset.theme === 'light' ? 'dark' : 'light'; C.save(); applySettings(); }; let wide = innerWidth > 640; addEventListener('resize', () => { const w = innerWidth > 640; if (w !== wide && /^#(calculator|check)$/.test(location.hash)) Calc.redraw(); wide = w; });
window.App = { go, settings, next: nextStep };
applySettings(); route();
})();
