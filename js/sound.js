// Heart and lung sounds made from scratch, so nothing has to be downloaded.
// Pitches are a little higher than in a real chest, so that phone speakers can play them.
const SR = 11025;
const env = (t, a, b, up = .02, down = .03) => t < a || t > b ? 0 : Math.min(1, (t - a) / up, (b - t) / down);
function noise(n, lo, hi, seed = 7) { // band-limited noise
  let x = seed; const out = new Float32Array(n), a = 1 - Math.exp(-2 * Math.PI * hi / SR), b = 1 - Math.exp(-2 * Math.PI * lo / SR); let l = 0, l2 = 0, h = 0;
  for (let i = 0; i < n; i++) { x = Math.imul(x, 1664525) + 1013904223 | 0; const w = x / 2147483648; l += a * (w - l); l2 += a * (l - l2); h += b * (l2 - h); out[i] = l2 - h; }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); return out.map(v => v / m);
}
const thump = (t, at, f, amp, len) => { const d = t - at; return d < 0 || d > len * 5 ? 0 : amp * Math.min(1, d / .006) * Math.exp(-d / len) * (Math.sin(2 * Math.PI * f * d) + .5 * Math.sin(2 * Math.PI * f * 2.1 * d)); };

const S1 = .1, S2 = .42; export const BEAT = .92;
export const HEART = {
  normal: {}, s3: { thumps: [[S2 + .15, 78, .55, .035]] }, s4: { thumps: [[S1 - .085, 82, .5, .03]] }, split: { thumps: [[S2 + .07, 150, .7, .022]] },
  as: { m: [[180, 620], t => env(t, .15, .4) * Math.max(0, Math.sin(Math.PI * (t - .15) / .25)) ** 1.3 * .75] }, mr: { m: [[260, 900], t => env(t, .11, .42) * .5] }, mvp: { m: [[260, 900], t => env(t, .29, .42) * .5], thumps: [[.27, 420, .5, .008]] },
  ar: { m: [[340, 1100], t => env(t, .44, .82) * Math.exp(-(t - .44) * 5) * .55] }, ms: { m: [[70, 210], t => env(t, .52, .9) * (t > .8 ? 1 : .6) * .75], thumps: [[.49, 300, .4, .01]] }, still: { m: [[120, 260], t => env(t, .16, .33) * .16], tone: [150, t => env(t, .16, .33) * .28] },
  pda: { m: [[200, 700], t => (.25 + .55 * Math.exp(-(((t - .42) / .16) ** 2)))] },
};
export function heart(kind) {
  const n = Math.round(BEAT * SR), out = new Float32Array(n), k = HEART[kind], nz = k.m && noise(n, ...k.m[0]);
  for (let i = 0; i < n; i++) { const t = i / SR; let v = thump(t, S1, 105, .95, .04) + thump(t, S2, 140, .8, .028); for (const [at, f, a, l] of k.thumps || []) v += thump(t, at, f, a, l); if (nz) v += nz[i] * k.m[1](t); if (k.tone) v += Math.sin(2 * Math.PI * k.tone[0] * t) * k.tone[1](t); out[i] = v * .6; }
  return out;
}
export const BREATH = 3.4;
export function lung(kind) {
  const n = Math.round(BREATH * SR), out = new Float32Array(n), base = noise(n, 90, 420), ins = t => env(t, .1, 1.35, .35, .35), exp = t => env(t, 1.5, 2.9, .2, .9);
  let x = 99; const rnd = () => (x = Math.imul(x, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < n; i++) { const t = i / SR, wob = 1 + .012 * Math.sin(t * 9), I = ins(t), E = exp(t); let v = base[i] * (I * .4 + E * (kind === 'bronchial' ? .5 : .16));
    if (kind === 'wheeze') { const p = 2 * Math.PI * 410 * wob * t; v = base[i] * I * .18 + E * .28 * (Math.sin(p) + .5 * Math.sin(p * 1.34) + .25 * Math.sin(2 * p)); }
    if (kind === 'rhonchi') { const p = 2 * Math.PI * 135 * t; v += (I * .5 + E) * .16 * (Math.sin(p) + .8 * Math.sin(2 * p) + .6 * Math.sin(3 * p) + .4 * Math.sin(4 * p)) * (.7 + .3 * Math.sin(2 * Math.PI * 17 * t)); }
    if (kind === 'stridor') { const p = 2 * Math.PI * 620 * wob * t; v += I * .34 * (Math.sin(p) + .5 * Math.sin(1.5 * p)); }
    if (kind === 'diminished') v *= .22;
    out[i] = v; }
  const click = (at, f, a, l) => { for (let i = 0, s = Math.round(at * SR); i < l * 6 * SR && s + i < n; i++) out[s + i] += a * Math.exp(-i / SR / l) * Math.sin(2 * Math.PI * f * i / SR); };
  if (kind === 'fine') for (let i = 0; i < 26; i++) click(.75 + .6 * rnd(), 800 + 500 * rnd(), .4, .0022); if (kind === 'coarse') for (let i = 0; i < 16; i++) click(.2 + 2.3 * rnd(), 260 + 160 * rnd(), .5, .007);
  if (kind === 'rub') for (let i = 0; i < 44; i++) click(i % 2 ? .25 + 1.05 * rnd() : 1.6 + 1.1 * rnd(), 190 + 130 * rnd(), .32, .011);
  return out;
}
let ctx = null, src = null;
export function stop() { try { src?.stop(); } catch { } src = null; }
export function play(data, rate = 1) {
  stop(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx ||= new A(); ctx.resume?.();
  const b = ctx.createBuffer(1, data.length, SR); b.getChannelData(0).set(data); src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = .9; src.connect(g).connect(ctx.destination); src.start(); return true;
}
// Outline of the sound for a picture: [x from 0 to 1, height]
export function outline(data, n = 260) { const s = data.length / n; return Array.from({ length: n }, (_, i) => { let m = 0; for (let k = Math.floor(i * s); k < (i + 1) * s; k++) m = Math.max(m, Math.abs(data[k] || 0)); return m; }); }
