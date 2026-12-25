/* LensoLingua – Französischkurs: welche Aufgaben eine Lektion, ein Check-in und ein Modulabschluss stellen
   Jede Karte (Wort oder Satz) kommt in der Form, die zu ihrem Stand passt: erst wählen, zuordnen und Wörter ordnen, dann Lücken, dann frei übersetzen und nach Gehör schreiben.
   help: 1 viel Hilfe, 2 normal, 3 wenig. Eine Aufgabe: { t: Form, x: Karte, o: Auswahl, r: Nummer der richtigen Antwort, rec: 1 = zählt für den Wiederholungsplan } */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, C = node ? require('./fr-content.js') : root.LLFr, K = node ? require('./fr-check.js') : root.LLFrCheck, R = node ? require('./srs.js') : root.LLSrs;
const HARD_FORMS = new Set(['tiles', 'gap', 'type', 'dict', 'talk']), PTS = { pairs: 5, pick: 5, pickfr: 5, art: 5, hear: 5, choice: 5, ask: 5, tiles: 5, gap: 10, type: 10, dict: 10, talk: 10, rep: 0 };
const rng = seed => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; }; };
const shuffle = (L, rnd) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const card = id => C.ALL[id], clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const mean = s => new Set(String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').match(/[\p{L}]{4,}/gu) || []);
const near = (a, b) => { const A = mean(a), B = mean(b); for (const x of A) if (B.has(x)) return true; return a.toLowerCase() === b.toLowerCase(); };
const type = c => c.k === 'w' ? (c.noun ? 'n' : /^(se |s')?\S+(er|ir|re|oir)$/.test(c.s) ? 'v' : 'x') : c.k;
const seq = [];                                            // alle Wörter in Kursreihenfolge, einmal aufgebaut
function wordsUpTo(les) { if (!seq.length) C.LESSONS.forEach(L => L.words.forEach(i => seq.push(i))); const L = C.lesson(les), last = L && L.words.length ? seq.indexOf(L.words[L.words.length - 1]) : seq.length - 1; return seq.slice(0, last + 1); }

/* falsche Antworten: gleiche Wortart, möglichst aus der Nähe, andere Bedeutung */
function others(c, n, rnd, key) {
  let pool = c.k === 'w' ? wordsUpTo(c.les).slice(-60).reverse() : C.lesson(c.les).sents.concat(C.MODULES[C.lesson(c.les).mod].lessons.flatMap(i => C.lesson(i).sents));
  if (c.text && C.own && C.own[c.text]) pool = C.own[c.text][c.k === 'w' ? 'words' : 'sents'].concat(pool);
  pool = [...new Set(pool)].filter(i => i !== c.id); const out = [], T = type(c), L = c.les, ok = x => x[key] && x[key] !== c[key] && !near(x.de, c.de) && !out.some(y => near(x.de, y.de) || y[key] === x[key]);
  for (const test of [x => x.les === L && type(x) === T, x => type(x) === T, x => x.les === L, () => true]) for (const x of shuffle(pool.map(card).filter(test), rnd)) { if (out.length >= n) return out; if (ok(x) && !out.includes(x) && (c.k !== 's' || Math.abs(x.s.length - c.s.length) < 26)) out.push(x); }
  return out;
}
const options = (right, wrong, rnd) => { const o = shuffle([right].concat(wrong), rnd); return { o, r: o.indexOf(right) }; };
/* „J’ai un frère.“ → J’ai · un · frère; der Satzanfang wird klein, Namen bleiben groß */
function cutTiles(s) { const T = s.replace(/[\u00a0]/g, ' ').replace(/[.,!?;:«»…]/g, ' ').trim().split(/\s+/); return T.map((w, i) => i === 0 && /^\p{Lu}/u.test(w) && !NAMES.has(w.replace(/['’].*/, '')) ? w.replace(/^./, c => c.toLowerCase()) : w); }
const NAMES = { has: w => (C.NAMES || []).includes(w) };       // Namen im Kurs, stehen bei den Personen (fr-people.js)
const PAIR = { le: 'la', la: 'le', un: 'une', une: 'un', mon: 'ma', ma: 'mon', ton: 'ta', ta: 'ton', son: 'sa', sa: 'son', ce: 'cette', cette: 'ce', du: 'de la', au: 'à la', est: 'es', suis: 'est', es: 'est', ai: 'a', as: 'a', sont: 'est', sommes: 'êtes', êtes: 'es', ont: 'a', avons: 'avez', avez: 'avons', quel: 'quelle', quelle: 'quel', pas: 'plus', dans: 'sur', à: 'en', en: 'à', de: 'du' };
function tiles(c, help, rnd) {
  const T = cutTiles(c.s), have = new Set(T.map(x => x.toLowerCase())), add = []; const put = w => { if (w && add.length < (help === 3 ? 2 : 1) && !have.has(w.toLowerCase()) && !add.includes(w)) add.push(w); };
  if (help > 1 || T.length < 4) { if (c.gap && c.gap.opts) c.gap.opts.slice(1).forEach(put); T.forEach(w => put(PAIR[w.toLowerCase()])); if (T.length < 5) others(c, 2, rnd, 's').forEach(x => cutTiles(x.s).filter(w => w.length > 2).slice(0, 1).forEach(put)); }
  let o = shuffle(T.concat(add), rnd); if (o.slice(0, T.length).join(' ') === T.join(' ') && T.length > 1) o = o.slice(1).concat(o[0]); return o;
}
/* eine Aufgabe in einer bestimmten Form */
function item(t, id, o, rnd) {
  const c = card(id), it = { t, x: id };
  if (t === 'pick') Object.assign(it, options(c.de, others(c, 2, rnd, 'de').map(x => x.de), rnd));
  else if (t === 'pickfr' || t === 'hear') Object.assign(it, options(c.show, others(c, 2, rnd, 'show').map(x => x.show), rnd));
  else if (t === 'art') { const el = /^l'/.test(c.s), f = /f/.test(c.g); Object.assign(it, { o: el ? ['un', 'une'] : ['le', 'la'], r: f ? 1 : 0 }); }
  else if (t === 'choice') Object.assign(it, options(c.gap.opts[0], c.gap.opts.slice(1), rnd));
  else if (t === 'tiles') { if (cutTiles(c.s).length < 2) it.t = 'type'; else it.o = tiles(c, o.help, rnd); }
  return it;
}
/* Form nach dem Stand der Karte */
function form(id, st, o, rnd) {
  const c = card(id), s = st[id] || null; let k = clamp((s ? s.ok || 0 : 0) + (o.help === 1 ? -1 : o.help === 3 ? 1 : 0) - (s && s.lr === 1 && !s.fix ? 1 : 0), 0, 3); const odd = ((s && s.n) || 0) % 2;
  if (c.k === 'w') return k === 0 ? (o.voice && odd ? 'hear' : 'pick') : k === 1 ? (c.noun && !c.pl && c.g.length === 1 && odd ? 'art' : 'pickfr') : k === 3 && odd && o.voice ? 'dict' : 'type';
  return k === 0 ? 'tiles' : k === 1 ? (c.gap ? (c.gap.opts && o.help === 1 ? 'choice' : 'gap') : 'tiles') : k === 3 && odd && o.voice ? 'dict' : 'type';
}
/* gleiche Formen nicht dreimal hintereinander, leichte zuerst */
function weave(L) { const first = L.filter(x => x.t === 'pairs'); if (first.length) return first.concat(weave(L.filter(x => x.t !== 'pairs'))); const E = L.filter(x => !HARD_FORMS.has(x.t)), H = L.filter(x => HARD_FORMS.has(x.t)), out = []; while (E.length || H.length) { if (E.length && (out.length % 3 === 0 || !H.length)) out.push(E.shift()); else out.push((H.length ? H : E).shift()); } return out; }

/* lange Runden: nicht mehr als zweimal nacheinander Wörter ordnen, wo die Karte auch als Lücke oder als Auswahl geht */
function vary(L, o, rnd) {
  let row = 0; return L.map(it => {
    row = it.t === 'tiles' ? row + 1 : 0; if (row < 3) return it; const c = card(it.x), z = item(c.gap ? (c.gap.opts && o.help < 3 ? 'choice' : 'gap') : 'pick', it.x, o, rnd);
    if (z.t === 'pick' && z.o.length < 3) return it; row = 0; return Object.assign(z, { rec: it.rec }, it.cov ? { cov: it.cov } : {});
  });
}
const due = (st, now) => Object.keys(st).filter(i => card(i) && R.isDue(st[i], now) && !R.doneToday(st[i], now));
/* Welche Wortkarten steckt ein Satz mit ab? Einmal je Satz berechnet */
const INSIDE = new Map(); let WORDSETS = null;
function inside(id) {
  if (INSIDE.has(id)) return INSIDE.get(id); if (!WORDSETS) WORDSETS = C.LESSONS.flatMap(L => L.words).map(i => { const w = card(i); return [i, K.words(w.noun ? w.bare : w.s.replace(/^(se |s')/, ''))]; }).filter(x => x[1].length);
  const T = K.words(card(id).s), set = new Set(T), L = WORDSETS.filter(([, key]) => key.every(x => set.has(x)) && (key.length === 1 || (' ' + T.join(' ') + ' ').includes(' ' + key.join(' ') + ' '))).map(x => x[0]); INSIDE.set(id, L); return L;
}
/* Wiederholen: Fälliges, möglichst mehrere Karten auf einmal. Frische Wörter werden zugeordnet, danach kommen Sätze, in denen viele fällige Wörter stecken,
   zuletzt einzelne Wörter. cov: Wörter, die eine Satzaufgabe mit abdeckt */
function review(st, n, o, rnd, skip) {
  const now = o.now, no = new Set(skip || []), out = [], left = new Set(due(st, now).filter(i => !no.has(i))), rank = i => (st[i].ok || 0) * 4 + Math.min(3, Math.max(0, R.daysTo(st[i].due, now) + 3)), L = [...left].sort((a, b) => rank(a) - rank(b) || st[a].due - st[b].due);
  if (!o.big && L.length > 20) n++;
  const pairs = o.pairs != null ? o.pairs : o.big ? 6 : (o.today ? 3 : 2) + (L.length > 20 ? 1 : 0);
  for (let k = 0; k < pairs; k++) {             // Zuordnen kostet wenig Zeit; höchstens zweimal nacheinander, dann muss das Wort wieder gebraucht werden (rc)
    const P1 = []; for (const i of L) { if (P1.length === 5) break; if (left.has(i) && card(i).k === 'w' && st[i].lr !== 1 && (st[i].rc || 0) < 2 && !P1.some(j => near(card(i).de, card(j).de))) P1.push(i); }
    if (P1.length >= 4) { out.push({ t: 'pairs', ids: P1, o: shuffle(P1, rnd), rec: 1 }); P1.forEach(i => left.delete(i)); }
  }
  const known = new Set(o.done || []), pool = [...new Set(Object.keys(st).map(i => card(i) && card(i).les).filter(Boolean).concat([...known]))].flatMap(l => (C.lesson(l) || { sents: [] }).sents).filter(i => !no.has(i) && !(st[i] && R.doneToday(st[i], now))), used = new Set();
  while (out.length < n - (left.size > 3 ? 1 : 0) && left.size) {
    let best = null; for (const i of pool) { if (used.has(i)) continue; const cov = inside(i).filter(w => left.has(w)), v = cov.length + (left.has(i) ? 1.4 : 0) - card(i).s.length / 200; if (v >= .75 && (!best || v > best.v + 1e-9)) best = { i, cov, v }; }
    if (!best) break; used.add(best.i); left.delete(best.i); best.cov.forEach(w => left.delete(w)); const own = st[best.i], ok = Math.max(own ? own.ok || 0 : 0, best.cov.length ? Math.min(...best.cov.map(w => st[w].ok || 0)) : 0);
    out.push(Object.assign(item(form(best.i, Object.assign({}, { [best.i]: Object.assign({ n: own ? own.n : 0, lr: own ? own.lr : 3 }, { ok, fix: own ? own.fix : 0 }) }), o, rnd), best.i, o, rnd), { rec: 1, cov: best.cov }));
  }
  const add = ids => ids.forEach(i => { if (out.length < n) out.push(Object.assign(item(form(i, st, o, rnd), i, o, rnd), { rec: 1 })); }), have = new Set(out.flatMap(x => (x.ids || [x.x]).concat(x.cov || [])));
  add(L.filter(i => left.has(i))); if (out.length < n) add(Object.keys(st).filter(i => card(i) && !no.has(i) && !have.has(i) && R.openToday(st[i], now)));
  const more = (ids, k) => add(shuffle(ids.filter(i => card(i) && !no.has(i) && !out.some(x => x.x === i || (x.ids || []).includes(i) || (x.cov || []).includes(i))).sort((a, b) => (st[a].ok || 0) - (st[b].ok || 0) || st[a].due - st[b].due).slice(0, k), rnd));
  if (out.length < n && !o.onlyDue) more(Object.keys(st).filter(i => !R.doneToday(st[i], now)), 24); if (out.length < n && o.today) more(Object.keys(st), 20);
  return o.big || o.mix ? vary(weave(out), o, rnd) : weave(out);
}

/* ---------- Lektion ---------- */
function lesson(id, o) {
  const L = C.lesson(id), rnd = rng(o.seed || o.now), st = o.st, h = o.help, steps = [], W = L.words, S = L.sents.slice();
  const rev = L.own ? [] : review(st, 8, o, rnd, W.concat(S)); if (rev.length >= 3) steps.push({ k: 'rev', name: 'Wiederholen', min: 3, q: rev });
  /* Neues: Wörter in kleinen Gruppen, nach der ersten die Regel */
  const size = Math.ceil(W.length / (W.length > 10 ? 3 : W.length > 5 ? 2 : 1)), G = []; for (let i = 0; i < W.length; i += size) G.push(W.slice(i, i + size)); const q = [];
  if (L.sound.length) q.push({ t: 'sound' });
  const learn = ids => {
    q.push({ t: 'words', ids }); if (ids.length >= 3) q.push({ t: 'pairs', ids, o: shuffle(ids, rnd) });
    const two = shuffle(ids, rnd), F = h === 1 ? ['pick', 'pickfr', 'hear'] : h === 2 ? ['hear', 'pickfr', 'type'] : ['type', 'type', 'hear']; if (!o.voice) F.splice(F.indexOf('hear'), 1, 'pickfr');
    F.slice(0, Math.min(3, ids.length)).forEach((f, i) => { let x = two[i]; const c = card(x); if (f === 'pickfr' && c.noun && !c.pl && c.g.length === 1 && rnd() < .5) f = 'art'; q.push(item(f, x, o, rnd)); });
  };
  const drill = S.filter(i => card(i).gap).slice(0, h === 1 ? 4 : 3), rule = () => { L.rules.forEach((r, i) => q.push({ t: 'rule', n: i })); drill.forEach(i => q.push(item(card(i).gap.opts && h < 3 ? 'choice' : 'gap', i, o, rnd))); };
  if (G.length) learn(G[0]); if (L.rules.length || drill.length) rule(); G.slice(1).forEach(learn);
  if (q.length) steps.push({ k: 'new', name: L.own ? 'Wörter' : 'Neues', min: 4, q });
  /* Üben: ganze Sätze, dann Text oder Gespräch */
  const u = [], fresh = S.filter(i => !drill.includes(i)), all = fresh.concat(drill), nT = h === 1 ? 4 : h === 2 ? 3 : 1; let dict = o.voice ? 1 : 0, rep = 1;
  if (L.text) { u.push({ t: 'text' }); L.asks.forEach((a, n) => { const z = options(a.o[0], a.o.slice(1), rnd); u.push({ t: 'ask', n, o: z.o, r: z.r }); }); }
  all.forEach((i, n) => {
    if (n < nT) u.push(item('tiles', i, o, rnd));
    else if (h === 1 && card(i).gap && n % 2) u.push(item('gap', i, o, rnd));
    else if (dict && n > nT && !drill.includes(i)) { dict = 0; u.push(item('dict', i, o, rnd)); }
    else if (rep && n > nT + 1 && o.voice) { rep = 0; u.push(item('rep', i, o, rnd)); if (h > 1) u.push(item('type', i, o, rnd)); }
    else u.push(item('type', i, o, rnd));
  });
  if (L.talk) L.talk.turns.forEach((i, n) => u.push({ t: 'talk', x: i, n }));
  steps.push({ k: 'use', name: L.own ? 'Lesen und üben' : 'Üben', min: 4, q: u });
  steps.push({ k: 'look', name: 'Rückblick', min: 1, q: [{ t: 'later' }] });
  mark(steps, id); return steps;
}
/* Für den Wiederholungsplan zählt je Karte die letzte, schwerste Aufgabe der Lektion */
function mark(steps, les) { const last = {}, L = C.lesson(les), mine = L.own ? new Set(L.words.concat(L.sents)) : null, here = c => mine ? mine.has(c.id) : c.les === les; steps.forEach(s => s.q.forEach(it => { const c = it.x && card(it.x); if (c && here(c) && c.k !== 'd' && it.t !== 'rep') last[it.x] = it; })); Object.values(last).forEach(it => { it.rec = 1; }); steps.forEach(s => s.q.forEach(it => { if (it.t === 'pairs' && !it.rec) it.recs = it.ids.filter(i => !last[i] && here(card(i))); })); }   // recs: Wörter, die in dieser Lektion sonst nicht abgefragt werden
/* Rückblick: zuerst, was in dieser Runde falsch war, sonst zwei bis drei Kernsätze aus dem Kopf */
function look(id, res, o) {
  const rnd = rng((o.seed || o.now) + 7), bad = [...new Set(res.filter(r => r.r === 1 && r.x && card(r.x)).map(r => r.x))].slice(0, 5), L = id && C.lesson(id), q = bad.map(i => { const c = card(i); return Object.assign(item(c.k === 'w' ? (o.help === 1 ? 'pickfr' : 'type') : c.k === 'd' ? 'type' : o.help === 1 ? 'tiles' : 'type', i, o, rnd), { again: 1 }); });
  if (L && q.length < 3) shuffle(L.sents.filter(i => card(i).key && !bad.includes(i)), rnd).slice(0, 3 - q.length).forEach(i => q.push(item(o.help === 1 ? 'tiles' : 'type', i, o, rnd))); return q;
}
const checkin = o => { const rnd = rng(o.seed || o.now); return [o.big ? { k: 'chk', name: 'Wiederholen', min: 8, q: review(o.st, 24, Object.assign({ onlyDue: 1 }, o), rnd) } : { k: 'chk', name: 'Check-in', min: 3, q: review(o.st, 9, Object.assign({ today: 1 }, o), rnd) }]; };   // big: große Wiederholung, wenn sich viel angesammelt hat
/* Modulabschluss: zwölf Aufgaben quer durch die fünf Lektionen, je ein Versuch */
function quiz(m, o) {
  const rnd = rng(o.seed || o.now), Ls = C.MODULES[m].lessons.map(C.lesson), W = Ls.flatMap(L => shuffle(L.words, rnd).slice(0, 1)), S = Ls.flatMap(L => shuffle(L.sents, rnd).slice(0, 1)), D = shuffle(Ls.filter(L => L.talk).flatMap(L => L.talk.turns), rnd).slice(0, 2), q = [];
  shuffle(W, rnd).forEach((i, n) => q.push(item(n < 3 ? 'type' : card(i).noun && !card(i).pl && card(i).g.length === 1 ? 'art' : 'pickfr', i, o, rnd)));
  const list = shuffle(S, rnd); list.forEach((i, n) => q.push(item(n === 0 ? 'tiles' : n === 1 && o.voice ? 'dict' : n === 2 && card(i).gap ? 'gap' : 'type', i, o, rnd)));
  const out = q.slice(0, 12 - D.length); return [{ k: 'quiz', name: 'Modulabschluss', min: 4, q: weave(out).concat(D.map(i => ({ t: 'talk', x: i, n: 9 }))) }];
}
const stars = (ok, n) => { const p = n ? ok / n : 0; return p >= .999 ? 3 : p >= .85 ? 2 : p >= .7 ? 1 : 0; };
/* Hilfe anpassen: nach den letzten beiden Lektionen, gemessen an Aufgaben, bei denen man selbst schreibt oder ordnet */
function adapt(help, rates) { const L = rates.slice(-2).filter(r => r.n >= 6); if (!L.length) return help; const n = L.reduce((s, r) => s + r.n, 0), p = L.reduce((s, r) => s + r.ok, 0) / n; if (L.length === 2 && p >= .88 && help < 3) return help + 1; if (p < (L.length === 2 ? .6 : .45) && help > 1) return help - 1; return help; }
/* Wörter eines frei geschriebenen Satzes gelten als mitgeübt, wenn sie ohnehin bald fällig wären */
const carried = (id, st, now) => !card(id) || card(id).k === 'w' ? [] : inside(id).filter(i => st[i] && R.dayKey(st[i].last) !== R.dayKey(now) && R.daysTo(st[i].due, now) <= Math.max(1, Math.round((st[i].sd || 0) * .2)));

/* Ränge je Strang wie im Englischkurs: Es zählen nur Karten, die sitzen, also dreimal in wachsendem Abstand gewusst. Erreichtes bleibt */
const NEED = { a: [25, 120, 350, 700], l: [10, 40, 80, 130], r: [10, 50, 110, 180] };
function ranks(cards, best) {
  const n = { a: 0, l: 0, r: 0 }; Object.keys(cards).forEach(i => { const c = card(i), L = c && (cards[i].ok || 0) >= 3 && C.lesson(c.les); if (L) n[L.strand]++; });
  return Object.fromEntries(Object.keys(NEED).map(s => { const now = NEED[s].filter(x => n[s] >= x).length, rank = Math.max(now, (best && best['f' + s]) || 0), next = NEED[s][rank] || 0, from = rank ? NEED[s][rank - 1] : 0; return [s, { n: n[s], now, rank, next, left: next ? Math.max(0, next - n[s]) : 0, share: next ? clamp((n[s] - from) / (next - from), 0, 1) : 1 }]; }));
}
const api = { inside, ranks, NEED, lesson, checkin, quiz, look, review, item, form, due, stars, adapt, carried, rng, shuffle, cutTiles, NAMES, PTS, HARD_FORMS, others };
if (node) module.exports = api; else root.LLFrPlan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
