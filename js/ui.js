import { esc, inline } from './parse.js';
export { esc, inline };
export function h(tag, attrs, ...kids) {
  const [t, ...cls] = tag.split('.'); const e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k in attrs || {}) { const v = attrs[k]; if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'class') e.className += ' ' + v; else if (k === 'style' && typeof v === 'object') for (const p in v) e.style.setProperty(p, v[p]); else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
// Replace an element's children, skipping empty values
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
export const md = (tag, text, attrs) => h(tag, { ...attrs, html: inline(text) });
export const svg = (markup, attrs = {}) => { const d = document.createElement('div'); d.innerHTML = markup; const s = d.firstElementChild; for (const k in attrs) s.setAttribute(k, attrs[k]); return s; };
const live = () => document.getElementById('live');
export function say(t) { const l = live(); if (l) { l.textContent = ''; setTimeout(() => l.textContent = t, 30); } }
let toastT; export function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); say(t); }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const plural = (n, w, p) => `${n} ${n === 1 ? w : p || w + 's'}`;
export const TAG = { red: 'Below the curve', yellow: 'Growing', green: 'Thriving', none: 'Not seen yet' };
// Cleanup hooks for timers and audio, run when leaving a page
const cleanups = []; export const onLeave = f => cleanups.push(f); export const leave = () => { while (cleanups.length) try { cleanups.pop()(); } catch { } };
