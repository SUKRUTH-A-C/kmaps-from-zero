/* Algebra on the page: a solution that opens line by line, and a game where the learner picks the law. */
(function () {
'use strict';
const L = Logic, A = Algebra, D = Draw, U = UI, { $, $$, esc, ic } = U;
const term = (g, n, names) => L.term(g, n, names), line = (l, n, names, use) => `<div class="line">${l.parts ? l.parts.length ? l.parts.map((g, i) => `<span class="p${l.hue ? ' c' : ''}${use && use.includes(i) ? ' use' : ''}" data-p="${i}"${l.hue ? ` style="--c:${D.colour(l.hue[i])}"` : ''}>${esc(term(g, n, names))}</span>`).join('<span>+</span>') : '<span class="p">0</span>' : `<span class="p">${esc(l.text)}</span>`}</div>`;
const SORT = { name: 'Sort by groups', form: 'the same colours as on the map', why: 'Parts that belong to one group stand together.' };
/* s: the lines from Algebra */
function steps(host, s, n, names, out) {
  let k = 1; host.innerHTML = `<ol class="alg"><li><div class="small">${esc(out)} =</div>${line(s.lines[0], n, names)}</li></ol><div class="acts2"></div>`; const O = $('.alg', host), B = $('.acts2', host);
  const bar = () => { B.innerHTML = k < s.lines.length ? `<button type="button" class="btn go" data-l="next">Next step</button><button type="button" class="btn quiet" data-l="all">Show everything</button>` : `<p><b>Done.</b> The map gives the same answer: <b class="t">${esc(out)} = ${esc(s.end.map(g => term(g, n, names)).join(' + ') || '0')}</b></p>`; };
  const add = () => { const p = s.lines[k - 1], l = s.lines[k++], law = A.LAWS[l.law] || SORT; if (p.use) p.use.forEach(i => { const c = O.lastElementChild.querySelector(`[data-p="${i}"]`); if (c) c.classList.add('use'); }); O.insertAdjacentHTML('beforeend', `<li><p class="law"><b>${law.name}</b><span class="t">${esc(law.form)}</span><span>${law.why}</span></p>${line(l, n, names)}</li>`); };
  B.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === 'all') while (k < s.lines.length) add(); else add(); bar(); O.lastElementChild.scrollIntoView({ block: 'nearest', behavior: Fx.calm() ? 'auto' : 'smooth' }); const f = $('.btn', B); f && f.focus({ preventScroll: true }); }; bar();
}
/* The game. done(slips) runs when no shorter answer exists. */
function game(host, o) {
  const n = o.n, names = o.names || L.LETTERS, first = o.parts; let T = first.slice(), slips = 0, busy = false; const need = A.minimal(first, n);
  host.innerHTML = `<p class="ask">${o.title || 'Make it as short as you can. Which law helps now?'}</p><ol class="alg"><li>${line({ parts: T }, n, names)}</li></ol><div class="feedback" role="status"></div><div class="laws">${A.ORDER.map(k => `<button type="button" data-law="${k}"><b>${A.LAWS[k].name}</b><span class="t">${esc(A.LAWS[k].form)}</span></button>`).join('')}</div>`; const O = $('.alg', host), fb = $('.feedback', host);
  const no = { unite: 'No two parts differ in exactly one letter.', absorb: 'No part lies inside another part.', drop: 'No part has a letter that another part makes useless.', dup: 'No part is written twice.', extra: 'No part is already covered by two others.' };
  $('.laws', host).onclick = e => {
    const b = e.target.closest('[data-law]'); if (!b || busy) return; const law = b.dataset.law, m = A.find(T, law, n)[0];
    if (!m) { slips++; fb.className = 'feedback bad'; fb.innerHTML = `<b>Not here.</b> ${no[law]}`; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
    busy = true; m.use.forEach(i => { const c = O.lastElementChild.querySelector(`[data-p="${i}"]`); if (c) c.classList.add('use'); }); fb.className = 'feedback good'; fb.innerHTML = `<b>${A.LAWS[law].name}.</b> ${A.LAWS[law].why}`;
    setTimeout(() => { if (!host.isConnected) return; T = A.apply(T, m); busy = false; O.insertAdjacentHTML('beforeend', `<li>${line({ parts: T }, n, names)}</li>`); if (A.done(T, n, need)) { $('.laws', host).remove(); fb.innerHTML = `<b>That is the shortest answer.</b> ${slips ? '' : 'Every choice was right.'}`; O.lastElementChild.querySelectorAll('.p').forEach(p => p.classList.add('use')); Fx.burst(O.lastElementChild, { count: 24, far: 150 }); o.done && o.done(slips); } }, Fx.calm() ? 0 : 620);
  };
  return { hint() { const law = A.ORDER.find(l => A.find(T, l, n)[0]), m = A.find(T, law, n)[0]; fb.className = 'feedback'; fb.innerHTML = `Look at ${m.use.map(i => `<b class="t">${esc(term(T[i], n, names))}</b>`).join(' and ')}.`; } };
}
window.Laws = { steps, game };
})();
