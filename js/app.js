import { loadAll } from './data.js';
import { S } from './store.js';
import { h, leave } from './ui.js';
import * as V from './views.js';
import { isApp, startApp } from './native.js';

const main = document.getElementById('main');
document.documentElement.dataset.theme = S.theme;
startApp();
const ROUTES = { '': V.home, learn: (q, a) => a ? V.lessonView(a) : V.learn(), practice: V.practice, quiz: V.quiz, cards: V.cards, cases: (q, a) => a ? V.caseView(a) : V.cases(), drills: (q, a) => V.drills(a), exam: V.exam, ref: (q, a) => V.ref(a), search: V.search, plan: V.plan, progress: V.progress, more: V.more };
let cur = null, first = true, ready = false;
function route() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [r, a] = path.split('/');
  leave(); const f = ROUTES[r] || (() => h('div.page', null, h('h1', { tabindex: -1 }, 'Page not found'), h('a', { href: '#/' }, 'Go home')));
  cur = f(new URLSearchParams(qs || ''), a); main.replaceChildren(cur);
  const t = cur.querySelector('h1'); document.title = (t && r ? t.textContent + ' | ' : '') + 'Well Visit';
  const tab = { quiz: 'practice', '': 'home' }[r] || r;
  document.querySelectorAll('[data-nav]').forEach(x => { const on = x.dataset.nav === tab || (x.dataset.nav === 'more' && ['cards', 'cases', 'drills', 'ref', 'plan', 'progress', 'search'].includes(tab)); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  scrollTo(0, 0); if (!first) t?.focus({ preventScroll: true }); first = false;
}
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'radio') return; cur?._key?.(e); });
addEventListener('hashchange', () => { if (ready) route(); });
loadAll().then(() => { ready = true; route(); }).catch(e => { console.error(e); main.replaceChildren(h('div.page', null, h('h1', null, 'The study files did not load'), h('p', null, 'Check your connection and reload the page.'), h('button.btn', { type: 'button', onclick: () => location.reload() }, 'Reload'))); });
if (!isApp && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
