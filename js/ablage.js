/* LensoLingua Kartentrainer – Ablage auf dem Gerät
   Karten, Antworten und Runden liegen in der Datenbank des Browsers und verlassen das Gerät nur, wenn du sie kopierst oder als Datei sicherst.
   Der Stand einer Karte ergibt sich aus dem mitgebrachten Stand und allen Antworten seither, genau wie in der App.
   Antworten bleiben liegen, bis ein neues Kartenpaket bestätigt, dass die App sie hat.
   Nach außen sieht die Ablage aus wie der Lernstand der App (LLStore), damit Übungen und Auswertung dieselben sind. */
(function (root) {
'use strict';
const R = root.LLSrs, NAME = 'lensolingua', FEST = 'fest', ANTW = 'antworten', RUND = 'runden', ZWEI = 'zweifel';
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* egal */ } }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function deviceName() {
  const u = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  if (/iPhone/.test(u)) return 'iPhone'; if (/iPad/.test(u) || (/Macintosh/.test(u) && touch)) return 'iPad';
  if (/Android/.test(u)) return 'Android'; if (/Macintosh/.test(u)) return 'Mac'; if (/Windows/.test(u)) return 'Windows-PC'; return 'Computer';
}
const dev = LS.get('ll.dev', null) || { id: uid() }; dev.name = deviceName(); LS.set('ll.dev', dev);
const errs = []; function note(m) { errs.push(String(m).slice(0, 200)); while (errs.length > 5) errs.shift(); }

let db = null, pack = null, ops = [], rounds = {}, doubts = [], cards = { karten: {}, karten_fr: {} }, broken = '';
const subs = new Set(); let raf = 0; const tell = () => { if (raf) return; raf = setTimeout(() => { raf = 0; subs.forEach(f => f()); }, 0); };

