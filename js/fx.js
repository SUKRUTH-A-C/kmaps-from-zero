/* Joy: Bit the lamp, sparks, light rain, numbers that count up. Everything rests in calm mode. */
(function () {
'use strict';
const calm = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches, pick = a => a[Math.floor(Math.random() * a.length)], HUES = ['--lit', '--g0', '--g1', '--g2', '--g3', '--go'], css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const MOUTH = { happy: 'M40 66q10 9 20 0', cheer: 'M38 62q12 18 24 0z', think: 'M43 68q7 -4 14 0', sad: 'M41 70q9 -8 18 0', wow: 'M50 62a5 6 0 100 12a5 6 0 100 -12z', sleep: 'M45 68h10' };
/* Bit is a small lamp. He is lit when things go well. mood: happy, cheer, think, sad, wow, sleep */
function bit(mood, size) {
  mood = mood || 'happy'; return `<svg class="bit ${mood}" viewBox="0 0 100 116" style="--s:${size || 88}px" aria-hidden="true"><ellipse cx="50" cy="110" rx="30" ry="4.5" class="shade"/><g class="body"><path d="M32 92v11M68 92v11" class="leg"/><path d="M16 58q-12 4 -11 15" class="arm l"/><path d="M84 58q12 4 11 15" class="arm r"/><path d="M50 18V9" class="wire"/><circle cx="50" cy="6" r="4.6" class="tip"/><rect x="14" y="24" width="72" height="72" rx="20" class="side"/><rect x="14" y="17" width="72" height="72" rx="20" class="face"/><path d="M31 22.500h38" class="gloss"/><g class="eyes"><g class="eye"><ellipse cx="37" cy="48" rx="8" ry="9.500"/><circle cx="37" cy="48" r="4.300" class="pupil"/></g><g class="eye"><ellipse cx="63" cy="48" rx="8" ry="9.500"/><circle cx="63" cy="48" r="4.300" class="pupil"/></g></g><path d="${MOUTH[mood]}" class="mouth"/></g></svg>`;
}
/* His eyes follow the pointer. */
let look = 0; addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || look || calm()) return; look = requestAnimationFrame(() => { look = 0; document.querySelectorAll('.bit').forEach(b => { const r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .42, d = Math.hypot(x, y) || 1, k = Math.min(3.6, d / 40); b.style.setProperty('--ex', (x / d * k).toFixed(2) + 'px'); b.style.setProperty('--ey', (y / d * k).toFixed(2) + 'px'); }); }); }, { passive: true });

/* A few sparks that jump out of something. */
function burst(from, o) {
  if (calm() || !from) return; o = o || {}; const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < (o.count || 14); i++) { const s = document.createElement('i'), a = Math.random() * Math.PI * 2, d = (o.far || 70) * (.5 + Math.random() * .8), z = 5 + Math.random() * 8; s.className = 'spark'; s.style.cssText = `left:${cx}px;top:${cy}px;width:${z}px;height:${z}px;background:var(${pick(HUES)})`; document.body.append(s); s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 26}px)) rotate(${Math.random() * 300}deg) scale(.2)`, opacity: 0 }], { duration: 620 + Math.random() * 380, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => s.remove(); }
}
/* Lit keys that rain down after a win. */
function rain(ms) {
  if (calm()) return; const c = document.createElement('canvas'); c.className = 'rain'; document.body.append(c); const x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, col = HUES.map(css), P = Array.from({ length: Math.min(130, W / 8) }, () => ({ x: Math.random() * W, y: -40 - Math.random() * H * .9, s: 9 + Math.random() * 15, v: 150 + Math.random() * 230, w: Math.random() * 6, r: Math.random() * 6, q: (Math.random() - .5) * 7, c: pick(col), d: pick(['1', '0', '', '', '1']) })), t0 = performance.now(), end = ms || 2600; let last = t0;
  (function go(now) { const dt = Math.min(.05, (now - last) / 1000), t = now - t0; last = now; x.clearRect(0, 0, W, H); x.globalAlpha = Math.max(0, Math.min(1, (end - t) / 500)); P.forEach(p => { p.y += p.v * dt; p.r += p.q * dt; x.save(); x.translate(p.x + Math.sin(p.w + t / 420) * 22, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.w + t / 260) * .45 + .55); x.fillStyle = p.c; x.beginPath(); x.roundRect ? x.roundRect(-p.s / 2, -p.s / 2, p.s, p.s, p.s / 4) : x.rect(-p.s / 2, -p.s / 2, p.s, p.s); x.fill(); if (p.d && p.s > 14) { x.fillStyle = '#04122e'; x.font = `700 ${p.s * .66}px Lexend, sans-serif`; x.textAlign = 'center'; x.fillText(p.d, 0, p.s * .24); } x.restore(); }); if (t < end) requestAnimationFrame(go); else c.remove(); })(t0);
}
/* Counts a number up on the page. */
function count(el, to, after) { const s = after || ''; if (calm()) { el.textContent = to + s; return; } const t0 = performance.now(); (function go(now) { const q = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - q, 4); el.textContent = Math.round(to * e) + s; if (q < 1 && el.isConnected) requestAnimationFrame(go); })(t0); }
/* Shows things as they come into view. */
let io = null; function reveal(root) { const a = [...root.querySelectorAll('[data-in-view]')]; if (io) io.disconnect(); if (calm() || !window.IntersectionObserver) return a.forEach(x => x.classList.add('seen')); io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); a.forEach(x => io.observe(x)); }
/* A wall of keys that closes and opens again between two scenes. */
function wipe(run) {
  if (calm() || document.querySelector('.wipe')) return run(); const w = document.createElement('div'); w.className = 'wipe'; w.innerHTML = Array.from({ length: 16 }, (_, i) => { const r = i >> 2, c = i & 3, step = r % 2 ? r * 4 + 3 - c : i; return `<i style="--k:${step}"></i>`; }).join(''); document.body.append(w);
  setTimeout(() => { run(); w.classList.add('out'); setTimeout(() => w.remove(), 620); }, 480);
}
/* A short tap that the hand can feel, on phones that can do it. */
const buzz = ms => { if (!calm() && navigator.vibrate) try { navigator.vibrate(ms || 8); } catch (_) { /* not allowed */ } };
/* The 3D files come only when a page needs them, and never if the visitor wants to save data. */
let three = null; const load3D = () => three || (three = new Promise((ok, no) => { if (window.THREE && window.Board3D) return ok(); if (navigator.connection && navigator.connection.saveData) return no(); const L3 = ['vendor/three', 'gl', 'scene', 'journey', 'board']; let left = L3.length; L3.forEach(n => { const s = document.createElement('script'); s.src = `js/${n}.js`; s.async = false; s.onload = () => { if (!--left) ok(); }; s.onerror = no; document.head.append(s); }); }));
window.Fx = { buzz, load3D, calm, bit, burst, rain, count, reveal, wipe };
})();
