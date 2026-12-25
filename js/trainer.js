/* LensoLingua Kartentrainer – Oberfläche: Start, längere Runde, Fehlerheft, Austausch, Einstellungen
   Die Übungen selbst (Antwortprüfung, Hinweise, Wiederholungsplan) sind dieselben Dateien wie in der App. */
(function (root) {
'use strict';
const A = root.LLApp, W = root.LLWire, Off = root.LLOffline, { C, R, I, St, V, P, LS, $, $$, esc, md, plural, word, cap, when, ago, btn, toast, touch, VIEWS, DO, CHANGE, INPUT, LEAVE } = A, X = A.fr;
const APP = !!navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches);
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const has = { en: C.CARDS.length > 0 || Object.keys(C.ALL).length > 0, fr: !!X }, fr = () => A.lang === 'fr' && !!X, pick = id => has.en && has.fr ? A.langPick(id) : '';
const device = St.dev.name === 'Computer' ? 'Gerät' : St.dev.name, dateText = ts => { const d = new Date(ts); return d.getDate() + '. ' + ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][d.getMonth()]; };

/* ---------- Runden ---------- */
const rank = e => e.lv ? e.lv - St.level(A.strandOf(e)) : 0, can = e => e.ty !== 'dict' || V.has, SIZES = [10, 20, 40], size = () => SIZES.includes(LS.get('ll.runde', 20)) ? LS.get('ll.runde', 20) : 20;
const SUB = 'Erst Fälliges, dann ältere Karten. Was falsch war, kommt am Ende noch einmal.', mins = n => 'etwa ' + Math.max(3, Math.round(n * .4)) + ' Minuten';
function long() {
  const n = size(), now = Date.now();
  if (fr()) return X.begin('checkin', { steps: b => frenchSteps(n, b), ttl: n + unit(), sub: SUB, mins: mins(n), long: n });
  const today = R.dayKey(now), used = St.rounds.filter(r => r.lang !== 'fr' && r.day === today).flatMap(r => (r.items || []).map(i => i[0]));
  const ids = R.pick({ all: C.ALL, deck: A.deck(), st: St.cards, rank, now, n, can, skip: used.filter(i => !R.openToday(St.cards[i], now)) }); if (!ids.length) return toast('Für heute sind alle Karten durch. Morgen geht es weiter.');
  const last = A.finished().slice(-1)[0];
  A.begin({ kind: 'checkin', lesson: last ? last.id : 'A1-1', level: 0, long: n, ttl: plural(ids.length, 'Karte', 'Karten'), sub: SUB, mins: mins(ids.length), steps: [{ k: 'rev', name: 'Karten', min: 8, q: ids.map(x => ({ x })) }, { k: 'look', name: 'Rückblick', min: 1, q: null }] });
}
/* Französisch zählt Aufgaben: Ein Satz oder ein Zuordnen deckt oft mehrere Karten ab */
const frenchSteps = (n, b) => [{ k: 'rev', name: 'Karten', min: 8, q: X.Q.review(b.st, n, Object.assign({ today: 1, mix: 1, pairs: Math.round(n / 10) }, b), X.Q.rng(b.seed || b.now)).slice(0, n) }, { k: 'look', name: 'Rückblick', min: 1, q: [{ t: 'later' }] }];
const unit = () => fr() ? ' Aufgaben' : ' Karten';

