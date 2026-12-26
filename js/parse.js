// Turns the plain-text study files in /data into objects the site can use.

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// **bold**, *italic*, ***both***. A single star before a digit is a real star, as in CYP2C19 *2 or HLA-B*57:01.
const stars = s => s.replace(/(\*+)(?=\d)/g, m => m.length % 2 ? m.slice(1) + '\u2217' : m);
const back = s => s.replace(/\u2217/g, '*');
export const inline = s => back(stars(esc(s))
  .replace(/\*\*\*([^*]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>'));
export const plain = s => back(stars(String(s)).replace(/\*(?=\S)|(?<=\S)\*/g, ''));

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

const splitPipe = s => s.split('|').map(x => x.trim()).filter(Boolean);

export function parseLessons(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const out = [];
  let lesson = null, sec = null, i = 0;
  const push = b => { if (!sec) { sec = { title: '', blocks: [] }; lesson.sections.push(sec); } sec.blocks.push(b); };

  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('# ')) {
      const [id, title, ...rest] = l.slice(2).split('|').map(x => x.trim());
      lesson = { id, title, extra: rest, intro: '', sections: [] }; sec = null; out.push(lesson); i++; continue;
    }
    if (l.startsWith('> ')) { lesson.intro = l.slice(2); i++; continue; }
    if (l.startsWith('## ')) { sec = { title: l.slice(3).trim(), blocks: [] }; lesson.sections.push(sec); i++; continue; }
    if (l.startsWith('!! ')) { push({ t: 'warn', text: l.slice(3) }); i++; continue; }
    if (l.startsWith('! ')) { push({ t: 'tip', text: l.slice(2) }); i++; continue; }
    if (l.startsWith('~ ')) { push({ t: 'bridge', text: l.slice(2) }); i++; continue; }

    if (l.startsWith('?q ')) {
      const q = { t: 'check', stem: l.slice(3), opts: [], why: '' }; i++;
      while (i < lines.length && /^[=*] /.test(lines[i])) { q.opts.push({ text: lines[i].slice(2), ok: lines[i][0] === '=' }); i++; }
      if (lines[i]?.startsWith(': ')) { q.why = lines[i].slice(2); i++; }
      push(q); continue;
    }
    let m;
    if ((m = l.match(/^\[widget:(\w+)\]/))) { push({ t: 'widget', name: m[1] }); i++; continue; }
    if ((m = l.match(/^\[order\]\s*(.*)/))) {
      const b = { t: 'order', title: m[1], items: [], why: '' }; i++;
      while (i < lines.length && lines[i].trim() && !lines[i].startsWith(': ')) b.items.push(plain(lines[i++].trim()));
      if (lines[i]?.startsWith(': ')) b.why = lines[i++].slice(2);
      push(b); continue;
    }
    if ((m = l.match(/^\[sort\]\s*(.*)/))) {
      const b = { t: 'sort', title: m[1], cats: [], items: [], why: '' }; i++;
      while (i < lines.length && lines[i].trim() && !lines[i].startsWith(': ')) {
        const k = lines[i].indexOf(': '); const cat = plain(lines[i].slice(0, k).trim());
        const ci = b.cats.push(cat) - 1;
        splitPipe(lines[i].slice(k + 2)).forEach(x => b.items.push({ text: plain(x), cat: ci })); i++;
      }
      if (lines[i]?.startsWith(': ')) b.why = lines[i++].slice(2);
      push(b); continue;
    }
    if (/^\[(cards|glossary|links)\]/.test(l)) {
      const b = { t: l.match(/^\[(\w+)\]/)[1], items: [] }; i++;
      while (i < lines.length && lines[i].includes(' :: ')) b.items.push(lines[i++].split(' :: ').map(x => x.trim()));
      push(b); continue;
    }
    if ((m = l.match(/^\[drug\]\s*(.*)/))) {
      const b = { t: 'drug', name: m[1], rows: [] }; i++;
      while (i < lines.length && /^[A-Z][a-z ]+: /.test(lines[i])) { const k = lines[i].indexOf(': '); b.rows.push([lines[i].slice(0, k), lines[i].slice(k + 2)]); i++; }
      push(b); continue;
    }
    if ((m = l.match(/^\[checklist\]\s*(.*)/))) {
      const b = { t: 'checklist', title: m[1], items: [] }; i++;
      while (i < lines.length && lines[i].trim() && !/^[[#]/.test(lines[i])) {
        const crit = lines[i].startsWith('* '); b.items.push({ text: crit ? lines[i].slice(2) : lines[i], crit }); i++;
      }
      push(b); continue;
    }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) { rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim())); i++; }
      const head = rows[0].every(c => !c) ? (rows.shift(), null) : rows.shift();
      push({ t: 'table', head, rows }); continue;
    }
    if (l.startsWith('- ')) { const it = []; while (i < lines.length && lines[i].startsWith('- ')) it.push(lines[i++].slice(2)); push({ t: 'ul', items: it }); continue; }
    if (/^\d+\. /.test(l)) { const it = []; while (i < lines.length && /^\d+\. /.test(lines[i])) it.push(lines[i++].replace(/^\d+\. /, '')); push({ t: 'ol', items: it }); continue; }
    push({ t: 'p', text: l }); i++;
  }
  return out;
}

