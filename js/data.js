import { parseLessons, parseQuestions, parseCards, parseCalls } from './parse.js';
import { fromId } from './gen.js';
import { hash } from './parse.js';
export const D = { lessons: [], ref: [], qs: [], byId: new Map(), cards: [], calls: [] };
const get = async f => { const r = await fetch('data/' + f); if (!r.ok) throw new Error('Could not load ' + f); return r.text(); };
export async function loadAll() {
  const N = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const [ls, qs, ref, cards, calls] = await Promise.all([Promise.all(N.map(n => get(`lessons/u${n}.txt`))), Promise.all(N.map(n => get(`questions/q${n}.txt`))), get('ref.txt'), get('cards.txt'), get('cases.txt')]);
  D.lessons = ls.flatMap(parseLessons); D.qs = qs.flatMap(parseQuestions); D.ref = parseLessons(ref); D.calls = parseCalls(calls);
  D.qs.forEach(q => D.byId.set(q.id, q));
  D.cards = parseCards(cards);
  for (const l of D.lessons) for (const s of l.sections) for (const b of s.blocks) if (b.t === 'cards') for (const [front, back] of b.items) D.cards.push({ id: 'c' + hash(l.id + front), topic: l.id, front, back });
}
export const question = id => id.startsWith('gen:') ? fromId(id) : D.byId.get(id);
export const lesson = id => D.lessons.find(l => l.id === id);
