/* Search over everything on the site: words, lessons, chapters, pages, missions, laws and common questions.
   It works without internet, forgives small spelling mistakes, and never invents an answer. */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && typeof require === 'function', C = root.CONTENT, L = node ? require('./logic.js') : root.Logic, LAWS = node ? require('./algebra.js').LAWS : root.Algebra.LAWS;

/* ---------- What the course text does not say in one place ---------- */
const WORDS = [
  { w: 'K-map', m: 'Short for Karnaugh map. It is a truth table drawn as a grid, in which cells that differ in one letter are neighbours. You circle groups of 1s and read the shortest rule from them.', l: '5.1', also: 'karnaugh map, karnaugh, veitch diagram' },
  { w: 'Σm', m: 'Sigma m, the list of rows where the output is 1. `Σm(1, 2)` means that the output is 1 in rows 1 and 2, and 0 in all the others.', l: '3.3', also: 'sigma, sigma m, sum of minterms, summation, minterm list' },
  { w: 'ΠM', m: 'Pi M, the list of rows where the output is 0. `ΠM(0, 3)` means that the output is 0 in rows 0 and 3, and 1 in all the others.', l: '3.5', also: 'pi, pi m, product of maxterms, maxterm list' },
  { w: 'Quine-McCluskey method', m: 'A way to find the shortest rule with lists instead of a picture. Rows that differ in one digit are joined until nothing can be joined any more. Then a chart shows which groups you need.', l: '11.1', also: 'qm, qm method, quine mccluskey, quine, tabular method, tabulation method' },
  { w: "De Morgan's rules", m: "`(AB)' = A' + B'` and `(A + B)' = A'B'`. Take the mark off the bracket, put it on each letter, and change the sign.", l: '13.8', also: 'demorgan, de morgan, demorgans law, de morgans law, de morgans theorem, demorgans theorem' },
  { w: 'absorption', m: '`A + AB = A`. The larger part adds nothing, because whenever it is 1, A is 1 already.', l: '13.7', also: 'absorption law, absorb' },
  { w: 'four corners', m: "On a 4-variable map the cells 0, 2, 8 and 10 touch across the edges. If all four are 1, they make one group: `B'D'`.", l: '7.6', also: 'corner group, corners' },
  { w: 'term', m: "One part of a rule: letters joined by AND, such as `AB'`. Each group on the map gives one term, and the terms are joined by +.", l: '5.4', also: 'terms, product term' },
  { w: 'literal', m: "One letter in a rule, plain or with a ' mark. The term `AB'` has two literals. Fewer literals mean fewer wires.", l: '3.7', also: 'literals' },
  { w: 'wrapping around', m: 'The left edge of a map touches the right edge, and on a 4-variable map the top edge touches the bottom edge. So a group may go over the edge and come back on the other side.', l: '6.5', also: 'wrap around, wraparound, edges touch, rolling, fold' }
];
const ALSO = { 'sum of products (SOP)': 'sop, sum of products, sum of product', 'product of sums (POS)': 'pos, product of sums, product of sum', multiplexer: 'mux, multiplexor, data selector', demultiplexer: 'demux, de multiplexer', "don't care": 'dont cares, dont care condition, x, xs, joker', 'essential prime implicant': 'epi, essential, must group', 'prime implicant': 'pi', hexadecimal: 'hex', octal: 'oct', BCD: 'binary coded decimal', 'Excess-3': 'xs3, xs 3, excess three', HDL: 'hardware description language, verilog, vhdl', XOR: 'exor, ex or, exclusive or', XNOR: 'exnor, ex nor, exclusive nor', NOT: 'inverter, not gate', AND: 'and gate', OR: 'or gate', NAND: 'nand gate', NOR: 'nor gate', neighbours: 'neighbour, neighbor, neighbors, adjacent, adjacent cells, adjacency', group: 'grouping, loop', 'Gray code': 'grey code, gray codes, reflected code', 'mod-N counter': 'mod n counter, mod counter, modulus counter', synchronous: 'synchronous counter', 'ripple counter': 'asynchronous counter, asynchronous', latch: 'sr latch, d latch', 'flip-flop': 'flip flop, flipflop, jk flip flop, d flip flop, t flip flop, sr flip flop', gate: 'logic gate, logic gates', 'master-slave flip-flop': 'master slave', 'parallel adder': 'ripple carry adder, 4 bit adder', "1's complement": 'one s complement, ones complement', "2's complement": 'two s complement, twos complement', cell: 'square of the map', 'combinational circuit': 'combinational, combinational logic', 'sequential circuit': 'sequential, sequential logic', simplify: 'simplification, minimise, minimize, minimisation, minimization', 'canonical form': 'canonical', 'standard form': 'standard', 'Boolean algebra': 'boolean', 'parity bit': 'parity', 'truth table': 'truth tables', "Petrick's method": 'petrick', 'clock edge': 'rising edge, edge triggered', 'shift register': 'siso, sipo, piso, pipo', 'universal gate': 'universal gates', 'leading zero': 'leading zeros' };
/* What people call some lessons, although the title says it in another way. */
const AKA = { '1.5': 'binary to decimal, binary to number, binary to normal number', '1.6': 'decimal to binary, number to binary', '4.5': 'binary to gray, binary to gray code', '12.5': 'binary to hexadecimal, hexadecimal to binary, binary to octal, octal to binary', '12.6': 'decimal to hexadecimal, hexadecimal to decimal, decimal to octal, octal to decimal, base change', '12.7': 'fraction to binary, binary fraction, binary point', '12.12': 'gray to binary, gray code to binary', '12.9': 'negative numbers, signed numbers', '12.10': 'binary subtraction, subtraction', '12.8': 'binary addition, addition', '2.8': 'logic gates', '7.7': 'essential groups', '7.8': 'full method', '8.5': 'seven segment display, 7 segment', '13.6': 'boolean laws, laws of boolean algebra, boolean rules', '15.8': 'flip flop conversion' };
/* go: the page, act: something that happens at once */
const PAGES = [
  { t: 'Course', go: 'learn', s: 'The guided way through all 16 chapters, one step at a time.', k: 'learn chapters islands journey path study guided order' },
  { t: 'All lessons', go: 'lessons', s: 'Every lesson of every chapter on one page, all of them open. Learn in any order.', k: 'lessons list all chapters open unlocked every syllabus topics contents index free any order modules' },
  { t: 'Calculator', go: 'calculator', s: 'Tap the cells, type the numbers, type a rule or fill a table. You get the shortest answer, every step, the circuit and the code.', k: 'solve solver solution kmap minimise minimize simplify expression answer sop pos circuit diagram verilog vhdl code minterms maxterms quine mccluskey 2 3 4 5 6 variable letters' },
  { t: 'Check my work', go: 'check', s: 'Put in your own groups and your answer. You see the first step that is wrong, and why.', k: 'homework verify correct wrong mistake my answer notebook assignment' },
  { t: 'Missions', go: 'missions', s: 'Six stories from real life. Turn each one into a machine that works, and collect stars.', k: 'games play stars machine story project stair light talent show water tank seat belt lift clock' },
  { t: 'Practice', go: 'practice', s: 'New questions without end: maps, Xs, zeros, reading groups, mistakes, QM, laws and binary numbers.', k: 'exercise exercises train questions problems quiz more drill practise' },
  { t: 'Timed exam', go: 'exam', s: 'Short, full or hard. The clock runs, there are no hints, and maps are marked by step.', k: 'mock test time timer marks score' },
  { t: 'Daily puzzle', go: 'daily', s: 'One map every day, the same for everyone.', k: 'puzzle of the day today streak' },
  { t: 'Report card', go: 'report', s: 'Your best test, tries and grade for every chapter.', k: 'progress grade grades marks score results result performance history my name' },
  { t: 'Words', go: 'words', s: 'Every special word of the course with its meaning.', k: 'dictionary glossary vocabulary definitions terminology terms meaning list' },
  { t: 'Level check', go: 'start', s: 'Up to 12 short questions find the chapter where you should start.', k: 'where to begin start placement beginner level starting point skip chapters new' },
  { t: 'Home', go: 'home', s: 'The front page with the K-map machine.', k: 'front main page landing machine 3d' },
  { t: 'Settings', act: 'settings', s: 'Dark or light, amount of practice, movement, reading aloud, and moving your progress.', k: 'options preferences configure change' }
];
const HELP = [
  { t: 'How do I start?', s: 'New to all of this? Start with lesson 1.1. If you know some of it, let the level check find the right chapter with a few questions.', go: 'start', k: 'begin beginner first where start new starting' },
  { t: 'How do I find my way around?', s: 'Learn has the course, All lessons has every lesson on one page, Missions has the stories, and the calculator solves any map. Practice, exam, daily puzzle, report card and words are in the row at the top of the course. Or just type here where you want to go.', go: 'learn', k: 'navigate navigation menu lost find way pages site website sections back' },
  { t: 'Are all chapters open?', s: 'Yes. Nothing is locked. Go to All lessons and start with any lesson you like. The course shows a good order, but you do not have to follow it.', go: 'lessons', k: 'unlock lock locked open next chapter cannot access closed blocked skip' },
  { t: 'How do I pass a test?', s: 'A test has ten questions, and eight right answers are enough. You may try again as often as you like, and each time you get other questions.', go: 'learn', k: 'retake again fail failed 80 percent chapter test pass mark' },
  { t: 'How do I make a group?', s: 'Tap the cells of the group, or draw over them with the mouse. Then press Make a group. Tap a group under the map to remove it.', go: 'lesson-5-5', k: 'draw circle select cells grouping ones 1s form loop remove delete' },
  { t: 'What are the rules for groups?', s: 'Only 1s. Sizes 1, 2, 4, 8 or 16. Full rectangles. As big as possible. Cover every 1. As few groups as possible.', go: 'lesson-5-5', k: 'grouping rules size sizes allowed ones 1s diagonal' },
  { t: 'How do I solve a K-map?', s: 'Draw the map, fill in the 1s, circle the largest groups, read the letters that stay the same, and join the parts with +. Start with the 1 that has the fewest choices.', go: 'lesson-7-8', k: 'steps method procedure solving kmap full start to finish' },
  { t: 'How do I type a rule?', s: "Use the keys under the field. Letters side by side mean AND, + means OR, and the mark ' after a letter means NOT, as in A'B + C.", go: 'calculator', k: 'write enter expression input keyboard not mark prime bar equation symbol' },
  { t: 'How do I put an X on the map?', s: 'In the calculator, tap a cell twice: the first tap makes a 1, the second one an X, and the third one a 0 again.', go: 'calculator', k: 'dont care enter set cell tap' },
  { t: 'What does the Hint button do?', s: 'It helps you one step at a time. In lessons and practice a hint costs nothing. In a mission, many hints cost a star. Tests and exams have no hints.', k: 'help stuck clue show answer' },
  { t: 'Where is my progress saved?', s: 'Only in this browser, on this device. To move it, open the settings, press Copy progress, and paste it on the other device.', act: 'settings', k: 'save saved lost backup transfer sync account login sign in another phone device copy paste' },
  { t: 'How do I start all over?', s: 'Open the settings and press Start all over. This deletes your progress on this device.', act: 'settings', k: 'reset delete progress erase clear restart' },
  { t: 'Dark or light', s: 'Tap the moon or the sun at the top, or choose the look in the settings.', act: 'settings', k: 'dark mode light mode theme colour color night brightness look' },
  { t: 'Less movement', s: 'Choose Calm in the settings, and all animations rest.', act: 'settings', k: 'animation animations motion calm stop moving slow' },
  { t: 'Install the app', s: 'Put K-maps on your phone or computer like any other app. It opens full screen and works without internet.', act: 'install', k: 'download offline internet install application android iphone home screen pwa' },
  { t: 'Reading aloud', s: 'Press the loudspeaker, and I read what is on the screen: questions, tasks, tables and maps. In the settings you can choose how fast I speak, and let me read every card as soon as it appears.', act: 'settings', k: 'read aloud voice speak speech sound audio listen speaker loudspeaker narrate hear speed' },
  { t: 'What do the grades mean?', s: 'A+ is 100%, A is 90% or more, and B is 80% or more. Below 80% the chapter is not passed yet.', go: 'report', k: 'grade grading a+ marks percent' },
  { t: 'What are the reviews?', s: 'After you pass a chapter, three short questions come back after 1, 3 and 7 days, so that you do not forget.', go: 'learn', k: 'review revision repeat remember forget reminder' },
  { t: 'Who made this site?', s: 'It was created by Sukruth A C. Bhajanth13 is a contributor.', go: 'home', k: 'author creator owner developer made built by sukruth bhajanth about contact credits' }
];