// Question file format is described in README.md
export function parseQuestions(text) {
  const out = []; let topic = null;
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').filter(x => x.trim());
    if (lines[0]?.startsWith('@')) { topic = lines[0].slice(1).trim(); lines.shift(); }
    if (!lines.length) continue;
    const m = lines[0].match(/^(as|dx|pl|im|ev)([123]) (.*)$/);
    if (!m) throw new Error('Bad question header: ' + lines[0]);
    const q = { id: hash(m[3] + (lines[1] || '')), topic, dom: m[1], diff: +m[2], stem: m[3], why: '' };
    const good = [], bad = [], order = [], cats = [], items = []; let table = false;
    for (const l of lines.slice(1)) {
      if (l.startsWith('= ')) good.push(l.slice(2));
      else if (l.startsWith('- ')) bad.push(l.slice(2));
      else if (l.startsWith('+ ')) order.push(l.slice(2));
      else if (l.startsWith(': ')) q.why = l.slice(2);
      else {
        const c = l.match(/^([[<])(.+?)[\]>] (.*)$/);
        if (!c) throw new Error('Bad line: ' + l);
        table = c[1] === '<'; const ci = cats.push(c[2]) - 1;
        splitPipe(c[3]).forEach(x => items.push({ text: x, cat: ci }));
      }
    }
    if (order.length) Object.assign(q, { type: 'bl', order });
    else if (cats.length) Object.assign(q, { type: table ? 'ot' : 'dd', cats, items });
    else Object.assign(q, { type: good.length > 1 ? 'mr' : 'mc', opts: [...good.map(t => ({ text: t, ok: true })), ...bad.map(t => ({ text: t, ok: false }))] });
    out.push(q);
  }
  return out;
}

export function parseCards(text) {
  return text.split('\n').filter(l => l.includes(' | ')).map(l => {
    const [topic, front, back] = l.split(' | ').map(x => x.trim());
    return { id: 'c' + hash(topic + front), topic, front, back };
  });
}

export function parseCalls(text) {
  return ('\n' + text).split('\n# ').slice(1).map(b => {
    const lines = b.split('\n').filter(x => x.trim());
    const [id, title, topic, level] = lines[0].split('|').map(x => x.trim());
    const c = { id, title, topic, level, dispatch: '', steps: [], end: '' };
    let step = null, end = false;
    for (const l of lines.slice(1)) {
      if (l.startsWith('> ')) c.dispatch = l.slice(2);
      else if (l === '## end') { end = true; }
      else if (end) c.end += (c.end ? ' ' : '') + l;
      else if (l.startsWith('## ')) { step = { vitals: l.slice(3).split('|').map(v => { v = v.trim(); const k = v.indexOf(' '); return [v.slice(0, k), v.slice(k + 1)]; }), text: '', opts: [] }; c.steps.push(step); }
      else if (/^[+~-] /.test(l)) { const [text, fb] = l.slice(2).split(' :: '); step.opts.push({ text, fb, k: l[0] === '+' ? 'best' : l[0] === '~' ? 'ok' : 'bad' }); }
      else step.text += (step.text ? ' ' : '') + l;
    }
    return c;
  });
}