/* ---------- Austausch ---------- */
const open = () => { const w = St.waiting, sent = LS.get('ll.sent', 0), fresh = w.rounds.filter(r => r.t1 > sent); return { rounds: w.rounds.length, answers: w.answers, fresh: fresh.length, sent }; };
const deckText = () => { const p = St.pack; if (!p) return ''; const L = [p.en && plural(p.en.karten.length, 'Karte', 'Karten') + ' Englisch', p.fr && plural(p.fr.karten.length, 'Karte', 'Karten') + ' Französisch'].filter(Boolean); return L.join(' und '); };
let msg = null, box = false, again = null;                 // msg: Meldung beim Laden, box: Textfeld sichtbar, again: älteres Paket, das noch bestätigt werden muss
const say = m => { msg = m; const n = $('#lmsg'); if (n) { n.innerHTML = note(); n.scrollIntoView({ block: 'nearest' }); } };
const note = () => !msg ? '' : `<p class="hint" role="alert">${esc(msg)}</p>${again ? `<div class="row">${btn('sec sml', 'l-again', 'Trotzdem laden')}</div>` : ''}`;
async function take(text, sure) {
  let o; try { o = typeof text === 'string' ? await W.decode(text) : text; } catch (e) { return say(W.WHY[e.code] || W.WHY.kaputt); }
  again = null; if (o.art === 'ergebnisse') return say('Das sind Ergebnisse aus dem Trainer. Setz sie in LensoLingua ein. Hier hinein gehören die Karten.');
  const bad = root.LLInhalt.check(o); if (bad) return say(bad);
  if (!sure && St.pack && o.at < St.pack.at - 6e4) { again = o; return say(`Diese Karten sind älter als die geladenen (${ago(o.at)}). Kopier in LensoLingua noch einmal neu, dann ist alles aktuell.`); }
  try { await St.load(o); } catch (e) { return say('Das Laden hat nicht geklappt. Schließ den Trainer ganz, öffne ihn neu und versuch es noch einmal.'); }
  LS.set('ll.neu', 1); LS.del('ll.run'); LS.del('ll.frun'); location.reload();
}
const loader = pri => `<div class="row">${btn(pri || 'pri', 'l-paste', 'Karten einsetzen')}<label class="sec pickf"><input type="file" id="lfile" accept=".json,.txt,application/json,text/plain"><span>Datei wählen</span></label></div>${IOS && navigator.clipboard && navigator.clipboard.readText ? `<p class="q">Das ${esc(device)} fragt kurz nach. Tippe dann auf „Einsetzen“.</p>` : ''}` +
  `<div id="lbox"${box ? '' : ' hidden'}><div class="box sm"><label class="vh" for="lin">Kopierte Karten</label><textarea id="lin" rows="1" placeholder="Hier einsetzen" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"></textarea></div></div><div id="lmsg" class="tres" aria-live="polite">${note()}</div>`;
function reveal() { box = true; const b = $('#lbox'); if (b) b.hidden = false; const t = $('#lin'); if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'center' }); } }
let ready = null, job = 0;                                 // Ergebnisse fertig gepackt, damit das Kopieren sofort im Klick geht
async function prepare() { const my = ++job; ready = null; const o = St.results(), json = JSON.stringify(o), code = await W.encode(json); if (my !== job) return; ready = { json, text: code, at: o.at }; $$('[data-do="r-copy"],[data-do="r-file"]').forEach(b => { b.disabled = false; }); }
const sent = () => { LS.set('ll.sent', ready.at); dot(); const n = $('#rstate'); if (n) n.innerHTML = state(); };
function state() {
  const w = open(); if (!w.answers && !w.rounds) return 'Hier wartet nichts. Alles, was du geübt hast, ist in LensoLingua angekommen.';
  const t = w.rounds ? plural(w.rounds, 'Runde wartet', 'Runden warten') : plural(w.answers, 'Antwort wartet', 'Antworten warten'); return `<b>${t}</b> auf die Übertragung.${w.sent && !w.fresh ? ` Zuletzt kopiert ${esc(ago(w.sent))}, seitdem kam nichts dazu.` : ''}`;
}
VIEWS.trainer = () => {
  const w = open(), any = w.answers || w.rounds; if (any) setTimeout(prepare, 0); const share = shareable();
  return `<main class="page"><h1>Austausch</h1><p class="sub">Was du hier übst, liegt nur auf diesem ${esc(device)}. Übertrag es ab und zu in LensoLingua und hol dir von dort neue Karten.</p>` +
    `<section><h2>1. Ergebnisse übertragen</h2><p id="rstate">${state()}</p>${any ? `<div class="row">${btn('pri', 'r-copy', 'Ergebnisse kopieren', ' disabled')}${btn('sec', 'r-file', share ? 'Als Datei teilen' : 'Als Datei sichern', ' disabled')}</div><p class="q">Öffne danach LensoLingua, dort „Kartentrainer“, und setz den Text ins Feld ein. Zweimal übertragen schadet nicht: Nichts zählt doppelt.</p>` : ''}</section>` +
    `<section><h2>2. Neue Karten holen</h2><p>Geladen sind ${deckText()}, Stand ${esc(ago(St.pack.at))}.</p><p class="q">Tippe in LensoLingua auf „Karten kopieren“ und komm hierher zurück.</p>${loader(any ? 'sec' : 'pri')}</section></main>`;
};
const shareable = () => { try { return touch && !!navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }); } catch (e) { return false; } };

