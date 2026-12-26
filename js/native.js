// Phone features. On the website these fall back to browser features or do nothing.
import { S } from './store.js';
const C = window.Capacitor;
export const isApp = !!C?.isNativePlatform?.();
const P = n => isApp ? C.Plugins?.[n] : null;
const quiet = p => p?.catch?.(() => { });

// Short vibration. kind: light, medium, good, bad
export function buzz(kind = 'light') {
  if (!S.vibrate) return;
  const H = P('Haptics');
  if (H) { quiet(kind === 'good' ? H.notification({ type: 'SUCCESS' }) : kind === 'bad' ? H.notification({ type: 'ERROR' }) : H.impact({ style: kind.toUpperCase() })); return; }
  try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.({ light: 12, medium: 25, good: 20, bad: [35, 50, 35] }[kind]); } catch { }
}

// Save a file: share sheet in the app, normal download on the website
export async function saveFile(name, text) {
  if (isApp) {
    const { uri } = await P('Filesystem').writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
    try { await P('Share').share({ title: 'Well Visit backup', files: [uri], dialogTitle: 'Save or send your backup' }); return true; } catch { return false; } // closing the share sheet is not an error
  }
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); return true;
}

// Daily reminder at S.reminder ("HH:MM"), or none when empty. Returns false if the phone blocks notifications.
export async function setReminder(ask = true) {
  const N = P('LocalNotifications'); if (!N) return false;
  await quiet(N.cancel({ notifications: [{ id: 1 }] }));
  if (!S.reminder) return true;
  let { display } = await N.checkPermissions();
  if (display !== 'granted' && ask) ({ display } = await N.requestPermissions());
  if (display !== 'granted') return false;
  const [hour, minute] = S.reminder.split(':').map(Number);
  await quiet(N.createChannel({ id: 'study', name: 'Study reminders', importance: 3 }));
  await N.schedule({ notifications: [{ id: 1, channelId: 'study', title: 'Time to study', body: 'A few flashcards and a short practice set will keep your streak going.', schedule: { on: { hour, minute }, allowWhileIdle: true }, isExactNotification: false }] });
  return true;
}

// Read text aloud, one part at a time. Returns a stop function, or null if speech is not available.
export const canSpeak = isApp ? !!P('TextToSpeech') : 'speechSynthesis' in window;
export function speak(parts, done) {
  let on = true; const T = P('TextToSpeech');
  if (T) { (async () => { try { for (const text of parts) { if (!on) return; await T.speak({ text, lang: 'en-US' }); } } catch { } if (on) { on = false; done(); } })(); return () => { on = false; quiet(T.stop()); }; }
  parts.forEach((t, k) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; if (k === parts.length - 1) u.onend = () => { if (on) done(); }; speechSynthesis.speak(u); });
  return () => { on = false; speechSynthesis.cancel(); };
}

export function startApp() {
  if (!isApp) return;
  document.documentElement.classList.add('in-app');
  P('App')?.addListener('backButton', () => { if (!location.hash || location.hash === '#/' ) quiet(P('App').minimizeApp()); else history.back(); });
  if (S.reminder) quiet(setReminder(false));
}
