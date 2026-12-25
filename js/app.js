/* LensoLingua – Oberfläche, Teil 1: Start, Lektion, Daily Check-in, Abschluss
   Teil 2 (pages.js): Begriffe, Fehlerheft, Fortschritt, Einstellungen, Gerätecheck · Teil 3 (exam.js): Einstufungs- und Wiederholungstest
   Teil 4 (talk.js): Gespräche mit Claude und Modulprüfung · Teil 5 (write.js): eigene Texte und Bildbeschreibung
   Teil 6 (case.js): der fortlaufende Fall · Teil 7 (stage.js): Vortrag üben · units.js: Übersicht über alle Einheiten
   own.js: Lektionen aus eigenen Texten · foto.js: eigene Fotos beschreiben, Texte nacherzählen
   Der Französischkurs (fr-app.js) hängt sich als Gast ein: Ist Französisch gewählt, zeigt er seine eigenen Ansichten unter denselben Namen. */
(function (root) {
'use strict';
const C = root.LLContent, K = root.LLCheck, R = root.LLSrs, I = root.LLIll, St = root.LLStore, V = root.LLVoice, N = root.LLCourse, P = root.LLPlay, E = root.LLPlace, AI = root.LLAi, LS = St.LS;
const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lang = V.lang;                                                                // was gerade gelernt wird: en oder fr
const md = s => esc(s).replace(/\*([^*]+)\*/g, `<i lang="${lang}">$1</i>`);         // *Englisch* im deutschen Text
const hi = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');                      // hervorgehoben im englischen Satz
const touch = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
const app = $('#app'), top = $('#top'), live = $('#live');
let view = 'home', run = null, X = null, done = null, back = 'home';
const VIEWS = {}, DO = {}, CHANGE = [], INPUT = [], LEAVE = [];                    // von allen Teilen gefüllt
const FULL = new Set(['run', 'done', 'exam', 'talk', 'pic', 'stage', 'frun', 'fdone', 'ftalk', 'fpic', 'tell']);                       // Ansichten ohne Kopf- und Fußzeile

/* ---------- Kleinkram ---------- */
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const word = n => ['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] || String(n);
const wordF = n => ({ 0: 'keine', 1: 'eine' })[n] || word(n);                        // vor weiblichen Wörtern: eine Karte, eine von drei Aufgaben
const cap = s => s.replace(/^./, c => c.toUpperCase());
const when = d => d <= 0 ? 'heute' : d === 1 ? 'morgen' : d < 14 ? 'in ' + d + ' Tagen' : d < 60 ? 'in etwa ' + Math.round(d / 7) + ' Wochen' : 'in etwa ' + Math.round(d / 30.4) + ' Monaten';
const ago = ts => { const d = -R.daysTo(ts, Date.now()), t = new Date(ts); return (d <= 0 ? 'heute' : d === 1 ? 'gestern' : 'vor ' + d + ' Tagen') + (d <= 1 ? ', ' + t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') : ''); };
const btn = (cls, act, label, more) => `<button type="button" class="${cls}" data-do="${act}"${more || ''}>${label}</button>`;
const say = (text, label, rate) => V.has ? btn('spk', 'say', I.ICON.sound + `<span>${label || 'Anhören'}</span>`, ` data-say="${esc(text)}"${rate ? ` data-rate="${rate}"` : ''}`) : '';
const can = e => e.ty !== 'dict' || V.has;
let toastT = 0; function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms || 4500); }
function marked(text, marks) { let h = '', i = 0; (marks || []).slice().sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a < i) return; h += esc(text.slice(i, a)) + '<u>' + esc(text.slice(a, b)) + '</u>'; i = b; }); return h + esc(text.slice(i)); }
const voiceTrouble = c => ({ no_gesture: 'Tippe auf „Anhören“, dann spricht die Stimme.', busy: 'Claude hört gerade zu. Danach noch einmal versuchen.', rate_limited: 'Die Claude-Stimme braucht eine Pause. Solange spricht die Stimme des Geräts.', not_granted: 'Die Claude-Stimme ist für diese App abgeschaltet.', stumm: 'Das Gerät hat nichts abgespielt. Ist es stumm geschaltet?' }[c]);
let cool = 0;                                             // nach einer Absage wegen zu vieler Ansagen spricht fünf Minuten lang das Gerät
async function speak(text, r) {
  let a = await V.speak(text, r, Date.now() < cool && V.list.length ? 'geraet' : undefined);
  if (a.code === 'rate_limited') cool = Date.now() + 3e5;
  if (!a.ok && ['rate_limited', 'upstream_error', 'unavailable'].includes(a.code) && V.list.length) { if (voiceTrouble(a.code)) toast(voiceTrouble(a.code)); a = await V.speak(text, r, 'geraet'); }
  else if (!a.ok && voiceTrouble(a.code)) toast(voiceTrouble(a.code));
  return a;
}

/* ---------- Kurs, Stufen, Karten ---------- */
const strandOf = e => (e.les || 'A')[0].toLowerCase();
const levelOf = e => e.lv || St.level(strandOf(e));                                // Begriffe haben keine eigene Stufe
const rank = e => e.lv ? e.lv - St.level(strandOf(e)) : 0;
const finished = () => St.finished.filter(d => C.lesson(d.id));
const mix = () => St.profil.mix || null;
const upNext = () => N.next(finished(), mix(), St.skipped);
const nrOf = id => { const L = finished(), i = L.findIndex(d => d.id === id); return i < 0 ? L.length + 1 : i + 1; };
const goal = () => St.profil.goal || 4, play = () => St.profil.play !== false;
const CARD = new Set(C.CARDS.map(e => e.id)), isCard = e => CARD.has(e.id) || !!e.own;
/* Karten aus fertigen Lektionen, die neueste Lektion zuerst */
const deck = (more) => { const ids = finished().map(d => d.id).reverse().concat(more || []); return ids.flatMap(id => C.CARDS.filter(e => e.les === id)); };
/* eigene Sätze werden zu Karten der Art „Repariere den Satz“, nachgeschlagene Wendungen zu „Sag es auf Englisch“, Wendungen aus eigenen Texten zu Begriffen */
const words1 = s => String(s == null ? '' : s).replace(/[[\]()|…]/g, ' ').replace(/\s+/g, ' ').trim();
function adopt() {
  Object.entries(St.own).forEach(([id, v]) => {
    if (C.ALL[id] || !v) return; if (v.ty === 'wort') { const t = words1(v.term), f = words1(v.form); if (!t || !v.de) return; K.know(t); K.know(v.ex || ''); C.ALL[id] = { id, ty: 'term', own: 1, tag: 'txt', t: 'none', les: { a: 'A', r: 'R', w: 'W' }[v.strand] || 'A', term: t, s: t, de: String(v.de), def: String(v.def || ''), ex: /\*[^*]+\*/.test(v.ex) ? v.ex : `*${f || t}*`, src: [], law: '', hint: String(v.note || ''), from: String(v.title || ''), ok: [...new Set([t, f || t])].map(x => '(a|an|the|to) ' + x.replace(/^(to|a|an|the) /i, '')), why: '' }; return; }
    if (!v.p || !v.s) return; const clean = String(v.s).replace(/[[\]()|…]/g, ' ').replace(/\s+/g, ' ').trim(); if (!clean) return;
    C.ALL[id] = { id, lv: v.lv || 2, ty: v.ty === 'tr' ? 'tr' : 'fix', tag: C.TAGS[v.tag] ? v.tag : 'say', t: 'none', les: '', own: 1, p: String(v.p), s: clean, ok: [clean], why: String(v.why || '') };
  });
}

/* ---------- Zwei Sprachen ---------- */
const guest = () => lang === 'fr' && root.LLApp.fr || null;
const langPick = id => !root.LLApp.fr ? '' : `<fieldset class="lvl lang"><legend class="vh">Sprache, die du lernst</legend>${[['en', 'Englisch'], ['fr', 'Französisch']].map(([k, n]) => `<label><input type="radio" name="${id || 'lang'}" id="${id || 'lang'}-${k}" value="${k}" data-lang="${k}"${k === lang ? ' checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>`;
function setLang(l) { l = l === 'fr' ? 'fr' : 'en'; if (l === lang) return; lang = l; LS.set('ll.lang', l); V.setLang(l); document.body.dataset.lang = l; if (FULL.has(view) || /^f(words|verbs|sound|talks|write|pics)$/.test(view)) go('home'); else render(); }

/* ---------- Kopfzeile, Abgleich ---------- */
const dueNow = () => R.countDue(St.cards, C.ALL, Date.now());
function head() {
  const G = guest(); top.hidden = FULL.has(view); const n = G ? G.due() : dueNow();
  $('#badge').textContent = n || ''; $('#badge').hidden = !n; $('#bBook').setAttribute('aria-label', 'Fehlerheft' + (n ? ', ' + plural(n, 'Karte', 'Karten') + ' fällig' : ''));
}
function syncText() {
  const p = St.pending;
  if (St.status === 'loading') return ['busy', 'Lernstand wird geladen'];
  if (St.status === 'live') return p ? ['busy', 'Wird gespeichert'] : ['ok', 'Auf deinen Geräten gleich'];
  if (St.status === 'local') return ['off', 'Nur auf diesem Gerät gespeichert'];
  return ['warn', p ? plural(p, 'Änderung wartet', 'Änderungen warten') + ' auf die Verbindung' : 'Abgleich gerade nicht erreichbar'];
}
const syncLine = () => { const [k, t] = syncText(); return `<p class="sync ${k}" id="sync"><span class="dotx"></span>${esc(t)}</p>`; };

/* ---------- Woche und Tagesaufgabe ---------- */
function week() {
  const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7), W = P.week(St.rounds, +now), g = goal();
  const D = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], F = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  return `<div class="week" role="list" aria-label="Diese Woche">` + D.map((d, i) => { const k = R.dayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i, 12)), m = W.days[k] || ''; return `<div role="listitem" class="${k === R.dayKey(now) ? 'now' : ''}${m ? ' on' : ''}" aria-label="${F[i]}: ${m === 'L' ? 'Lektion, Test oder Modulprüfung' : m === 'C' ? 'Check-in, Fall oder Übung mit Claude' : 'noch nichts'}">${I.day(m)}<span>${d}</span></div>`; }).join('') + `</div>` +
    `<p class="goal">${W.n >= g ? '<b>Wochenziel erreicht.</b>' : `<b>${W.n} von ${g}</b> Übungstagen`}${play() && W.pts ? ` <span class="q">${W.pts} Punkte</span>` : ''}</p>`;
}
/* Die Aufgabe des Tages wird morgens einmal festgelegt und gespeichert, damit sie auf beiden Geräten dieselbe ist */
function task() {
  if (St.part) return null;                               // der Kartentrainer kennt nur einen Teil des Lernstands
  const day = R.dayKey(Date.now()), t = St.profil.task; if (t && t.day === day) return t;
  if (!St.known || !(finished().length || St.rounds.length)) return null; const n = P.pickTask(St.cards, St.rounds, Date.now());
  if (St.status === 'live' && play()) setTimeout(() => { const x = St.profil.task; if (St.status === 'live' && !(x && x.day === n.day)) St.patch({ task: n }); }, 0);
  return n;
}
function taskBox() {
  const t = play() && task(); if (!t) return ''; const p = P.progress(t, St.rounds);
  return `<section class="tsk"><h2>Aufgabe des Tages</h2><p>${p.done ? '<b>Geschafft:</b> ' : ''}${esc(p.text)}</p>${p.of > 1 ? `<div class="mini" role="img" aria-label="${p.n} von ${p.of}">${Array.from({ length: p.of }, (_, i) => `<i class="${i < p.n ? 'on' : ''}"></i>`).join('')}</div>` : ''}</section>`;
}