/* ---------- Start ---------- */
const FRESH = '<li>Öffne LensoLingua in der Claude-App und dort „Kartentrainer“.</li><li>Tippe auf „Karten kopieren“.</li><li>Komm hierher zurück und tippe auf „Karten einsetzen“.</li>';
let here = false;                                          // im Browser üben, ohne den Trainer auf den Home-Bildschirm zu legen
function first() {
  const install = IOS && !APP && !here;
  return `<div class="hero">${I.room()}</div><main class="page fst"><h1>${install ? 'Erst auf den Home-Bildschirm' : 'Zuerst deine Karten'}</h1>` + (install ?
    `<p class="sub">Dann hast du den Trainer als eigene App, und er läuft auch im Flugmodus.</p><ol class="steps"><li>Tippe in Safari auf Teilen. Oft steckt es hinter den drei Punkten.</li><li>Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“. Lass den Schalter für die Web-App an.</li><li>Öffne LensoKarten auf dem Home-Bildschirm.</li></ol><p class="q">Karten, die du hier in Safari lädst, sind in der App auf dem Home-Bildschirm nicht da.</p><div class="row">${btn('lnk', 'l-here', 'Trotzdem hier im Browser üben')}</div>` :
    `<p class="sub">Der Trainer fragt ab, was du in LensoLingua schon hattest. Dafür braucht er einmal deine Karten.</p><ol class="steps">${FRESH}</ol>${loader()}<p class="q">Die Karten bleiben auf diesem ${esc(device)}.</p>`) + `</main>${foot()}`;
}
const lost = () => `<main class="page"><h1>Der Speicher antwortet nicht</h1><p class="sub">Schließ den Trainer ganz und öffne ihn neu. Deine Karten und Ergebnisse sind noch da.</p><div class="row">${btn('pri', 'reload', 'Neu laden')}</div></main>`;
function offText() { return Off.state === 'bereit' ? ['ok', St.pack ? 'Bereit für unterwegs' : 'Läuft auch ohne Internet'] : Off.state === 'nein' ? ['warn', 'Läuft hier nur mit Internet'] : ['busy', 'Wird für unterwegs geladen']; }
const offLine = () => { const [k, t] = offText(); return `<p class="sync ${k}" id="off"><span class="dotx"></span>${t}</p>`; };
const foot = right => `<footer>${offLine()}<p class="q">${right || ''}</p></footer>`;
VIEWS.home = () => {
  dot(); if (St.broken === 'lesen') return lost(); if (!St.pack) return first();
  const F = fr(), r = F ? X.saved() : A.saved(), n = F ? X.due() : A.dueNow(), today = R.dayKey(Date.now()), ci = St.rounds.some(x => x.day === today && x.kind === 'checkin' && (x.lang === 'fr') === F), k = size();
  const S = F ? X.cards() : St.cards, all = F ? X.F.ALL : C.ALL, any = F ? Object.keys(S).filter(i => all[i]).length > 3 : C.CARDS.length > 0, off = any ? '' : ' disabled', w = open(), age = Math.floor((Date.now() - St.pack.at) / 864e5);
  const a = r ? { h: 'Weitermachen', p: `Du warst bei Übung ${r.qi + 1} von ${r.steps[r.si].q.length}.`, b: btn('pri', F ? 'fr-resume' : 'resume', 'Weitermachen') + btn('sec', F ? 'fr-drop' : 'drop', 'Verwerfen') } :
    { h: 'Daily Check-in', p: !any ? 'Für diese Sprache sind noch zu wenige Karten da. Mach in LensoLingua zuerst eine Lektion.' : n ? `${F && n > 30 ? 'Mehr als 30 Karten sind' : plural(n, 'Karte ist', 'Karten sind')} heute fällig.` : 'Heute ist nichts fällig. Der Check-in holt dann Karten hervor, die bald dran wären.',
      b: btn('pri', F ? 'fr-checkin' : 'checkin', ci ? 'Noch ein Check-in' : 'Check-in starten', off) + btn('sec', 't-long', k + unit() + ' üben', off + ' id="blong"') };
  const bad = Object.entries(S).filter(([i, c]) => all[i] && c.bad > 0), shut = bad.filter(([, c]) => P.isClosed(c)).length, cases = bad.length - shut;
  return `<div class="hero">${F ? I.lyon() : I.room()}</div><main class="home"><section class="lead">${pick()}<p class="meta"><b>Kartentrainer</b><span class="mr">${r ? esc(r.ttl || 'Daily Check-in') : '3 Minuten'}</span></p><h1>${a.h}</h1><p class="sub">${a.p}</p><div class="cta">${a.b}</div>` +
    `${r || !any ? '' : `<h2 class="lvlh" id="szh">Längere Runde</h2><fieldset class="lvl" aria-labelledby="szh">${SIZES.map(x => `<label><input type="radio" name="tsize" id="ts${x}" value="${x}"${x === k ? ' checked' : ''}><span>${x + unit()}</span></label>`).join('')}</fieldset><p class="lvlt">${SUB}</p>`}${St.broken ? '<p class="hint" role="alert">Das Speichern hakt gerade. Lass den Trainer offen, er versucht es bei der nächsten Antwort noch einmal.</p>' : ''}</section>` +
    `<aside><section><h2>Diese Woche</h2>${A.week()}</section><section><h2>Austausch</h2><p>${w.rounds ? `<b>${plural(w.rounds, 'Runde wartet', 'Runden warten')}</b> auf LensoLingua${w.sent && !w.fresh ? ', schon kopiert ' + esc(ago(w.sent)) : ''}.` : 'Alles ist in LensoLingua angekommen.'} Deine Karten sind ${age < 1 ? 'von heute' : age < 2 ? 'von gestern' : 'vom ' + dateText(St.pack.at)}.${age >= 14 ? ' Hol dir bald neue.' : ''}</p>${btn('lnk', 'trainer', w.rounds ? 'Ergebnisse übertragen' : 'Neue Karten holen')}</section>` +
    `<section><h2>Fehlerheft</h2><p>${bad.length ? (cases ? plural(cases, 'offener Fall', 'offene Fälle') : 'Kein Fall offen') + (shut ? ', ' + shut + ' geschlossen' : '') + '.' : 'Noch leer. Jeder Fehler landet hier von selbst.'}</p>${bad.length ? btn('lnk', 'book', 'Fehlerheft öffnen') : ''}</section></aside></main>${foot(deckText())}`;
};
if (X) X.VIEWS.home = VIEWS.home;
/* nach einer Runde: Die Ergebnisse müssen noch in die App */
A.extra = () => { const w = open(); return `<section><h2>Ergebnisse</h2><p>${w.rounds > 1 ? cap(word(w.rounds)) + ' Runden liegen' : 'Die Runde liegt'} auf diesem ${esc(device)}. Übertrag sie in LensoLingua, sobald du wieder Internet hast.</p>${btn('lnk', 'trainer', 'Austausch öffnen')}</section>`; };

