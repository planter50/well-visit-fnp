// Run with: node tests/validate.mjs
import fs from 'node:fs';
import { parseLessons, parseQuestions, parseCards, parseCalls } from '../js/parse.js';
import { GENS, generate } from '../js/gen.js';
import { TOPICS } from "../js/topics.js";
const read = f => fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8');
let bad = 0; const err = m => { bad++; console.log('FAIL', m); };
const ids = new Set(TOPICS.map(t => t.id));
const lessons = [1,2,3,4,5,6,7,8,9].flatMap(n => parseLessons(read(`lessons/u${n}.txt`)));
for (const t of TOPICS) if (!lessons.find(l => l.id === t.id)) err('no lesson ' + t.id);
for (const l of lessons) { if (!ids.has(l.id)) err('unknown lesson ' + l.id);
  for (const s of l.sections) for (const b of s.blocks) {
    if (b.t === 'check' && (b.opts.length !== 4 || b.opts.filter(o => o.ok).length !== 1 || !b.why)) err('check ' + b.stem);
    if (b.t === 'sort' && (b.items.length < 3 || b.cats.length < 2 || b.cats.some(c => !c || c.length > 62) || new Set(b.items.map(x => x.text)).size !== b.items.length)) err('sort ' + b.title);
    if (b.t === 'order' && (b.items.length < 3)) err('order ' + b.title);
    if (b.t === 'table' && b.rows.some(r => r.length !== (b.head || b.rows[0]).length)) err('table in ' + l.id + ' / ' + s.title);
    if (b.t === 'p' && /^(\[|\?|=|\* |:|~|\|)/.test(b.text)) err('stray line ' + l.id + ': ' + b.text);
  } }
const qs = [1,2,3,4,5,6,7,8,9].flatMap(n => parseQuestions(read(`questions/q${n}.txt`)));
const seen = new Map();
for (const q of qs) {
  if (!ids.has(q.topic)) err('topic ' + q.topic);
  if (seen.has(q.id)) err('duplicate ' + q.stem); seen.set(q.id, 1);
  if (!q.why) err('no why ' + q.stem);
  if (q.type === 'mc' && q.opts.length !== 4) err('mc needs 4: ' + q.stem);
  if (q.type === 'mr' && !(q.opts.length === 5 && q.opts.filter(o => o.ok).length === 2 || q.opts.length === 6 && q.opts.filter(o => o.ok).length === 3)) err('mr shape: ' + q.stem);
  if (q.type === 'mr' && !/TWO|THREE/.test(q.stem)) err('mr stem: ' + q.stem);
  if (q.opts && new Set(q.opts.map(o => o.text)).size !== q.opts.length) err('dup options ' + q.stem);
  if (q.items && q.items.length < q.cats.length) err('cats ' + q.stem);
}
for (const n in GENS) for (let i = 0; i < 3000; i++) { const q = generate(n, i * 7919 + 13);
  if (q.opts.length !== 4 || new Set(q.opts.map(o => o.text)).size !== 4 || /undefined|NaN|\{/.test(JSON.stringify([q.stem, q.why, q.opts.map(o => o.text)]))) { err('gen ' + n + ' ' + JSON.stringify(q)); break; } }
const cards = parseCards(read('cards.txt')); for (const c of cards) if (!ids.has(c.topic) || !c.back) err('card ' + c.front);
const calls = parseCalls(read('cases.txt'));
for (const c of calls) { if (!ids.has(c.topic) || !c.end) err('call ' + c.id); for (const s of c.steps) if (s.opts.length !== 4 || s.opts.filter(o => o.k === 'best').length !== 1 || s.opts.some(o => !o.fb)) err('call step ' + c.id + ': ' + s.text.slice(0, 50)); }
const ref = parseLessons(read('ref.txt'));
const n = (f, k) => qs.reduce((a, q) => (a[q[k]] = (a[q[k]] || 0) + 1, a), {});
// every heart and lung sound must be audible and free of invalid numbers
const S = await import('../js/sound.js');
for (const [f, keys] of [[S.heart, Object.keys(S.HEART)], [S.lung, ['vesicular', 'wheeze', 'fine', 'coarse', 'rhonchi', 'stridor', 'rub', 'bronchial', 'diminished']]]) for (const k of keys) { const d = f(k); let m = 0; for (const v of d) m = Number.isFinite(v) ? Math.max(m, Math.abs(v)) : NaN; if (!(m > .05 && m <= 1)) err('sound ' + k + ' ' + m); }
console.log({ lessons: lessons.length, questions: qs.length, types: n(qs, 'type'), domains: n(qs, 'dom'), diff: n(qs, 'diff'), generators: Object.keys(GENS).length, cards: cards.length, lessonCards: lessons.flatMap(l => l.sections.flatMap(s => s.blocks.filter(b => b.t === 'cards').flatMap(b => b.items))).length, calls: calls.length, ref: ref.map(r => r.id) });
const longest = qs.filter(q => q.type === 'mc').filter(q => { const g = q.opts.find(o => o.ok).text.length; return q.opts.every(o => o.ok || o.text.length < g); }).length;
console.log('correct answer is longest in', longest, 'of', qs.filter(q => q.type === 'mc').length);
process.exit(bad ? 1 : 0);