/* ---------- Datenbank ---------- */
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('Zeit abgelaufen')), ms))]);
function connect() {
  return new Promise((ok, no) => {
    if (!root.indexedDB) return no(new Error('keine Datenbank')); const q = indexedDB.open(NAME, 1);
    q.onupgradeneeded = () => { [FEST, ANTW, RUND, ZWEI].forEach(s => { if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s); }); };
    q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); ok(q.result); }; q.onerror = () => no(q.error || new Error('Datenbank')); q.onblocked = () => no(new Error('Datenbank belegt'));
  });
}
function write(stores, work) {                             // eine Transaktion; ganz oder gar nicht
  return new Promise((ok, no) => { let t; try { t = db.transaction(stores, 'readwrite'); work(n => t.objectStore(n)); } catch (e) { return no(e); } t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('Speichern')); });
}
function all(name) { return new Promise((ok, no) => { const q = db.transaction(name).objectStore(name).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
function one(name, key) { return new Promise((ok, no) => { const q = db.transaction(name).objectStore(name).get(key); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }

/* Jede Antwort steht zusätzlich im schnellen Speicher, bis die Datenbank sie bestätigt hat: Wird die App mitten im Speichern geschlossen, fehlt nichts */
let open1 = LS.get('ll.offen', []); if (!Array.isArray(open1)) open1 = []; const keyOf = o => o.at + '-' + o.l + '-' + o.id;
async function keep(store, key, value) {
  const x = [store, key, value]; open1.push(x); LS.set('ll.offen', open1); if (!db) return;
  try { await write([store], s => s(store).put(value, key)); open1 = open1.filter(y => y !== x); if (open1.length) LS.set('ll.offen', open1); else LS.del('ll.offen'); if (broken) { broken = ''; tell(); } } catch (e) { note('Speichern: ' + (e && e.message)); if (!broken) { broken = 'schreiben'; tell(); } }
}

/* ---------- Stand ---------- */
function apply(o) { const M = cards[o.l], c = M[o.id] || null; if (c && c.last >= o.at) return null; return M[o.id] = Object.assign((o.l === 'karten_fr' ? R.reviewFr : R.review)(c, o.r, o.at), o.info || {}); }
function rebuild() { cards = { karten: Object.assign({}, pack && pack.en && pack.en.stand), karten_fr: Object.assign({}, pack && pack.fr && pack.fr.stand) }; ops.sort((a, b) => a.at - b.at).forEach(apply); }
async function open() {
  try {
    db = await inTime(connect(), 8000); if (open1.length) await write([ANTW, RUND, ZWEI], s => open1.forEach(([n, k, v]) => { if ([ANTW, RUND, ZWEI].includes(n)) s(n).put(v, k); })); open1 = []; LS.del('ll.offen');
    const got = await inTime(Promise.all([one(FEST, 'karten'), all(ANTW), all(RUND), all(ZWEI)]), 8000); pack = got[0] || null; ops = got[1]; rounds = Object.fromEntries(got[2].map(r => [r.id, r])); doubts = got[3];
  } catch (e) { broken = 'lesen'; note('Ablage: ' + (e && e.message)); }
  rebuild(); return pack;
}
/* neues Kartenpaket: Was die App bis dahin schon übernommen hat, wird hier gelöscht */
async function load(p) {
  if (!db) throw new Error('Ablage'); const upto = (p.bis && p.bis[dev.id]) || 0, a = ops.filter(o => o.at <= upto), r = Object.values(rounds).filter(x => x.t1 <= upto), z = doubts.filter(x => x.at <= upto);
  await write([FEST, ANTW, RUND, ZWEI], s => { s(FEST).put(p, 'karten'); a.forEach(o => s(ANTW).delete(keyOf(o))); r.forEach(x => s(RUND).delete(x.id)); z.forEach(x => s(ZWEI).delete(x.id)); });
  if (root.navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return { confirmed: r.length };
}
/* alles, was die App noch nicht bestätigt hat */
const results = () => ({ app: 'LensoLingua', art: 'ergebnisse', v: 1, at: Date.now(), geraet: dev.id, name: dev.name, antworten: ops.map(o => ({ l: o.l, id: o.id, r: o.r, at: o.at, info: o.info || {} })), runden: Object.values(rounds), zweifel: doubts });
async function wipe() { if (db) db.close(); db = null; await new Promise((ok, no) => { const q = indexedDB.deleteDatabase(NAME); q.onsuccess = ok; q.onerror = q.onblocked = () => no(new Error('belegt')); }); Object.keys(localStorage).filter(k => k.startsWith('ll.')).forEach(k => localStorage.removeItem(k)); }

function push(l, id, r, info) { const o = { l, id, r, at: Date.now(), info: Object.assign(r === 1 ? { dev: dev.name } : {}, info) }; if (!apply(o)) { o.at = cards[l][id].last + 1; apply(o); } ops.push(o); keep(ANTW, keyOf(o), o); tell(); }
const lessons = () => [pack && pack.en, pack && pack.fr].flatMap(x => (x && x.lektionen) || []).filter(l => l.at).sort((a, b) => a.at - b.at);

root.LLStore = {
  part: 1, LS, dev, uid, note, errs, open, load, wipe, results, use: async () => null, init: async () => {},
  on(f) { subs.add(f); return () => subs.delete(f); },
  get pack() { return pack; }, get broken() { return broken; }, get waiting() { return { rounds: Object.values(rounds), answers: ops.length }; },
  status: 'live', pending: 0, error: '', known: true, main: {}, tests: [], skipped: [], own: {}, ownFr: {}, erfolge: { rang: {}, bild: {} }, fall: { picks: {}, done: {} },
  get cards() { return cards.karten; }, get cardsFr() { return cards.karten_fr; }, get profil() { return (pack && pack.prof) || {}; }, get finished() { return lessons().map(l => ({ id: l.id, at: l.at })); },
  get rounds() { return Object.values(Object.assign({}, Object.fromEntries(((pack && pack.tage) || []).map(r => [r.id, r])), rounds)); },
  level(s) { const p = (pack && pack.prof) || {}; return (p.level && p.level[s || 'a']) || 2; }, lesson(id) { const l = lessons().find(x => x.id === id); return l ? { n: 1, first: l.at, last: l.at, lv: {} } : null; }, modul: () => null, devices: () => [],
  review(id, r, info) { push('karten', id, r, info); }, reviewFr(id, r, info) { push('karten_fr', id, r, info); },
  round(data) { const x = Object.assign({ v: 1, dev: dev.name, id: uid() }, JSON.parse(JSON.stringify(data))); rounds[x.id] = x; keep(RUND, x.id, x); tell(); },
  doubt(d) { const x = Object.assign({ id: uid(), at: Date.now(), dev: dev.name }, JSON.parse(JSON.stringify(d))); doubts.push(x); keep(ZWEI, x.id, x); },
  patch() {}, setLevel() {}, setLevels() {}, earn() {}, lessonDone() {}, modulDone: () => 0, fallDone() {}, addOwn() {}, talk() {}, device() {}
};
root.addEventListener('error', e => note(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
root.addEventListener('unhandledrejection', e => note('Promise: ' + ((e.reason && e.reason.message) || e.reason)));
})(typeof globalThis !== 'undefined' ? globalThis : this);
