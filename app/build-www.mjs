// Copies the website into www/, which Capacitor packs into the app.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), out = new URL('./www/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'css', 'js', 'data', 'fonts', 'icons']) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
console.log('www/ is ready');