/* ---------- Start ---------- */
const saved = () => { const r = LS.get('ll.run', null); return r && r.v === 1 && Date.now() - r.at < 24 * 36e5 && r.steps && C.lesson(r.lesson || 'A1-1') && (r.kind !== 'fall' || (C.CASE && C.CASE.CH[r.ch - 1])) && (r.kind !== 'eigen' || (root.LLApp.own && root.LLApp.own.has(r.text))) && r.steps.every(s => !s.q || s.q.every(i => !i.x || C.ALL[i.x])) ? Object.assign({ lv: r.level || 2, nr: 1, ad: { n: 0 } }, r) : null; };
function levelPick(s, id) {
  const lv = St.level(s), l = C.LEVELS[lv]; id = id || 'lvl';
  return `<h2 class="lvlh" id="${id}h">Schwierigkeit im Strang ${C.STRANDS[s].name}</h2><fieldset class="lvl" aria-labelledby="${id}h">` + [1, 2, 3].map(n => `<label><input type="radio" name="${id}" value="${n}" id="${id}${n}" data-level="${s}"${n === lv ? ' checked' : ''}><span>Stufe ${n}</span></label>`).join('') + `</fieldset><p class="lvlt">${esc(l.text)} <span class="q">(${esc(l.like)})</span></p>`;
}
const ofTotal = n => `Lektion ${n} von ${C.TOTAL}`;
/* Kapitel im Fall und Lektionen aus eigenen Texten bringen ihre Seiten selbst mit */
const part = r => { const A = root.LLApp, M = r.kind === 'fall' ? A.fall : r.kind === 'eigen' ? A.own : null; return M ? { M, name: r.kind === 'fall' ? 'Der Fall, Kapitel ' + r.ch : 'Eigener Text', title: M.title(r.kind === 'fall' ? r.ch : r) } : null; };
const strandTag = s => `<span class="stag">${I.strand(s)}${C.STRANDS[s].name}</span>`;
function testBox() {                                      // Einstufungstest, solange es noch kein Ergebnis gibt; später ein angefangener Test
  const e = root.LLApp.exam; if (!e || (!St.known && St.status === 'loading')) return ''; const s = e.saved(); if (St.tests.length && !s) return ''; const k = s && s.kind === 'kurz';
  return `<section class="tbox"><h2>${k ? 'Wiederholungstest' : 'Einstufungstest'}</h2><p>${s ? `Du bist bei Aufgabe ${s.items.length + 1} von ${k ? e.STOTAL : e.TOTAL}.` : 'Etwa 25 Minuten. Danach hat jeder Strang die Stufe, die zu dir passt. Du kannst jederzeit unterbrechen.'}</p><div class="row">${btn('sec', s ? 'exam-go' : 'exam', s ? 'Weitermachen' : 'Test beginnen')}</div></section>`;
}
/* Üben mit Claude: Gespräch, eigener Text, Bild */
function withClaude() {
  const t = root.LLApp.talk; if (!t) return ''; const g = t.saved(), s = t.suggest(), off = AI.state === 'none';
  const row = (act, ic, h, p, more) => `<li><button type="button" class="wc" data-do="${act}"${more || ''}><span class="wci">${ic}</span><span><b>${h}</b><span class="q">${p}</span></span></button></li>`;
  return `<section class="wcs"><h2>Mit Claude üben</h2>${off ? '<p class="q">Claude ist auf diesem Gerät hier nicht erreichbar.</p>' : `<ul>${g ? row('talk-resume', I.face(g.who), 'Weitermachen', esc(g.kind === 'modul' ? 'Modulprüfung ' + g.title : g.title)) : row('talk-open', I.face(s.who), esc(s.title), esc(s.teaser), ` data-id="${s.id}"`)}${row('talks', I.ICON.talk, 'Alle Gespräche', C.SCENES.length + ' Szenen oder deine eigene Situation')}${row('stage-open', I.ICON.stage, 'Vortrag üben', 'Sprich frei, danach fragt das Publikum')}${row('own', I.ICON.page, 'Aus eigenem Text lernen', 'Ein Artikel oder eine Buchseite wird zur Lektion')}${row('write', I.ICON.pen, 'Text überarbeiten', 'E-Mail oder Absatz, jede Änderung begründet')}${row('pics', I.ICON.image, 'Bild beschreiben', 'Eine Szene oder dein eigenes Foto')}</ul>`}</section>`;
}
VIEWS.home = () => {
  const r = saved(), L = upNext(), list = finished(), today = R.dayKey(Date.now()), here = St.rounds.filter(x => x.day === today && x.t1), ci = here.some(x => x.kind === 'checkin'), les = here.some(x => x.kind === 'lesson' || x.short), n = dueNow(), wait = !St.known && St.status === 'loading';
  let a; const ciBtn = c => btn(c, 'checkin', ci ? 'Noch ein Check-in' : 'Daily Check-in, 3 Minuten', list.length ? '' : ' disabled aria-describedby="cinote"');
  const dueNote = n ? plural(n, 'Karte ist', 'Karten sind') + ' heute fällig.' : '';
  if (r) { const l = C.lesson(r.lesson), isL = r.kind === 'lesson'; const isF = part(r); a = { meta: ['Angefangen', isL ? ofTotal(r.nr) : isF ? isF.name : 'Daily Check-in'], h: isL ? l.title : isF ? esc(isF.title) : 'Daily Check-in', p: isL || isF ? 'Du warst bei „' + esc(r.steps[r.si].name) + '“.' : 'Übung ' + (r.qi + 1) + ' von ' + r.steps[0].q.length + '.', b: btn('pri', 'resume', 'Weitermachen') + btn('sec', 'drop', 'Verwerfen') }; }
  else if (!wait && !list.length && !St.tests.length && root.LLApp.exam) { const s = root.LLApp.exam.saved(); a = { meta: ['Zum Einstieg', '25 Minuten'], h: 'Einstufungstest', p: s ? `Du bist bei Aufgabe ${s.items.length + 1} von ${root.LLApp.exam.TOTAL}.` : 'Grammatik, Wortschatz und Hören. Danach beginnt jeder Strang auf der Stufe, die zu dir passt. Du kannst jederzeit unterbrechen.', b: btn('pri', 'exam', s ? 'Weitermachen' : 'Test beginnen') + btn('sec', 'lesson', 'Ohne Test beginnen'), test: 1 }; }
  else if (!wait && root.LLApp.exam && root.LLApp.exam.due() && !root.LLApp.exam.saved()) a = { meta: ['Nach ' + root.LLApp.exam.due() + ' Lektionen', '10 Minuten'], h: 'Wiederholungstest', p: 'Zweiundzwanzig neue Aufgaben zeigen, ob deine Stufen noch passen. Der Test ersetzt heute die Lektion.', b: btn('pri', 'exam-short', 'Test beginnen') + btn('sec', 'lesson', L ? 'Lieber die nächste Lektion' : 'Lektion wiederholen'), test: 1 };
  else if (L) { const first = les && !ci;                  // nach der Lektion des Tages rückt der Check-in nach vorn
    a = { meta: [ofTotal(list.length + 1), strandTag(L.strand) + '<span class="mins">12 Minuten</span>'], h: esc(L.title), p: md(L.teaser), lv: L.strand,
      b: first ? ciBtn('pri') + btn('sec', 'lesson', 'Nächste Lektion') : btn('pri', 'lesson', 'Lektion starten', wait ? ' disabled' : '') + ciBtn('sec'),
      note: wait ? 'Einen Moment, dein Lernstand wird geladen.' : !list.length ? 'Der Check-in öffnet sich nach deiner ersten Lektion.' : les ? (here.some(x => x.kind === 'lesson') ? 'Eine Lektion' : 'Den Test') + ' hast du heute schon geschafft. ' + dueNote : dueNote }; }
  else a = { meta: [plural(list.length, 'Lektion', 'Lektionen') + ' geschafft', '3 Minuten'], h: 'Daily Check-in', p: 'Du hast alle Lektionen durch, die es bisher gibt. ' + dueNote, b: ciBtn('pri') + btn('sec', 'course', 'Lektion wiederholen') };
  const bad = Object.entries(St.cards).filter(([i, c]) => C.ALL[i] && c.bad > 0), shut = bad.filter(([, c]) => P.isClosed(c)).length, open = bad.length - shut;
  return `<div class="hero">${I.room()}</div><main class="home"><section class="lead">${langPick()}<p class="meta"><b>${a.meta[0]}</b><span class="mr">${a.meta[1]}</span></p><h1>${a.h}</h1><p class="sub">${a.p}</p><div class="cta">${a.b}</div>${a.note ? `<p class="note" id="cinote">${a.note}</p>` : ''}${a.lv ? levelPick(a.lv) : ''}${a.test ? '' : testBox()}${list.length || St.tests.length ? withClaude() : ''}</section>` +
    `<aside><section><h2>Diese Woche</h2>${week()}${St.rounds.length ? btn('lnk', 'progress', 'Fortschritt ansehen') : ''}</section>${root.LLApp.fall && !wait ? root.LLApp.fall.box() : ''}${taskBox()}<section><h2>Fehlerheft</h2><p>${bad.length ? (open ? plural(open, 'offener Fall', 'offene Fälle') : 'Kein Fall offen') + (shut ? ', ' + shut + ' geschlossen' : '') + (n ? '. ' + plural(n, 'Karte', 'Karten') + ' heute fällig.' : '. Heute ist nichts fällig.') : 'Noch leer. Jeder Fehler landet hier von selbst.'}</p>${bad.length ? btn('lnk', 'book', 'Fehlerheft öffnen') : ''}</section>` +
    `<section><h2>Als Nächstes im Kurs</h2><ul class="next">${N.plan(finished(), mix(), 4, St.skipped).slice(L && !a.test ? 1 : 0).slice(0, 3).map((x, i) => `<li>${I.strand(x.strand)}<span>${esc(x.title)}</span><span class="q">Lektion ${list.length + 1 + i + (L && !a.test ? 1 : 0)}</span></li>`).join('')}</ul><div class="lnks">${btn('lnk', 'course', 'Alle Einheiten')}${btn('lnk', 'terms', 'Begriffe')}${play() ? btn('lnk', 'album', 'Sammlung') : ''}${list.length && root.LLApp.trainer && root.LLApp.trainer.LIVE ? btn('lnk', 'trainer', 'Kartentrainer') : ''}</div></section></aside></main><footer>${syncLine()}<p class="q">${list.length} von ${C.TOTAL} Lektionen</p></footer>`;
};

