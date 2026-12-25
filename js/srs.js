/* LensoLingua – Wiederholungsplan (FSRS) und Auswahl der Übungen
   Gerechnet wird in ganzen Tagen: Eine Karte ist ab dem Morgen ihres Tages fällig. */
(function (root) {
'use strict';
const F = typeof module !== 'undefined' && module.exports ? require('../lib/ts-fsrs.umd.js') : root.FSRS;
const plan = q => F.fsrs(F.generatorParameters({ request_retention: q, maximum_interval: 365, enable_fuzz: false, enable_short_term: false })), S = plan(.9), SF = plan(.88);   // SF: Französisch, viele kleine Karten
const AGAIN = 1, HARD = 2, GOOD = 3;

const pad = n => String(n).padStart(2, '0');
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const noon = ts => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); };
const daysTo = (ts, now) => Math.round((noon(ts) - noon(now)) / 864e5);

const toCard = c => ({ due: new Date(c.due), stability: c.s, difficulty: c.d, elapsed_days: 0, scheduled_days: c.sd, reps: c.reps, lapses: c.lapses, learning_steps: 0, state: c.st, last_review: noon(c.last) });

/* c: gespeicherter Kartenstand oder null · r: 1 falsch, 2 mit Mühe, 3 richtig · gibt den neuen Stand zurück */
function review(c, r, now, how) {
  const base = c || { reps: 0, lapses: 0, ok: 0, bad: 0, n: 0 };
  const out = Object.assign({}, base, { n: base.n + 1, last: now, lr: r });
  if (c && dayKey(c.last) === dayKey(now) && !(r === AGAIN && c.lr !== AGAIN)) {
    // am selben Tag noch einmal geübt: zählt als Übung, verschiebt den Termin aber nicht
    out.lr = c.lr; out.fix = r > AGAIN ? 1 : 0; if (r === AGAIN) out.bad = base.bad + 1; return out;
  }
  const x = (how || S).next(c ? toCard(c) : F.createEmptyCard(noon(now)), noon(now), r).card;
  Object.assign(out, { due: +x.due, s: x.stability, d: x.difficulty, sd: x.scheduled_days, reps: x.reps, lapses: x.lapses, st: x.state, fix: 0 });
  if (r === AGAIN) { out.bad = base.bad + 1; out.ok = 0; out.badAt = now; delete out.look; } else out.ok = base.ok + 1;
  return out;
}
/* Französisch: Was in der Lektion gerade erst gezeigt wurde, kommt schon nach zwei Tagen wieder (dann nach etwa 9, 34 und 110) */
const reviewFr = (c, r, now) => review(c, !c && r === GOOD ? HARD : r, now, SF);
const isDue = (c, now) => !!c && dayKey(c.due) <= dayKey(now);
const openToday = (c, now) => !!c && c.lr === AGAIN && !c.fix && dayKey(c.last) === dayKey(now);
const doneToday = (c, now) => !!c && dayKey(c.last) === dayKey(now) && !openToday(c, now);

/* Mischung: möglichst viele verschiedene Übungsarten, gleiche nicht direkt hintereinander */
function mix(ids, all) {
  const left = ids.slice(), out = [];
  while (left.length) {
    const prev = out.length ? all[out[out.length - 1]].ty : '';
    let k = left.findIndex(i => all[i].ty !== prev && !(out.length === 0 && (all[i].ty === 'dict' || all[i].ty === 'rep'))); if (k < 0) k = left.findIndex(i => all[i].ty !== prev); if (k < 0) k = 0;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
}
function balanced(pool, n, all, have) {
  const cnt = {}; have.forEach(i => cnt[all[i].ty] = (cnt[all[i].ty] || 0) + 1);
  const left = pool.slice(), out = [];
  while (left.length && out.length < n) { let b = 0; left.forEach((i, k) => { if ((cnt[all[i].ty] || 0) < (cnt[all[left[b]].ty] || 0)) b = k; }); const i = left.splice(b, 1)[0]; cnt[all[i].ty] = (cnt[all[i].ty] || 0) + 1; out.push(i); }
  return out;
}
/* Übungen für den Check-in: erst Fälliges, dann offene Fehler von heute, dann neue Karten der Stufe, dann Vorgezogenes.
   rank(e): 0 passt zur Stufe des Strangs, darunter leichter, darüber schwerer (ersatzweise eine feste Stufe level) */
function pick(o) {
  const { all, deck, st, level, now, n } = o, rank = o.rank || (e => e.lv - level), skip = new Set(o.skip || []), can = i => all[i] && !skip.has(i) && (!o.can || o.can(all[i]));
  const known = Object.keys(st).filter(can);
  const due = known.filter(i => isDue(st[i], now) && !doneToday(st[i], now)).sort((a, b) => st[a].due - st[b].due || st[b].d - st[a].d);
  const open = known.filter(i => openToday(st[i], now) && !due.includes(i));
  let out = due.concat(open).slice(0, n);
  const more = pool => { if (out.length < n) out = out.concat(balanced(pool.filter(i => !out.includes(i)), n - out.length, all, out)); };
  if (!o.onlyDue) {
    more(deck.filter(e => !rank(e) && !st[e.id] && can(e.id)).map(e => e.id));
    more(known.filter(i => !isDue(st[i], now) && dayKey(st[i].last) !== dayKey(now) && !rank(all[i])).sort((a, b) => st[a].due - st[b].due).slice(0, 12));
    more(deck.filter(e => rank(e) < 0 && !st[e.id] && can(e.id)).map(e => e.id).reverse());
    more(deck.filter(e => rank(e) <= 0 && can(e.id)).map(e => e.id));
  }
  return mix(out, all);
}
const countDue = (st, all, now) => Object.keys(st).filter(i => all[i] && isDue(st[i], now) && !doneToday(st[i], now)).length;

const api = { review, reviewFr, pick, mix, isDue, openToday, doneToday, countDue, dayKey, noon, daysTo, AGAIN, HARD, GOOD };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LLSrs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
