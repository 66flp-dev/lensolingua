/* LensoLingua Kartentrainer – Start
   Zuerst die Karten aus der Ablage holen, dann die Teile laden, die auf ihnen aufbauen. Danach die Vorsorge für unterwegs:
   Der Service Worker legt alle Dateien auf dem Gerät ab. Eine neue Fassung wird erst auf der Startseite eingesetzt, nie mitten in einer Runde. */
(function (root) {
'use strict';
const St = root.LLStore, base = document.currentScript.src.replace(/boot\.js.*$/, '');
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + f; s.async = false; s.onload = ok; s.onerror = () => no(new Error('Datei fehlt: ' + f)); document.head.appendChild(s); });

/* ---------- Ohne Internet ---------- */
const Off = root.LLOffline = { state: 'laedt', on: null, swap() {} };     // laedt, bereit, nein
const set = s => { if (Off.state !== s) { Off.state = s; if (Off.on) Off.on(); } };
async function offline() {
  const N = navigator.serviceWorker; if (!N) return set('nein'); let reg, fresh = false, once = false;
  try { reg = await N.register('sw.js', { updateViaCache: 'none' }); } catch (e) { St.note('Offline: ' + (e && e.message)); return set('nein'); }
  Off.swap = () => { if (fresh && reg.waiting && root.LLApp && root.LLApp.state.view === 'home') reg.waiting.postMessage('weiter'); };
  const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && N.controller) { fresh = true; Off.swap(); } if (w.state === 'activated') set('bereit'); if (w.state === 'redundant' && !reg.active) set('nein'); }); };
  watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); if (reg.waiting && N.controller) { fresh = true; Off.swap(); } if (reg.active) set('bereit');
  N.addEventListener('controllerchange', () => { if (fresh && !once) { once = true; location.reload(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { reg.update().catch(() => {}); Off.swap(); } });
}

(async () => {
  const pack = await St.open(), has = root.LLInhalt.install(pack);
  const l = St.LS.get('ll.lang', 'en'); if (l === 'fr' && !has.fr) St.LS.set('ll.lang', 'en'); else if (l !== 'fr' && !has.en && has.fr) St.LS.set('ll.lang', 'fr');
  await Promise.all(['play.js', 'voice.js', 'app.js'].concat(has.fr ? ['fr-check.js', 'fr-plan.js', 'fr-app.js'] : [], ['trainer.js']).map(script));
  root.LLApp.boot({}); offline();
})().catch(e => { St.note('Start: ' + (e && e.message)); document.getElementById('app').innerHTML = '<main class="page"><h1>Der Trainer startet nicht</h1><p class="sub">Schließ ihn ganz und öffne ihn noch einmal mit Internet. Deine Ergebnisse bleiben erhalten.</p></main>'; offline(); });
})(typeof globalThis !== 'undefined' ? globalThis : this);