/* ---------- Words in one form ---------- */
const SAME = { karnaugh: 'kmap', grey: 'gray', neighbor: 'neighbour', adjacent: 'neighbour', minimise: 'simplify', minimize: 'simplify', minimization: 'simplify', minimisation: 'simplify', simplification: 'simplify', reduce: 'simplify', shorten: 'simplify', shortest: 'simplify', color: 'colour', mux: 'multiplexer', demux: 'demultiplexer', hex: 'hexadecimal', convert: 'change', conversion: 'change', converting: 'change', number: 'number', quiz: 'practice', practise: 'practice', exor: 'xor', theorem: 'rule', law: 'rule', variable: 'variable', loop: 'group', grouping: 'group', opposite: 'not' };
const FILL = new Set('a an the is are was be do does did i me my we you your it its this that these those of to in on at for from with by and or not what which who whom how why when where can could should would will shall may please tell show give explain define meaning mean definition describe about there here find want need know get go use using between difference vs versus into if as so many much whats im some any work'.split(' '));
const norm = s => String(s).toLowerCase().replace(/[’‘′`]/g, "'").replace(/\bk[\s-]?maps?\b/g, 'kmap').replace(/\bkarnaugh maps?\b/g, 'kmap').replace(/\ba\+/g, 'aplus').replace(/σm?/g, ' sigma ').replace(/πm?/g, ' pi ').replace(/'/g, '').replace(/[^a-z0-9.%]+/g, ' ').replace(/\.(?!\d)|%/g, ' ').replace(/\s+/g, ' ').trim();
const stem = t => { if (t.length > 4 && /ies$/.test(t)) t = t.slice(0, -3) + 'y'; else if (t.length > 3 && /(x|ch|sh|ss)es$/.test(t)) t = t.slice(0, -2); else if (t.length > 3 && /[^s]s$/.test(t)) t = t.slice(0, -1); return SAME[t] || t; };
const split = s => norm(s).split(' ').filter(Boolean).map(stem);

/* ---------- The index ---------- */
const clean = s => String(s).replace(/\*\*/g, ''), href = id => 'lesson-' + id.replace('.', '-'), cap = s => s.replace(/^./, a => a.toUpperCase());
let DOCS = null, VOCAB = null, DF = null, NAMES = null;
function sentences(l) {
  const out = [], put = s => { if (s) (clean(s).match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g) || []).forEach(x => { x = x.trim(); if (x.length > 12) out.push(x); }); };
  (function go(b) { if (Array.isArray(b)) return b.forEach(go); if (!b || typeof b !== 'object' || b.type === 'question' || b.type === 'halfSolved') return; if (typeof b.text === 'string' && b.type !== 'code' && b.type !== 'answer') put(b.text); if (Array.isArray(b.text)) b.text.forEach(put); if (b.type === 'remember' || b.type === 'steps' || b.type === 'list') b.items.forEach(put); if (b.type === 'newWord') put(`${cap(b.word)}: ${b.meaning}`); if (b.type === 'commonMistake') { put(b.mistake); put(b.why); put(b.fix); } if (b.type === 'tryFirst') put(b.reveal); if (b.caption) put(b.caption); if (b.title) put(cap(b.title) + '.'); if (b.blocks) go(b.blocks); if (b.type === 'group') go(b.items); if (b.type === 'table') b.rows.forEach(r => put(r.join(', ') + '.')); })(l.blocks); return out;
}
function build() {
  DOCS = []; DF = new Map(); NAMES = [];
  const add = (d, fields) => { d.f = new Map(); fields.forEach(([s, w]) => split(s).forEach(t => { if (!FILL.has(t) || w > 7) d.f.set(t, Math.max(d.f.get(t) || 0, w)); })); d.n = norm(d.title); d.f.forEach((_, t) => DF.set(t, (DF.get(t) || 0) + 1)); DOCS.push(d); };
  C.words.concat(WORDS).forEach(x => { const d = { kind: 'Word', title: cap(x.w), word: x.w, text: x.m, lesson: x.l, go: x.l && href(x.l) }, more = x.also || ALSO[x.w] || ''; add(d, [[x.w, 8], [more, 6], [x.m, 1.6]]); [x.w.replace(/ \(.*/, ''), ...more.split(',')].forEach(n => { n = norm(n); if (n) NAMES.push({ n, d, weak: WEAK.has(n) }); }); });
  C.chapters.forEach(c => { add({ kind: `Chapter ${c.id}`, title: c.title, text: c.intro, chapter: c.id, go: 'chapter-' + c.id }, [[c.title, 8], [c.goals.join(' '), 3], [c.intro, 1.5], [`chapter ${c.id}`, 3]]); c.lessons.forEach(l => { const S = sentences(l); add({ kind: `Lesson ${l.id}`, title: clean(l.title), text: clean(l.goal), body: S, lesson: l.id, go: href(l.id), aka: (AKA[l.id] || '').split(', ') }, [[l.title, 8], [l.goal, 3.5], [AKA[l.id] || '', 4], [S.join(' '), 1.3], [`lesson ${l.id}`, 3]]); }); });
  PAGES.forEach(p => add({ kind: 'Page', title: p.t, text: p.s, go: p.go, act: p.act }, [[p.t, 8], [p.k, 5], [p.s, 2]])); HELP.forEach(p => add({ kind: 'Help', title: p.t, text: p.s, go: p.go, act: p.act, help: true }, [[p.t, 7], [p.k, 5.5], [p.s, 2]]));
  (root.Missions ? root.Missions.list : []).forEach(m => add({ kind: 'Mission', title: m.name, text: m.story, go: 'mission-' + m.id }, [[m.name, 8], [m.story, 2.5], [m.ins.join(' '), 2]]));
  Object.values(LAWS).forEach(x => add({ kind: 'Law', title: x.name, text: `\`${x.form}\` ${x.why}`, go: 'lesson-13-9', lesson: '13.9' }, [[x.name, 7], ['law algebra', 4], [x.why, 2]]));
  VOCAB = [...DF.keys()]; NAMES.sort((a, b) => b.n.length - a.n.length);
}
/* Names that are also everyday words. They count as a question about the word only if nothing else was typed. */
const WEAK = new Set('and or not set reset group input output state cell bit period register parallel serial enable toggle simplify overlap variable gate circuit counter binary decimal digital analog frequency neighbours neighbour x xs pi loop standard essential corners fold rolling boolean grouping synchronous asynchronous canonical'.split(' '));