/* ---------- Fehlerheft ---------- */
VIEWS.book = () => {
  const F = fr(), now = Date.now(), S = F ? X.cards() : St.cards, all = F ? X.F.ALL : C.ALL, L = F ? 'fr' : 'en', list = Object.entries(S).filter(([i, c]) => all[i] && c.bad > 0).sort((a, b) => (b[1].badAt || 0) - (a[1].badAt || 0)), cases = list.filter(([, c]) => !P.isClosed(c)), shut = list.filter(([, c]) => P.isClosed(c)), n = cases.filter(([, c]) => R.isDue(c, now) && !R.doneToday(c, now)).length;
  const row = ([i, c]) => {
    const e = all[i], d = R.daysTo(c.due, now), done = P.isClosed(c), tag = F ? esc(e.de) : md(e.ty === 'term' ? e.de : C.TAGS[e.tag] || '');
    return `<li><p class="en" lang="${L}">${esc(F ? e.show : e.s)}</p>${c.wrong ? `<p class="wr"><span class="q">${F && /^(pick|pickfr|hear|art|choice)$/.test(c.how) ? 'Gewählt' : 'Du'}:</span> <span${F && c.how === 'pick' ? '' : ` lang="${L}"`}>${esc(c.wrong)}</span></p>` : ''}<p class="tag">${tag}</p><p class="q sm">Falsch ${esc(ago(c.badAt || c.last))}${c.dev ? ' am ' + esc(c.dev) : ''} · ${d <= 0 && !R.doneToday(c, now) ? '<b>heute fällig</b>' : 'kommt ' + when(Math.max(1, d)) + ' wieder'}</p>${done ? `<span class="stamp sm" lang="${L}">${F ? 'Affaire classée' : 'Case closed'}</span>` : `<p class="dots" role="img" aria-label="${Math.min(3, c.ok || 0)} von 3 Mal richtig">${[1, 2, 3].map(k => `<i class="${(c.ok || 0) >= k ? 'on' : ''}"></i>`).join('')}</p>`}</li>`;
  };
  return `<main class="page"><h1>Fehlerheft</h1>${pick('blang')}` + (list.length ? `<p class="sub">${cases.length ? plural(cases.length, 'offener Fall', 'offene Fälle') + ', ' + (n ? 'davon ' + word(n) + ' heute fällig' : 'heute ist keiner fällig') : 'Kein Fall offen'}. Ein Fall ist geschlossen, wenn du ihn dreimal in wachsendem Abstand gewusst hast.</p><div class="row">${btn('pri', F ? 'fr-checkin' : 'checkin', 'Im Check-in üben')}</div>${cases.length ? `<ul class="book">${cases.slice(0, 200).map(row).join('')}</ul>` : ''}${shut.length ? `<details class="shut"${cases.length ? '' : ' open'}><summary><b>${plural(shut.length, 'geschlossener Fall', 'geschlossene Fälle')}</b></summary><ul class="book">${shut.slice(0, 200).map(row).join('')}</ul></details>` : ''}` : `<div class="emp">${F ? I.deskFr('akte', { band: 1 }) : I.desk('akte', { band: 1 })}</div><p class="sub">Noch keine Fehler${F ? ' auf Französisch' : ''}. Sie landen hier von selbst, sobald in einer Übung etwas nicht stimmt.</p>`) + `</main>${foot()}`;
};

