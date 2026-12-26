// Draws a question of any type, collects the answer, grades it.
import { h, say, fill } from './ui.js';
import { rng, newSeed } from './rng.js';

export const TYPE_HINT = { mc: 'Choose one answer.', mr: 'Choose the number of answers stated. No partial credit.', bl: 'Tap the steps in the correct order.', dd: 'Drag each item to a category, or tap an item and then a category.', ot: 'Choose one column for each row.' };

export function orderBox(items, r, onChange) {
  const pool = r.shuffle(items.map((t, i) => ({ t, i }))); let chosen = [], locked = false;
  if (pool.every((x, k) => x.i === k) && pool.length > 1) pool.reverse();
  const left = h('div.steps-pool', { role: 'group', 'aria-label': 'Steps to place' }), right = h('ol.steps-order', { 'aria-label': 'Your order' });
  const box = h('div.build', null, h('div', null, h('p.minor', null, 'Steps'), left), h('div', null, h('p.minor', null, 'Your order'), right));
  const draw = focusSel => {
    fill(left, ...pool.filter(x => !chosen.includes(x)).map(x => h('button.step', { type: 'button', disabled: locked, onclick: () => { chosen.push(x); draw('pool'); onChange(chosen.length === items.length); } }, x.t)));
    if (!left.children.length) left.append(h('p.empty', null, 'All steps placed. Tap a step in your order to take it back.'));
    fill(right, ...items.map((_, k) => { const x = chosen[k]; return h('li', { class: x ? 'full' : 'slot' }, x ? h('button.step', { type: 'button', disabled: locked, 'aria-label': `${k + 1}. ${x.t}. Remove`, onclick: () => { chosen = chosen.filter(y => y !== x); draw(); onChange(false); } }, x.t) : h('span', { 'aria-hidden': 'true' }, '')); }));
    if (focusSel) left.querySelector('button')?.focus({ preventScroll: true });
  };
  draw();
  return { el: box, value: () => chosen.map(x => x.i), ok: () => chosen.length === items.length && chosen.every((x, k) => x.i === k),
    reveal() { locked = true; draw(); [...right.children].forEach((li, k) => { const good = chosen[k]?.i === k; li.classList.add(good ? 'good' : 'bad'); if (!good) li.append(h('span.fix', null, 'Should be: ' + items[k])); }); left.parentElement.hidden = true; box.classList.add('done'); } };
}

export function sortBox(cats, items, r, onChange) {
  const chips = r.shuffle(items.map((x, i) => ({ ...x, i, at: null }))); let sel = null, locked = false;
  const pool = h('div.chips', { role: 'group', 'aria-label': 'Items to sort' });
  const buckets = cats.map((c, k) => { const drop = h('div.drop'); const b = h('div.bucket', { 'data-k': k }, h('button.bucket-name', { type: 'button', onclick: () => place(k) }, c), drop); b.addEventListener('click', e => { if (e.target === b || e.target === drop) place(k); }); return { b, drop }; });
  const box = h('div.sort', null, pool, h('div.buckets', null, buckets.map(x => x.b)));
  const place = k => { if (locked) return; if (!sel) { say('Choose an item first'); return; } const t = sel; t.at = k; sel = null; draw(); say(`${t.text} placed in ${cats[k]}`); onChange(chips.every(c => c.at !== null)); pool.querySelector('button')?.focus({ preventScroll: true }); };
  const chip = c => {
    const b = h('button.chip', { type: 'button', disabled: locked, 'aria-pressed': sel === c ? 'true' : 'false', class: sel === c ? 'sel' : '' }, c.text);
    b.addEventListener('click', () => { if (b._dragged) { b._dragged = false; return; } sel = sel === c ? null : c; draw(); [...box.querySelectorAll('.chip')].find(x => x.textContent === c.text)?.focus({ preventScroll: true }); });
    b.addEventListener('pointerdown', e => {
      if (locked || e.button) return; const sx = e.clientX, sy = e.clientY; let ghost = null, over = null;
      const move = ev => {
        if (!ghost) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return; ghost = b.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = b.offsetWidth + 'px'; document.body.append(ghost); b.classList.add('lifted'); b._dragged = true; }
        ev.preventDefault(); ghost.style.transform = `translate(${ev.clientX - b.offsetWidth / 2}px, ${ev.clientY - 18}px)`;
        const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.bucket'); const nb = t && box.contains(t) ? t : null;
        if (nb !== over) { over?.classList.remove('over'); over = nb; over?.classList.add('over'); }
      };
      const end = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); ghost?.remove(); b.classList.remove('lifted'); over?.classList.remove('over'); if (ghost && over && ev.type === 'pointerup') { sel = c; place(+over.dataset.k); } setTimeout(() => b._dragged = false, 0); };
      addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    return b;
  };
  const draw = () => {
    fill(pool, ...chips.filter(c => c.at === null).map(chip)); if (!pool.children.length && !locked) pool.append(h('p.empty', null, 'Everything is placed. Tap an item to move it.'));
    buckets.forEach((x, k) => fill(x.drop, ...chips.filter(c => c.at === k).map(chip))); box.classList.toggle('picking', !!sel);
  };
  draw();
  return { el: box, ok: () => chips.every(c => c.at === c.cat),
    reveal() { locked = true; sel = null; draw(); pool.hidden = true; box.querySelectorAll('.chip').forEach(el => { const c = chips.find(x => x.text === el.textContent); const good = c.at === c.cat; el.classList.add(good ? 'good' : 'bad'); if (!good) el.append(h('span.fix', null, 'Goes in: ' + cats[c.cat])); }); } };
}

