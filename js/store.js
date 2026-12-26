// All progress lives in this browser only. Nothing is sent anywhere.
const KEY = 'well-visit-fnp-v1';
const blank = () => ({ v: 1, name: '', theme: 'auto', bridge: true, examDate: '', goal: 30, vibrate: true, reminder: '', sizeup: 0, lessons: {}, checks: {}, q: {}, topics: {}, dom: {}, cards: {}, days: {}, exams: [], calls: {}, drills: {}, lists: {}, flags: {}, session: null, exam: null });
let mem = null, canSave = true;

export function load() {
  if (mem) return mem;
  mem = blank();
  try { const raw = localStorage.getItem(KEY); if (raw) mem = { ...mem, ...JSON.parse(raw) }; } catch { canSave = false; }
  return mem;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); canSave = true; } catch { canSave = false; } return canSave; }
export const S = load();
export const persistent = () => canSave;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function today() { const k = dayKey(); return S.days[k] || (S.days[k] = { q: 0, ok: 0, cards: 0, lessons: 0 }); }
export function streak() {
  let n = 0; const d = new Date(); const active = k => { const x = S.days[k]; return x && (x.q + x.cards + x.lessons * 10) > 0; };
  if (!active(dayKey(d))) d.setDate(d.getDate() - 1);
  while (active(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const DAY = 864e5, BOX = [0, 1, 3, 7, 16, 35];

export function recordAnswer(q, ok) {
  const now = Date.now(), t = today();
  t.q++; if (ok) t.ok++;
  if (!q.gen) { const r = S.q[q.id] || { n: 0, ok: 0, box: 0 }; r.n++; if (ok) r.ok++; r.last = now; r.lastOk = ok; r.box = ok ? Math.min(5, r.box + 1) : 0; r.due = now + BOX[r.box] * DAY; S.q[q.id] = r; }
  const h = S.topics[q.topic] || (S.topics[q.topic] = []); h.push(ok ? 1 : 0); if (h.length > 20) h.shift();
  const d = S.dom[q.dom] || (S.dom[q.dom] = [0, 0]); d[0]++; if (ok) d[1]++;
  save();
}
// Below the curve under 65%, thriving at 85% or better over at least 8 answers, growing between.
export function status(topic) {
  const h = S.topics[topic] || []; if (!h.length) return { tag: 'none', pct: null, n: 0 };
  const pct = Math.round(100 * h.reduce((a, b) => a + b, 0) / h.length);
  return { tag: pct < 65 ? 'red' : pct >= 85 && h.length >= 8 ? 'green' : 'yellow', pct, n: h.length };
}
export function rateCard(id, grade) { // 0 again, 1 hard, 2 good
  const r = S.cards[id] || { box: 0, n: 0 }; r.n++; r.box = grade === 0 ? 0 : grade === 1 ? Math.max(1, r.box) : Math.min(5, r.box + 1);
  r.due = Date.now() + (grade === 0 ? 0 : BOX[r.box] * DAY - 36e5); S.cards[id] = r; today().cards++; save();
}
export function doneLesson(id) { if (!S.lessons[id]) today().lessons++; S.lessons[id] = Date.now(); save(); }

export function exportData() { return JSON.stringify({ app: 'well-visit-fnp', saved: new Date().toISOString(), data: { ...S, session: null, exam: null } }); }
export function importData(text) {
  const o = JSON.parse(text); if (o.app !== 'well-visit-fnp' || typeof o.data !== 'object' || !o.data) throw new Error('not a Well Visit backup');
  const b = blank(); for (const k in b) S[k] = o.data[k] !== undefined && typeof o.data[k] === typeof b[k] || b[k] === null ? (o.data[k] ?? b[k]) : b[k]; save();
}
export function resetData() { const { theme } = S; const b = blank(); for (const k in b) S[k] = b[k]; S.theme = theme; save(); }