/* How many letters are different? Two letters that changed places count as one. */
function far(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; let low = i; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1); low = Math.min(low, r[j]); } if (low > max) return max + 1; p2 = p; p = r; } return p[b.length];
}
const nearest = t => { const max = t.length > 7 ? 2 : t.length > 3 ? 1 : 0; let best = null, d = max + 1; if (max) VOCAB.forEach(v => { if (v.length < 4 || /\d/.test(v)) return; const k = far(t, v, max); if (k < d || (k === d && k <= max && DF.get(v) > DF.get(best))) { d = k; best = v; } }); return best; };

/* ---------- Asking ---------- */
const LEAD = /^(?:(?:can|could|please) (?:you )?)?(?:what (?:is|are|does|do)|whats|define|definition of|definition|meaning of|the meaning of|explain|tell me about|describe)\s+(?:the (?:meaning|definition) of )?/, TAIL = / (?:mean|means|meaning|definition|stand for|stands for)$/;
/* Gives {defs: words to define, items: places to look, fixed: the corrected question or null}. */
function search(text) {
  if (!DOCS) build(); let q = norm(text); const none = { defs: [], items: [], fixed: null }; if (!q) return none;
  let fixed = null; const known = t => DF.has(stem(t)) || FILL.has(t) || /^[\d.]+$/.test(t) || t.length < 3 || NAMES.some(x => x.n.split(' ').includes(t)) || (t.length > 2 && VOCAB.some(v => v.startsWith(t)));
  q = q.split(' ').map(t => { if (known(t)) return t; const n = nearest(stem(t)); if (n) fixed = true; return n || t; }).join(' '); if (fixed) fixed = q;

  const asks = LEAD.test(q) || TAIL.test(q), versus = /\b(vs|versus|difference|compare|or)\b/.test(q), core = q.replace(LEAD, '').replace(TAIL, '').replace(/^(?:a|an|the) /, '').trim() || q;
  /* Words to define: the longest names first, and no part of the question is used twice. */
  const defs = [], sing = s => s.split(' ').map(stem).join(' '); let left = ` ${core} `, leftS = ` ${sing(core)} `;
  NAMES.forEach(x => { if (defs.includes(x.d)) return; const s = sing(x.n), exact = core === x.n || sing(core) === s; if (x.weak && !exact && !(versus && /\b(vs|versus|difference|compare)\b/.test(q) && !/^(and|or|not|x|pi)$/.test(x.n))) return; if (left.includes(` ${x.n} `)) { defs.push(x.d); left = left.split(` ${x.n} `).join(' | '); leftS = leftS.split(` ${s} `).join(' | '); } else if (leftS.includes(` ${s} `)) { defs.push(x.d); leftS = leftS.split(` ${s} `).join(' | '); left = left.split(` ${x.n} `).join(' | '); } });
  const rest = split(left.replace(/\|/g, ' ')).filter(t => !FILL.has(t)); let shown = defs; if (defs.length && rest.length && !asks && !versus) shown = defs.slice(0, 1); if (defs.length > 1 && !versus && core !== defs[0].n && !NAMES.some(x => x.n === core)) shown = defs.slice(0, 2); shown = shown.slice(0, 3);

  const num = /^(lesson |chapter )?(\d{1,2})(?:\.(\d{1,2}))?$/.exec(q); let T = [...new Set(split(q))]; const solid = T.filter(t => !FILL.has(t)); if (solid.length) T = solid;
  const N = DOCS.length, near = T.map(t => { const m = new Map([[t, 1]]); if (t.length > 2) VOCAB.forEach(v => { if (v !== t && v.startsWith(t)) m.set(v, t.length > 3 ? .8 : .6); else if (v.length > 4 && t.startsWith(v)) m.set(v, .7); }); return m; }), idf = t => Math.log(1 + N / (DF.get(t) || 1));
  const items = DOCS.map(d => {
    let score = 0, hit = 0, all = 0; near.forEach((m, i) => { const w = idf(T[i]); all += w; let best = 0; m.forEach((k, v) => { const f = d.f.get(v); if (f) best = Math.max(best, f * k); }); if (best) { hit += w; score += best * w; } }); if (!score) return null;
    score *= Math.pow(hit / all, 1.6); const n = d.n; if (n === core || n === q) score *= 2; else if (core.length > 3 && n.includes(core)) score *= 1.35; if (d.aka && d.aka.includes(core)) score *= 4; if (d.kind === 'Page' || d.help) score *= 1.4; if (d.kind === 'Law') score *= .7;
    if (num) { if (num[3] && d.lesson === `${num[2]}.${num[3]}` && d.body) score += 999; if (!num[3] && d.chapter === +num[2]) score += 999; } return { d, score, cover: hit / all };
  }).filter(x => x && x.cover > .45 && !shown.includes(x.d)).sort((a, b) => b.score - a.score);
  const top = items.length ? items[0].score : 0, list = items.filter(x => x.score > top * (num ? .9 : .3)).slice(0, 8).map(x => Object.assign({ snip: snippet(x.d, near) }, x.d));
  return { defs: shown, items: list, fixed: fixed && (shown.length || list.length) ? fixed : null };
}
/* The sentence of a lesson that fits the question best. */
function snippet(d, near) {
  if (!d.body) return d.text; let best = d.text, top = near.filter(m => split(d.text).some(t => m.has(t))).length + .3;
  d.body.forEach(s => { const S = split(s), k = near.reduce((t, m) => { let b = 0; S.forEach(x => { b = Math.max(b, m.get(x) || 0); }); return t + b; }, 0) - s.length / 900; if (k > top) { top = k; best = s; } }); return best;
}
/* Special words in a piece of text, for help with what is on the screen. */
function wordsIn(text) { if (!DOCS) build(); let t = ` ${split(text).join(' ')} `; const out = []; NAMES.forEach(x => { if (x.n.length < 4 || /^(and|or|not|set|reset|cell|state|input|output|fold|group|loop|standard|rolling|essential|boolean|corners|variable|simplify|kmap)$/.test(x.n) || out.includes(x.d)) return; const s = ` ${x.n.split(' ').map(stem).join(' ')} `; if (t.includes(s)) { out.push(x.d); t = t.split(s).join(' | '); } }); return out; }

/* Is the question itself a rule, such as AB + A'C? Then the calculator can solve it. */
function asRule(text) { const s = String(text).replace(/[’‘′]/g, "'").replace(/^.*?(?:simplify|solve|shorten|reduce|minimi[sz]e|y ?=)\s*/i, '').trim(); if (!/^[a-f'()+ ]+$/i.test(s) || !/['+(]/.test(s) || !/[a-f]/i.test(s) || /[a-z]{2,}/.test(s.replace(/[A-F]/g, '')) && !/['+]/.test(s)) return null; try { const t = L.parse(s, L.LETTERS), v = L.lettersIn(t), n = Math.max(2, L.LETTERS.indexOf(v[v.length - 1]) + 1); return { text: s.toUpperCase(), vars: n, ones: L.tableOf(t, n).flatMap((x, i) => x ? [i] : []), xs: [] }; } catch (_) { return null; } }

const api = { search, wordsIn, asRule, norm, PAGES, extra: WORDS };
if (node) module.exports = api; else root.Find = api;
})(typeof window !== 'undefined' ? window : globalThis);
