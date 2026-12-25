/* LensoLingua – Punkte, Tagesaufgabe, Rekorde, Wochenziel und Fortschritt nach Fehlerart
   Alles wird aus den gespeicherten Runden berechnet, damit zwei Geräte nie verschiedene Zahlen zeigen.
   Runde: { kind, day, t0, t1, items: [[id, r, sek, m]], pts, old, closed: [id], task }   r: 1 falsch, 2 mit Mühe, 3 richtig
   kind: lesson, checkin, test, talk (Gespräch), modul (Modulprüfung), pic (Bild), foto (eigenes Foto), text (eigenen Text überarbeitet), eigen (Lektion aus einem eigenen Text), nach (Text nacherzählt), vortrag (Vortrag), fall (Kapitel im Fall) */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, C = node ? require('./content.js') : root.LLContent, R = node ? require('./srs.js') : root.LLSrs;
const PT = { first: 10, old: 10, closed: 50, aim: 10, star: 20 }, BIG = ['lesson', 'test', 'modul', 'eigen'];   // aim: Ziel im Gespräch, star: neuer Stern; BIG zählt in der Wochenreihe als voller Haken
const right = i => i[1] > 1;
const isClosed = c => !!c && c.bad > 0 && c.ok >= 3;
const byTime = L => L.filter(r => r.t1).sort((a, b) => a.t1 - b.t1);

/* Punkte einer Runde. Runden aus Meilenstein 1 kennen nur die Zahl der richtigen ersten Versuche. */
const points = r => r.pts != null ? r.pts : (r.first || 0) * PT.first;
function score(res) {                                     // res: [{ r, old, closed }]
  const first = res.filter(x => x.r > 1).length, old = res.filter(x => x.old).length, closed = res.filter(x => x.closed).length;
  return { pts: first * PT.first + old * PT.old + closed * PT.closed, first, old, closed };
}
/* längste Folge richtiger Antworten im ersten Versuch */
function streak(rounds) { let best = 0, cur = 0; byTime(rounds).forEach(r => (r.items || []).forEach(i => { cur = right(i) ? cur + 1 : 0; if (cur > best) best = cur; })); return { best, cur }; }
function records(rounds) {
  const days = {}, months = {}, weeks = {}, L = byTime(rounds);
  L.forEach(r => { days[r.day] = (days[r.day] || 0) + points(r); (months[r.day.slice(0, 7)] = months[r.day.slice(0, 7)] || new Set()).add(r.day); if (r.kind === 'lesson') { const w = weekKey(r.t1); weeks[w] = (weeks[w] || 0) + 1; } });
  const top = o => Object.entries(o).reduce((b, [k, v]) => { const n = v.size != null ? v.size : v; return n > b.n ? { n, k } : b; }, { n: 0, k: '' });
  return { row: streak(L).best, day: top(days), month: top(months), week: top(weeks), closed: L.reduce((n, r) => n + ((r.closed || []).length), 0), tasks: L.filter(r => r.task).length, total: L.reduce((n, r) => n + points(r), 0) };
}
function weekKey(ts) { const d = R.noon(ts); return R.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7, 12)); }
function week(rounds, now) {
  const k = weekKey(now), L = byTime(rounds).filter(r => weekKey(r.t1) === k), days = {};
  L.forEach(r => { days[r.day] = BIG.includes(r.kind) || days[r.day] === 'L' ? 'L' : 'C'; });
  return { days, n: Object.keys(days).length, pts: L.reduce((n, r) => n + points(r), 0), lessons: L.filter(r => r.kind === 'lesson').length };
}

