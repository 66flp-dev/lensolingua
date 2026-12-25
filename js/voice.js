/* LensoLingua – Stimme und Diktat
   Stimme: Claude, wo die Plattform sie anbietet, sonst die Stimme des Geräts.
   Diktat: über die Plattform (Chrome-Tab, Hauptfenster der Desktop-App); auf dem iPhone über die Mikrofontaste der Tastatur. */
(function (root) {
'use strict';
const St = root.LLStore, LS = St.LS, synth = root.speechSynthesis;
const touch = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
const set = Object.assign({ voice: 'auto', loud: !touch, tempo: 1, pause: 2 }, LS.get('ll.set', {}));   // am Telefon spricht die App erst nach dem Einschalten von selbst; pause: Sekunden bis zum Absenden, 0 = von Hand
const save = () => LS.set('ll.set', set);
const subs = new Set(), tell = () => subs.forEach(f => f());
let lang = LS.get('ll.lang', 'en') === 'fr' ? 'fr' : 'en';                          // Sprache, die gerade gelernt wird
const VKEY = () => lang === 'fr' ? 'voiceFr' : 'voice', chosen = () => set[VKEY()] || 'auto', TAG = () => lang === 'fr' ? 'fr-FR' : 'en-GB';
let T = null, D = null, off = false, ready = false, list = [], state = 'idle', gen = 0, lastCode = '';

/* ---------- Stimmen des Geräts ---------- */
/* Scherzstimmen heißen auf deutschen Geräten „Glocken“ oder „Flüstern“. Auf Apple-Geräten zählen deshalb nur bekannte natürliche Stimmen. */
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|deranged|hysterical|pipe|flüstern|glocken|neuigkeiten|monster|orgel|seifenblasen|katrin/i;
const APPLE = /Macintosh|iPhone|iPad/.test(navigator.userAgent);
const NATURAL = /^(aaron|alex|allison|arthur|ava|catherine|daniel|evan|fiona|gordon|isha|jamie|joelle|karen|kate|lee|martha|matilda|moira|nathan|nicky|noelle|nora|oliver|rishi|samantha|sangeeta|serena|stephanie|susan|tessa|tom|veena|victoria|zoe|amélie|amelie|aude|audrey|aurélie|aurelie|chantal|jacques|marie|nicolas|thomas)\b|siri|google|microsoft|premium|enhanced|erweitert/i;
const ROBOT = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
function score(v) { return (/en[-_]GB|fr[-_]FR/i.test(v.lang) ? 8 : /en[-_](AU|IE)|fr[-_](BE|CH)/i.test(v.lang) ? 3 : /en[-_]US|fr[-_]CA/i.test(v.lang) ? 2 : 0) + (/premium|enhanced|erweitert|natural|neural|siri/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/kate|serena|stephanie|martha|libby|sonia|female|audrey|aur[ée]lie|thomas|denise|henri/i.test(v.name) ? 1 : 0) - (ROBOT.test(v.name) ? 6 : 0) - (NOVELTY.test(v.name) ? 20 : 0); }
function load() {
  try { const en = synth ? synth.getVoices().filter(v => (lang === 'fr' ? /^fr/i : /^en/i).test(v.lang) && !NOVELTY.test(v.name)) : [], good = APPLE ? en.filter(v => NATURAL.test(v.name)) : en; list = (good.length ? good : en).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name)); } catch (e) { list = []; }
  tell();
}
if (synth) { load(); if (synth.addEventListener) synth.addEventListener('voiceschanged', load); [400, 1500, 4000].forEach(t => setTimeout(load, t)); }
const CLAUDE = [['buttery', 'Buttery'], ['airy', 'Airy'], ['glassy', 'Glassy'], ['rounded', 'Rounded']];
const devVoice = () => (chosen().startsWith('d:') && list.find(v => 'd:' + v.voiceURI === chosen())) || list[0] || null;
const claudeOn = () => !!T && !off;
const kind = () => (claudeOn() && !chosen().startsWith('d:')) ? 'claude' : (!off || chosen().startsWith('d:')) && list.length ? 'geraet' : null;
function setLang(l) { l = l === 'fr' ? 'fr' : 'en'; if (l === lang) return; stop(); if (ear.on) ear.stop(); lang = l; load(); }