function tableBox(cats, items, r, onChange) {
  const rows = r.shuffle(items.map((x, i) => ({ ...x, i, at: null }))), uid = 'ot' + Math.random().toString(36).slice(2, 7);
  const t = h('div.optable', { role: 'group' }, rows.map((x, n) => h('fieldset.oprow', null, h('legend', null, x.text), h('div.opcols', null, cats.map((c, k) => h('label.opt-radio', null, h('input', { type: 'radio', name: uid + n, onchange: () => { x.at = k; onChange(rows.every(y => y.at !== null)); } }), h('span', null, c)))))));
  return { el: t, ok: () => rows.every(x => x.at === x.cat), reveal() { rows.forEach((x, n) => { const fs = t.children[n], good = x.at === x.cat; fs.classList.add(good ? 'good' : 'bad'); fs.querySelectorAll('input').forEach(i => i.disabled = true); fs.querySelectorAll('label')[x.cat].classList.add('answer'); }); } };
}

function choiceBox(q, r, onChange) {
  const multi = q.type === 'mr', need = q.opts.filter(o => o.ok).length, opts = r.shuffle(q.opts), sel = new Set(); let locked = false;
  const btns = opts.map((o, k) => h('button.choice', { type: 'button', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false', onclick: () => tap(k) }, h('span.key', { 'aria-hidden': 'true' }, k + 1), h('span.txt', null, o.text)));
  const tap = k => { if (locked) return; if (multi) { if (sel.has(k)) sel.delete(k); else if (sel.size < need) sel.add(k); else return say(`Choose only ${need}. Clear one first.`); } else { sel.clear(); sel.add(k); } btns.forEach((b, i) => { b.setAttribute('aria-checked', sel.has(i)); b.classList.toggle('sel', sel.has(i)); }); onChange(multi ? sel.size === need : true); };
  const el = h('div.choices', { role: multi ? 'group' : 'radiogroup', 'aria-label': 'Answers' }, btns);
  return { el, tap, picked: () => [...sel][0] ?? -1, ok: () => sel.size === need && [...sel].every(k => opts[k].ok), reveal() { locked = true; btns.forEach((b, i) => { b.disabled = true; if (opts[i].ok) { b.classList.add('good'); b.append(h('span.mark', null, sel.has(i) ? 'Correct' : 'Correct answer')); } else if (sel.has(i)) { b.classList.add('bad'); b.append(h('span.mark', null, 'Your answer')); } }); } };
}

export function answerBox(q, onChange, seed = newSeed()) {
  const r = rng(seed);
  if (q.type === 'bl') return orderBox(q.order, r, onChange);
  if (q.type === 'dd') return sortBox(q.cats, q.items, r, onChange);
  if (q.type === 'ot') return tableBox(q.cats, q.items, r, onChange);
  return choiceBox(q, r, onChange);
}
