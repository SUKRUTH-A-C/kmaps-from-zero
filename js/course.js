/* The rules of the course: what comes next, how much practice someone needs,
   tests with an 80% pass mark, and reviews. Progress is kept in this browser. */
(function (root) {
'use strict';
const KEY = 'kmaps-from-zero', PASS = 80, C = root.CONTENT, M = root.Make, CH = C.chapters, LAST = CH.length;
const LESSONS = CH.flatMap(c => c.lessons), lesson = id => LESSONS.find(l => l.id === id), chapterOf = id => +String(id).split('.')[0], chapter = n => CH[n - 1];
const blank = () => ({ v: 1, map: 2, start: 1, begun: false, done: {}, tests: {}, speed: [], answers: [], review: {}, daily: {}, used: [], where: null, name: '', solve: null, missions: {}, set: { look: 'dark', amount: 'auto', calm: false, read: false, rate: '1', met: false } });
let S = blank();
/* Progress saved while there was a chapter 10 on six letters: that chapter is dropped, and 11 to 16 move down to 10 to 15. */
function moveDown(o) {
  const ch = n => +n > 10 ? +n - 1 : +n, gone = id => /^T?10[.-]/.test(id), id = s => String(s).replace(/^(T?)(1[1-6])(?=[.-])/, (m, t, n) => t + ch(n));
  const ids = a => (a || []).filter(x => !gone(x)).map(id), byId = m => Object.fromEntries(Object.entries(m || {}).filter(([k]) => !gone(k)).map(([k, v]) => [id(k), v])), byCh = m => Object.fromEntries(Object.entries(m || {}).filter(([k]) => +k !== 10).map(([k, v]) => [ch(k), v]));
  const tests = byCh(o.tests); Object.values(tests).forEach(t => { t.used = ids(t.used); if (t.last) t.last.weak = ids(t.last.weak); });
  return Object.assign({}, o, { map: 2, start: ch(o.start || 1), done: byId(o.done), tests, review: byCh(o.review), used: ids(o.used), answers: (o.answers || []).filter(a => !gone(a.l)).map(a => Object.assign({}, a, { l: a.l ? id(a.l) : a.l })), where: o.where && !gone(o.where.id) ? { id: id(o.where.id), k: o.where.k } : null, solve: o.solve && o.solve.n > 5 ? null : o.solve });
}
function load(o) { if (o && o.v === 1 && !(o.map >= 2)) o = moveDown(o); const b = blank(); S = o && o.v === 1 ? Object.assign(b, o, { set: Object.assign(b.set, o.set) }) : b; }
try { load(JSON.parse(root.localStorage.getItem(KEY))); } catch (_) { /* nothing saved, or saving is blocked */ }
function save() { try { root.localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { /* the site works without saving */ } }

/* ---------- Dates ---------- */
const day = d => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const later = (s, k) => { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + k)); };

/* ---------- What comes next ----------
   Every chapter is open. The course only suggests an order: the first chapter that is not passed comes next. The level check may place someone further on. */
const best = n => S.tests[n] ? S.tests[n].best : 0;
const passed = n => best(n) >= PASS, known = n => !passed(n) && n < S.start, open = n => n >= 1 && n <= LAST;
const current = () => { for (let n = S.start; n <= LAST; n++) if (!passed(n)) return n; return LAST; };
const grade = p => p >= 100 ? 'A+' : p >= 90 ? 'A' : p >= 80 ? 'B' : 'Not yet';
const lessonsDone = n => chapter(n).lessons.filter(l => S.done[l.id]).length;
const nextLesson = (n, after) => { const a = chapter(n).lessons, k = a.findIndex(l => l.id === after); return a.slice(k + 1).find(l => !S.done[l.id]) || a.find(l => !S.done[l.id]) || null; };

/* ---------- Learning speed ----------
   Time is always compared with the learner's own usual time, never with other people. */
const NORMAL = { choice: 16, number: 20, shortText: 22, expression: 32, fillBlanks: 34, fillTable: 26, fillMap: 32, cellList: 36, qm: 200 }, MAPTIME = { 2: 35, 3: 50, 4: 75, 5: 120 };
const normal = q => q.type === 'kmap' ? MAPTIME[q.vars] : NORMAL[q.type] || 30;
const middle = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length ? s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 : 1; };
const own = () => S.speed.length > 2 ? Math.min(2.5, Math.max(.5, middle(S.speed))) : 1;
/* How much practice: 'short', 'normal' or 'long'. The learner can also choose it in the settings. */
function amount() {
  if (S.set.amount !== 'auto') return S.set.amount; const a = S.answers.slice(-12); if (a.length < 5) return 'normal';
  const right = a.filter(x => x.right).length / a.length, hints = a.filter(x => x.hints).length / a.length;
  if (right >= .85 && hints < .2 && own() < .9) return 'short'; if (right < .65 || (right < .8 && hints > .4)) return 'long'; return 'normal';
}
const PLAN = { short: { from: 62, min: 2, max: 5 }, normal: { from: 50, min: 3, max: 7 }, long: { from: 40, min: 4, max: 9 } };
/* a: {right, secs, hints}. Remembers the answer and says how it went. */
function record(q, a) {
  const ratio = a.secs / normal(q), quick = ratio <= 1.3 * own(); if (a.right && !a.hints) S.speed = [...S.speed, Math.min(5, ratio)].slice(-12);
  S.answers = [...S.answers, { l: q.lesson || '', right: !!a.right, hints: a.hints || 0, m: a.right ? '' : a.mistake || '' }].slice(-40); save();
  return a.right ? quick && !a.hints ? 'quick' : 'steady' : quick ? 'slip' : 'lost';
}
const POINTS = { quick: 100, steady: 85, slip: 10, lost: 20 };