/* ---------- Einstellungen ---------- */
const PROBE = { en: 'Good morning. How did the hearing go yesterday?', fr: 'Bonjour ! Vous avez bien dormi ?' }, WAITS = [[1, 'nach 1 Sekunde Pause'], [2, 'nach 2 Sekunden Pause'], [3, 'nach 3 Sekunden Pause'], [5, 'nach 5 Sekunden Pause'], [0, 'nur von Hand']];
let sure = false, kept = null;                             // sure: Löschen wartet auf die zweite Bestätigung; kept: hat der Browser den Speicher dauerhaft zugesagt?
VIEWS.settings = () => {
  const F = fr(), L = F ? 'fr' : 'en', name = F ? 'Französische' : 'Englische', s = V.choice; if (kept === null && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(x => { kept = x; const n = $('#kept'); if (n) n.textContent = keptText(); }, () => {});
  return `<main class="page"><h1>Einstellungen</h1>${pick('slang') ? `<section><h2>Sprache</h2>${pick('slang')}</section>` : ''}<section><h2>${name} Stimme</h2>${V.has ? `<div class="row wrap"><label class="sel"><span class="vh">Stimme</span><select id="voice"><option value="auto"${s === 'auto' ? ' selected' : ''}>Automatisch (${esc(V.device ? V.device.name : '')})</option>${V.list.slice(0, 40).map(v => { const k = 'd:' + v.voiceURI; return `<option value="${esc(k)}"${s === k ? ' selected' : ''}>${esc(v.name)}</option>`; }).join('')}</select></label>${btn('sec', 'say', 'Probe hören', ` data-say="${PROBE[L]}" data-rate="1"`)}</div><label class="tog"><input type="checkbox" id="loud"${V.set.loud ? ' checked' : ''}><span></span>Wörter und Sätze von selbst vorlesen</label>` : `<p>Auf diesem ${esc(device)} gibt es hier keine ${name.toLowerCase()} Stimme. Hörübungen fallen deshalb weg.</p>`}<p class="q">${IOS ? 'Bessere Stimmen lädst du in den Einstellungen des Geräts unter Bedienungshilfen, „Lesen & Sprechen“ (früher „Gesprochene Inhalte“), Stimmen.' : V.has ? 'Es spricht die Stimme des Geräts, sie braucht kein Internet.' : ''}</p></section>` +
    (touch ? `<section><h2>Sprechen statt tippen</h2><p class="q">Tippe ins Antwortfeld, wechsle mit der Globus-Taste zur ${F ? 'französischen' : 'englischen'} Tastatur und sprich über die Mikrofontaste.</p><label class="sel"><span class="lab">Gesprochene Antworten absenden</span><select id="pause">${WAITS.map(([v, t]) => `<option value="${v}"${v === V.set.pause ? ' selected' : ''}>${t}</option>`).join('')}</select></label></section>` : '') +
    (F ? `<section><h2>Anzeige</h2><label class="tog"><input type="checkbox" id="facc"${LS.get('ll.acc', 1) !== 0 ? ' checked' : ''}><span></span>Zeichenleiste mit é, è, ç unter dem Antwortfeld zeigen</label></section>` : '') +
    `<section><h2>Dieses Gerät</h2><p>${offText()[1]}. <span id="kept">${keptText()}</span></p>${St.pack ? `<p class="q">Geladen: ${deckText()}, Stand ${esc(ago(St.pack.at))}.</p>` : ''}<div class="row">${sure ? btn('pri', 'wipe', 'Ja, alles löschen') + btn('sec', 'wipe-no', 'Behalten') : btn('sec', 'wipe', 'Karten und Ergebnisse löschen')}</div>${sure ? `<p class="hint" role="alert">${open().rounds ? cap(plural(open().rounds, 'Runde ist', 'Runden sind')) + ' noch nicht als übernommen bestätigt und ' + (open().rounds === 1 ? 'geht' : 'gehen') + ' dann verloren, falls du sie nicht schon übertragen hast.' : 'In LensoLingua bleibt alles erhalten.'}</p>` : ''}</section>` +
    `<section><h2>Über den Trainer</h2><p class="q">Der Trainer gehört zu LensoLingua. Er sendet nichts ins Internet. Der Wiederholungsplan rechnet mit ts-fsrs (MIT-Lizenz), die Schriften DM Sans und Newsreader stehen unter der SIL Open Font License. <a href="LIZENZEN.txt" target="_blank" rel="noopener">Lizenztexte</a></p></section></main>${foot('Fassung 25. Dezember 2026, f90969')}`;
};
const keptText = () => kept === null ? '' : kept ? 'Der Speicher ist dauerhaft zugesagt.' : APP || !IOS ? '' : 'In Safari kann das iPhone die Karten löschen, wenn du den Trainer länger nicht öffnest. Auf dem Home-Bildschirm nicht.';

/* ---------- Bedienung ---------- */
function dot() { const b = $('#bSwap'); if (!b) return; const w = open(), on = w.rounds > 0 && w.fresh > 0; b.classList.toggle('dot', on); b.hidden = !St.pack; b.setAttribute('aria-label', 'Austausch mit LensoLingua' + (on ? ', ' + plural(w.fresh, 'neue Runde', 'neue Runden') : '')); $('#bBook').hidden = !St.pack; }
async function share() {
  const name = 'LensoLingua Ergebnisse ' + R.dayKey(Date.now()) + '.json', f = new File([ready.json], name, { type: 'application/json' });
  if (shareable()) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2e4); return true;
}
Object.assign(DO, {
  't-long': long, reload: () => location.reload(), 'l-here': () => { here = true; A.render(); }, 'l-again': () => { if (again) take(again, true); },
  'l-paste': async () => { msg = again = null; say(null); let s = ''; try { s = await navigator.clipboard.readText(); } catch (e) { return reveal(); } if (s && s.trim()) take(s); else { say(W.WHY.leer); reveal(); } },
  'r-copy': async () => { if (!ready) return; if (await W.copy(ready.text)) { sent(); toast('Ergebnisse kopiert. Öffne jetzt LensoLingua, dort „Kartentrainer“, und setz sie ein.', 7000); } else toast('Kopieren geht hier nicht. Nimm die Datei.'); },
  'r-file': async () => { if (ready && await share()) sent(); },
  wipe: async () => { if (!sure) { sure = true; return A.render(); } try { await St.wipe(); } catch (e) { return toast('Das Löschen hat nicht geklappt. Schließ den Trainer ganz und versuch es noch einmal.'); } location.reload(); }, 'wipe-no': () => { sure = false; A.render(); }
});
const feed = t => { const n = $('#lin'); if (n) { n.value = ''; n.blur(); } take(t); }; let typing = 0;
document.addEventListener('paste', e => { if (e.target.id !== 'lin') return; const s = e.clipboardData && (e.clipboardData.getData('text/plain') || e.clipboardData.getData('text')); if (s) { e.preventDefault(); feed(s); } });
INPUT.push(e => { if (e.target.id !== 'lin') return; clearTimeout(typing); typing = setTimeout(() => { const n = $('#lin'); if (n && n.value.trim().length > 20) feed(n.value); }, 600); });
CHANGE.push(t => {
  if (t.id === 'lfile' && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; f.text().then(s => take(s), () => say('Die Datei ließ sich nicht lesen.')); }
  else if (t.name === 'tsize') { LS.set('ll.runde', +t.value); const b = $('#blong'); if (b) b.textContent = t.value + unit() + ' üben'; }
  else if (t.id === 'voice') { V.choose(t.value); V.stop(); } else if (t.id === 'pause') { V.set.pause = +t.value; V.save(); } else if (t.id === 'facc') LS.set('ll.acc', t.checked ? 1 : 0);
});
LEAVE.push((from, to) => { if (from === 'settings') sure = false; if (from === 'trainer' || from === 'home') { msg = again = null; box = false; } if (to === 'home') setTimeout(() => Off.swap(), 0); });
St.on(dot); Off.on = () => { const n = $('#off'); if (n) n.outerHTML = offLine(); };
let shown = R.dayKey(Date.now()); document.addEventListener('visibilitychange', () => { const d = R.dayKey(Date.now()); if (!document.hidden && d !== shown) { shown = d; if (['book', 'trainer'].includes(A.state.view)) A.render(); } });
if (LS.get('ll.neu', 0)) { LS.del('ll.neu'); setTimeout(() => toast('Geladen: ' + deckText() + '.', 6000), 300); }
A.trainer = { take, long, open, get ready() { return ready; }, prepare };
})(typeof globalThis !== 'undefined' ? globalThis : this);