/* ---------- Ablauf ---------- */
const TERMS_PER_LESSON = 5;
function startLesson(id) {
  const L = C.lesson(id) || upNext() || C.LESSONS[0], lv = St.level(L.strand), now = Date.now(), st = St.cards, base = { all: C.ALL, st, rank, now, can };
  let rev = R.pick(Object.assign({ deck: [], n: 6, onlyDue: true }, base)), warm = !rev.length;
  if (rev.length < 4) {                                    // zu wenig fällig: Karten der Lektion, dann Stoff aus älteren
    rev = rev.concat(L.warm[lv].filter(i => !rev.includes(i) && !R.doneToday(st[i], now) && can(C.ALL[i])));
    if (rev.length < 4 && finished().length) rev = rev.concat(R.pick(Object.assign({ deck: deck(), n: 4 - rev.length, skip: rev }, base)));
    rev = R.mix(rev.slice(0, 6), C.ALL);
  }
  const q = a => a.map(x => ({ x })), slot = (k, l) => L[k][l].map((_, i) => ({ k, i }));
  const words = L.terms.slice().sort((a, b) => (st[a] ? st[a].due : 0) - (st[b] ? st[b].due : 0)).slice(0, TERMS_PER_LESSON);
  const steps = [{ k: 'rev', name: warm ? 'Aufwärmen' : 'Wiederholen', min: 3, q: q(rev) }, { k: 'new', name: 'Neues', min: words.length ? 4 : 3, q: [{ rule: 1 }].concat(words.length ? [{ terms: 1 }] : [], q(words), slot('neu', lv)) }, { k: 'use', name: 'Anwenden', min: 4, q: [{ intro: 1 }].concat(slot('talk', lv), slot('extra', 3)) }, { k: 'look', name: 'Rückblick', min: words.length ? 1 : 2, q: null }];
  begin({ kind: 'lesson', lesson: L.id, nr: nrOf(L.id), again: !!St.lesson(L.id), level: lv, warm, steps: rev.length ? steps : steps.slice(1) });
}
function startCheckin() {
  const now = Date.now(), today = R.dayKey(now), used = St.rounds.filter(r => r.kind === 'checkin' && r.day === today).flatMap(r => (r.items || []).map(i => i[0]));
  const ids = R.pick({ all: C.ALL, deck: deck(), st: St.cards, rank, now, n: 6, can, skip: used.filter(i => !R.openToday(St.cards[i], now)) });
  if (!ids.length) return toast('Für heute sind alle Karten durch. Morgen geht es weiter.');
  const last = finished().slice(-1)[0];
  begin({ kind: 'checkin', lesson: last ? last.id : 'A1-1', level: 0, steps: [{ k: 'chk', name: 'Daily Check-in', min: 3, q: ids.map(x => ({ x })) }] });
}
function begin(r) { run = Object.assign({ v: 1, t0: Date.now(), at: Date.now(), si: 0, qi: 0, res: [], ms: 0, lv: r.level, ad: { n: 0 }, note: '' }, r); X = null; go('run'); }
/* Die Übung eines Platzes steht erst fest, wenn er an der Reihe ist: Sie richtet sich nach der Stufe, auf der du gerade übst */
function cur() {
  const it = run.steps[run.si].q[run.qi]; if (it.intro) run.talk = run.lv;
  if (it.k && !it.x) { const L = C.lesson(run.lesson), lv = it.k === 'extra' ? 3 : it.k === 'talk' ? run.talk || run.lv : run.lv; it.x = L[it.k][lv][it.i]; }
  return it;
}
function keep() { if (run) { run.at = Date.now(); LS.set('ll.run', run); } }
function next() {
  const s = run.steps[run.si]; X = null;
  if (run.qi + 1 < s.q.length) { run.qi++; if (s.q[run.qi].k === 'extra' && run.lv < 3) return next(); }
  else if (run.si + 1 < run.steps.length) {
    run.si++; run.qi = 0; const n = run.steps[run.si];
    if (n.k === 'look') { const seen = new Set(); n.q = run.res.filter(r => r.r === 1 && !seen.has(r.id) && seen.add(r.id)).slice(0, run.long ? 10 : 3).map(r => ({ x: r.id, look: 1, w: r.w })); if (!n.q.length) return finish(); }
  } else return finish();
  keep(); go('run');
}
/* In der Lektion: zwei richtige Antworten in Folge machen es schwerer, zwei falsche leichter, höchstens eine Stufe neben der eigenen */
function adapt(ok, lv) {
  if (run.kind !== 'lesson' || (ok && lv < run.lv) || (!ok && lv > run.lv)) return;        // zu Leichtes richtig, zu Schweres falsch: sagt nichts
  const a = run.ad, was = run.lv, b = run.level; a.n = ok ? Math.max(0, a.n) + 1 : Math.min(0, a.n) - 1;
  if (run.lv > b && !ok) run.lv = b; else if (a.n >= 2 && run.lv < Math.min(3, b + 1)) run.lv++; else if (a.n <= -2 && run.lv > Math.max(1, b - 1)) run.lv--;
  if (run.lv !== was) { a.n = 0; run.note = run.lv > was ? (was < b ? 'up' : 'more') : (was > b ? 'back' : 'less'); }
}
const NOTE = { more: 'Zweimal hintereinander richtig: Jetzt wird es etwas schwerer.', up: 'Läuft wieder: zurück auf deine Stufe.', back: 'Zurück auf deine Stufe.', less: 'Jetzt erst einmal etwas leichter.' };
const NOTET = { more: 'Zweimal hintereinander richtig: Ab jetzt hilft dir die App weniger.', up: 'Läuft wieder: Ab jetzt weniger Hilfe.', back: 'Ab jetzt wieder mit Hinweisen.', less: 'Ab jetzt bekommst du mehr Hilfe.' };
function finish() {
  const now = Date.now(), items = run.res.filter(r => !r.look), S = P.score(items), before = P.records(St.rounds), t = play() && task(), was = t && P.progress(t, St.rounds).done;
  const data = { kind: run.kind, lesson: run.lesson, level: run.level, to: run.lv, day: R.dayKey(now), t0: run.t0, t1: now, ms: run.ms, n: items.length, first: S.first, pts: S.pts, old: S.old, closed: items.filter(r => r.closed).map(r => r.id), items: items.map(r => [r.id, r.r, Math.round(r.ms / 100) / 10, r.m]) };
  const hit = t && !was && P.progress(t, St.rounds.concat([data])).done; if (hit) data.task = 1;
  if (run.kind === 'fall') data.ch = run.ch; if (run.long) data.long = run.long; const asks = run.fr || []; if (run.kind === 'eigen') { delete data.lesson; data.text = run.text; data.asks = [asks.length, asks.filter(Boolean).length]; data.pts += asks.filter(Boolean).length * P.PT.first; }
  St.round(data); if (run.kind === 'eigen') root.LLApp.own.passed(run.text); if (run.kind === 'lesson') St.lessonDone(run.lesson, run.level); if (run.kind === 'fall') St.fallDone(run.ch, run.pick);
  const up = St.part ? null : P.gain(St.cards, St.erfolge, Object.keys(I.TERM)); if (up) St.earn(up);
  const after = P.records(St.rounds), bad = []; items.forEach(r => { if (r.r === 1 && !bad.includes(r.id)) bad.push(r.id); });
  done = { kind: run.kind, ttl: run.ttl, ch: run.ch, text: run.text, asks, t0: run.t0, t1: now, up, lesson: run.lesson, nr: run.nr, again: run.again, n: items.length, first: S.first, pts: data.pts, old: S.old, closed: data.closed, bad, ms: run.ms, level: run.level, to: run.lv, task: hit ? P.progress(t, St.rounds).text : '', record: !St.part && after.row > before.row && after.row >= 10 ? after.row : 0, goal: P.week(St.rounds, now).n === goal() && !here(data.day) };
  run = null; X = null; LS.del('ll.run'); go('done');
}
const here = day => St.rounds.filter(r => r.day === day && r.t1).length > 1;               // heute war schon ein Übungstag