/* ---------- Practice inside a lesson ----------
   Starts with the lesson's own questions and makes new ones when they run out.
   Quick right answers finish it early. Mistakes bring a similar question. */
function practice(l) {
  const plan = PLAN[amount()], pool = l.blocks.filter(b => b.type === 'question').map(b => Object.assign({ lesson: l.id }, b.question)), again = []; let score = plan.from, count = 0, wrong = 0, last = null;
  return {
    get count() { return count; }, get score() { return Math.round(score); }, plan,
    next() { let q; if (again.length && (count % 2 || !pool.length)) q = again.shift(); else if (pool.length) q = pool.shift(); else if (M.has(l.id)) { for (let i = 0; i < 12; i++) { q = M.make(l.id); if (!last || q.prompt !== last.prompt) break; } } else q = again.shift() || null; last = q; return q; },
    answer(q, path) { count++; score = .7 * score + .3 * POINTS[path]; const ok = path === 'quick' || path === 'steady'; wrong = ok ? 0 : wrong + 1; if (!ok) again.push(M.has(l.id) ? M.make(l.id) : q); return { stuck: wrong >= 2, wrong }; },
    /* Enough? The last answer must be right, and the score high, or the lesson has gone on long enough. */
    get over() { const more = pool.length || again.length || M.has(l.id); return !more || count >= plan.max || (count >= plan.min && wrong === 0 && score >= PASS); }
  };
}
function finishLesson(id) { S.done[id] = 1; S.where = null; save(); }

/* ---------- Chapter tests ----------
   Ten questions, a different set each time. After a failed try, the weak lessons come up more often. */
