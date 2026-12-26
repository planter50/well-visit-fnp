// Installs the test APK on an emulator and checks it through the WebView's debugging port.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const PKG = 'io.github.planter50.wellvisitfnp.test', ACT = `${PKG}/io.github.planter50.wellvisitfnp.MainActivity`, out = process.argv[2] || 'shots';
mkdirSync(out, { recursive: true });
const sh = c => execSync(c, { encoding: 'utf8', maxBuffer: 5e7 }).trim(), adb = c => sh('adb ' + c), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const check = (n, ok, info = '') => { console.log(ok ? 'PASS' : 'FAIL', n, info); if (!ok) bad++; };
const shot = n => { sh('sleep 3'); writeFileSync(`${out}/${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 5e7 })); };
let ws, id = 0; const wait4 = {}, errors = [];
async function connect() {
  let pid = ''; for (let i = 0; i < 60 && !pid; i++) { try { pid = adb(`shell pidof ${PKG}`); } catch { } await wait(500); }
  adb(`forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
  for (let i = 0; i < 40; i++) { try { const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page'); if (t) { ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); break; } } catch { } await wait(500); }
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait4[m.id]?.(m); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  await cmd('Runtime.enable');
}
const cmd = (method, params = {}) => new Promise((r, j) => { const i = ++id; const t = setTimeout(() => j(new Error('timeout ' + method)), 20000); wait4[i] = m => { clearTimeout(t); r(m.result); }; ws.send(JSON.stringify({ id: i, method, params })); });
const js = async x => { const r = await cmd('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const go = async p => { await js(`location.hash='#/${p}'`); await wait(700); };
const start = async () => { adb(`shell am start -W -n ${ACT}`); await connect(); if (await js(`await new Promise(r=>setTimeout(r,2500));return !Array.prototype.at`)) { shot('01-old'); check('an old browser engine gets a clear message', (await js(`return document.querySelector('h1').textContent`)).includes('needs an update')); console.log(bad ? 'failed' : 'All device checks passed'); process.exit(bad); } for (let i = 0; i < 40; i++) { if (await js(`return !!document.querySelector('.wall')`)) return; await wait(500); } throw new Error('home did not load'); };

adb('install -r well-visit-fnp-test.apk'); adb('shell svc wifi disable'); adb('shell svc data disable'); // offline from the first launch
try {
  await start(); await wait(1500); shot('01-home');
  const i = await js(`const {D}=await import('./js/data.js');const n=await import('./js/native.js');const c=getComputedStyle(document.documentElement);return {ua:navigator.userAgent.match(/Chrome\\/\\d+/)[0],q:D.qs.length,l:D.lessons.length,app:n.isApp,plugins:Object.keys(Capacitor.Plugins).join(' '),speak:n.canSpeak,top:document.querySelector('.topin').getBoundingClientRect().top,sat:c.getPropertyValue('--safe-area-inset-top'),sab:c.getPropertyValue('--safe-area-inset-bottom'),w:innerWidth,h:innerHeight,over:document.documentElement.scrollWidth-innerWidth}`);
  console.log(JSON.stringify(i));
  check('opens offline with all content', i.q === 618 && i.l === 54); check('phone features are available', i.app && ['Haptics', 'LocalNotifications', 'Share', 'Filesystem', 'TextToSpeech', 'App'].every(p => i.plugins.includes(p))); check('no sideways scroll', i.over <= 0);
  let wide = []; for (const r of ['learn', 'learn/murmur', 'learn/practice', 'practice', 'cards', 'cases', 'drills', 'drills/plans', 'drills/ecg', 'drills/dose', 'exam', 'ref', 'ref/drugs', 'plan', 'progress', 'more']) { await go(r); const x = await js(`return [document.querySelector('h1').textContent, document.documentElement.scrollWidth-innerWidth]`); if (!x[0] || x[1] > 0) wide.push(r + ' ' + x); if (['learn/murmur', 'drills/ecg', 'progress'].includes(r)) shot('02-' + r.replace('/', '-')); }
  check('every page opens', !wide.length, wide.join('; '));
  await go('drills/centor'); const g = await js(`document.querySelector('.choice').click();document.querySelector('.streamx .btn').click();await new Promise(r=>setTimeout(r,300));return document.querySelector('.fb').textContent.length`); check('a question can be answered', g > 10); shot('03-question');
  check('heart and lung sounds play', await js(`const m=await import('./js/sound.js');for(const d of [m.heart('as'),m.lung('wheeze')]){if(m.play(d)===false||!d.some(v=>Math.abs(v)>.05))return false;await new Promise(r=>setTimeout(r,400));}m.stop();return true`));
  check('vibration call works', await js(`await Capacitor.Plugins.Haptics.impact({style:'MEDIUM'});return true`));
  if (+adb('shell getprop ro.build.version.sdk') >= 33) adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  const pend = await js(`const s=await import('./js/store.js'),n=await import('./js/native.js');const d=new Date(Date.now()+65000);s.S.reminder=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');s.save();const ok=await n.setReminder();return [ok,(await Capacitor.Plugins.LocalNotifications.getPending()).notifications.length]`); check('reminder is scheduled', pend[0] && pend[1] === 1, pend);
  await go('progress'); await js(`const s=await import('./js/store.js'),n=await import('./js/native.js');n.saveFile('well-visit-fnp-test.json',s.exportData());return 1`); await wait(3000); shot('04-share'); const top = adb('shell dumpsys activity activities'); check('backup opens the share sheet', /Resumed.*(hooser|esolver|intentresolver)/i.test(top)); adb('shell input keyevent 4'); await wait(1200);
  await go('learn'); await go('learn/htn'); adb('shell input keyevent 4'); await wait(900); check('back button goes back', (await js('return location.hash')) === '#/learn', await js('return location.hash'));
  await js(`const s=await import('./js/store.js');s.S.name='Kept';s.save()`); await wait(1500); ws.close(); adb(`shell am force-stop ${PKG}`); await wait(800); await start(); check('progress survives a restart', (await js(`return (await import('./js/store.js')).S.name`)) === 'Kept');
  await js(`const s=await import('./js/store.js'),n=await import('./js/native.js');const d=new Date(Date.now()+65000);s.S.reminder=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');s.save();return n.setReminder()`); adb('shell input keyevent 3');
  let seen = false; for (let k = 0; k < 50 && !seen; k++) { await wait(5000); seen = adb('shell dumpsys notification --noredact').includes('Time to study'); } check('reminder appears', seen); adb('shell cmd statusbar expand-notifications'); await wait(1500); shot('05-reminder');
  check('no script errors', !errors.length, errors.join(' | '));
} catch (e) { bad++; console.log('FAIL', e.stack); try { shot('99-error'); console.log(adb('logcat -d -t 200 *:E')); } catch { } }
console.log(bad ? `${bad} failed` : 'All device checks passed'); process.exit(bad ? 1 : 0);