/* ---------- Tagesaufgabe: steht morgens fest und kommt aus dem eigenen Stoff ---------- */
const NUM = ['null', 'einen', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
const TASKS = {
  old: n => n === 1 ? 'Einen alten Fehler im ersten Versuch richtig' : NUM[n].replace(/^./, c => c.toUpperCase()) + ' alte Fehler im ersten Versuch richtig',
  row: n => n + ' richtige Antworten in Folge', lesson: () => 'Eine Lektion abschließen', speak: n => NUM[n].replace(/^./, c => c.toUpperCase()) + ' Antworten sprechen statt tippen', round: () => 'Einen Check-in machen'
};
const openCases = (cards, now) => Object.entries(cards).filter(([i, c]) => C.ALL[i] && c.bad > 0 && c.ok < 3 && R.isDue(c, now) && !R.doneToday(c, now)).length;
function pickTask(cards, rounds, now) {
  const day = R.dayKey(now), due = openCases(cards, now); if (due) return { day, k: 'old', n: Math.min(3, due) };
  if (!rounds.some(r => r.kind === 'lesson')) return { day, k: 'lesson', n: 1 };
  const k = ['row', 'lesson', 'speak', 'row', 'round'][Math.floor(R.noon(now) / 864e5) % 5];
  return { day, k, n: { row: 6, lesson: 1, speak: 3, round: 1 }[k] };
}
function progress(task, rounds) {                         // wie weit die Aufgabe heute ist
  const L = byTime(rounds).filter(r => r.day === task.day), k = task.k;
  const n = k === 'old' ? L.reduce((n, r) => n + (r.old || 0), 0) : k === 'row' ? streak(L).best : k === 'lesson' ? L.filter(r => r.kind === 'lesson').length : k === 'round' ? L.filter(r => r.kind === 'checkin').length : L.reduce((n, r) => n + (r.items || []).filter(i => i[3] === 'd' && right(i)).length, 0);
  return { n: Math.min(n, task.n), of: task.n, done: n >= task.n, text: TASKS[k](task.n) };
}

/* ---------- Fortschritt nach Fehlerart ---------- */
function groups(rounds, now) {
  const from = now - 28 * 864e5, G = C.GROUPS.map(g => ({ name: g.name, tags: g.tags, n: 0, ok: 0, n0: 0, ok0: 0, bad: {} })), of = {}; G.forEach(g => g.tags.forEach(t => of[t] = g));
  byTime(rounds).forEach(r => (r.items || []).forEach(i => { const e = C.ALL[i[0]], g = e && of[e.tag]; if (!g) return; const late = r.t1 >= from; if (late) { g.n++; if (right(i)) g.ok++; } else { g.n0++; if (right(i)) g.ok0++; } if (!right(i)) g.bad[e.tag] = (g.bad[e.tag] || 0) + 1; }));
  return G.map(g => Object.assign(g, { rate: g.n ? g.ok / g.n : null, before: g.n0 >= 5 ? g.ok0 / g.n0 : null, worst: Object.entries(g.bad).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]) }));
}
/* die letzten Lektionen eines Strangs: Nur wenn sie schwach waren, darf der Wiederholungstest die Stufe senken */
function recent(rounds, strand, n) {
  const L = byTime(rounds).filter(r => r.kind === 'lesson' && r.n && String(r.lesson)[0].toLowerCase() === strand).slice(-(n || 3)), all = L.reduce((s, r) => s + r.n, 0), ok = L.reduce((s, r) => s + (r.first || 0), 0);
  return { n: L.length, rate: all ? ok / all : null, weak: L.length >= (n || 3) && ok / all < .6 };
}
/* ---------- Ränge und Bildersammlung: nur was sitzt, zählt; Erreichtes bleibt ---------- */
const RANKS = ['Noch kein Rang', 'Bronze', 'Silber', 'Gold', 'Platin'], NEED = { a: [10, 40, 85, 130], r: [15, 60, 120, 180], w: [15, 60, 120, 180] };
const solid = c => !!c && (c.ok || 0) >= 3;               // dreimal in wachsendem Abstand gewusst
const strandOf = id => { const e = C.ALL[id]; return ((e && e.les) || 'A')[0].toLowerCase(); };
function ranks(cards, best) {                             // je Strang: n Karten, die sitzen, Rang, was bis zum nächsten fehlt
  const n = { a: 0, r: 0, w: 0 }; Object.entries(cards).forEach(([i, c]) => { if (C.ALL[i] && solid(c)) n[strandOf(i)]++; });
  return Object.fromEntries(Object.keys(NEED).map(s => { const now = NEED[s].filter(x => n[s] >= x).length, rank = Math.max(now, (best && best[s]) || 0), next = NEED[s][rank] || 0, from = rank ? NEED[s][rank - 1] : 0; return [s, { n: n[s], now, rank, name: RANKS[rank], next, left: next ? Math.max(0, next - n[s]) : 0, share: next ? Math.max(0, Math.min(1, (n[s] - from) / (next - from))) : 1 }]; }));
}
/* was gegenüber dem gespeicherten Stand neu ist: { rang: { r: 2 }, bild: [id] } oder null */
function gain(cards, had, pics) {
  const R1 = ranks(cards, had.rang), rang = {}; Object.keys(R1).forEach(s => { if (R1[s].now > (had.rang[s] || 0)) rang[s] = R1[s].now; });
  const bild = pics.filter(i => !had.bild[i] && solid(cards[i])); return Object.keys(rang).length || bild.length ? { rang, bild } : null;
}
const api = { RANKS, NEED, solid, ranks, gain, PT, recent, points, score, streak, records, week, weekKey, pickTask, progress, groups, isClosed, openCases };
if (node) module.exports = api; else root.LLPlay = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
