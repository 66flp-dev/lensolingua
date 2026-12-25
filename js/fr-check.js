/* LensoLingua – Antwortprüfung für Französisch
   judge(aufgabe, antwort) vergleicht wortweise mit der Musterlösung s und den Varianten alt.
   Akzente, Großschreibung, Satzzeichen, Bindestriche und kleine Tippfehler zählen nicht als Fehler, werden aber angemerkt.
   Bei Fehlern nennt der Hinweis die Art: Artikel, Verbform, Verkürzung (j’), au/du, Verneinung, Reihenfolge, fehlendes Wort.
   Muster in alt: [a|b] = eines davon, (a|b) = darf dabeistehen, „ ;; “ trennt ganze Varianten. */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, LEX = node ? (() => { try { return require('./fr-lex.js'); } catch (e) { return { V: {}, W: '' }; } })() : root.LLFrLex || { V: {}, W: '' };
const bare = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const low = s => String(s == null ? '' : s).normalize('NFC').toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae');
const N20 = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt'.split(' '), N10 = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };
function number(n) {                                       // 0 bis 100 in Worten
  if (n <= 20) return N20[n]; if (n === 100) return 'cent'; if (n > 100) return String(n);
  const t = Math.floor(n / 10), u = n % 10;
  if (t < 7) return N10[t] + (u === 0 ? '' : u === 1 ? ' et un' : '-' + N20[u]);
  if (t === 7) return u === 1 ? 'soixante et onze' : 'soixante-' + N20[10 + u];
  if (t === 8) return u === 0 ? 'quatre-vingts' : 'quatre-vingt-' + N20[u];
  return 'quatre-vingt-' + N20[10 + u];
}
/* Wörter mit ihrer Stelle im Text; „j’ai“ sind zwei Wörter, „aujourd’hui“ ist eines */
function tokens(text) {
  const s = String(text == null ? '' : text).normalize('NFC'), out = [], re = /aujourd['’]hui|\d+|%|[\p{L}\p{M}]+(?:['’‘`´](?=[\p{L}]))?/giu; let m;
  while ((m = re.exec(s))) { const w = low(m[0]); if (w === '%') ['pour', 'cent'].forEach(x => out.push({ w: x, a: m.index, b: m.index + 1 })); else if (/^\d+$/.test(w) && +w <= 100) number(+w).split(/[\s-]+/).forEach(x => out.push({ w: x, a: m.index, b: m.index + m[0].length })); else out.push({ w, a: m.index, b: m.index + m[0].length }); }
  return out;
}
const words = t => tokens(t).map(x => x.w);
const pat = t => { const P = String(t).split('…'); return P.flatMap((x, i) => i ? ['*'].concat(words(x)) : words(x)); };   // … steht für ein bis vier beliebige Wörter
/* Muster ausschreiben */
function expand(p) {
  let i = 0; const s = p;
  function seq(end) { let L = ['']; while (i < s.length && !end.includes(s[i])) { if (s[i] === '[' || s[i] === '(') { const opt = s[i] === '(', close = opt ? ')' : ']'; i++; let A = opt ? [''] : []; for (;;) { A = A.concat(seq('|' + close)); if (s[i] === '|') { i++; continue; } i++; break; } L = L.flatMap(x => A.map(y => x + y)).slice(0, 600); } else { let t = ''; while (i < s.length && !'[(' .includes(s[i]) && !end.includes(s[i])) t += s[i++]; L = L.map(x => x + t); } } return L; }
  return seq('');
}
const cache = new Map();
function forms(e) {                                        // alle zulässigen Lösungen als Wortlisten, die Musterlösung zuerst
  const k = e.s + '\n' + (e.alt || []).join('\n'); if (cache.has(k)) return cache.get(k);
  const seen = new Set(), L = [e.s].concat((e.alt || []).flatMap(expand)).map(pat).filter(w => { const x = w.join(' '); return w.length && !seen.has(x) && seen.add(x); });
  cache.set(k, L); return L;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function dist(a, b) {                                      // Tippabstand, zählt vertauschte Nachbarn als einen Fehler
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; const d = Array.from({ length: m + 1 }, (_, i) => [i].concat(Array(n).fill(0))); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[m][n];
}
const KNOWN = new Set((LEX.W || '').split(' ').filter(Boolean)), knownBare = new Set([...KNOWN].map(bare));
const isWord = w => KNOWN.has(w) || knownBare.has(bare(w)) || !!lem(w);
const stem = w => bare(w).replace(/(ent|es|e|s|x|t)$/, '');
const typo = (a, b) => b.length >= 5 && a.length >= 4 && !isWord(a) && dist(bare(a), bare(b)) === 1 && stem(a) !== stem(b);   // eine andere Endung ist kein Tippfehler
/* Verbform nachschlagen: { parler: 'P1 P3 …' }. P Gegenwart, M imparfait, F futur, C conditionnel, S subjonctif, Y Befehl, J passé simple (je 1 bis 6),
   G Partizip der Vergangenheit, A Partizip der Gegenwart, I Grundform. LEX.V: { parler: { P: 'parle parles …', G: 'parlé parlés parlée parlées' } } */
let FORM = null, FBARE = null;
function table() {
  if (FORM) return FORM; FORM = {}; FBARE = {};
  Object.entries(LEX.V).forEach(([v, T]) => Object.entries(T).concat([['I', v]]).forEach(([k, L]) => L.split(' ').forEach((f, i) => { if (f === '-') return; const w = low(f), c = 'GAI'.includes(k) ? k : k + (i + 1); [[FORM, w], [FBARE, bare(w)]].forEach(([o, x]) => { const z = o[x] || (o[x] = {}); if (!(z[v] || '').split(' ').includes(c)) z[v] = z[v] ? z[v] + ' ' + c : c; }); })));
  return FORM;
}
const lem = w => { table(); return FORM[w] || FBARE[bare(w)] || null; };
const lex = () => ({ of: w => { table(); return FORM[low(w)] || null; }, form: (v, c) => { const T = LEX.V[v]; if (!T) return ''; if (c === 'I') return v; const f = (T[c[0]] || '').split(' ')[(+c[1] || 1) - 1]; return f && f !== '-' ? f : ''; }, verbs: () => Object.keys(LEX.V), all: v => LEX.V[v] || null });
const SUBJ = { je: '1', "j'": '1', tu: '2', il: '3', elle: '3', on: '3', nous: '4', vous: '5', ils: '6', elles: '6' };

/* zwei Wortlisten nebeneinanderlegen: [antwort, muster] je Zeile, null = fehlt */
function align(A, B) {
  const m = A.length, n = B.length, c = (x, y) => x === y ? 0 : bare(x) === bare(y) ? .1 : typo(x, y) ? .3 : lem(x) && lem(y) && Object.keys(lem(x)).some(k => lem(y)[k]) ? .8 : 1.15;
  const d = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i ? (j ? 0 : i) : j));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c(A[i - 1], B[j - 1]));
  const out = []; let i = m, j = n;
  while (i || j) { if (i && j && Math.abs(d[i][j] - (d[i - 1][j - 1] + c(A[i - 1], B[j - 1]))) < 1e-9) { out.unshift([i - 1, j - 1]); i--; j--; } else if (i && Math.abs(d[i][j] - (d[i - 1][j] + 1)) < 1e-9) { out.unshift([i - 1, null]); i--; } else { out.unshift([null, j - 1]); j--; } }
  return { cost: d[m][n], rows: out };
}
const VOW = /^[aeiouyhàâäéèêëîïôöùûü]/, HASP = /^(huit|haut|haute|hauts|hautes|hors|héros|hall|hasard|honte|hollande|hongrie|hibou|haricot|haricots|handicap|hausse|harc|hiérarchie|huis|hurl)/;
const vowel = w => VOW.test(w) && !HASP.test(w) && !/^(oui|onze|yaourt|yeux)$/.test(w);
const ELI = { je: "j'", le: "l'", la: "l'", de: "d'", ne: "n'", que: "qu'", me: "m'", te: "t'", se: "s'", ce: "c'" };
const GEN = { m: { le: 'la', un: 'une', mon: 'ma', ton: 'ta', son: 'sa', ce: 'cette', cet: 'cette', quel: 'quelle', du: 'de', au: 'à', aucun: 'aucune', tout: 'toute' }, f: { la: 'le', une: 'un', ma: 'mon', ta: 'ton', sa: 'son', cette: 'ce', quelle: 'quel', aucune: 'aucun', toute: 'tout' } };
const QTY = new Set('kilo kilos litre litres bouteille bouteilles verre verres tasse morceau beaucoup peu assez trop combien plein types gramme grammes'.split(' ')), PREP = new Set('à a en au aux dans chez de du sur sous pour avec sans depuis vers entre par contre'.split(' '));
const PLU = new Set('les des mes tes ses nos vos leurs ces quels quelles'.split(' '));
let CASE = {};                                             // Namen der laufenden Aufgabe in ihrer Schreibweise
const q = s => '*' + s.split(' ').map(w => CASE[w] || w).join(' ').replace(/'/g, '’') + '*', glue = L => L.map(w => CASE[w] || w).join(' ').replace(/' /g, '’');

function diagnose(A, B, e) {                               // A: Antwort, B: nächstliegende Lösung
  CASE = {}; tokens(e.s).forEach((t, i) => { const o = String(e.s).normalize('NFC').slice(t.a, t.b); if (i && /^\p{Lu}/u.test(o)) CASE[t.w] = o; });
  const { rows } = align(A, B), bad = rows.filter(([i, j]) => i == null || j == null || (A[i] !== B[j] && bare(A[i]) !== bare(B[j]) && !typo(A[i], B[j]))), at = [...new Set(bad.map(r => r[0]).filter(i => i != null))];
  const out = (code, hint) => ({ code, hint, at });
  for (let i = 0; i + 1 < A.length; i++) {                 // Verkürzung und Verschmelzung zuerst: Das erklärt oft gleich mehrere Abweichungen
    if (ELI[A[i]] && vowel(A[i + 1]) && !(A[i] === 'la' && B.includes('la') && !B.includes("l'")) && B.some((w, j) => w === ELI[A[i]] && bare(B[j + 1] || '') === bare(A[i + 1]))) return { code: 'ELI', at: [i], hint: `Vor Vokal und stummem h wird verkürzt: ${q(ELI[A[i]] + B[B.indexOf(ELI[A[i]]) + 1])}.` };
    const two = A[i] + ' ' + A[i + 1], con = { 'de le': 'du', 'de les': 'des', 'à le': 'au', 'à les': 'aux', 'a le': 'au', 'a les': 'aux' }[two];
    if (con && B.includes(con)) return { code: 'CON', at: [i, i + 1], hint: `${q(two)} verschmilzt zu ${q(con)}.` };
  }
  if (e.kind === 'w' && e.noun && B.length > 1 && !/^(l[ea]s?|une?|des|l')$/.test(A[0]) && same(A.map(bare), B.slice(1).map(bare))) return Object.assign(out('ART', 'Das Wort stimmt. Es fehlt der Artikel: ' + (e.pl ? '*les*.' : '*le*, *la* oder *l’*.')), { soft: true });
  const sA = ' ' + A.map(bare).join(' ') + ' ', FUSE = { au: ['a', 'le'], du: ['de', 'le'] };
  for (let j = 0; j + 1 < B.length; j++) for (const [f, [pre]] of Object.entries(FUSE)) {
    const n1 = B[j + 1], n2 = B[j + 2]; if (B[j] === f && [' la ', " l' "].some(x => sA.includes(' ' + pre + x + bare(n1) + ' '))) return out('GEN', `${q(n1)} ist männlich: ${q(f + ' ' + n1)}.`);
    if (bare(B[j]) === pre && n1 === 'la' && n2 && sA.includes(' ' + f + ' ' + bare(n2) + ' ')) return out('GEN', `${q(n2)} ist weiblich: ${q(B[j] + ' la ' + n2)}.`);
    if (bare(B[j]) === pre && n1 === "l'" && n2 && sA.includes(' ' + f + ' ' + bare(n2) + ' ')) return out('ELI', `Vor Vokal und stummem h heißt es ${q(B[j] + " l'" + n2)}.`);
  }
  const hits = B.filter(w => A.some(x => bare(x) === bare(w) || typo(x, w))).length, near = B.some(w => A.some(x => { const p = lem(x), r = lem(w); return p && r && Object.keys(p).some(k => r[k]); }));
  if (e.kind === 'w' && !B.slice(e.noun ? 1 : 0).some(w => A.some(x => bare(x) === bare(w) || typo(x, w) || (x.length > 3 && w.length > 3 && dist(bare(x), bare(w)) <= 2)))) { const w = B[e.noun ? 1 : 0] || B[0]; return out('FAR', (e.noun && !e.pl ? 'Mit Artikel. ' : '') + `Das Wort beginnt mit ${q(w.slice(0, w.length > 5 ? 2 : 1) + '…')}`); }
  if (e.kind !== 'w' && !near && hits < B.length * .3) return out('FAR', `Der Anfang lautet: ${q(glue(B.slice(0, B.length > 4 ? 2 : 1)) + ' …')}`);
  if (B.includes('pas') || B.includes('jamais') || B.includes('plus') || B.includes('rien')) {
    const neB = B.includes('ne') || B.includes("n'"), neA = A.includes('ne') || A.includes("n'"), end = ['pas', 'jamais', 'plus', 'rien'].find(w => B.includes(w));
    if (neB && !neA && A.includes(end)) return out('NEG', `Beim Schreiben gehören beide Teile dazu: ${q((B.includes("n'") ? "n'" : 'ne') + ' … ' + end)}.`);
    if (neB && neA && !A.includes(end)) return out('NEG', `Die Verneinung hat zwei Teile. Es fehlt ${q(end)}.`);
  }
  const sa = A.slice().sort().map(bare).join(' '), sb = B.slice().sort().map(bare).join(' '); if (sa === sb) return out('ORD', 'Die Wörter stimmen, die Reihenfolge noch nicht.');
  for (const [i, j] of bad) {
    if (i == null || j == null) continue; const a = A[i], b = B[j], nx = B[j + 1] || '';
    const prev = B.slice(0, j);
    if (/^(de|d')$/.test(b) && /^(des|du|un|une|le|la|les|l')$/.test(a)) { if (prev.some(w => /^(pas|plus|jamais)$/.test(w))) return out('DEN', `Nach der Verneinung steht nur ${q('de')}, vor Vokal ${q("d'")}.`); if (prev.some(w => QTY.has(w))) return out('DEN', `Nach einer Menge steht nur ${q('de')}, ohne Artikel.`); }
    if (/^(le|la|les|l')$/.test(b) && /^(du|de|des|un|une|d')$/.test(a) && prev.some(w => { const l = lem(w); return l && (l.aimer || l.adorer || l['préférer'] || l['détester']); })) return out('ART', `Wer etwas allgemein mag, nimmt den bestimmten Artikel: ${q(glue([b, nx]))}.`);
    if (GEN.f[b] === a || (b === 'la' && a === 'le')) return out('GEN', `${q(noun(B, j, e))} ist weiblich: ${q(glue([b, nx]))}.`);
    if (GEN.m[b] === a || (b === 'le' && a === 'la')) return out('GEN', `${q(noun(B, j, e))} ist männlich: ${q(glue([b, nx]))}.`);
    if (PLU.has(b) && !PLU.has(a) && /^(le|la|l'|un|une|de|du|mon|ma|ton|ta|son|sa|ce|cette|cet)$/.test(a)) return out('PLU', `Hier steht die Mehrzahl: ${q(glue([b, nx]))}.`);
    if (PLU.has(a) && !PLU.has(b) && /^(le|la|l'|un|une)$/.test(b)) return out('PLU', `Hier steht die Einzahl: ${q(glue([b, nx]))}.`);
    if (PREP.has(a) && PREP.has(b)) return out('PRE', `Hier passt ein anderes Verhältniswort: ${q(glue([b, nx]))}.`);
    const la = lem(a), lb = lem(b), k = la && lb && Object.keys(lb).find(x => la[x]);
    if (k && a !== b) {
      let s = ''; for (let x = j - 1; x >= 0 && x >= j - 4; x--) if (SUBJ[B[x]]) { s = B[x]; break; } if (!s && SUBJ[nx]) s = nx;
      if (/G/.test(lb[k]) && /I|P/.test(la[k])) return out('VER', `Nach ${q(helper(B, j))} steht das Partizip: ${q(b)}.`);
      if (/I/.test(lb[k]) && !/I/.test(la[k])) return out('VER', `Hier steht die Grundform: ${q(b)}.`);
      return out('VER', s ? `Richtiges Verb, falsche Form. Zu ${q(s)} gehört ${q(b)}.` : `Richtiges Verb, falsche Form: ${q(b)}.`);
    }
    if (la && lb && ((la['être'] && lb.avoir) || (la.avoir && lb['être']))) return out('AUX', lb.avoir ? `Hier steht *avoir*, nicht *être*: ${q(b)}.` : `Hier steht *être*, nicht *avoir*: ${q(b)}.`);
    const st = x => bare(x).replace(/(es|e|s|x)$/, ''); if (a !== b && st(a) === st(b) && st(a).length > 2) return out('AGR', `Achte auf die Endung: ${q(b)}.`);
  }
  const miss = bad.filter(r => r[0] == null), extra = bad.filter(r => r[1] == null), sub = bad.length - miss.length - extra.length;
  if (!sub && miss.length && !extra.length) { const j = miss[0][1]; return out('MISS', miss.length === 1 ? (j ? `Nach ${q(B[j - 1])} fehlt ein Wort.` : 'Am Anfang fehlt ein Wort.') : `Es fehlen ${miss.length === 2 ? 'zwei' : miss.length === 3 ? 'drei' : 'mehrere'} Wörter.`); }
  if (!sub && extra.length && !miss.length) return out('MORE', extra.length === 1 ? `${q(A[extra[0][0]])} ist hier zu viel.` : 'Da stehen Wörter zu viel.');
  if (bad.length > B.length * .7) return out('FAR', `Der Anfang lautet: ${q(glue(B.slice(0, B.length > 4 ? 2 : 1)) + ' …')}`);
  return out('DIFF', at.length ? 'Schau dir das Unterstrichene noch einmal an.' : 'Da stimmt noch etwas nicht.');
}
function noun(B, j, e) { const adj = new Set('petit petite grand grande bon bonne beau belle jeune vieux vieille nouveau nouvelle autre premier première dernier dernière même gros grosse mauvais mauvaise'.split(' ')); let k = j + 1; while (k < B.length - 1 && adj.has(B[k])) k++; return B[k] || (e && e.s) || ''; }
function helper(B, j) { for (let x = j - 1; x >= 0; x--) { const l = lem(B[x]); if (l && (l.avoir || l['être'])) return B[x]; } return 'avoir'; }

/* e: { s, alt, kind: 'w' Wort | 's' Satz | 'd' Gespräch, noun, pl } */
const EDGE = { a: /^(bonjour|salut|bonsoir|oui|non|alors|et|ah|oh|bon|bien|eh|euh)$/, z: /^(merci|madame|monsieur|beaucoup)$/ };
function judge(e, ans) {
  const T = tokens(ans); let A = T.map(t => t.w), off = 0; if (!A.length) return { ok: false, empty: true, hint: 'Da steht noch nichts.', marks: [] };
  let F = forms(e); const wild = X => F0.map(B => { const i = B.indexOf('*'); if (i < 0) return B; const k = X.length - B.length + 1; return k >= 1 && k <= 4 ? B.slice(0, i).concat(X.slice(i, i + k), B.slice(i + 1)) : B.filter(x => x !== '*'); }), F0 = F, any = F.some(B => B.includes('*')); if (any) F = wild(A);
  const hit = X => { for (const B of F) if (same(X, B)) return ''; for (const B of F) if (X.length === B.length && X.every((x, i) => bare(x) === bare(B[i]))) { const w = X.map((x, i) => x !== B[i] ? B[i] : '').filter(Boolean); return `Achte auf ${w.length > 1 ? 'die Akzente' : 'den Akzent'}: ${w.slice(0, 3).map(q).join(', ')}.`; }
    for (const B of F) if (X.length === B.length) { const w = X.map((x, i) => bare(x) === bare(B[i]) ? '' : typo(x, B[i]) ? B[i] : null); if (!w.includes(null) && w.filter(Boolean).length === 1) return `Kleiner Tippfehler: ${q(w.find(Boolean))}.`; } return null; };
  let r = hit(A);
  if (r == null && e.kind === 'd') {                       // im Gespräch darf eine Anrede oder ein Dank dazukommen
    let X = A.slice(), n = 0; const plz = /(^| )s' il (vous|te) plaît$|(^| )s' il (vous|te) plait$/;
    while (r == null && n++ < 4 && X.length > 1) { const j = X.join(' '); if (plz.test(j)) X = X.slice(0, -4); else if (EDGE.z.test(X[X.length - 1])) X = X.slice(0, -1); else if (EDGE.a.test(X[0])) { X = X.slice(1); off++; } else break; if (any) F = wild(X); r = hit(X); }
  }
  if (r != null) return { ok: true, note: r, marks: [] };
  let best = null; for (const B of F) { const c = align(A, B).cost / Math.max(A.length, B.length); if (!best || c < best.c - 1e-9) best = { c, B }; }
  const d = diagnose(A, best.B, e); return { ok: false, soft: !!d.soft, code: d.code, hint: d.hint, marks: (d.at || []).map(i => [T[i].a, T[i].b]), near: best.B };
}
/* Gesprochenes: Das Diktat schreibt Gleichklingendes oft anders. Es genügt, wenn vier von fünf Wörtern ankommen. */
const SOUND = [[/^(c'|s'|ces|ses|cest|sest|sais|sait)$/, 's'], [/^(est|et|ai|es|aie|ait)$/, 'e'], [/^(ou|où)$/, 'u'], [/^(a|à|as)$/, 'a'], [/^(son|sont)$/, 'son'], [/^(on|ont)$/, 'on'], [/^(la|là|l')$/, 'l']];
const ear = w => { const b = bare(w); for (const [re, x] of SOUND) if (re.test(w) || re.test(b)) return x; return b.replace(/(ent|es|e|s|t|x|d)$/, '').replace(/(er|ez|ee)$/, 'e') || b; };
function heard(s, ans) { const A = words(ans).map(ear), T = tokens(s), B = T.map(t => ear(t.w)); const { rows } = align(A, B); const ok = rows.filter(([i, j]) => i != null && j != null && (A[i] === B[j] || dist(A[i], B[j]) <= (B[j].length > 4 ? 1 : 0))); const good = new Set(ok.map(r => r[1])); return { share: good.size / B.length, ok: good.size / B.length >= .75, miss: T.filter((_, j) => !good.has(j)).map(t => [t.a, t.b]) }; }

const api = { judge, lex, lem, tokens, words, expand, forms, heard, bare, low, number, vowel, dist, isWord };
if (node) module.exports = api; else root.LLFrCheck = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