function setState(s) { if (state !== s) { state = s; tell(); } }
function stop() { gen++; row++; if (T) { try { T.stop().catch(() => {}); } catch (e) { /* nichts */ } } if (synth) try { synth.cancel(); } catch (e) { /* nichts */ } setState('idle'); }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Spricht einen Text. Muss beim ersten Mal direkt aus einem Klick kommen. */
function speak(text, rate, force, inner) {
  if (!inner) row++;
  const k = force || kind(); if (!k) return Promise.resolve({ ok: false, code: 'keine' });
  const g = ++gen, plain = String(text).replace(/\*/g, '');
  if (ear.on) ear.stop();
  if (k === 'claude') {
    if (synth) try { synth.cancel(); } catch (e) { /* nichts */ }
    setState('speaking'); const v = chosen().startsWith('c:') ? chosen().slice(2) : '';
    const o = { rate: Math.min(1.5, Math.max(.7, (rate || 1) * set.tempo)), language: TAG() }; if (v) o.voice = v;
    return T.speak(plain, o).then(() => ({ ok: true }), e => { const code = (e && e.code) || 'unbekannt'; if (code === 'not_granted') { off = true; } if (code === 'unavailable') T = null; lastCode = code; return { ok: false, code }; })
      .then(r => { if (g === gen) setState('idle'); return r; });
  }
  if (T) { try { T.stop().catch(() => {}); } catch (e) { /* nichts */ } }
  return new Promise(res => {
    const v = devVoice(), u = new SpeechSynthesisUtterance(plain); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = TAG();
    u.rate = Math.min(1.6, Math.max(.5, (rate || 1) * set.tempo * .96)); let done = false, begun = false;
    const end = r => { if (done) return; done = true; clearInterval(t); if (g === gen) setState('idle'); res(r); };
    u.onstart = () => { begun = true; }; u.onend = () => end({ ok: true }); u.onerror = e => end({ ok: e.error === 'interrupted' || e.error === 'canceled', code: e.error });
    const t0 = Date.now(), t = setInterval(() => { if (g !== gen) return end({ ok: false, code: 'stopped' }); const s = (Date.now() - t0) / 1000; if (begun && s > 2 && !synth.speaking && !synth.pending) end({ ok: true }); if (!begun && s > 5) end({ ok: false, code: 'stumm' }); }, 250);
    setState('speaking'); speak.keep = u;
    if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(() => { if (g === gen) synth.speak(u); }, 80); } else synth.speak(u);
  });
}

/* Mehrere Zeilen nacheinander, mit kleiner Pause; on(n) meldet, welche gerade gesprochen wird */
let row = 0;
async function speakAll(L, rate, on) {
  const my = ++row, k = kind(); if (!k || !L.length) return { ok: false, code: 'keine' };
  if (k === 'claude' && T.onLine) {
    const g = ++gen, v = chosen().startsWith('c:') ? chosen().slice(2) : '', o = { rate: Math.min(1.5, Math.max(.7, (rate || 1) * set.tempo)), language: TAG() }; if (v) o.voice = v; if (ear.on) ear.stop(); if (synth) try { synth.cancel(); } catch (e) { /* nichts */ }
    setState('speaking'); const off1 = T.onLine(e => { if (my === row && on) on(e.line); });
    const r = await T.speak(L.map((t, i) => Object.assign({ text: String(t).replace(/\*/g, '') }, i ? { gapBeforeMs: 650 } : {})), o).then(() => ({ ok: true }), e => ({ ok: false, code: (e && e.code) || 'unbekannt' })); off1(); if (g === gen) setState('idle'); if (r.ok || my !== row || !list.length || !/rate_limited|upstream_error|unavailable/.test(r.code)) return r;
  }
  for (let i = 0; i < L.length; i++) { if (my !== row) return { ok: false, code: 'stopped' }; if (on) on(i); const r = await speak(L[i], rate, k === 'claude' && list.length ? 'geraet' : undefined, true); if (my !== row) return { ok: false, code: 'stopped' }; if (!r.ok) return r; await wait(420); }
  return { ok: true };
}