function testFor(n) {
  const c = chapter(n), T = S.tests[n], first = !T, weak = T && T.last ? T.last.weak : [], used = new Set(T ? T.used : []), out = [], names = c.lessons.map(l => l.id);
  if (first) c.test.forEach(q => out.push(q));
  const own1 = c.lessons.flatMap(l => l.blocks.filter(b => b.type === 'question').map(b => Object.assign({ lesson: l.id }, b.question))), stock = M.mix([...c.test, ...own1]).sort((a, b) => used.has(a.id) - used.has(b.id));
  const turn = M.mix(first ? names : [...weak, ...names, ...weak]); let i = 0, guard = 0; const heavy = q => q.type === 'qm' || (q.type === 'kmap' && q.vars > 4), room = q => !heavy(q) || out.filter(heavy).length < 3;
  while (out.length < 10 && guard++ < 200) {
    const id = turn[i++ % turn.length]; let q = null; const k = stock.findIndex(x => x.lesson === id && !out.includes(x) && room(x) && !used.has(x.id));
    if (M.has(id) && (k < 0 || Math.random() < .55)) q = M.make(id); else if (k >= 0) q = stock[k]; else if (guard > 60) q = stock.find(x => !out.includes(x) && room(x)) || null;
    if (q && room(q) && !out.some(x => x.prompt === q.prompt && JSON.stringify(x.ones) === JSON.stringify(q.ones))) out.push(q);
  }
  return out.slice(0, 10);
}
/* marks: [{q, right}] */
function finishTest(n, marks) {
  const p = Math.round(100 * marks.filter(m => m.right).length / marks.length), T = S.tests[n] || { best: 0, tries: 0, used: [] }, was = passed(n), weak = [...new Set(marks.filter(m => !m.right).map(m => m.q.lesson))].filter(id => id && chapterOf(id) === n);
  T.tries++; T.last = { p, weak, day: day() }; T.used = [...new Set([...T.used, ...marks.map(m => m.q.id).filter(Boolean)])].slice(-60); if (p > T.best) { T.best = p; T.day = day(); } S.tests[n] = T;
  if (passed(n) && !was) S.review[n] = { due: later(day(), 1), step: 0 }; save();
  return { percent: p, pass: p >= PASS, first: passed(n) && !was, weak, grade: grade(p) };
}

/* ---------- Reviews on day 1, 3 and 7 ---------- */
const GAP = [2, 4];
const due = () => Object.keys(S.review).map(Number).filter(n => S.review[n].due && S.review[n].due <= day()).sort((a, b) => best(a) - best(b)).slice(0, 4);
const reviewFor = n => { const ids = M.mix(chapter(n).lessons.map(l => l.id)), made = ids.filter(id => M.has(id) && !/^(9|10)\.[56]/.test(id)).slice(0, 3).map(id => M.make(id)); return made.length > 2 ? made : [...made, ...M.mix(chapter(n).test).slice(0, 3 - made.length)]; };
function finishReview(n, right) { const r = S.review[n]; if (!right) { r.step = 0; r.due = later(day(), 1); } else if (r.step >= 2) r.due = null; else { r.due = later(day(), GAP[r.step]); r.step++; } save(); }

/* ---------- The level check ----------
   Two questions for each skill, from easy to hard. It stops at the first gap. */
const LEVELS = [['Binary digits', 1], ['Logic', 2], ['Minterms', 3], ['Gray code', 4], ['Small maps', 5], ['Big maps', 7]];
function levelCheck() {
  let k = 0, second = false, end = null; const times = [];
  return { get at() { return k; }, get second() { return second; }, get end() { return end; }, names: LEVELS.map(l => l[0]),
    question: () => Object.assign({ lesson: '' }, C.placement[k * 2 + (second ? 1 : 0)]),
    /* how: 'sure', 'unsure', 'wrong' or 'none' */
    answer(how) { if (how === 'none') end = LEVELS[k][1]; else if (!second) { if (how === 'sure') k++; else second = true; } else { second = false; if (how === 'wrong') end = LEVELS[k][1]; else k++; } if (!end && k >= LEVELS.length) end = 8; return end; }, times };
}
function placeAt(n) { S.start = Math.max(1, n); S.begun = true; save(); }

/* ---------- The daily puzzle ---------- */
function daily(d) { const [y, m, t] = d.split('-').map(Number), w = new Date(y, m - 1, t).getDay(), P = [[5, {}, 'Hard: five letters'], [3, {}, 'Easy: three letters'], [3, { xs: 1 }, 'Easy, with Xs'], [4, {}, 'Medium: four letters'], [4, { xs: 1 }, 'Medium, with Xs'], [4, { want: r => r.cost.groups > 2 }, 'Four letters, three or more groups'], [4, { want: r => r.primes.length > r.cost.groups + 1 }, 'Tricky: not every group is needed']][w]; return { q: M.mapQ(P[0], P[1], root.Logic.rng(y * 10000 + m * 100 + t)), name: P[2] }; }

const api = { get S() { return S; }, KEY, PASS, CH, LAST, LESSONS, lesson, chapter, chapterOf, load, save, blank, reset() { S = blank(); save(); }, day, later, best, passed, known, open, current, grade, lessonsDone, nextLesson, amount, own, record, practice, finishLesson, testFor, finishTest, due, reviewFor, finishReview, levelCheck, placeAt, daily };
root.Course = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
