/* What both 3D scenes share: the picture loop, studio light, rounded shapes and the glowing floor. */
(function () {
'use strict';
const range = Logic.range, lite = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
/* A value that glides to its goal without a jerk, however fast or slow the pictures come. */
function spring(v, speed) { let x = v, d = 0; return { get v() { return x; }, set v(y) { x = y; d = 0; }, to(goal, dt) { const w = speed, k = 1 + w * dt + .48 * w * w * dt * dt + .235 * w * w * w * dt * dt * dt, c = x - goal, t = (d + w * c) * dt; d = (d - w * t) / k; x = goal + (c + t) / k; return x; } }; }

function stage(host, o) {
  const T = window.THREE; if (!T) return null; let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (_) { return null; }
  const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 160), C = {}; host.append(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
  let w = 1, h = 1, budget = lite ? 9e5 : innerWidth < 760 ? 1.1e6 : 2.3e6, raf = 0, last = 0, clock = 0, seen = true, dead = false, n = 0, sum = 0, env = null, still = !!o.calm;
  const ratio = () => Math.max(.6, Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (w * h))));
  function size() { w = host.clientWidth || 600; h = host.clientHeight || 500; R.setPixelRatio(ratio()); R.setSize(w, h, false); cam.aspect = w / h; o.size && o.size(w, h); cam.updateProjectionMatrix(); }
  /* The studio: soft boxes of light that show up as highlights on the keys and the metal. */
  function light() {
    const E = new T.Scene(), lamp = (x, y, z, sx, sy, sz, c, k) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); E.add(m); }, room = new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: C.dark ? 0x05070f : 0xb9c9ea, side: T.BackSide })); E.add(room);
    if (C.dark) { lamp(0, 10, 4, 9, .2, 4, 0xdfe9ff, 9); lamp(-10, 2, 5, .2, 5, 6, 0x2f7bff, 9); lamp(10, 1, 4, .2, 4, 6, 0xff3dc8, 5); lamp(0, 5, 11, 7, .5, .2, 0xffffff, 10); lamp(-6, -6, 9, 3, 3, .2, 0x22d8ff, 1.6); }
    else { lamp(0, 11, 2, 14, .2, 9, 0xffffff, 5); lamp(-11, 3, 4, .2, 7, 8, 0xffffff, 2.6); lamp(11, 2, 4, .2, 6, 7, 0xcfe0ff, 2); lamp(0, 5, 11, 10, 2, .2, 0xffffff, 3); }
    const p = new T.PMREMGenerator(R), t = p.fromScene(E, .035); if (env) env.dispose(); env = t; S.environment = t.texture; p.dispose(); E.traverse(m => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } });
  }
  function colours() { const css = getComputedStyle(document.documentElement), g = k => css.getPropertyValue(k).trim(), col = k => new T.Color(g(k)); Object.assign(C, { dark: document.documentElement.dataset.theme !== 'light', css: g, lit: col('--lit'), side: col('--lit-side'), off: col('--key'), glow: col('--glow'), go: col('--go'), ink: col('--ink'), tip: col('--tip'), bg: col('--bg'), n: range(8).map(i => col('--n' + i)) }); light(); o.colours && o.colours(C); }
  function frame(now) {
    raf = 0; if (dead) return; const dt = last ? Math.min(.05, (now - last) / 1000) : .016, gap = now - last; last = now; clock += dt; const busy = o.frame(dt, clock); R.render(S, cam);
    /* If the pictures come too slowly, use fewer points. The movement keeps its speed. */
    if (!still && gap < 300 && ++n > 12) { sum += gap; if (n === 52) { const ms = sum / 40; if (ms > 21 && budget > 3.2e5) { budget *= ms > 34 ? .5 : .72; size(); } n = sum = 0; if (ms > 40 && budget < 4.2e5) document.documentElement.classList.add('slow'); } }
    if (!still || busy) go();
  }
  const go = () => { if (!raf && !dead && seen && !document.hidden) raf = requestAnimationFrame(frame); }, wake = () => { if (!raf) last = 0; go(); }, vis = () => wake();
  const ro = new ResizeObserver(() => { size(); wake(); }), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }); document.addEventListener('visibilitychange', vis);
  return { T, R, S, cam, C, wake, /* Moves on by some seconds without drawing. */ skip(sec) { for (let i = 0; i < sec * 40; i++) { clock += .025; o.frame(.025, clock); } wake(); }, get w() { return w; }, get h() { return h; }, get still() { return still; }, get info() { return { ratio: R.getPixelRatio(), calls: R.info.render.calls, triangles: R.info.render.triangles }; },
    start() { colours(); size(); ro.observe(host); io.observe(host); wake(); if (document.fonts) document.fonts.ready.then(() => { if (!dead) { colours(); wake(); } }); }, colours() { colours(); wake(); },
    stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); S.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { ['map', 'emissiveMap', 'alphaMap'].forEach(k => x[k] && x[k].dispose()); x.dispose(); }); }); if (env) env.dispose(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); } };
}
/* A box with round edges. bend(p) may move each point. Points on the same spot are joined, so the light runs smoothly. */
function box(T, w, h, d, r, k, bend) {
  const g = new T.BoxGeometry(w, h, d, k[0], k[1], k[2]), p = g.attributes.position, ix = g.index.array, cl = (v, l) => Math.max(-l, Math.min(l, v)), map = new Map(), pos = [], idx = [], q = new T.Vector3(), c = new T.Vector3();
  const to = range(p.count).map(i => { q.fromBufferAttribute(p, i); c.set(cl(q.x, w / 2 - r), cl(q.y, h / 2 - r), cl(q.z, d / 2 - r)); q.sub(c); if (q.lengthSq() > 0) q.normalize().multiplyScalar(r); q.add(c); if (bend) bend(q); const key = `${q.x.toFixed(4)},${q.y.toFixed(4)},${q.z.toFixed(4)}`; let j = map.get(key); if (j === undefined) { j = pos.length / 3; map.set(key, j); pos.push(q.x, q.y, q.z); } return j; });
  for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], e = to[ix[i + 2]]; if (a !== b && b !== e && a !== e) idx.push(a, b, e); } g.dispose(); const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); G.setIndex(idx); G.computeVertexNormals(); return G;
}
/* A moulded key: wide at the foot, narrow at the top, with a soft hollow for the finger. */
const keycap = (T, w, d, k) => box(T, w, w, d, w * .15, k || [16, 16, 7], q => { const t = q.z / d + .5, s = 1 - .17 * t; q.x *= s; q.y *= s; if (t > .6) q.z -= Math.max(0, .045 * w - .24 * (q.x * q.x + q.y * q.y) / w) * (t - .6) / .4; });
/* The floor is an endless K-map whose cells light up in waves. */
function floor(st, far) {
  const T = st.T, U = { t: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Vector2() }, k: { value: 1 }, far: { value: far } }, m = new T.Mesh(new T.PlaneGeometry(far * 2.4, far * 2.4), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t, k, far; uniform vec3 a, b; uniform vec2 c; varying vec2 p; float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
      void main(){ vec2 g = p / 1.3, id = floor(g), f = abs(fract(g) - .5); float e = fwidth(g.x) + fwidth(g.y), box = 1. - smoothstep(.40 - e, .43 + e, max(f.x, f.y)), r = length(p - c), wave = pow(.5 + .5 * sin(r * .55 - t * 1.5 + h(id) * 1.7), 7.) * step(.45, h(id + 7.)), tw = pow(.5 + .5 * sin(t * (.4 + h(id)) + h(id + 3.) * 40.), 14.); float al = box * (.05 + .3 * wave + .32 * tw) * k * smoothstep(far, far * .22, r); gl_FragColor = vec4(mix(a, b, wave), al);\n#include <colorspace_fragment>
      }` })); m.rotation.x = -Math.PI / 2; m.renderOrder = -2; return { mesh: m, U };
}
/* A soft round light. */
function glowMap(T) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,.11)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
/* A glossy surface. Phones get the same colours with less work for each point. */
const skin = (T, o) => { if (!lite) return new T.MeshPhysicalMaterial(o); const q = Object.assign({}, o); delete q.clearcoat; delete q.clearcoatRoughness; return new T.MeshStandardMaterial(q); };
window.GL = { lite, skin, stage, spring, smooth, box, keycap, floor, glowMap };
})();