/* ---------- Diktat ---------- */
const join = (a, b) => a && b && !/\s$/.test(a) && !/^[\s.,!?;:]/.test(b) ? a + ' ' + b : a + b;
const ear = {
  on: false, busy: false, final: '', part: '', cb: null, code: '',
  get ok() { return !!D && !ear.denied && !ear.not[lang]; }, denied: false, not: {},   // not: Sprachen, die das Diktat hier nicht kann
  start(cb) {                               // direkt aus dem Klick aufrufen
    if (!D) return Promise.resolve(false);
    if (T && state === 'speaking') { gen++; try { T.stop().catch(() => {}); } catch (e) { /* nichts */ } setState('idle'); } if (synth) try { synth.cancel(); } catch (e) { /* nichts */ }
    ear.cb = cb; ear.final = ''; ear.part = ''; ear.code = ''; ear.busy = true; ear.on = true; tell();
    const l = lang; ear.lang = l; return D.start({ language: l }).then(() => { ear.busy = false; tell(); return true; }, e => { ear.on = ear.busy = false; ear.code = (e && e.code) || 'unbekannt'; if (ear.code === 'not_granted') ear.denied = true; if (ear.code === 'unavailable') { if (l === 'fr') ear.not.fr = true; else ear.denied = true; } const c = ear.cb; ear.cb = null; tell(); if (c) c({ error: ear.code }); return false; });
  },
  stop() { if (!D || !ear.on) return Promise.resolve(); ear.busy = true; tell(); return D.stop().catch(() => {}).then(() => { ear.busy = false; tell(); }); }
};
function hook() {
  D.onPartial(e => { ear.part = e.text || ''; if (ear.cb) ear.cb({ text: join(ear.final, ear.part).trim() }); });
  D.onFinal(e => { ear.final = join(ear.final, e.text || ''); ear.part = ''; if (ear.cb) ear.cb({ text: ear.final.trim(), final: true }); });
  D.onState(e => { if (e.state === 'idle') { const was = ear.on; ear.on = false; ear.busy = false; const c = ear.cb; ear.cb = null; if (e.reason === 'not_granted') ear.denied = true; if (e.reason === 'unavailable') { if (ear.lang === 'fr') ear.not.fr = true; else ear.denied = true; } tell(); if (was && c) c({ text: join(ear.final, ear.part).trim(), end: true, reason: e.reason }); } else { ear.on = true; ear.busy = e.state !== 'listening'; tell(); } });
}

async function init() {
  const [t, d] = await Promise.all([St.use('tts'), St.use('dictation')]);
  T = t; D = d; ready = true;
  if (T) try { T.onState(({ state: s }) => { if (s === 'idle') setState('idle'); }); } catch (e) { St.note('tts ' + e.message); }
  if (D) try { hook(); } catch (e) { St.note('dictation ' + e.message); D = null; }
  tell();
}
root.LLVoice = {
  init, speak, speakAll, stop, ear, set, save, CLAUDE, setLang, get lang() { return lang; }, get choice() { return chosen(); }, choose(v) { set[VKEY()] = v; save(); }, on(f) { subs.add(f); return () => subs.delete(f); },
  get ready() { return ready; }, get list() { return list; }, get kind() { return kind(); }, get has() { return !!kind(); }, get claude() { return claudeOn(); }, get off() { return off; }, get device() { return devVoice(); }, get state() { return state; }, get lastCode() { return lastCode; }, wait
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