/* ---------- Übung ---------- */
function newX(it) { const e = C.ALL[it.x], lv = e.lv || (run.kind === 'lesson' ? run.lv : St.level(strandOf(e))), x = { ex: e, it, lv, sup: it.k === 'talk' ? run.lv : lv, no: 0, ph: 'ask', ans: null, v: null, t0: Date.now(), mode: 't', wrong: '', soft: '', kb: byVoice(), note: it.k === 'neu' ? NOTE[run.note] || '' : it.k === 'talk' ? NOTET[run.note] || '' : '' }; if (it.k) run.note = ''; return x; }
const rate = () => C.LEVELS[X ? X.lv : run && run.lv || 2].rate;
const isGap = e => e.ty === 'gap';
const mainText = a => Array.isArray(a) ? a.join(' … ') : a || '';
const TERMKEY = new Map(); C.TERMS.forEach(t => K.expand(t.ok[0]).forEach(v => TERMKEY.set(v.t.map(x => x.w).join(' '), t)));
const startsWith = e => { const w = e.term.replace(/^to /, '').split(/[\s-]+/), n = X.no > 0 || X.lv === 1 ? 2 : 1; return (w.length > 1 ? word(w.length).replace(/^./, c => c.toUpperCase()) + ' Wörter. ' : '') + 'Beginnt mit *' + w[0].slice(0, n) + '*.'; };
function judge(e, a) {
  if (e.ty === 'rep' && X.mode === 'd') { const r = K.compareSpoken(e.a, a); return r.empty ? r : { ok: r.ok, marks: r.marks, code: 'HEAR', hint: r.missing.length ? 'Nicht gehört: ' + r.missing.slice(0, 4).map(w => '*' + w + '*').join(', ') + '.' : 'Das Unterstrichene klang anders.', note: r.ok && !r.exact ? 'Ein Wort kam anders an.' : '' }; }
  const v = K.judge(e, a); if (e.ty !== 'term' || v.ok || v.empty) return v;
  const o = TERMKEY.get(K.tokens(a).map(t => t.w).join(' ')); X.no++; const s = startsWith(e); X.no--;
  return { ok: false, code: 'TERM', marks: [], hint: (o && o.id !== e.id ? '*' + o.term + '* heißt „' + o.de.replace(/;.*/, '') + '“. ' : '') + s };
}
function submit(auto) {                                 // auto: nach einer Sprechpause
  if (view !== 'run') { const f = DO['submit-' + view]; return f && f(auto === true); }
  if (!X || X.ph === 'ok' || X.ph === 'sol') return;
  const e = X.ex; let a;
  if (isGap(e)) { a = $$('.gap').map(i => i.value.trim()); if (a.some(x => !x)) { const f = $$('.gap').find(i => !i.value.trim()); if (f) f.focus(); return; } }
  else { a = $('#a0').value.trim(); if (!a) { $('#a0').focus(); return; } }
  hush(); if (V.ear.on) V.ear.stop(); if (!isGap(e)) X.last = wordsOf(a).join(' ');
  const v = judge(e, a), foc = f => auto && touch ? '' : f; X.ans = a; X.v = v; X.soft = ''; X.heard = false; X.kb = byVoice();
  if (v.empty) return;
  if (v.soft) { X.soft = v.hint; X.ph = X.no ? 'again' : 'ask'; return draw(foc('#a0')); }
  if (v.ok) { X.ph = 'ok'; X.r = X.no ? 1 : v.verbTypo ? 2 : 3; if (X.it.look) X.r = 3; }
  else { if (!X.wrong) X.wrong = mainText(a); X.no++; X.ph = X.no >= 2 || X.it.look ? 'sol' : 'again'; X.r = 1; }
  draw(foc(X.ph === 'again' ? (isGap(e) ? '.gap.bad' : '#a0') : '#next'));
  live.textContent = X.ph === 'ok' ? 'Richtig.' : X.ph === 'sol' ? 'Lösung: ' + e.s : X.sup === 3 ? 'Noch nicht richtig.' : plain(v.hint);
}
const plain = s => String(s || '').replace(/\*/g, '');
function giveUp() { hush(); if (V.ear.on) V.ear.stop(); X.r = 1; X.gave = true; if (!X.wrong) X.wrong = ''; X.v = X.ph === 'again' ? X.v : null; X.ph = 'sol'; draw('#next'); live.textContent = 'Lösung: ' + X.ex.s; }
function doubt() { St.doubt({ ex: X.ex.id, a: mainText(X.ans).slice(0, 300), lv: X.lv, s: X.ex.own ? X.ex.s : undefined }); X.r = 3; X.wrong = ''; X.ph = 'ok'; X.v = { ok: true, note: 'Deine Antwort zählt als richtig und ist zur Prüfung notiert.', marks: [] }; draw('#next'); }
/* Ein alter Fehler zählt, wenn er an einem späteren Tag im ersten Versuch sitzt; beim dritten Mal ist der Fall geschlossen */
const oldCase = c => !!c && c.bad > 0 && c.ok < 3 && R.dayKey(c.last) !== R.dayKey(Date.now());
function leave() {                                        // „Weiter“ nach einer Übung
  V.stop(); const e = X.ex, c = St.cards[e.id], ms = Math.min(18e4, Date.now() - X.t0), old = !X.it.look && X.r > 1 && oldCase(c); run.ms += ms;
  if (X.it.look) { if (X.ph === 'ok') St.review(e.id, R.GOOD); run.res.push({ id: e.id, r: X.r, ms, m: X.mode, look: 1 }); }
  else {
    if (X.r === 1 || isCard(e) || c) St.review(e.id, X.r, X.r === 1 ? { wrong: X.wrong.slice(0, 300), m: X.mode, lv: X.lv } : {});
    run.res.push({ id: e.id, r: X.r, ms, m: X.mode, w: X.wrong, old: old ? 1 : 0, closed: old && c.ok === 2 ? 1 : 0 }); adapt(X.r > 1, X.it.k === 'talk' ? X.sup : X.lv);
  }
  next();
}
function fine() {                                         // wann die Karte wiederkommt
  const e = X.ex, c = St.cards[e.id]; if (X.it.look) return X.ph === 'ok' ? 'Sitzt. Morgen fragt die App noch einmal nach.' : 'Morgen kommt die Karte noch einmal.';
  if (X.r !== 1 && !isCard(e) && !c) return '';
  const n = R.review(c || null, X.r, Date.now()), d = R.daysTo(n.due, Date.now()); let t = X.r === 1 ? 'Liegt im Fehlerheft und kommt ' + when(Math.max(1, d)) + ' wieder.' : 'Siehst du ' + when(d) + ' wieder.';
  if (c && R.dayKey(c.last) !== R.dayKey(Date.now())) t = 'Zuletzt ' + ago(c.last).replace(/,.*/, '') + '. ' + t; return t;
}

