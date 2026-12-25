/* LensoLingua – Französischkurs, Oberfläche: Start, Lektion, Check-in, Modulabschluss
   Zweiter Teil (fr-pages.js): Wörter, Verben, Fehlerheft, Fortschritt, Einstellungen.
   Der Kurs hängt als Gast in der Hülle: Ist Französisch gewählt, zeigt app.js die Ansichten aus VIEWS. */
(function (root) {
'use strict';
const A = root.LLApp, F = root.LLFr, K = root.LLFrCheck, Q = root.LLFrPlan, LEX = root.LLFrLex, { R, I, St, V, P, LS, $, $$, esc, hi, touch, plural, word, cap, ago, btn, toast, DO, LEAVE } = A;
const VIEWS = {}, live = $('#live');
let run = null, Y = null, done = null, timer = 0;          // Runde, laufende Aufgabe, Abschluss, Zeitgeber für „weiter“

/* ---------- Kleinkram ---------- */
const md = s => esc(s).replace(/\*([^*]+)\*/g, '<i lang="fr">$1</i>');
const card = id => F.ALL[id], cards = () => { F.adopt(St.ownFr); return St.cardsFr; };   // eigene Sätze aus Gesprächen sind Karten wie alle anderen
const finished = () => St.finished.filter(d => F.lesson(d.id)), doneIds = () => finished().map(d => d.id);
const passed = () => doneIds().concat(St.skipped.filter(m => F.MODULES[m]).flatMap(m => F.MODULES[m].lessons));
const upNext = () => F.next(passed()), nrOf = id => F.LESSONS.findIndex(l => l.id === id) + 1;
const help = () => (St.profil.hilfe && St.profil.hilfe.n) || 1, HELP = { 1: ['viel', 'Du ordnest und ergänzt viel, bevor du frei schreibst.'], 2: ['normal', 'Neues wird kurz geführt, danach schreibst du selbst.'], 3: ['wenig', 'Du schreibst fast alles frei, auch neue Sätze.'] };
const rate = () => ({ 1: .85, 2: .9, 3: 1 })[run ? run.help : help()];
const mark = s => I.strand(s === 'l' ? 'w' : s), tag = s => `<span class="stag">${mark(s)}${F.STRANDS[s].name}</span>`;
const say = (text, label, r) => V.has ? btn('spk', 'say', I.ICON.sound + `<span>${label || 'Anhören'}</span>`, ` data-say="${esc(text)}" data-rate="${r || rate()}"`) : '';
const ipa = c => { if (LS.get('ll.ipa', 1) === 0) return ''; const T = c.show.replace(/’/g, "'").split(', ').map(x => LEX.IPA[x]).filter(Boolean); return T.length ? `<span class="ipa" aria-hidden="true">[${esc([...new Set(T)].join(', '))}]</span>` : ''; };
const person = k => F.PEOPLE[k] || F.PEOPLE.lea, face = k => I.face(I.OBJ[k] ? k : 'gast');
const obj = k => I.OBJ[k] ? k : 'kalender';
const spec = c => ({ s: c.s, alt: c.alt, kind: c.k, noun: c.noun, pl: c.pl });
const oldCase = c => !!c && c.bad > 0 && c.ok < 3 && R.dayKey(c.last) !== R.dayKey(Date.now());
const due = () => Q.due(cards(), Date.now()).length;

/* ---------- Start ---------- */
const saved = () => { const r = LS.get('ll.frun', null); return r && r.v === 1 && Date.now() - r.at < 36 * 36e5 && r.steps && r.steps[r.si] && (!r.lesson || F.lesson(r.lesson)) && r.steps.every(s => s.q.every(i => !i.x || card(i.x)) && s.q.every(i => !i.ids || i.ids.every(card))) ? r : null; };
const NAME = r => r.ttl ? r.ttl : r.kind === 'lesson' ? F.lesson(r.lesson).title : r.kind === 'quiz' ? 'Modulabschluss' : r.big ? 'Große Wiederholung' : 'Daily Check-in';
const ofTotal = n => `Lektion ${n} von ${F.TOTAL}`, nameOf = L => L.own ? 'Eigener Text' : ofTotal(nrOf(L.id));
function helpPick(id) {
  id = id || 'fh'; const h = help();
  return `<h2 class="lvlh" id="${id}h">Hilfe in den Übungen</h2><fieldset class="lvl" aria-labelledby="${id}h">${[1, 2, 3].map(n => `<label><input type="radio" name="${id}" id="${id}${n}" value="${n}" data-help="${n}"${n === h ? ' checked' : ''}><span>${cap(HELP[n][0])}</span></label>`).join('')}</fieldset><p class="lvlt">${HELP[h][1]} <span class="q">Die App passt das nach deinen Lektionen selbst an.</span></p>`;
}
VIEWS.home = () => {
  const r = saved(), L = upNext(), list = finished(), today = R.dayKey(Date.now()), here = St.rounds.filter(x => x.lang === 'fr' && x.day === today && x.t1), ci = here.some(x => x.kind === 'checkin'), les = here.some(x => x.kind === 'lesson'), n = due(), wait = !St.known && St.status === 'loading', any = Object.keys(cards()).filter(card).length > 3;
  const ciBtn = c => btn(c, 'fr-checkin', ci ? 'Noch ein Check-in' : 'Daily Check-in, 3 Minuten', any ? '' : ' disabled aria-describedby="cinote"'), dueNote = n ? (n > 30 ? 'Mehr als 30 Karten sind' : plural(n, 'Karte ist', 'Karten sind')) + ' heute fällig.' : ''; let a;
  if (r) a = { meta: ['Angefangen', r.kind === 'lesson' ? nameOf(F.lesson(r.lesson)) : r.kind === 'quiz' ? esc(F.MODULES[r.mod].name) : 'Französisch'], h: NAME(r), fr: r.kind === 'lesson', p: 'Du warst bei „' + esc(r.steps[r.si].name) + '“.', b: btn('pri', 'fr-resume', 'Weitermachen') + btn('sec', 'fr-drop', 'Verwerfen') };
  else if (n >= 40) a = { meta: ['Zwischendurch', '8 Minuten'], h: 'Große Wiederholung', p: (n > 60 ? 'Mehr als sechzig' : n) + ' Karten sind fällig. Eine längere Runde räumt auf, danach lernt sich Neues wieder leichter.', help: 1, b: btn('pri', 'fr-big', 'Wiederholen') + (L ? btn('sec', 'fr-lesson', 'Lieber die nächste Lektion', ` data-id="${L.id}"`) : ciBtn('sec')) };
  else if (L) a = { meta: [ofTotal(nrOf(L.id)), tag(L.strand) + '<span class="mins">12 Minuten</span>'], h: L.title, fr: 1, p: md(L.teaser), help: 1, b: les && !ci && any ? ciBtn('pri') + btn('sec', 'fr-lesson', 'Nächste Lektion', ` data-id="${L.id}"`) : btn('pri', 'fr-lesson', 'Lektion starten', ` data-id="${L.id}"${wait ? ' disabled' : ''}`) + ciBtn('sec'), note: wait ? 'Einen Moment, dein Lernstand wird geladen.' : !list.length ? 'Du fängst bei null an. Jede Lektion bringt ein paar Wörter, eine Regel und ein kurzes Gespräch. Der Check-in öffnet sich nach der ersten.' : les ? 'Eine Lektion hast du heute schon geschafft. ' + dueNote : dueNote };
  else a = { meta: [plural(list.length, 'Lektion', 'Lektionen') + ' geschafft', '3 Minuten'], h: 'Daily Check-in', p: (F.LESSONS.length < F.TOTAL ? 'Du hast alle Lektionen durch, die es bisher gibt. Die nächsten kommen gerade dazu. ' : 'Du hast den ganzen Kurs durch. ') + dueNote, help: 1, b: ciBtn('pri') + btn('sec', 'course', 'Lektion wiederholen') };
  const bad = Object.entries(cards()).filter(([i, c]) => card(i) && c.bad > 0), shut = bad.filter(([, c]) => P.isClosed(c)).length, open = bad.length - shut, plan = F.LESSONS.filter(l => !passed().includes(l.id)).slice(L && !r ? 1 : 0).slice(0, 3);
  return `<div class="hero">${I.lyon ? I.lyon() : I.room()}</div><main class="home"><section class="lead">${A.langPick()}<p class="meta"><b>${a.meta[0]}</b><span class="mr">${a.meta[1]}</span></p><h1${a.fr ? ' lang="fr"' : ''}>${esc(a.h)}</h1><p class="sub">${a.p}</p><div class="cta">${a.b}</div>${a.note ? `<p class="note" id="cinote">${a.note}</p>` : ''}${a.help ? helpPick() : ''}${root.LLApp.frTalk && list.length ? root.LLApp.frTalk.box() : ''}</section>` +
    `<aside><section><h2>Diese Woche</h2>${A.week()}${St.rounds.length ? btn('lnk', 'progress', 'Fortschritt ansehen') : ''}</section>${A.taskBox()}<section><h2>Fehlerheft</h2><p>${bad.length ? (open ? plural(open, 'offener Fall', 'offene Fälle') : 'Kein Fall offen') + (shut ? ', ' + shut + ' geschlossen' : '') + '.' : 'Noch leer. Jeder Fehler landet hier von selbst.'}</p>${bad.length ? btn('lnk', 'book', 'Fehlerheft öffnen') : ''}</section>` +
    `<section><h2>Als Nächstes im Kurs</h2><ul class="next">${plan.map(x => `<li>${mark(x.strand)}<span lang="fr">${esc(x.title)}</span><span class="q">Lektion ${nrOf(x.id)}</span></li>`).join('') || '<li><span class="q">Mehr ist noch nicht da.</span></li>'}</ul><div class="lnks">${btn('lnk', 'course', 'Alle Einheiten')}${btn('lnk', 'fwords', 'Wörter')}${btn('lnk', 'fverbs', 'Verben')}${btn('lnk', 'fsound', 'Aussprache')}${list.length && A.trainer && A.trainer.LIVE ? btn('lnk', 'trainer', 'Kartentrainer') : ''}</div></section></aside></main><footer>${A.syncLine()}<p class="q">${list.length} von ${F.TOTAL} Lektionen</p></footer>`;
};

/* ---------- Ablauf ---------- */
function begin(kind, o) {
  const now = Date.now(), base = { st: cards(), help: help(), voice: V.has, now, seed: now % 1e9, big: o.big, done: doneIds() }; clearTimeout(timer);
  const steps = o.steps ? o.steps(base) : kind === 'lesson' ? Q.lesson(o.id, base) : kind === 'quiz' ? Q.quiz(o.mod, base) : Q.checkin(base); if (!steps.length || !steps[0].q.length) return toast('Dafür gibt es noch keine Karten. Mach zuerst eine Lektion.');
  run = { v: 1, kind, ttl: o.ttl, sub: o.sub, mins: o.mins, long: o.long, big: o.big ? 1 : 0, lesson: o.id || '', mod: o.mod || (o.id ? F.lesson(o.id).mod : ''), steps, si: 0, qi: 0, res: [], t0: now, ms: 0, help: base.help, seed: base.seed }; show(true);
}
const cur = () => run.steps[run.si].q[run.qi], quiz = () => run.kind === 'quiz';
function keep() { if (run) { run.at = Date.now(); LS.set('ll.frun', run); } }
function show(first) { Y = null; keep(); if (first || A.state.view !== 'frun') A.go('frun'); else { V.stop(); A.hush(); A.render(); root.scrollTo(0, 0); const w = $('.work'); if (w) w.scrollTop = 0; } arrive(); }
function next() {
  clearTimeout(timer); if (!run) return; V.stop(); let s = run.steps[run.si]; run.qi++;
  while (run.qi >= s.q.length) { run.si++; run.qi = 0; if (run.si >= run.steps.length) return finish(); s = run.steps[run.si]; if (s.q.length === 1 && s.q[0].t === 'later') s.q = Q.look(run.lesson, run.res, { help: run.help, seed: run.seed, now: run.t0, voice: V.has }); }
  show();
}
/* neue Aufgabe: Zustand anlegen. Wo geschrieben oder gesprochen wird, übernimmt die Hülle Diktat und Sprechpause (A.free) */
function make() {
  const it = cur(), c = it.x ? card(it.x) : null; Y = { it, c, ph: 'ask', no: 0, tip: 0, t0: Date.now(), line: [], ok: {}, miss: {}, wrong: '' };
  if (it.t === 'hear' && !V.has) it.t = 'pick', Object.assign(it, { o: it.o.map(x => { const z = Object.values(F.ALL).find(k => k.show === x); return z ? z.de : x; }) });
  if (it.t === 'dict' && !V.has) it.t = 'type';
  if (['type', 'dict', 'talk', 'rep'].includes(it.t)) Y.X = A.free({ ex: { ty: it.t === 'rep' ? 'rep' : 'tr', s: c.s, fr: 1 }, at: 'frun', auto: 1 }); return Y;
}
const loud = () => V.set.loud && V.has;
function arrive() {                                        // nach dem Aufbau: vorlesen, Eingabefeld ansteuern
  const { it, c } = Y; if (loud()) { if (['pick', 'hear', 'dict', 'rep'].includes(it.t)) A.speak(c.show, rate()); else if (it.t === 'talk') A.speak(c.q, rate()); else if (it.t === 'words') playAll(it.ids); }
  if (['type', 'talk', 'dict'].includes(it.t)) { if (!(touch && it.t === 'dict')) A.focusOn('#a0'); } else if (it.t === 'gap') A.focusOn('.gap'); else if (['words', 'rule', 'sound', 'text'].includes(it.t) || it.t === 'rep') { const f = $('#next'); if (f && !touch) f.focus({ preventScroll: true }); }
}
function playAll(ids) { const my = Y; V.speakAll(ids.map(i => card(i).show), rate(), n => { $$('.tl li').forEach((x, k) => x.classList.toggle('now', Y === my && k === n)); }).then(() => { $$('.tl li.now').forEach(x => x.classList.remove('now')); }); }

/* ---------- Bewerten ---------- */
function note(r, ans) {                                    // Ergebnis einer Aufgabe festhalten
  const { it, c } = Y, ms = Math.min(12e4, Date.now() - Y.t0); run.ms += ms; const old = it.rec && r > 1 && oldCase(cards()[it.x]) ? 1 : 0, closed = old && cards()[it.x].ok === 2 ? 1 : 0;
  run.res.push({ t: it.t, x: it.x || '', r, ms, m: Y.X ? Y.X.mode : 't', w: r === 1 ? String(ans || '').slice(0, 200) : '', old, closed, again: it.again || 0 }); Y.closed = closed;
  if (it.rec && c && c.k !== 'd') review(it.x, r, r === 1 ? { wrong: String(ans || '').slice(0, 200), how: it.t } : {}, 0);
  const said = new Set(K.words(ans || '').map(K.bare)), knew = i => { const w = card(i), T = K.words(w.noun ? w.bare : w.s).map(K.bare); return T.every(x => said.has(x)); };
  const gap = it.t === 'gap' || it.t === 'choice', read = /^(tiles|choice|pick)$/.test(it.t);   // read: die übrigen Wörter des Satzes wurden nur gelesen, nicht selbst gebraucht
  (it.cov || []).forEach(i => { const own = !gap || K.words(c.gap.sol).some(x => K.words(card(i).s).includes(x)); review(i, r > 1 ? 3 : !ans || it.t === 'pick' ? 2 : it.t === 'tiles' || (gap ? !own : knew(i)) ? 3 : 1, {}, own && !read ? 0 : 1); });
  if (r === 3 && c && ['type', 'dict', 'talk', 'tiles'].includes(it.t)) Q.carried(it.x, cards(), Date.now()).forEach(i => { if (!(it.cov || []).includes(i)) review(i, 3, {}, it.t === 'tiles' ? 1 : 0); }); keep();
}
/* Stand einer Karte fortschreiben. Sätze, die kein Kernsatz sind, werden erst eine Karte, wenn sie falsch waren. rc: wie oft nacheinander nur wiedererkannt */
function review(id, r, info, seen) { const c = card(id), s = cards()[id]; if (c.k === 's' && r > 1 && !c.key && !s) return; St.reviewFr(id, r, Object.assign({ rc: seen ? ((s && s.rc) || 0) + 1 : 0 }, info)); }
const soundsLike = (c, a) => { const n = K.words(a).length; return [c.s].concat(c.alt.flatMap(K.expand).slice(0, 60)).some(s => { const h = K.heard(s, a); return h.share >= .99 && Math.abs(K.words(s).length - n) <= 1; }); };
function submit(auto) {
  if (!run || !Y || Y.ph === 'ok' || Y.ph === 'sol') return; const { it, c } = Y; let a = '', full;
  if (it.t === 'gap') { const f = $('.gap'); a = f.value.trim(); if (!a) return f.focus(); full = c.s.slice(0, c.gap.a) + a + c.s.slice(c.gap.b); }
  else if (it.t === 'tiles') { if (!Y.line.length) return; a = full = Y.line.map(i => it.o[i]).join(' '); }
  else { const f = $('#a0'); if (!f) return; a = full = f.value.trim(); if (!a) return f.focus(); }
  A.hush(); if (V.ear.on) V.ear.stop(); const said = Y.X && Y.X.mode === 'd'; Y.ans = a;
  if (it.t === 'rep') { const h = K.heard(c.s, a); Y.heard = h; Y.ph = h.ok || Y.no ? 'ok' : 'again'; Y.no++; if (Y.ph === 'ok') note(0); return draw(auto && touch ? '' : '#next'); }
  let v = K.judge(spec(c), full); if (v.empty) return; if (c.k === 'w' && /\d/.test(a)) v = { ok: false, hint: 'Schreib die Zahl als Wort.', marks: [], soft: true };
  if (!v.ok && said && soundsLike(c, a)) v = { ok: true, note: 'Gesprochen stimmt es. So schreibt man es.', marks: [], diff: 1 };
  Y.v = v; if (v.soft && !quiz()) { Y.soft = v.hint; return draw(it.t === 'gap' ? '.gap' : '#a0'); } Y.soft = '';
  if (v.ok) { const r = Y.no ? 1 : Y.tip ? 2 : 3; Y.r = r; Y.ph = 'ok'; note(r, Y.wrong); if (loud() && it.t !== 'dict') A.speak(c.show, rate()); }
  else { if (!Y.no) Y.wrong = full; Y.no++; Y.ph = Y.no >= 2 || quiz() ? 'sol' : 'again'; if (Y.ph === 'sol') { Y.r = 1; note(1, Y.wrong); if (loud()) A.speak(c.show, rate()); } else if (it.t === 'tiles') keepGood(); }
  draw(auto && touch ? '' : Y.ph === 'again' ? (it.t === 'gap' ? '.gap' : '#a0') : '#next'); live.textContent = Y.ph === 'ok' ? 'Richtig.' : Y.ph === 'sol' ? 'Lösung: ' + c.s : String(v.hint || '').replace(/\*/g, '');
}
function keepGood() { const T = Q.cutTiles(Y.c.s).map(K.low), L = []; for (const i of Y.line) { if (K.low(Y.it.o[i]) !== T[L.length]) break; L.push(i); } Y.line = L; }   // der richtige Anfang bleibt liegen
function giveUp() { if (!Y || Y.ph === 'ok' || Y.ph === 'sol') return; A.hush(); if (V.ear.on) V.ear.stop(); Y.gave = 1; Y.ph = 'sol'; Y.r = 1; note(1, Y.wrong); if (loud()) A.speak(Y.c.show, rate()); draw('#next'); }
function doubt() { const l = run.res[run.res.length - 1]; if (!l || l.x !== Y.it.x) return; St.doubt({ ex: Y.it.x, lang: 'fr', a: String(Y.wrong || Y.ans).slice(0, 300), lv: run.help }); l.r = 2; if (Y.it.rec) St.reviewFr(Y.it.x, 2); Y.ph = 'ok'; Y.v = { ok: true, note: 'Deine Antwort zählt als richtig und ist zur Prüfung notiert.', marks: [] }; draw('#next'); }
/* Auswahl: ein Versuch. Richtig geht nach dem Vorlesen von selbst weiter, falsch bleibt stehen */
function choose(i) {
  if (!Y || Y.ph !== 'ask' || !Y.it.o || Y.it.o[i] == null) return; const { it, c } = Y, right = i === it.r; Y.pick = i; Y.ph = right ? 'ok' : 'sol'; Y.r = right ? 3 : 1; note(Y.r, it.t === 'choice' ? c.s.slice(0, c.gap.a) + it.o[i] + c.s.slice(c.gap.b) : it.t === 'art' ? it.o[i] + ' ' + c.bare : it.o[i]);
  const voice = loud() && c && it.t !== 'pick' ? A.speak(c.show, rate()) : null; draw(right ? '' : '#next'); live.textContent = right ? 'Richtig.' : 'Richtig wäre: ' + it.o[it.r]; if (right) onward(voice, it.t === 'ask' ? 900 : 650);
}
function onward(voice, min) { const my = Y, t0 = Date.now(), go = () => { if (Y === my) next(); }; if (!voice) { timer = setTimeout(go, min + 250); return; } const late = setTimeout(() => { if (Y === my) go(); }, 6000); voice.then(() => { clearTimeout(late); if (Y === my) timer = setTimeout(go, Math.max(300, min - (Date.now() - t0))); }); }
function pair(side, id) {
  if (Y.ok[id] || Y.ph !== 'ask') return; Y[side] = Y[side] === id ? '' : id; Y.flash = ''; if (side === 'l' && Y.l && loud()) A.speak(card(id).show, rate());
  if (Y.l && Y.rr) { const a = Y.l, b = Y.rr; if (a === b) { Y.ok[a] = 1; const r = Y.miss[a] ? 1 : 3, s = cards()[a], old = Y.it.rec && r > 1 && oldCase(s) ? 1 : 0; run.res.push({ t: 'pairs', x: a, r, ms: 0, m: 't', w: '', old, closed: old && s.ok === 2 ? 1 : 0 }); if (Y.it.rec || (Y.it.recs || []).includes(a)) review(a, r, r === 1 ? { wrong: '', how: 'pairs' } : {}, 1); } else { Y.miss[a] = Y.miss[b] = 1; Y.flash = a + ' ' + b; } Y.l = Y.rr = ''; }
  const all = Y.it.ids.every(i => Y.ok[i]); if (all) { run.ms += Math.min(12e4, Date.now() - Y.t0); Y.ph = 'ok'; keep(); } draw(''); if (all) onward(null, 500);
}

/* ---------- Aufgaben anzeigen ---------- */
const ACC = 'é è ê à â ç î ô ù œ'.split(' '), accents = () => LS.get('ll.acc', 1) === 0 ? '' : `<div class="acc" role="group" aria-label="Zeichen einfügen">${ACC.map(c => `<button type="button" tabindex="-1" data-do="fr-acc" data-c="${c}">${c}</button>`).join('')}</div>`;
const opts = it => `<div class="opts2">${it.o.map((o, i) => { const st = Y.ph === 'ask' ? '' : i === it.r ? ' good' : i === Y.pick ? ' bad' : ' off'; return `<button type="button" class="opt${st}" data-do="fr-opt" data-i="${i}"${Y.ph === 'ask' ? '' : ' disabled'}${/pickfr|hear|art|choice/.test(it.t) ? ' lang="fr"' : ''}>${touch ? '' : `<span class="nr" aria-hidden="true">${i + 1}</span>`}<span>${esc(o)}</span></button>`; }).join('')}</div>`;
const player = c => `<div class="hear">${btn('play', 'say', I.ICON.sound, ` data-say="${esc(c.show)}" data-rate="${rate()}" aria-label="Anhören"`)}${btn('lnk', 'say', 'Langsam', ` data-say="${esc(c.show)}" data-rate=".7"`)}</div>`;
const bubble = (t, marks) => t ? `<p class="bub" lang="fr"><span class="vh">Deine Antwort: </span>${A.marked(t, marks)}</p>` : '';
const nextRow = more => `<div class="row">${btn('pri', 'fr-next', 'Weiter', ' id="next"')}${more || ''}</div>`;
const sol = (c, small) => `<div class="sol"><p class="say${small ? ' sm' : ''}" lang="fr">${esc(c.show)}</p>${say(c.show)}</div>`;
const tipText = c => { const W = c.s.split(/\s+/), n = Math.min(W.length - 1 || 1, Y.tip * (W.length > 6 ? 2 : 1)); return W.length === 1 ? 'Beginnt mit *' + W[0].slice(0, Math.min(W[0].length - 1, Y.tip + 1)) + '…*' : 'Beginnt mit *' + F.nb(W.slice(0, n).join(' ')) + ' …*'; };
function field(o) {
  const { it, c } = Y, up = (quiz() ? '' : Y.tip < 3 && Y.ph !== 'again' ? btn('lnk', 'fr-tip', Y.tip ? 'Mehr Hilfe' : 'Tipp') : '') + btn('lnk', 'fr-giveup', quiz() ? 'Weiß ich nicht' : 'Lösung zeigen');
  return A.composer(Object.assign({ small: 1, hint: c.k === 'w' ? 'Das Wort auf Französisch' : it.t === 'dict' ? 'Was hörst du?' : 'Deine Antwort', text: Y.ph === 'again' && !(touch && Y.X.mode === 'd') ? Y.ans : Y.soft ? Y.ans : '', link: `<span class="lk2">${up}</span>`, max: 200 }, o)) + accents();
}
function result(small) {                                   // nach der Antwort
  const { it, c } = Y, okk = Y.ph === 'ok', v = Y.v || {}, typed = Y.ans && it.t !== 'tiles', differs = typed && K.words(it.t === 'gap' ? c.s.slice(0, c.gap.a) + Y.ans + c.s.slice(c.gap.b) : Y.ans).join(' ') !== K.words(c.s).join(' '); let h = '';
  if (typed && it.t !== 'gap' && c.k !== 'w') h += bubble(Y.ans, okk ? [] : v.marks); else if (!okk && typed && it.t !== 'gap') h += bubble(Y.ans, []);
  if (okk) h += `<p class="res"><b>${Y.no ? 'Jetzt stimmt es.' : 'Richtig.'}</b> ${v.note ? md(v.note) : ''}</p>`; else if (v.hint && !Y.gave && it.t !== 'tiles' && !/Unterstrichene/.test(v.hint)) h += `<p class="res q">${md(v.hint)}</p>`;
  if (Y.closed) h += '<div class="closed"><span class="stamp" lang="fr">Affaire classée</span><p>Dreimal in wachsendem Abstand gewusst. Der Fall ist geschlossen.</p></div>';
  h += okk && differs && !v.diff && c.k !== 'w' ? `<p class="q">Ebenso gut:</p>${sol(c, 1)}` : (okk ? '' : '<p class="q">So ist es richtig:</p>') + sol(c, okk && it.t !== 'dict');
  if (it.t === 'dict' || it.t === 'talk' || (c.k === 'w' && c.note)) h += `<p class="q">${c.k === 'w' && c.note ? md(c.note) : esc(c.de)}</p>`; if (c.k === 's' && c.note) h += `<p class="why">${md(c.note)}</p>`;
  return h + nextRow(!okk && Y.ans && !Y.gave && it.t !== 'tiles' && !quiz() ? btn('lnk', 'fr-doubt', 'Meine Antwort stimmt auch') : '');
}
const again = () => Y.ph === 'again' ? bubble(Y.ans, Y.v.marks) + `<p class="hint">${md(Y.v.hint)}</p>` : Y.soft ? `<p class="hint">${md(Y.soft)}</p>` : Y.tip ? `<p class="help"><b>Tipp:</b> ${md(tipText(Y.c))}</p>` : '';
const over = () => Y.ph === 'ok' || Y.ph === 'sol';
const blank = (c, inner) => `<p class="say gapline" lang="fr">${esc(c.show.slice(0, c.gap.a))}${inner}${esc(c.show.slice(c.gap.b))}</p>`;
/* Grundform zur Lücke, wenn nur die Verbform zur Wahl steht */
const verbOf = c => { if (!c.gap || !c.gap.opts) return ''; const L = c.gap.opts.map(o => Object.keys(K.lex().of(o.split(' ').pop().replace(/^\S'/, '')) || {})); const v = L[0].find(x => L.every(y => y.includes(x))); return v || ''; };
const wordRow = c => `<li><div><p class="en" lang="fr">${esc(c.show)} ${ipa(c)}</p><p>${esc(c.de)}${c.g && /^l’|^les /.test(c.show) ? ` <span class="q">(${{ m: 'männlich', f: 'weiblich', mf: 'männlich oder weiblich', mpl: 'männlich', fpl: 'weiblich' }[c.g]})</span>` : ''}</p>${c.note ? `<p class="q sm">${md(c.note)}</p>` : ''}${c.law || c.open ? `<p class="q sm">${c.law ? md(c.law) + ' ' : ''}${c.src ? '' : '<span class="un sm">ungeprüft</span>'}</p>` : ''}</div>${say(c.show)}</li>`;
const rules = (r, L) => `<p class="kind">${L.rules.length > 1 ? 'Regel ' + (L.rules.indexOf(r) + 1) + ' von ' + L.rules.length : 'Regel'}</p><h2 class="say">${md(r.title)}</h2>${r.text ? `<p>${md(r.text)}</p>` : ''}${r.dl.length ? `<dl>${r.dl.map(([a, b]) => `<div><dt lang="fr">${md(a)}</dt><dd>${md(b)}</dd></div>`).join('')}</dl>` : ''}${r.ex.length ? `<ul class="exs">${r.ex.map(([a, b]) => `<li><div><p class="en" lang="fr">${hi(a)}</p><p class="q">${esc(b)}</p></div>${say(a.replace(/\*/g, ''))}</li>`).join('')}</ul>` : ''}`;
const sounds = L => `<p class="kind">So klingt es</p>${L.map(s => { const ex = (s.match(/\*[^*]+\*/g) || []).map(x => x.replace(/\*/g, '')).filter(x => x.replace(/[^\p{L}]/gu, '').length > 2 && !/^-/.test(x)); return `<div class="snd"><p class="say sm">${md(s)}</p>${V.has && ex.length ? `<div class="chips">${[...new Set(ex)].map(x => `<button type="button" class="chip" lang="fr" data-do="say" data-say="${esc(x)}" data-rate=".8">${I.ICON.sound}<span>${esc(x)}</span></button>`).join('')}</div>` : ''}</div>`; }).join('')}`;
const SHOW = {
  sound: () => `<div class="ex ruleb">${sounds(F.lesson(run.lesson).sound)}${nextRow()}</div>`,
  words: it => `<div class="ex ruleb"><p class="kind">${plural(it.ids.length, 'neues Wort', 'neue Wörter')}</p><h2 class="say sm">${V.has ? 'Hör zu und sprich laut mit.' : 'Lies die Wörter laut.'}</h2><ul class="tl frw">${it.ids.map(i => wordRow(card(i))).join('')}</ul>${nextRow(V.has ? btn('lnk', 'fr-all', 'Alle anhören') : '')}</div>`,
  rule: it => { const L = F.lesson(run.lesson); return `<div class="ex ruleb">${rules(L.rules[it.n], L)}${nextRow()}</div>`; },
  pairs: it => { const cell = (side, id, text, l) => `<button type="button" class="pr${Y.ok[id] ? ' good' : Y[side] === id ? ' sel' : ''}${(' ' + Y.flash + ' ').includes(' ' + id + ' ') ? ' bad' : ''}" data-do="fr-pair" data-side="${side}" data-id="${id}"${l ? ' lang="fr"' : ''}${Y.ok[id] ? ' disabled' : ''} aria-pressed="${Y[side] === id}">${esc(text)}</button>`; return `<div class="ex"><p class="kind">Ordne zu</p><div class="pairs"><div>${it.ids.map(i => cell('l', i, card(i).show, 1)).join('')}</div><div>${it.o.map(i => cell('rr', i, card(i).de.split(';')[0])).join('')}</div></div></div>`; },
  pick: (it, c) => `<div class="ex"><p class="kind">Was heißt das?</p><p class="say" lang="fr">${esc(c.show)}</p>${say(c.show)}${opts(it)}${tail(c)}</div>`,
  pickfr: (it, c) => `<div class="ex"><p class="kind">Wie heißt das auf Französisch?</p><p class="say">${esc(c.de)}</p>${opts(it)}${tail(c)}</div>`,
  art: (it, c) => `<div class="ex"><p class="kind">Welcher Artikel passt?</p><p class="say" lang="fr"><span class="blank">…</span> ${esc(F.nb(c.bare))}</p><p class="q">${esc(c.de)}</p><div class="two">${opts(it)}</div>${tail(c)}</div>`,
  hear: (it, c) => `<div class="ex"><p class="kind">Was hörst du?</p>${player(c)}${opts(it)}${tail(c)}</div>`,
  choice: (it, c) => `<div class="ex"><p class="kind">Was passt in die Lücke?</p><p class="ctx">${esc(c.de)}</p>${blank(c, `<span class="blank">${over() ? esc(F.nb(it.o[it.r])) : '\u00a0\u00a0…\u00a0\u00a0'}</span>`)}${verbOf(c) ? `<p class="base">Grundform: <i lang="fr">${esc(verbOf(c))}</i></p>` : ''}${opts(it)}${tail(c)}</div>`,
  ask: it => { const L = F.lesson(run.lesson), a = L.asks[it.n]; return `<div class="ex"><p class="kind">Frage ${it.n + 1} von ${L.asks.length} zum Text</p><p class="say sm">${esc(a.q)}</p>${opts(it)}<details class="reread"><summary><b>Text noch einmal lesen</b></summary>${L.own ? A.own.reader(L.id) : textBody(L, 1)}</details>${tail(null)}</div>`; },
  text: () => { const L = F.lesson(run.lesson); if (L.own) return A.own.readPage(L.id, nextRow()); return `<div class="ex ruleb"><p class="kind">Lesetext</p><h2 class="say" lang="fr">${esc(L.text.title)}</h2>${L.text.note ? `<p class="q">${esc(L.text.note)}</p>` : ''}<p class="tip">Tippe auf einen Satz, um die Übersetzung zu sehen.</p>${textBody(L)}${nextRow(V.has ? btn('lnk', 'fr-read', 'Vorlesen') : '')}</div>`; },
  tiles: (it, c) => {
    if (over()) return form(`<p class="kind">Ordne die Wörter</p><p class="say${Y.ph === 'ok' ? ' sm q' : ''}">${esc(c.de)}</p>${result()}`);
    const t = (i, on) => `<button type="button" class="tile${on ? ' on' : ''}" lang="fr" data-do="fr-tile" data-i="${i}">${esc(F.nb(it.o[i]))}</button>`;
    return form(`<p class="kind">Ordne die Wörter</p><p class="say">${esc(c.de)}</p>${Y.ph === 'again' ? `<p class="hint">${md(tileHint())}</p>` : ''}<div class="tline" aria-label="Deine Antwort">${Y.line.map(i => t(i, 1)).join('') || '<span class="q">Tippe die Wörter in der richtigen Reihenfolge an.</span>'}</div><div class="tpool">${it.o.map((x, i) => Y.line.includes(i) ? `<span class="tile gone" aria-hidden="true">${esc(x)}</span>` : t(i)).join('')}</div><div class="row"><button type="submit" class="pri"${Y.line.length ? '' : ' disabled'}>Prüfen</button>${btn('lnk', 'fr-giveup', quiz() ? 'Weiß ich nicht' : 'Lösung zeigen')}</div>`);
  },
  gap: (it, c) => { const w = Math.max(3, c.gap.sol.length) + 2.2, v = verbOf(c); return form(`<p class="kind">${over() ? 'Lücke' : 'Ergänze'}</p><p class="ctx">${esc(c.de)}</p>${over() ? result() : `${blank(c, `<input class="gap${Y.ph === 'again' ? ' bad' : ''}" id="g0" lang="fr" style="width:${w * .62}em" aria-label="Lücke" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" value="${esc(Y.ph === 'again' || Y.soft ? Y.ans : '')}">`)}${v ? `<p class="base">Grundform: <i lang="fr">${esc(v)}</i></p>` : ''}${Y.ph === 'again' || Y.soft ? `<p class="hint">${md(Y.soft || Y.v.hint)}</p>` : Y.tip ? `<p class="help"><b>Tipp:</b> Beginnt mit <i lang="fr">${esc(c.gap.sol.slice(0, Y.tip))}</i></p>` : ''}<div class="row"><button type="submit" class="pri">Prüfen</button>${quiz() || Y.tip > 1 || Y.ph === 'again' ? '' : btn('lnk', 'fr-tip', 'Tipp')}${btn('lnk', 'fr-giveup', quiz() ? 'Weiß ich nicht' : 'Lösung zeigen')}</div>${accents()}`}`); },
  type: (it, c) => form(`<p class="kind">${it.again ? 'Noch einmal: ' : ''}${c.k === 'w' ? (c.noun ? 'Wie heißt das? Mit Artikel, bitte' : 'Wie heißt das auf Französisch?') : 'Sag es auf Französisch'}</p><p class="say${over() ? ' sm q' : ''}">${esc(c.de)}</p>${over() ? result() : `${c.help && run.help < 3 ? `<p class="q">${md(c.help)}</p>` : ''}${again()}${field()}`}`),
  dict: (it, c) => form(`<p class="kind">Schreib, was du hörst</p>${over() ? result() : `${player(c)}${run.help < 3 || Y.ph === 'again' ? `<p class="ctx q">${esc(c.de)}</p>` : ''}${again()}${field()}`}`),
  rep: (it, c) => form(`<p class="kind">Sprich nach</p><p class="say" lang="fr">${Y.heard ? A.marked(c.show, []) : esc(c.show)}</p><p class="q">${esc(c.de)}</p>${player(c)}${Y.ph === 'ok' ? `${Y.ans ? bubble(Y.ans, []) : ''}<p class="res"><b>${Y.heard && Y.heard.ok ? 'Gut zu verstehen.' : 'Weiter geht’s.'}</b> ${Y.heard && !Y.heard.ok ? 'Beim Diktat kommt nicht jeder Laut an. Hör dir den Satz noch einmal an.' : ''}</p>${nextRow()}` : V.ear.ok ? `${Y.ph === 'again' ? bubble(Y.ans, []) + '<p class="hint">Das kam anders an. Hör noch einmal zu und sprich etwas langsamer.</p>' : ''}${A.composer({ hint: 'Hier erscheint, was ankommt', link: btn('lnk', 'fr-next', 'Auslassen'), max: 200 })}` : `<p class="tip">Sprich den Satz zwei- oder dreimal laut nach.</p>${nextRow()}`}`),
  talk: (it, c) => { const L = F.lesson(c.les), T = L.talk, p = person(T.who); return form(`${it.n === 0 && !over() ? `<p class="lead0">${esc(T.place)}</p>` : ''}<div class="who">${face(T.who)}<div><p class="q">${esc(p.name)}</p></div>${say(c.q)}</div><p class="say${over() ? ' sm q' : ''}" lang="fr">${esc(c.q)}</p>${run.help === 1 || Y.de || over() ? `<p class="q">${esc(c.qde)}</p>` : btn('lnk', 'fr-de', 'Übersetzung zeigen')}${over() ? result() : `<div class="slip"><b>Du</b><span>${esc(c.cue)}</span></div>${c.help && run.help < 3 ? `<p class="q">${md(c.help)}</p>` : ''}${again()}${field({ hint: 'Antworte auf Französisch' })}`}`); }
};
function tileHint() { const v = Y.v; return v.code === 'ORD' ? v.hint : v.code === 'MISS' ? 'Es fehlt noch etwas.' : v.code === 'MORE' ? 'Ein Wort ist zu viel.' : v.hint; }
const form = h => `<form class="ex t-${Y.it.t}" id="ex" novalidate>${h}</form>`;
const tail = c => Y.ph === 'sol' ? `<p class="res">${c ? `<span class="q">Richtig ist:</span> <b lang="fr">${esc(c.show)}</b>, ${esc(c.de)}` : ''}</p>${nextRow()}` : Y.ph === 'ok' ? `<p class="res good"><b>Richtig.</b>${c && Y.it.t !== 'pick' ? ` <span class="q">${esc(Y.it.t === 'pickfr' ? '' : c.de)}</span>` : ''}</p>` : '';
const textBody = (L, small) => `<div class="ftxt${small ? ' sm' : ''}">${L.text.lines.map(([a, b], i) => `<button type="button" class="fl" data-do="fr-line" data-i="${i}"><span lang="fr">${esc(a)}</span><span class="q" hidden>${esc(b)}</span></button>`).join('')}</div>`;
const ex = () => SHOW[Y.it.t](Y.it, Y.c);
function draw(focus) { const s = $('#stage'); if (!s) return; s.innerHTML = ex(); A.grow(); if (focus) A.focusOn(focus); if (touch && ['tiles', 'type', 'talk', 'dict', 'gap'].includes(Y.it.t) && Y.ph !== 'ask') { const b = $('.bub,.hint,.res', s); if (b) b.scrollIntoView({ block: 'start' }); } }

/* ---------- Rahmen ---------- */
function left() { let m = 0; run.steps.forEach((s, i) => { if (i > run.si) m += s.min; else if (i === run.si) m += s.min * (1 - run.qi / Math.max(1, s.q.length)); }); return Math.max(1, Math.ceil(m)); }
const share = i => i < run.si ? 100 : i > run.si ? 0 : Math.round((run.qi + .15) / Math.max(1, run.steps[i].q.length) * 100);
function bars() {
  if (run.kind !== 'lesson') { const n = run.steps[run.si].q.length; return `<div class="bar" role="img" aria-label="Aufgabe ${run.qi + 1} von ${n}">` + Array.from({ length: n }, (_, i) => `<i class="${i < run.qi ? 'full' : i === run.qi ? 'cur' : ''}"></i>`).join('') + '</div>'; }
  return `<div class="bar" role="img" aria-label="Schritt ${run.si + 1} von ${run.steps.length}: ${run.steps[run.si].name}">` + run.steps.map((s, i) => `<i style="flex-grow:${s.min}"><b style="width:${share(i)}%"></b></i>`).join('') + '</div>';
}
const object = () => { const s = run.steps[run.si], it = cur(), L = run.lesson && F.lesson(run.lesson); return L && L.own && s.k !== 'look' ? 'journal' : it.t === 'talk' ? F.lesson(card(it.x).les).talk.who : s.k === 'rev' || s.k === 'chk' ? 'cartes' : s.k === 'look' ? 'akte' : s.k === 'quiz' ? F.MODULES[run.mod].pic : F.MODULES[L.mod].pic; };
VIEWS.frun = () => {
  if (!run) return VIEWS.home(); const s = run.steps[run.si]; if (!Y || Y.it !== cur()) make(); const L = run.lesson && F.lesson(run.lesson), les = run.kind === 'lesson', o = obj(object());
  const list = les ? `<p class="meta"><b>${nameOf(L)}</b><span>${L.own ? '' : F.STRANDS[L.strand].name}</span></p><p class="ttl" lang="fr">${esc(L.title)}</p><ol>${run.steps.map((x, i) => `<li style="--p:${share(i)}%"${i === run.si ? ' class="is" aria-current="step"' : ''}><b>${x.name}</b><span>${x.min} Min.</span></li>`).join('')}</ol>` : quiz() ? `<p class="meta"><b>Modulabschluss</b><span>4 Minuten</span></p><p class="ttl">${esc(F.MODULES[run.mod].name)}</p><p class="q">Zwölf Aufgaben, je ein Versuch. Ab 70 % gibt es den ersten Stern.</p>${bars()}` : `<p class="meta"><b>Heute</b><span>${esc(run.mins || (run.big ? 8 : 3) + ' Minuten')}</span></p><p class="ttl">${esc(NAME(run))}</p><p class="q">${run.sub ? esc(run.sub) : run.big ? 'Alles, was fällig ist, quer durch deine Lektionen.' : 'Kurze Aufgaben aus deinen Lektionen.'}</p>${bars()}`;
  return `<div class="run"><div class="side">${I.deskFr(o)}<div class="sidet">${list}</div></div><div class="work"><header class="rh">${btn('ic', 'fr-quit', I.ICON.close, ' aria-label="Unterbrechen"')}<b>${s.name}</b><span class="q">${les ? 'noch ' + left() + ' Min.' : (run.qi + 1) + ' von ' + s.q.length}</span>${A.loudBtn()}</header>${bars()}<main class="stage" id="stage">${ex()}</main></div></div>`;
};

/* ---------- Abschluss ---------- */
function finish() {
  const now = Date.now(), all = run.res.filter(r => r.r > 0 && !r.again), first = all.filter(r => r.r > 1).length, H = all.filter(r => Q.HARD_FORMS.has(r.t)), hok = H.filter(r => r.r > 1).length, L = run.lesson && F.lesson(run.lesson), was = St.lesson(run.lesson), rounds0 = St.rounds, h0 = run.help;
  const pts = all.filter(r => r.r > 1).reduce((n, r) => n + (Q.PTS[r.t] || 0), 0) + all.filter(r => r.old).length * 10 + all.filter(r => r.closed).length * 50, W0 = P.week(rounds0, now).n, task = A.task(), had = task && P.progress(task, rounds0).done;
  const data = { lang: 'fr', kind: quiz() ? 'modul' : run.kind, day: R.dayKey(now), t0: run.t0, t1: now, n: all.length, first, pts, lv: run.help, wn: H.length, wok: hok, old: all.filter(r => r.old).length, closed: all.filter(r => r.closed).map(r => r.x), items: H.map(r => [r.x, r.r, Math.round(r.ms / 1000), r.m]) }; if (L && L.own) { data.kind = 'eigen'; data.text = L.id; } else if (L) data.lesson = L.id; if (quiz()) data.mod = run.mod; if (run.long) data.long = run.long;
  done = { kind: run.kind, ttl: run.ttl, big: run.big, lesson: run.lesson, mod: run.mod, n: all.length, first, pts, ms: run.ms, closed: data.closed, again: !!was, bad: [...new Set(run.res.filter(r => r.r === 1 && r.x).map(r => r.x))], words: L ? L.words.length : 0, old: data.old };
  if (quiz()) { const st = Q.stars(first, all.length); done.stars = st; done.more = St.modulDone(run.mod, st, run.help); }
  St.round(data); if (L && L.own) A.own.passed(L.id); else if (L) St.lessonDone(L.id, run.help);
  if (task && !had && P.progress(task, St.rounds).done) done.task = P.progress(task, St.rounds).text; const g = A.goal(); if (W0 < g && P.week(St.rounds, now).n >= g) done.goal = 1;
  if (L && !L.own && !(St.profil.hilfe && St.profil.hilfe.fest)) { const rates = St.rounds.filter(r => r.lang === 'fr' && r.kind === 'lesson' && r.lv === h0 && r.wn).sort((a, b) => a.t1 - b.t1).map(r => ({ n: r.wn, ok: r.wok })), h1 = Q.adapt(help(), rates); if (h1 !== help()) { done.help = [help(), h1]; St.patch({ hilfe: { n: h1, at: now, why: 'auto' } }); } }
  const old = St.erfolge.rang, G = St.part ? {} : Q.ranks(cards(), old), up = {}; Object.keys(G).forEach(s => { if (G[s].now > (old['f' + s] || 0)) up['f' + s] = G[s].now; }); if (Object.keys(up).length) { St.earn({ rang: up }); done.rang = up; }
  LS.del('ll.frun'); run = null; Y = null; A.go('fdone'); const f = $('#next'); if (f && !touch) f.focus({ preventScroll: true });
}
/* passt eine Gesprächsszene zum Modul, wird sie ab der dritten Lektion angeboten */
const sayIt = m => { const T = A.frTalk, s = T && A.AI.state !== 'none' && F.SCENES.find(x => x.mod === m && !T.doneScene(x.id)); return !s || F.MODULES[m].lessons.filter(i => doneIds().includes(i)).length < 3 ? '' : `<section><h2>Passt dazu</h2><ul class="wcs"><li><button type="button" class="wc" data-do="ft-open" data-id="${s.id}"><span class="wci">${face(s.who)}</span><span><b>${esc(s.title)}</b><span class="q">${esc(s.teaser)}</span></span></button></li></ul></section>`; };
VIEWS.fdone = () => {
  const d = done; if (!d) return VIEWS.home(); const L = d.lesson && F.lesson(d.lesson), m = Math.floor(d.ms / 6e4), s = Math.round(d.ms % 6e4 / 1e3), M = F.MODULES[d.mod], good = [], ready = L && !L.own && M.lessons.every(i => doneIds().includes(i)) && !((St.modul(d.mod) || {}).best), nx = upNext(), play = A.play();
  if (play && d.pts) good.push(`<li><b>${d.pts} Punkte</b><span class="q">${d.old ? 'darunter ' + (d.old === 1 ? 'ein alter Fehler, der jetzt saß' : word(d.old) + ' alte Fehler, die jetzt saßen') : 'für richtige Antworten im ersten Versuch'}</span></li>`);
  if (d.words && !d.again && !(L && L.own && A.own.get(L.id) && A.own.get(L.id).n > 1)) good.push(`<li><b>${d.words} neue Wörter</b><span class="q">In zwei Tagen fragt die App sie wieder ab.</span></li>`);
  if (play && d.task) good.push(`<li><b>Aufgabe des Tages geschafft</b><span class="q">${esc(d.task)}</span></li>`); if (d.goal) good.push(`<li><b>Wochenziel erreicht</b><span class="q">${A.goal()} Übungstage in dieser Woche</span></li>`);
  if (play && d.rang) Object.entries(d.rang).forEach(([k, n]) => good.push(`<li class="rk">${I.medal(n, k === 'fl' ? 'w' : k[1])}<div><b>Neuer Rang: ${P.RANKS[n]}</b><span class="q">Strang ${F.STRANDS[k[1]].name}, ${Q.NEED[k[1]][n - 1]} Karten sitzen</span></div></li>`));
  if (d.help) good.push(`<li><b>Ab jetzt ${d.help[1] > d.help[0] ? 'weniger' : 'mehr'} Hilfe</b><span class="q">${d.help[1] > d.help[0] ? 'Die letzten Lektionen saßen. Du schreibst nun öfter frei.' : 'Die letzten Lektionen waren schwer. Neues wird jetzt stärker geführt.'} ${btn('lnk sm', 'fr-undo', 'Rückgängig')}</span></li>`);
  const head = d.kind === 'quiz' ? (d.stars ? 'Modul abgeschlossen' : 'Noch nicht ganz') : L ? (L.own ? 'Dein Text ist geschafft' : d.again ? 'Wiederholung geschafft' : `Lektion ${nrOf(L.id)} geschafft`) : 'Für heute geschafft', o = obj(d.kind === 'quiz' ? M.pic : L ? (L.own ? 'journal' : M.pic) : 'tasse');
  return `<div class="run"><div class="side">${I.deskFr(o)}<div class="sidet"><p class="meta"><b>${L ? nameOf(L) : d.kind === 'quiz' ? 'Modulabschluss' : 'Heute'}</b></p><p class="ttl"${L ? ' lang="fr"' : ''}>${esc(L ? L.title : d.kind === 'quiz' ? M.name : d.ttl || (d.big ? 'Große Wiederholung' : 'Daily Check-in'))}</p></div></div><div class="work"><div class="band">${I.deskFr(o, { band: 1 })}</div><main class="stage fin"><h1>${head}</h1>${d.kind === 'quiz' ? I.stars(d.stars, 'huge') : ''}<p class="sub">${d.first === d.n ? 'Alle ' + d.n + ' Aufgaben im ersten Versuch richtig.' : d.first + ' von ' + d.n + ' Aufgaben im ersten Versuch richtig.'} <span class="q">Dauer: ${m}:${String(s).padStart(2, '0')} Minuten.</span></p>` +
    (d.kind === 'quiz' && d.stars < 3 ? `<p class="q">${d.stars ? 'Für drei Sterne müssen alle zwölf Aufgaben stimmen.' : 'Für den ersten Stern brauchst du 70 %. Du kannst es jederzeit noch einmal versuchen, die Aufgaben wechseln.'}</p>` : '') + (good.length ? `<ul class="wins">${good.join('')}</ul>` : '') +
    (d.closed.length ? `<section class="cl"><h2>${d.closed.length === 1 ? 'Ein Fall geschlossen' : cap(word(d.closed.length)) + ' Fälle geschlossen'}</h2><ul class="errs">${d.closed.map(i => `<li><span lang="fr" class="en">${esc(card(i).show)}</span><span class="stamp sm" lang="fr">Affaire classée</span></li>`).join('')}</ul></section>` : '') +
    (d.bad.length ? `<section><h2>Zum Merken</h2><ul class="errs">${d.bad.slice(0, 6).map(i => `<li><span lang="fr" class="en">${esc(card(i).show)}</span><span class="q">${esc(card(i).de)}</span></li>`).join('')}</ul></section>` : '') +
    (ready ? `<section><h2>Modul geschafft: ${esc(M.name)}</h2><p>Der Modulabschluss stellt zwölf Aufgaben aus allen fünf Lektionen, je ein Versuch. Dafür gibt es bis zu drei Sterne.</p><div class="row">${btn('sec', 'fr-quiz', 'Zum Modulabschluss', ` data-m="${d.mod}"`)}</div></section>` : '') + (L && L.own ? A.own.TELL(L.id) : L && !ready ? sayIt(d.mod) : '') +
    (A.extra ? A.extra(d) : '') + `<section><h2>Diese Woche</h2>${A.week()}</section><div class="row">${btn('pri', 'home', 'Fertig', ' id="next"')}${L && L.own ? btn('sec', 'own', 'Eigene Texte') : L && nx ? btn('sec', 'fr-lesson', 'Nächste Lektion', ` data-id="${nx.id}"`) : d.kind === 'quiz' && d.stars < 3 ? btn('sec', 'fr-quiz', 'Noch einmal', ` data-m="${d.mod}"`) : btn('sec', 'fr-checkin', 'Drei weitere Minuten')}</div></main></div></div>`;
};

/* ---------- Bedienung ---------- */
function insert(c) { const f = $('#a0') || $('.gap'); if (!f) return; const a = f.selectionStart, b = f.selectionEnd; f.value = f.value.slice(0, a) + c + f.value.slice(b); f.focus({ preventScroll: true }); f.setSelectionRange(a + c.length, a + c.length); f.dispatchEvent(new Event('input', { bubbles: true })); }
Object.assign(DO, {
  'fr-lesson': b => begin('lesson', { id: b.dataset.id || (upNext() || F.LESSONS[0]).id }), 'fr-checkin': () => begin('checkin', {}), 'fr-big': () => begin('checkin', { big: 1 }), 'fr-quiz': b => begin('quiz', { mod: b.dataset.m }),
  'fr-resume': () => { run = saved(); if (!run) return A.render(); run.help = run.help || help(); show(true); }, 'fr-drop': () => { LS.del('ll.frun'); run = null; A.render(); },
  'fr-quit': () => { clearTimeout(timer); keep(); run = null; Y = null; A.go('home'); toast('Unterbrochen. Du kannst später weitermachen.'); },
  'fr-next': next, 'fr-opt': b => choose(+b.dataset.i), 'fr-pair': b => pair(b.dataset.side, b.dataset.id), 'fr-giveup': giveUp, 'fr-doubt': doubt,
  'fr-tip': () => { const t = $('#a0') || $('.gap'), v = t ? t.value : ''; Y.tip++; draw(''); const n = $('#a0') || $('.gap'); if (n) { n.value = v; A.focusOn(n.id === 'a0' ? '#a0' : '.gap'); } },
  'fr-tile': b => { const i = +b.dataset.i, k = Y.line.indexOf(i); if (k < 0) { Y.line.push(i); if (Y.ph === 'again') Y.v = Object.assign({}, Y.v); } else Y.line.splice(k, 1); draw(''); }, 'fr-acc': b => insert(b.dataset.c), 'fr-de': () => { const t = $('#a0'), v = t ? t.value : ''; Y.de = 1; draw(''); const n = $('#a0'); if (n) { n.value = v; A.grow(); } },
  'fr-all': () => playAll(Y.it.ids), 'fr-line': b => { const t = b.lastElementChild; t.hidden = !t.hidden; }, 'fr-read': () => { const L = F.lesson(run.lesson); V.speakAll(L.text.lines.map(x => x[0]), rate(), n => $$('.fl').forEach((x, k) => x.classList.toggle('now', k === n))).then(() => $$('.fl.now').forEach(x => x.classList.remove('now'))); },
  'fr-undo': () => { if (!done || !done.help) return; St.patch({ hilfe: { n: done.help[0], at: Date.now(), why: 'hand' } }); done.help = null; A.render(); toast('Die Hilfe bleibt, wie sie war.'); },
  'submit-frun': submit, 'ear-frun': () => { if (Y && Y.X && Y.ph === 'ask' && !($('#a0') && $('#a0').value)) draw(''); }
});
A.CHANGE.push(t => { if (t.dataset.help) { St.patch({ hilfe: { n: +t.value, at: Date.now(), why: 'hand' } }); if (A.state.view === 'home' || A.state.view === 'settings') { const p = t.closest('fieldset').nextElementSibling; if (p && p.classList.contains('lvlt')) p.innerHTML = `${HELP[t.value][1]} <span class="q">Die App passt das nach deinen Lektionen selbst an.</span>`; } } });
document.addEventListener('keydown', e => {                // Ziffern wählen aus, Rücktaste nimmt ein Wort zurück
  if (A.state.view !== 'frun' || !Y || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (/^[1-9]$/.test(e.key)) { const i = +e.key - 1; if (Y.it.t === 'tiles' && !over()) { const free = Y.it.o.map((_, k) => k).filter(k => !Y.line.includes(k)); if (free[i] != null) { Y.line.push(free[i]); draw(''); } } else if (Y.it.o && Y.it.r != null) choose(i); e.preventDefault(); }
  else if (e.key === 'Backspace' && Y.it.t === 'tiles' && !over() && Y.line.length) { Y.line.pop(); draw(''); e.preventDefault(); }
  else if (e.key === 'Enter' && !/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) { if (Y.it.t === 'tiles' && !over()) submit(); else if ($('#next')) $('#next').click(); else if (Y.ph === 'ok') next(); e.preventDefault(); }
});
LEAVE.push((from, to) => { if (from === 'frun' && to !== 'frun' && to !== 'fdone') { clearTimeout(timer); if (run) { keep(); run = null; Y = null; } } });

A.fr = { VIEWS, F, K, Q, due, md, say, ipa, mark, tag, card, cards, finished, doneIds, passed, upNext, nrOf, help, HELP, helpPick, ofTotal, wordRow, rules, sounds, begin, person, face, obj, rate, saved, accents, get state() { return { run, Y, done }; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