const quoteEn = s => '“' + s + '”', quoteDe = s => '„' + s + '“';
const field1 = e => ({ r: 'Rechtsordnung', w: 'Fach' })[strandOf(e)] || 'Ton', phrase = e => !e.own && strandOf(e) === 'a';   // im Alltag sind es Wendungen: Ton statt Fach, keine Quelle
const inEx = (e, n) => esc(e.ex).replace(/\*([^*]+)\*/, (_, w) => `<b class="blank">${n ? esc(w.slice(0, n)) : ''}…</b>`);
/* Karte zu einem Begriff: Bedeutung, Beispiel, Rechtsordnung, Fach oder Ton, Quelle, Achtung */
function termCard(e, small) {
  const src = e.src.map(k => `<a href="${esc(C.SOURCES[k][1])}" target="_blank" rel="noopener">${esc(C.SOURCES[k][0])}</a>`).join(', ');
  const pic = I.TERM[e.id] ? I.tpic(e.id) : '';
  return `<div class="tc${pic ? ' haspic' : ''}">${pic}${small ? '' : `<div class="tch"><p class="say" lang="en">${esc(e.term)}</p>${say(e.term, 'Anhören', 1)}</div>`}<p class="tde">${esc(e.de)}</p>${e.def ? `<p class="q" lang="en">${esc(cap(e.def))}.</p>` : ''}<p class="en" lang="en">${hi(e.ex)}</p><dl>${e.own ? `<div><dt>Eigener Text</dt><dd lang="en">${esc(e.from)}</dd></div>` : `<div><dt>${field1(e)}</dt><dd>${esc(e.law)}</dd></div>`}${e.hint ? `<div><dt>Achtung</dt><dd>${md(e.hint)}</dd></div>` : ''}${phrase(e) ? '' : `<div><dt>${e.own ? 'Bedeutung' : 'Quelle'}</dt><dd>${src || '<span class="un">ungeprüft</span>, die Erklärung stammt von Claude'}</dd></div>`}</dl></div>`;
}
function termAsk(e) {
  const lv = X.lv, more = X.ph === 'again' && X.sup < 3, en = `<p class="say sm2" lang="en">${esc(cap(e.def))}.</p>`, de = `<p class="${lv === 1 ? 'say' : 'ctx'}">${esc(e.de)}</p>`, gap = n => `<p class="en" lang="en">${inEx(e, n)}</p>`, pic = lv < 3 && I.TERM[e.id] ? I.tpic(e.id, { cls: 'ask' }) : '';
  if (!e.def) return `<p class="say">${esc(e.de)}</p>` + (lv < 3 ? gap(lv > 1 ? 0 : X.no ? 2 : 1) : '');   // Wendung ohne englische Erklärung
  return pic + (lv === 1 ? de + gap(X.no ? 2 : 1) : lv === 2 ? en + (more ? de : '') + gap(0) : en) + (e.own || e.law === 'neutral' ? '' : `<p class="base">${field1(e)}: ${esc(e.law)}</p>`);   // Stufe 1 deutsch, Stufe 2 englische Erklärung mit Beispiel, Stufe 3 nur die Erklärung
}
function prompt() {
  const e = X.ex, over = X.ph === 'ok' || X.ph === 'sol'; let h = '';
  if (e.ctx) h += `<p class="ctx">${md(e.ctx)}</p>`;
  if (e.pic) h += I.pic(e.pic, C.PICS[e.pic]);
  if (isGap(e)) {
    const parts = e.p.split('___'), n = parts.length - 1;
    h += `<p class="say gapline" lang="en">` + parts.map((t, i) => esc(t) + (i < n ? (over ? `<b class="${X.ph === 'ok' ? 'good' : ''}">${esc(X.ph === 'ok' ? X.ans[i] : gapSolution(e)[i])}</b>` : `<input class="gap${X.v && X.v.blanks && !X.v.blanks[i].ok && !X.v.blanks[i].empty && X.ph === 'again' && X.sup < 3 ? ' bad' : ''}" id="a${i}" lang="en-GB" aria-label="Lücke ${i + 1}, ${esc(e.base[i])}" value="${esc(X.ans ? X.ans[i] : '')}" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="${i < n - 1 ? 'next' : 'send'}">`) : '')).join('') + '</p>';
    if (!over) h += `<p class="base">${e.base.map(base).join(' und ')}</p>`;
  } else if (e.ty === 'term') h += over ? '' : termAsk(e);
  else if (e.ty === 'talk') {
    const w = C.PEOPLE[e.who] || C.PEOPLE.claire;
    h += (X.it.look ? '' : `<div class="who">${I.face(e.who)}<div><b>${esc(w.name)}</b></div>${e.q ? say(e.q, 'Anhören', rate()) : ''}</div>`) + `${e.q ? `<p class="say" lang="en">${esc(quoteEn(e.q))}</p>` : ''}<div class="slip"><b>Dein Zettel</b>${e.n.map(x => `<span>${md(x)}</span>`).join('')}</div>`;
  } else if (e.ty === 'dict') h += over ? '' : `<div class="hear">${btn('play', 'say', I.ICON.sound, ` data-say="${esc(e.a)}" data-rate="${rate()}" aria-label="Satz anhören"`)}${btn('lnk', 'say', 'Langsam', ` data-say="${esc(e.a)}" data-rate=".7"`)}</div>`;
  else if (e.ty === 'rep') h += X.hide && !over ? `<p class="say q">Satz verdeckt. Schreib ihn aus dem Kopf auf.</p>` : over ? '' : `<p class="say" lang="en">${esc(quoteEn(e.a))}</p><div class="hear">${say(e.a, 'Anhören', rate())}</div>`;
  else if (e.ty === 'pic') h += `<p class="ctx">${esc(e.p)} Benutz: <i lang="en">${esc(e.words)}</i></p>`;
  else h += `<p class="say"${e.ty === 'tr' ? '' : ' lang="en"'}>${esc(e.ty === 'tr' ? quoteDe(e.p) : quoteEn(e.p))}</p>`;
  return h;
}
const base = b => K.VERB[b] || K.FORMS[b] || /^(interesting|easy|not tell)$/.test(b) ? `<i lang="en">${esc(b)}</i>` : `<span>${md(b)}</span>`;   // Grundform auf Englisch oder deutsche Bedeutung
function gapSolution(e) { return e.ok.map((o, i) => { const parts = e.p.split('___').map(p => p.replace(/’/g, "'")), s = e.s.replace(/’/g, "'"); let a = 0; for (let k = 0; k <= i; k++) a = s.indexOf(parts[k].trim(), a) + parts[k].trim().length; const nx = parts[i + 1].trim(), b = nx ? s.indexOf(nx, a) : s.length; const t = s.slice(a, b).trim().replace(/'/g, '’'); return t || o[0]; }); }
const RING = '<svg class="cd" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>';   // schließt sich bis zum Absenden
const mic = big => btn(big ? 'mic' : 'go ghost', 'mic', I.ICON.mic + (big ? RING : ''), ` id="mic" aria-label="Sprechen" aria-pressed="${V.ear.on}"`);
function field() {
  const e = X.ex, big = V.ear.ok && (e.ty === 'talk' || e.ty === 'rep'), up = e.ty === 'rep' || (e.ty === 'dict' && X.ph === 'ask') ? btn('lnk', 'skip', 'Auslassen') : btn('lnk', 'giveup', 'Lösung zeigen');
  if (isGap(e)) return `<div class="row"><button type="submit" class="pri">Prüfen</button>${up}</div>`;
  if (e.ty === 'rep' && !V.ear.ok && !X.hide) return `<div class="row">${btn('pri', 'cover', 'Verdecken und aufschreiben', ' id="next"')}${up}</div>${touch ? '<p class="tip">Statt zu schreiben kannst du den Satz auch über die Mikrofontaste der englischen Tastatur nachsprechen.</p>' : ''}`;
  return `<div class="box"><label class="vh" for="a0">Deine Antwort auf Englisch</label><textarea id="a0" rows="1" lang="en-GB" placeholder="${e.ty === 'rep' && V.ear.ok ? 'Hier erscheint, was ankommt' : e.ty === 'term' ? (e.own || phrase(e) ? 'Die Wendung' : 'Der Begriff') + ' auf Englisch' : 'Deine Antwort'}" autocapitalize="${e.ty === 'term' ? 'none' : 'sentences'}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send">${esc(touch && X.mode === 'd' ? '' : X.ans && X.ph !== 'ask' ? X.ans : X.soft ? X.ans : '')}</textarea>${V.ear.ok && !big ? mic(false) : ''}<button type="submit" class="go" aria-label="Prüfen">${I.ICON.send}${big ? '' : RING}</button></div>` +
    (big ? `<div class="micw">${mic(true)}<p id="mict">${micSays()}</p>${up}</div>` : touch && !V.ear.ok ? `<p class="tip" id="mict">${micSays()}</p><div class="row end">${up}</div>` : `<div class="row end"><p class="tip" id="mict">${micSays()}</p>${up}</div>`);
}
/* Freies Antwortfeld in Gespräch, Prüfung und Bildbeschreibung: gleiche Steuerung für Diktat, Sprechpause und Absenden wie in der Lektion.
   slow: Wer frei spricht, denkt länger nach als bei einem vorgegebenen Satz. auto: 0 = nur von Hand absenden. at: Ansicht, zu der das Feld gehört */
function free(o) { hush(); return X = Object.assign({ ex: { ty: 'talk', s: '', free: 1 }, it: {}, ph: 'ask', mode: 't', no: 0, lv: 2, kb: byVoice(), t0: Date.now(), slow: 1.5, auto: 1, at: 'talk' }, o); }
function composer(o) {
  o = o || {}; const big = V.ear.ok && !o.small;   // small: Mikrofon neben dem Senden statt groß darunter
  return `<div class="box${o.tall ? ' txt' : ''}"><label class="vh" for="a0">Deine Antwort auf ${lang === 'fr' ? 'Französisch' : 'Englisch'}</label><textarea id="a0" rows="${o.tall || 1}" lang="${lang === 'fr' ? 'fr-FR' : 'en-GB'}" placeholder="${o.hint || 'Deine Antwort'}" autocapitalize="sentences" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="${o.max || 1200}" enterkeyhint="${o.tall ? 'enter' : 'send'}">${esc(o.text || '')}</textarea>${o.small && V.ear.ok ? mic(false) : ''}${o.tall ? '' : `<button type="submit" class="go" aria-label="${o.small ? 'Prüfen' : 'Absenden'}">${I.ICON.send}${big ? '' : RING}</button>`}</div>` +
    (big ? `<div class="micw">${mic(true)}<p id="mict">${micSays()}</p>${o.link || ''}</div>` : `<div class="row end"><p class="tip" id="mict">${touch ? micSays() : ''}</p>${o.link || ''}</div>`);
}
function bubble(text, marks) { return text ? `<p class="bub" lang="en"><span class="vh">Deine Antwort: </span>${marked(text, marks)}</p>` : ''; }
function exercise() {
  const e = X.ex, sup = X.sup, v = X.v || {}, it = X.it, isTerm = e.ty === 'term'; let h = '';
  if (it.look) h += `<p class="kind">Fehler ${run.qi + 1} von ${run.steps[run.si].q.length}</p><div class="wasb">${it.w ? `<p class="q">Du hast geschrieben:</p>${bubble(it.w, [])}` : '<p class="q">Diese Lösung hattest du dir zeigen lassen.</p>'}<p>Es ging um: <b>${md(isTerm ? e.de.replace(/;.*/, '') : C.TAGS[e.tag])}</b>${/[?!.]\*?$/.test(isTerm ? '' : C.TAGS[e.tag]) ? '' : '.'}</p></div><p class="kind">Noch einmal aus dem Kopf</p>`;
  else {
    if (run.kind === 'lesson' && run.si === 0 && run.qi === 0 && X.ph === 'ask' && !X.no) h += `<p class="lead0">${run.warm ? cap(word(run.steps[0].q.length)) + ' Aufgaben zum Aufwärmen' + (finished().length ? ', auch aus älteren Lektionen.' : ', noch ohne Regel. So siehst du, was schon sitzt.') : 'Zuerst deine fälligen Karten.'}</p>`;
    if (X.note && X.ph === 'ask' && !X.no) h += `<p class="lead0">${X.note}</p>`;
    h += `<p class="kind">${e.fall && run.kind !== 'fall' ? `Aus dem Fall, Kapitel ${e.fall}: ` : ''}${e.lab || (e.ty === 'talk' ? 'Antworte ' + esc((C.PEOPLE[e.who] || C.PEOPLE.claire).name) : e.own ? (isTerm ? 'Aus deinem Text: Wie heißt das auf Englisch?' : e.ty === 'tr' ? 'Im Gespräch nachgeschlagen: Sag es auf Englisch' : 'Dein eigener Satz: Repariere ihn') : e.ty === 'rep' && !V.ear.ok ? 'Merk dir den Satz' : isTerm && phrase(e) ? 'Wie sagt man das auf Englisch?' : C.LABEL[e.ty])}</p>`;
  }
  h += prompt();
  if (X.ph === 'ask' || X.ph === 'again') {
    const help = e.help || (e.ty === 'talk' && sup < e.lv ? e.need[0].h : isTerm && sup === 1 ? startsWith(e) : '');
    if (X.ph === 'again') { if (!isGap(e)) h += bubble(X.ans, sup < 3 ? v.marks : []); h += `<p class="hint">${sup < 3 ? md(v.hint) : 'Noch nicht richtig. Zweiter Versuch, diesmal ohne Hinweis.'}</p>`; }
    else if (X.soft) h += `<p class="hint">${md(X.soft)}</p>`;
    else if (help && !it.look && (sup === 1 || (e.ty === 'talk' && sup < e.lv))) h += `<p class="help"><b>Hilfe:</b> ${md(help)}</p>`;
    h += field();
  } else {
    const okk = X.ph === 'ok', c = St.cards[e.id];
    if (!isGap(e) && X.ans && !(isTerm && okk)) h += bubble(X.ans, okk && e.ty !== 'rep' ? [] : v.marks);
    if (okk) h += `<p class="res"><b>${X.no ? 'Jetzt stimmt es.' : 'Richtig.'}</b> ${v.note ? md(v.note) : ''}</p>`;
    else if (v.hint && sup === 3 && !X.gave && !isTerm && !/^Das (Unterstrichene|unterstrichene)|^Da fehlt|^Prüf/.test(v.hint)) h += `<p class="res q">${md(v.hint)}</p>`;
    if (okk && X.r > 1 && !it.look && oldCase(c) && c.ok === 2) h += `<div class="closed"><span class="stamp">Case closed</span><p>Dreimal in wachsendem Abstand gewusst. Der Fall ist geschlossen.</p></div>`;
    const differs = K.tokens(mainText(X.ans)).map(t => t.w).join(' ') !== K.tokens(e.s).map(t => t.w).join(' ');
    if (isTerm) h += `${okk ? '' : '<p class="q">' + (phrase(e) ? 'So sagt man es:' : 'So heißt der Begriff:') + '</p>'}${termCard(e)}`;
    else if (!okk) h += `<div class="sol"><p class="q">So ist es richtig:</p><p class="say" lang="en">${esc(e.s)}</p>${say(e.s, 'Anhören', rate())}</div>`;
    else if ((e.ty === 'talk' || e.ty === 'rep') && differs) h += `<div class="sol"><p class="q">Zum Vergleich:</p><p class="say sm" lang="en">${esc(e.s)}</p>${say(e.s, 'Anhören', rate())}</div>`;
    else if (e.ty !== 'rep') h += say(e.s, 'Anhören', rate());
    if (e.why) h += `<p class="why">${md(e.why)}</p>`; if (e.re && !it.look) h += `<div class="react"><p class="en" lang="en">${esc(e.re[0])}</p><p class="q sm">${esc(e.re[1])}</p></div>`; const f = fine(); if (f) h += `<p class="fine">${esc(f)}</p>`;
    h += `<div class="row">${btn('pri', 'leave', 'Weiter', ' id="next"')}${!okk && X.ans && !X.gave ? btn('lnk', 'doubt', 'Meine Antwort stimmt auch') : ''}</div>`;
  }
  return `<form class="ex t-${e.ty}" id="ex" novalidate>${h}</form>`;
}

/* ---------- Regel, Begriffe und Einstieg ins Gespräch ---------- */
function rule(L, lv) {
  const r = L.rule[lv];
  return `<div class="ex ruleb"><p class="kind">Die Regel</p><h2 class="say">${md(r.head)}</h2>${r.fig && I.FIG[r.fig] ? I.FIG[r.fig]() : ''}<ul class="exs">${r.ex.map(([a, b]) => `<li><div><p class="en" lang="en">${hi(a)}</p><p class="q">${md(b)}</p></div>${/^[^a-zäöüß]*$/i.test(a) ? '' : say(a.replace(/\*/g, ''), 'Anhören', C.LEVELS[lv].rate)}</li>`).join('')}</ul><dl>${r.notes.map(([a, b]) => `<div><dt>${md(a)}</dt><dd>${md(b)}</dd></div>`).join('')}</dl><div class="row">${btn('pri', 'next', 'Verstanden', ' id="next"')}</div></div>`;
}
function termList(L) {
  return `<div class="ex ruleb"><p class="kind">${cap(word(L.terms.length))} ${L.strand === 'a' ? 'Wendungen' : 'Begriffe'}</p><h2 class="say">Lies sie einmal durch, danach fragt die App ${L.terms.length > TERMS_PER_LESSON ? 'fünf davon' : 'sie'} ab.</h2><ul class="tl">${L.terms.map(i => C.ALL[i]).map(t => `<li>${I.TERM[t.id] ? I.tpic(t.id, { cls: 'tny' }) : ''}<div><p class="en" lang="en">${esc(t.term)}</p><p>${esc(t.de)}</p>${t.hint ? `<p class="q sm">${md(t.hint)}</p>` : ''}</div>${say(t.term, 'Anhören', 1)}</li>`).join('')}</ul><p class="q sm">${L.strand === 'a' ? 'Beispiel und Ton, also neutral, locker oder britisch, stehen' : 'Rechtsordnung oder Fach und die Quelle stehen'} nach jeder Antwort dabei, später auch unter „Begriffe“.</p><div class="row">${btn('pri', 'next', 'Weiter', ' id="next"')}</div></div>`;
}
const loudBtn = () => V.has ? btn('ic', 'loud', V.set.loud ? I.ICON.sound : I.ICON.mute, ` id="bLoud" aria-pressed="${V.set.loud}" aria-label="Stimme ${V.set.loud ? 'ausschalten' : 'einschalten'}"`) : '';
function intro(L) {
  const lv = run.talk, w = C.PEOPLE[L.who], old = !L.place[lv];
  const place = old ? `${lv === 3 ? 'Dienstagnachmittag' : 'Dienstagmorgen'} in der Büroküche. Claire ist eine Kollegin aus London.` : L.place[lv];
  return `<div class="ex introb"><p class="kind">Gespräch</p><h2 class="say">${old ? 'Claire fragt nach gestern.' : 'Du sprichst mit ' + esc(w.name) + '.'}</h2><p>${md(place)} Auf deinem Zettel steht, was du antwortest. Sag es ${lv === 1 ? 'in kurzen Sätzen' : 'in eigenen Worten'}.</p><p class="q">Die App prüft den Inhalt und die Punkte aus dieser Lektion, nicht jedes Wort. Danach siehst du eine Musterantwort zum Vergleich. Bleib bei den Stichwörtern auf dem Zettel: Echte Mandatsdaten gehören nicht in die App.</p>${V.has ? `<label class="tog"><input type="checkbox" id="loud"${V.set.loud ? ' checked' : ''}><span></span>Fragen laut vorlesen</label>` : ''}<div class="row">${btn('pri', 'next', 'Gespräch beginnen', ' id="next"')}</div></div>`;
}

/* ---------- Rahmen von Lektion und Check-in ---------- */
const object = (s, L) => s.k === 'new' ? L.mod : s.k === 'use' ? L.who : { rev: 'karten', look: 'akte', chk: 'tasse' }[s.k];
function left() { let m = 0; run.steps.forEach((s, i) => { if (i > run.si) m += s.min; else if (i === run.si) m += s.min * (1 - run.qi / Math.max(1, s.q.length)); }); return Math.max(1, Math.ceil(m)); }
const share = i => i < run.si ? 100 : i > run.si ? 0 : Math.round((run.qi + .15) / Math.max(1, run.steps[i].q.length) * 100);
function bars() {
  if (run.kind === 'checkin') { const n = run.steps[run.si].q.length; return `<div class="bar" role="img" aria-label="Übung ${run.qi + 1} von ${n}">` + Array.from({ length: n }, (_, i) => `<i class="${i < run.qi ? 'full' : i === run.qi ? 'cur' : ''}"></i>`).join('') + '</div>'; }
  return `<div class="bar" role="img" aria-label="Schritt ${run.si + 1} von ${run.steps.length}: ${run.steps[run.si].name}">` + run.steps.map((s, i) => `<i style="flex-grow:${s.min}"><b style="width:${share(i)}%"></b></i>`).join('') + '</div>';
}
VIEWS.run = () => {
  const s = run.steps[run.si], it = cur(), L = C.lesson(run.lesson), T = part(run), F = T && T.M, isL = run.kind === 'lesson' || !!F; if (it.x && (!X || X.it !== it)) X = newX(it);
  const list = isL ? `<p class="meta"><b>${T ? T.name : ofTotal(run.nr)}</b><span>Stufe ${run.lv}</span></p><p class="ttl">${esc(T ? T.title : L.title)}</p><ol>${run.steps.map((x, i) => `<li style="--p:${share(i)}%"${i === run.si ? ' class="is" aria-current="step"' : ''}><b>${x.name}</b><span>${x.min} Min.</span></li>`).join('')}</ol>` : `<p class="meta"><b>Heute</b><span>${esc(run.mins || '3 Minuten')}</span></p><p class="ttl">${esc(run.ttl || 'Daily Check-in')}</p><p class="q">${esc(run.sub || 'Sechs kurze Übungen. Der Kurs rückt nicht vor.')}</p>${bars()}`;
  const o = F ? F.object(run, it) : object(s, L);
  return `<div class="run"><div class="side">${I.desk(o)}<div class="sidet">${list}</div></div><div class="work"><header class="rh">${btn('ic', 'quit', I.ICON.close, ' aria-label="Unterbrechen"')}<b>${s.name}</b><span class="q">${isL ? 'noch ' + left() + ' Min.' : (run.qi + 1) + ' von ' + s.q.length}</span>${loudBtn()}</header>${bars()}${it.intro ? `<div class="band">${I.desk(o, { band: 1 })}</div>` : ''}<main class="stage" id="stage">${it.page ? F.page(run, it) : it.rule ? rule(L, run.lv) : it.terms ? termList(L) : it.intro ? intro(L) : exercise()}</main></div></div>`;
};
function draw(focus) { $('#stage').innerHTML = exercise(); grow(); if (focus) focusOn(focus); const b = $('.bub:last-of-type,.hint,.res', $('#stage')); if (b && touch) ($('.bub', $('#stage')) || $('#stage')).scrollIntoView({ block: 'start' }); }
function focusOn(sel) { const f = $(sel); if (f && !(touch && sel === '#next')) { f.focus({ preventScroll: true }); if (f.tagName === 'TEXTAREA') f.setSelectionRange(f.value.length, f.value.length); if (!touch) { const end = $('#ex') && $('#ex').lastElementChild; if (end) end.scrollIntoView({ block: 'nearest' }); f.scrollIntoView({ block: 'nearest' }); } } }
function grow() { const t = $('#a0'); if (t && t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = Math.max(56, t.scrollHeight) + 'px'; } }
function enter() {                                        // nach dem Aufbau einer Übung, noch im Klick
  const it = cur(); root.scrollTo(0, 0);
  if (it.x) { const e = X.ex; if (V.set.loud && V.has && X.ph === 'ask' && !it.look && (e.ty === 'talk' || e.ty === 'dict') && (e.q || e.a)) speak(e.q || e.a, rate()); if (e.ty === 'rep' && !V.ear.ok) focusOn('#next'); else if (!(touch && e.ty === 'dict')) focusOn('#a0'); }
  else quietFocus();
}
const quietFocus = () => { const f = $('#next'); if (f && !touch) f.focus({ preventScroll: true }); };          // lange Seiten beginnen oben, die Eingabetaste geht trotzdem

/* ---------- Abschluss ---------- */
VIEWS.done = () => {
  const d = done, L = d.kind === 'lesson', n = dueNow(), m = Math.floor(d.ms / 6e4), s = Math.round(d.ms % 6e4 / 1e3), morgen = Object.keys(St.cards).filter(i => C.ALL[i] && R.daysTo(St.cards[i].due, Date.now()) === 1).length, all = d.first === d.n, p = play();
  const list = `<p class="meta"><b>${L ? ofTotal(d.nr) : 'Heute'}</b>${L ? `<span>Stufe ${d.to || d.level}</span>` : ''}</p>`, good = [];
  if (p && d.pts) good.push(`<li><b>${d.pts} Punkte</b><span class="q">${d.old ? 'darunter ' + (d.old === 1 ? 'ein alter Fehler, der jetzt saß' : word(d.old) + ' alte Fehler, die jetzt saßen') : 'für richtige Antworten im ersten Versuch'}</span></li>`);
  if (p && d.task) good.push(`<li><b>Aufgabe des Tages geschafft</b><span class="q">${esc(d.task)}</span></li>`);
  if (d.goal) good.push(`<li><b>Wochenziel erreicht</b><span class="q">${goal()} Übungstage in dieser Woche</span></li>`);
  if (p && d.record) good.push(`<li><b>Neuer Rekord</b><span class="q">${d.record} richtige Antworten in Folge</span></li>`);
  if (p && d.up) { Object.entries(d.up.rang).forEach(([k, r]) => good.push(`<li class="rk">${I.medal(r, k)}<div><b>Neuer Rang: ${P.RANKS[r]}</b><span class="q">Strang ${C.STRANDS[k].name}, ${P.NEED[k][r - 1]} Karten sitzen</span></div></li>`)); const B = d.up.bild; if (B.length > 3) good.push(`<li class="rk"><div><b>${B.length} neue Bilder in der Sammlung</b><span class="minis">${B.slice(0, 8).map(i => I.tpic(i, { cls: 'tny' })).join('')}</span><span class="en" lang="en">${B.map(i => esc(C.ALL[i].term)).join(', ')}</span></div></li>`); else B.forEach(i => good.push(`<li class="rk">${I.tpic(i, { cls: 'tny' })}<div><b>Neues Bild in der Sammlung</b><span class="en" lang="en">${esc(C.ALL[i].term)}</span></div></li>`)); }
  if (d.kind === 'fall') return root.LLApp.fall.done(d, good); if (d.kind === 'eigen') return root.LLApp.own.done(d, good);
  let nxt = ''; if (L && root.LLApp.talk && AI.state !== 'none') {                          // nach der Lektion: Modulprüfung, wenn das Modul fertig ist, sonst ein passendes Gespräch
    const m = d.lesson.slice(0, 2), T = root.LLApp.talk, mod = !T.openIn(m).length && !((St.modul(m) || {}).best), s = C.SCENES.find(x => x.mod === m && !T.doneScene(x.id));
    if (mod) nxt = `<section><h2>Modul geschafft: ${esc(C.MODULES[m])}</h2><p>In der Modulprüfung stellt dir ${esc(C.PEOPLE[C.EXAMS[m].who].name)} drei Minuten lang Rückfragen. Dafür gibt es ein bis drei Sterne.</p><div class="row">${btn('sec', 'mod-open', 'Zur Modulprüfung', ` data-m="${m}"`)}</div></section>`;
    else if (s) nxt = `<section><h2>Passt dazu</h2><ul class="wcs">${`<li><button type="button" class="wc" data-do="talk-open" data-id="${s.id}"><span class="wci">${I.face(s.who)}</span><span><b>${esc(s.title)}</b><span class="q">${esc(s.teaser)}</span></span></button></li>`}</ul></section>`;
  }
  return `<div class="run"><div class="side">${I.desk(L ? 'akte' : 'tasse')}<div class="sidet">${list}<p class="ttl">${L ? 'Geschafft' : esc(d.ttl || 'Daily Check-in')}</p></div></div><div class="work"><div class="band">${I.desk(L ? 'akte' : 'tasse', { band: 1 })}</div><main class="stage fin"><h1>${L ? (d.again ? 'Wiederholung geschafft' : `Lektion ${d.nr} geschafft`) : 'Für heute geschafft'}</h1><p class="sub">${all ? 'Alle ' + word(d.n) + ' Übungen im ersten Versuch richtig.' : d.first + ' von ' + d.n + ' Übungen im ersten Versuch richtig.'} <span class="q">Dauer: ${m}:${String(s).padStart(2, '0')} Minuten.</span></p>` +
    (good.length ? `<ul class="wins">${good.join('')}</ul>` : '') +
    (d.closed.length ? `<section class="cl"><h2>${d.closed.length === 1 ? 'Ein Fall geschlossen' : cap(word(d.closed.length)) + ' Fälle geschlossen'}</h2><ul class="errs">${d.closed.map(i => `<li><span lang="en" class="en">${esc(C.ALL[i].s)}</span><span class="stamp sm">Case closed</span></li>`).join('')}</ul></section>` : '') +
    (d.bad.length ? `<section><h2>Zum Merken</h2><ul class="errs">${d.bad.slice(0, 5).map(i => `<li><span lang="en" class="en">${esc(C.ALL[i].s)}</span><span class="q">${md(C.ALL[i].ty === 'term' ? C.ALL[i].de : C.TAGS[C.ALL[i].tag])}</span></li>`).join('')}</ul></section>` : '') +
    nxt + (root.LLApp.extra ? root.LLApp.extra(d) : '') + `<section><h2>Diese Woche</h2>${week()}</section><p class="q">${n ? plural(n, 'Karte ist', 'Karten sind') + ' noch fällig. Das kann bis morgen warten.' : morgen ? 'Morgen ' + (morgen === 1 ? 'ist eine Karte' : 'sind ' + word(morgen) + ' Karten') + ' fällig. Dafür reicht der Daily Check-in.' : 'Morgen ist nichts fällig.'}</p><div class="row">${btn('pri', 'home', 'Fertig', ' id="next"')}${L ? btn('sec', 'checkin', 'Gleich zum Check-in') : btn('sec', 'checkin', 'Drei weitere Minuten')}</div></main></div></div>`;
};

/* ---------- Darstellung ---------- */
function render() {
  const f = document.activeElement, id = f && f.id, y = root.scrollY; document.body.dataset.view = view; document.body.classList.toggle('full', FULL.has(view)); adopt();
  const G = guest(); app.innerHTML = (G && G.VIEWS[view] || VIEWS[view])(); head(); grow(); if (id && id !== 'app' && !/^(a\d|next)$/.test(id)) { const n = document.getElementById(id); if (n) { n.focus({ preventScroll: true }); if (n.type === 'search') n.setSelectionRange(n.value.length, n.value.length); } } if (!FULL.has(view) || view === 'exam' || view === 'done') root.scrollTo(0, y);
}
const PAGES = ['book', 'settings', 'device', 'course', 'terms', 'progress', 'talks', 'write', 'pics', 'own', 'ownt', 'case', 'album', 'trainer', 'fwords', 'fverbs', 'fsound', 'ftalks', 'fwrite', 'fpics'];
function go(v) { hush(); V.stop(); if (V.ear.on) V.ear.stop(); if (v !== view) { LEAVE.forEach(f => f(view, v)); if (X && (X.ex.free || X.ex.fr) && X.at !== v) X = null; if (PAGES.includes(v)) back = view; } view = v; render(); if (v === 'run') enter(); else { root.scrollTo(0, 0); if (v === 'done') quietFocus(); } }
let sig = ''; const sign = () => [St.status, St.pending, Object.keys(St.cards).length, St.rounds.length, JSON.stringify(St.profil).length, JSON.stringify(St.profil.level || 0), Object.keys(St.own).length, St.tests.length, St.finished.length, JSON.stringify([St.fall, St.erfolge]).length, dueNow(), Object.values(St.cards).reduce((a, c) => a + c.last % 1e7, 0), Object.values(St.cardsFr).reduce((a, c) => a + c.last % 1e7, 0), JSON.stringify(St.devices()).length].join('|');
St.on(() => {                                             // Änderung aus dem Abgleich
  const s = sign(); if (s === sig) return; sig = s; adopt();
  if (FULL.has(view)) return; if (['device', 'settings', 'terms', 'course', 'write', 'talks', 'pics', 'own', 'ownt', 'case', 'album', 'trainer', 'fwords', 'fverbs', 'fsound', 'ftalks', 'fwrite', 'fpics'].includes(view)) { const n = $('#sync'); if (n) n.outerHTML = syncLine(); if (view === 'device' && document.activeElement && document.activeElement.id !== 'tkey') render(); head(); return; }
  render();
});
let had = V.has, ear = V.ear.ok;
V.on(() => {
  document.body.dataset.voice = V.state; const m = $('#mic'); if (m) { m.setAttribute('aria-pressed', V.ear.on); m.classList.toggle('wait', V.ear.busy); } micText();
  if (V.state === 'idle') $$('.spk.on,.play.on').forEach(b => b.classList.remove('on'));
  if (had !== V.has || ear !== V.ear.ok) { had = V.has; ear = V.ear.ok; if (view === 'settings' || view === 'device') render(); else if (view === 'run' && X && X.ph === 'ask' && !($('#a0') && $('#a0').value)) draw(); else if (DO['ear-' + view]) DO['ear-' + view](); }
  if (view === 'device') { const b = $('[data-do="t-diktat"]'); if (b) b.textContent = V.ear.on ? 'Fertig' : 'Sprechen'; }
});

/* ---------- Bedienung ---------- */
/* Gesprochene Antworten gehen nach einer Pause von selbst ab. Gemessen wird ab dem letzten neuen Wort; Satzzeichen, die das Diktat nachträgt, zählen nicht.
   Ist der Satz offenbar noch nicht fertig, dauert die Pause doppelt so lang. Ein Griff ins Feld hält das Absenden an. */
const wordsOf = s => lang === 'fr' ? root.LLFrCheck.words(s) : K.tokens(String(s || '')).map(t => t.w);
const OPEN_EN = new Set('a an the to of and but or because if that my your his our their i we they he she is am are was were at for from with in on by very'.split(' ')), OPEN_FR = new Set("le la les l' un une de du des d' et ou mais parce que qu' je j' tu il elle on nous vous ils elles ne n' mon ma mes ton ta tes son sa ses notre nos votre vos est sont suis es a ai as à au aux en dans sur pour avec chez très c' ce cette si".split(' '));
const OPEN = { has: w => (lang === 'fr' ? OPEN_FR : OPEN_EN).has(w) };
let quiet = null, turn = 0;                               // laufende Pause; Nummer des laufenden Diktats
function pauseFor(text) {                                 // Sekunden bis zum Absenden, 0 = weiter zuhören
  const p = V.set.pause, w = wordsOf(text), m = wordsOf(X.ex.s || X.ex.a), end = w[w.length - 1];
  if (X.ex.free) return !p || !X.auto || !w.length ? 0 : p * X.slow * (OPEN.has(end) ? 2 : 1);
  if (!p || w.length < Math.min(2, m.length) || w.length < m.length * .35) return 0;
  return w.length < m.length * .6 || ((OPEN.has(end) || (/^(it|you)$/.test(end) && /^(and|but|or|because|that|if)$/.test(w[w.length - 2]))) && end !== m[m.length - 1]) ? p * 2 : p;
}
function calm() { if (!quiet) return; clearTimeout(quiet.a); clearTimeout(quiet.b); quiet = null; const f = $('#ex'); if (f) f.classList.remove('soon'); micText(); }
function hush() { turn++; calm(); }                       // was jetzt noch vom Diktat kommt, gehört zu keiner Übung mehr
function pause(text, send) {
  const key = wordsOf(text).join(' '); if (quiet && quiet.key === key) return; calm();
  const p = pauseFor(text); if (!p) return;
  quiet = { key, on: false, a: setTimeout(() => { const f = $('#ex'); if (!quiet || !f) return; quiet.on = true; f.style.setProperty('--p', p * .6 + 's'); f.classList.add('soon'); micText(); }, p * 400), b: setTimeout(send, p * 1000) };
}
function micSays() {
  const big = V.ear.ok && (X.ex.ty === 'talk' || X.ex.ty === 'rep'), two = (a, b) => big ? a + '<br><span class="q">' + b + '</span>' : a + ' ' + b;
  if (quiet && quiet.on) return two('Wird gleich gesendet.', 'Zum Ändern ins Feld tippen.');
  if (V.ear.on) return V.ear.busy ? 'Einen Moment …' : two('Ich höre zu.', V.set.pause && !(X.ex.free && !X.auto) ? 'Fertig? Kurz warten oder antippen.' : 'Zum Beenden antippen.');
  if (X.heard) return two('Stimmt der Text?', 'Dann absenden.');
  return big ? two('Antippen und ' + (X.ex.ty === 'rep' ? 'nachsprechen' : 'antworten'), touch ? 'oder tippen' : 'oder Leertaste drücken') : touch && !V.ear.ok ? `Sprechen: Mikrofontaste der ${lang === 'fr' ? 'französischen' : 'englischen'} Tastatur.` : '';
}
function micText() { const t = $('#mict'); if (t && X) t.innerHTML = micSays(); }
function hold() { if (!X) return; X.fin = false; calm(); if (V.ear.on) V.ear.stop(); }   // Griff ins Feld: Text bleibt stehen
function dictate() {
  const x = X; if (!x) return;
  const end = my => { if (x.ex.free && !x.auto) return V.ear.stop(); x.fin = true; V.ear.stop(); setTimeout(() => { if (turn === my && x.fin && x.heard) submit(true); }, 2500); };   // kommt kein Schlusszeichen, gilt der Text im Feld
  if (V.ear.on) { calm(); return V.set.pause || x.ex.ty === 'rep' ? end(turn) : V.ear.stop(); }
  hush(); const my = turn, t = $('#a0'), had = x.ex.free && !x.auto && t ? t.value.trim() : ''; x.heard = x.fin = x.took = false; if (t && !had) { t.value = ''; grow(); }
  V.ear.start(e => {
    const a = $('#a0'); if (turn !== my || !a) return;
    if (e.error) { calm(); return toast(e.error === 'dismissed' ? 'Ohne Erlaubnis kann die App nicht zuhören. Tippen geht immer.' : e.error === 'not_granted' ? 'Das Mikrofon ist für diese App gesperrt. Tippen geht immer.' : e.error === 'unavailable' && lang === 'fr' ? 'Das Diktat kann hier kein Französisch. Tippen geht immer.' : 'Das Diktat hat nicht geklappt. Versuch es noch einmal oder tippe.'); }
    if (e.text && !x.took) { a.value = had ? had + ' ' + e.text : e.text; x.mode = 'd'; x.heard = true; grow(); }
    if (e.end) { if (e.text && x.fin) return submit(true); calm(); micText(); if (e.text) a.focus(); return; }
    if (e.text && !x.fin) pause(e.text, () => end(my));
  });
}
/* Diktat über die Tastatur (iPhone): Safari meldet es nur als Eingabe, ohne Tastendruck, oft mehrere Wörter auf einmal. */
function byVoice() {
  let key = 0, n = 0, at = [], on = false; const seen = { events: 0, most: 0 };
  return {
    seen, get on() { return on; }, key() { key = Date.now(); on = false; at = []; },
    input(e) {
      const now = Date.now(), all = wordsOf(e.target.value).length, got = Math.max(all - n, wordsOf(e.data).length); n = all; seen.events++; seen.most = Math.max(seen.most, got);
      if (now - key < 600 || !/^insert(Text|ReplacementText)$/.test(e.inputType || 'insertText')) { on = false; at = []; return false; }
      at = at.filter(t => now - t < 1600); if (got > 0) at.push(now);
      return on = on || got >= 2 || at.length >= 3;
    }
  };
}
function typed(e) {                                       // Eingabe ins Antwortfeld
  grow(); if (!X) return; if (V.ear.on) { X.took = true; return hold(); }   // wer dazwischen tippt, behält seinen Text
  const v = touch && !V.ear.ok && X.kb.input(e); if (v) { X.heard = true; X.mode = 'd'; } else if (!X.heard) X.mode = 't';
  const now = wordsOf(e.target.value).join(' ');
  if (v && now !== X.last) pause(e.target.value, () => submit(true)); else calm();
}
Object.assign(DO, {
  home: () => go('home'), lesson: b => startLesson(b && b.dataset.id), checkin: startCheckin, next, leave, giveup: giveUp, doubt, mic: dictate,
  resume: () => { run = saved(); X = null; go('run'); }, drop: () => { LS.del('ll.run'); run = null; render(); },
  quit: () => { keep(); run = null; X = null; go('home'); toast('Unterbrochen. Du kannst später weitermachen.'); },
  skip: () => { V.stop(); if (V.ear.on) V.ear.stop(); next(); },
  cover: () => { X.hide = true; draw('#a0'); },
  loud: () => { V.set.loud = !V.set.loud; V.save(); if (!V.set.loud) V.stop(); const b = $('#bLoud'); if (b) b.outerHTML = loudBtn(); },
  say: b => { if (b.classList.contains('on')) return V.stop(); $$('.spk.on,.play.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); speak(b.dataset.say, +(b.dataset.rate || 1)).then(() => b.classList.remove('on')); }
});
PAGES.forEach(p => { DO[p] = () => go(p); });
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const a = b.dataset.do; if (DO[a]) DO[a](b); });
document.addEventListener('submit', e => { e.preventDefault(); if (view === 'run') submit(); else if (DO['submit-' + view]) DO['submit-' + view](); });
document.addEventListener('keydown', e => {
  if (e.target.id === 'a0' && X) {
    X.kb.key();
    if (e.key === ' ' && V.ear.ok && !e.isComposing && !e.repeat && (V.ear.on || !e.target.value) && (X.ph === 'ask' || X.ph === 'again')) { e.preventDefault(); return dictate(); }   // Leertaste im leeren Feld: sprechen
  }
  if (e.key !== 'Enter' || e.isComposing || (e.target.id === 'a0' && X && X.ex.free && X.tall)) return; const send = () => view === 'run' ? submit() : DO['submit-' + view] && DO['submit-' + view]();
  if (e.target.id === 'a0' && e.target.tagName === 'TEXTAREA' && !e.shiftKey) { e.preventDefault(); send(); }
  else if (e.target.classList && e.target.classList.contains('gap')) { e.preventDefault(); const g = $$('.gap'), i = g.indexOf(e.target); if (i < g.length - 1 && !g[i + 1].value) g[i + 1].focus(); else send(); }
});
document.addEventListener('input', e => { if (e.target.id === 'a0' && (view === 'run' || (X && (X.ex.free || X.ex.fr)))) typed(e); else { grow(); INPUT.forEach(f => f(e)); } });
document.addEventListener('pointerdown', e => { if (e.target.id === 'a0' && (V.ear.on || quiet)) hold(); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.lang) setLang(t.dataset.lang);
  else if (t.dataset.level) { St.setLevel(t.dataset.level, +t.value); const p = t.closest('fieldset').nextElementSibling; if (p && p.classList.contains('lvlt')) p.innerHTML = `${esc(C.LEVELS[t.value].text)} <span class="q">(${esc(C.LEVELS[t.value].like)})</span>`; }
  else if (t.id === 'loud') { V.set.loud = t.checked; V.save(); const b = $('#bLoud'); if (b) b.outerHTML = loudBtn(); }
  else CHANGE.forEach(f => f(t));
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'home') render(); });

/* ---------- Start der App: ruft start.js, wenn alle Teile da sind ---------- */
function boot(d) {
  if (d && d.run && d.run.v === 1 && C.lesson(d.run.lesson)) { run = Object.assign({ lv: d.run.level || 2, nr: 1, ad: { n: 0 } }, d.run); view = 'run'; }
  document.body.dataset.lang = lang; sig = sign(); render(); if (view === 'run') grow();
  St.init().catch(e => St.note('Start: ' + (e && e.message))); V.init().catch(e => St.note('Stimme: ' + (e && e.message)));
}
root.LLApp = {
  C, K, R, I, St, V, N, P, LS, $, $$, esc, md, hi, touch, plural, word, wordF, cap, when, ago, btn, say, toast, speak, marked, go, render, grow, focusOn, VIEWS, DO, CHANGE, INPUT, LEAVE,
  begin, next, keep, saved, adopt, strandOf, levelOf, finished, mix, upNext, nrOf, goal, play, deck, dueNow, syncText, syncLine, week, task, levelPick, strandTag, ofTotal, termCard, bubble, base, byVoice, wordsOf, quoteEn, quoteDe, plain, free, composer, hush, loudBtn, E, AI, boot, langPick, setLang, taskBox, voiceTrouble, RING, mic, micSays, fr: null, exam: null, talk: null, write: null, fall: null, stage: null,
  get lang() { return lang; }, get state() { return { view, run, X, done, back }; }
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
