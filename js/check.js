/* LensoLingua – Antwortprüfung
   Vergleicht freie Antworten mit geprüften Lösungen und nennt die Fehlerart.
   Muster in den Inhalten:  [a|b] = eines davon,  (a) oder (a|b) = darf fehlen,  … = bis zu fünf beliebige Wörter. */
(function (root) {
'use strict';

/* ---------- Verbformen ---------- */
// Grundform, zweite Form, dritte Form (Varianten mit /); * = Verdopplung (get*, getting)
const VERBS = `be was/were been
have had had
do did done
go went gone
meet met met
see saw seen
write wrote written
read read read
speak spoke spoken
tell told told
say said said
know knew known
think thought thought
take took taken
leave left left
send sent sent
lose lost lost
find found found
fall fell fallen
break broke broken
steal stole stolen
drive drove driven
come came come
become became become
begin* began begun
run* ran run
get* got got/gotten
buy bought bought
bring brought brought
catch caught caught
teach taught taught
feel felt felt
keep kept kept
hold held held
sleep slept slept
spend spent spent
stand stood stood
understand understood understood
give gave given
make made made
pay paid paid
hear heard heard
ring rang rung
show showed shown/showed
put* put put
hit* hit hit
cut* cut cut
sit* sat sat
win* won won
eat ate eaten
drink drank drunk
fly flew flown
grow grew grown
build built built
forget* forgot forgotten
choose chose chosen
swear swore sworn
call called called
phone phoned phoned
telephone telephoned telephoned
arrive arrived arrived
arrest arrested arrested
move moved moved
finish finished finished
complete completed completed
start started started
commence commenced commenced
work worked worked
talk talked talked
remember remembered remembered
study studied studied
live lived lived
last lasted lasted
want wanted wanted
ask asked asked
wonder wondered wondered
turn turned turned
appear appeared appeared
attend attended attended
wait waited waited
visit visited visited
enjoy enjoyed enjoyed
like liked liked
miss missed missed
explain explained explained
advise advised advised
inform informed informed
answer answered answered
reply replied replied
postpone postponed postponed
adjourn adjourned adjourned
reschedule rescheduled rescheduled
contact contacted contacted
publish published published
crash crashed crashed
damage damaged damaged
destroy destroyed destroyed
crush crushed crushed
smash smashed smashed
testify testified testified
stay stayed stayed
remain remained remained
walk walked walked
cycle cycled cycled
head headed headed
return returned returned
text texted texted
email emailed emailed
message messaged messaged
manage managed managed
fail failed failed
happen happened happened
deal dealt dealt
watch watched watched
decide decided decided
drop* dropped dropped
plan* planned planned
let let let
set* set set
cost cost cost
lead led led
lend lent lent
lie lay lain
lay laid laid
hide hid hidden
ride rode ridden
rise rose risen
throw threw thrown
wear wore worn
draw drew drawn
wake woke woken
sell sold sold
sing sang sung
fight fought fought
shoot shot shot`;

const FORMS = Object.create(null);   // Wort -> [{v, f}]  f: b s p pp ing
const VERB = Object.create(null);    // Grundform -> Formen
const REGULARISED = Object.create(null); // teached -> teach
const add = (w, v, f) => { (FORMS[w] = FORMS[w] || []).push({ v, f }); };
const VOW = /[aeiou]/;
function sForm(b) { if (b === 'have') return 'has'; if (b === 'be') return 'is'; if (/(s|x|z|ch|sh|o)$/.test(b)) return b + 'es'; if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ies'; return b + 's'; }
function ingForm(b, dbl) { if (b === 'be') return 'being'; if (dbl) return b + b.slice(-1) + 'ing'; if (/[^e]e$/.test(b)) return b.slice(0, -1) + 'ing'; return b + 'ing'; }
function edForm(b, dbl) { if (dbl) return b + b.slice(-1) + 'ed'; if (/e$/.test(b)) return b + 'd'; if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ied'; return b + 'ed'; }
VERBS.split('\n').forEach(l => {
  let [b, p, pp] = l.trim().split(/\s+/); const dbl = b.endsWith('*'); if (dbl) b = b.slice(0, -1);
  p = p.split('/'); pp = pp.split('/');
  const e = VERB[b] = { b, p, pp, ing: ingForm(b, dbl), s: sForm(b), irr: !p.includes(edForm(b, dbl)) };
  add(b, b, 'b'); add(e.s, b, 's'); add(e.ing, b, 'ing'); p.forEach(x => add(x, b, 'p')); pp.forEach(x => add(x, b, 'pp'));
});
['am', 'are'].forEach(w => add(w, 'be', 's'));
Object.values(VERB).filter(v => v.irr).forEach(v => {
  if (v.b === 'be' || v.b === 'have' || v.b === 'do') return;
  const c = [edForm(v.b, false)]; if (/[^aeiou][aeiou][^aeiouwxy]$/.test(v.b)) c.push(edForm(v.b, true));
  c.push(v.p[0] + 'ed');
  c.forEach(w => { if (!FORMS[w]) REGULARISED[w] = v.b; });
});
delete REGULARISED.seed;
const isForm = (w, v, f) => (FORMS[w] || []).some(x => (!v || x.v === v) && (!f || f.includes(x.f)));

const FUNC = new Set(('a an the i you he she it we they me him her us them my your his its our their this that these those ' +
  'in on at to of for from since ago before after until till by with about over into onto and or but if whether when where who what why how which ' +
  'not no yes never ever already yet just still only first last next past can could will would shall should may might must here there then than now').split(' '));

/* ---------- Wörter zerlegen ---------- */
const NUM = {}; 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').forEach((w, i) => NUM[i] = w);
[['30', 'thirty'], ['40', 'forty'], ['50', 'fifty'], ['60', 'sixty'], ['70', 'seventy'], ['80', 'eighty'], ['90', 'ninety'], ['100', 'hundred']].forEach(([a, b]) => NUM[a] = b);
const SPELL = {
  learned: 'learnt', spelled: 'spelt', dreamed: 'dreamt', burned: 'burnt', leaned: 'leant', color: 'colour', honor: 'honour', labor: 'labour', favor: 'favour', neighbor: 'neighbour',
  realize: 'realise', realized: 'realised', organize: 'organise', organized: 'organised', apologize: 'apologise', apologized: 'apologised', recognize: 'recognise', recognized: 'recognised',
  canceled: 'cancelled', traveled: 'travelled', traveling: 'travelling', center: 'centre', theater: 'theatre', defense: 'defence', offense: 'offence', program: 'programme',
  okay: 'ok', till: 'until', mum: 'mom', judgement: 'judgment', grey: 'gray', "o'clock": "o'clock", oclock: "o'clock", telephoned: 'phoned', telephone: 'phone', wanna: 'want', alright: 'alright'
};
const NOAPO = { didnt: 'did not', dont: 'do not', doesnt: 'does not', isnt: 'is not', wasnt: 'was not', werent: 'were not', havent: 'have not', hasnt: 'has not', hadnt: 'had not', wont: 'will not', cant: 'can not',
  couldnt: 'could not', wouldnt: 'would not', shouldnt: 'should not', ive: 'i have', youve: 'you have', weve: 'we have', theyve: 'they have', im: 'i am', youre: 'you are', theyre: 'they are' };
const IZE = /^(?!(?:prize|size|resize|oversize|seize|capsize)(?:d|s)?$)([a-zà-ÿ]{3,})iz(e|ed|es|ing|er|ers|ation|ations|ational|ability)$/;     // -ize wie -ise
const TOKEN = /%|'(?:ve|re|ll|s|d|m)(?![a-z])|[ap]\.\s?m\.?(?![a-z])|\d{1,2}[:.]\d{2}|\d+|…|[a-zà-öø-ÿ]+(?:'[a-zà-öø-ÿ]+)*/gi;
function tokens(text) {
  const src = String(text).replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'").normalize('NFC');
  const out = []; let m; TOKEN.lastIndex = 0;
  let end = 0, brk = false, com = false;
  const CLIT = { ve: ['have'], re: ['are'], ll: ['will'], m: ['am'], d: ['had', 'would'], s: ['is', 'has', "'s"] };
  const add = t => { if (brk) t.brk = true; if (com) t.com = true; brk = com = false; out.push(t); };
  const push = (w, i0, i1, x) => { w = SPELL[w] || w.replace(IZE, '$1is$2'); add(Object.assign({ w, a: [w], i0, i1 }, x || {})); };
  const clit = (c, i0, i1) => { const e = CLIT[c]; add({ w: e.length === 1 ? e[0] : "'" + c, a: e, i0, i1 }); };
  while ((m = TOKEN.exec(src))) {
    const i0 = m.index, i1 = i0 + m[0].length; let w = m[0].toLowerCase();
    if (out.length && /[.!?;:]/.test(src.slice(end, i0))) brk = true; if (out.length && src.slice(end, i0).includes(',')) com = true; end = i1;
    if (w[0] === "'") { clit(w.slice(1), i0, i1); continue; }
    if (w === '…') { push(w, i0, i1); continue; }
    if (w === '%' || w === 'percent') { push('per', i0, i1); push('cent', i0, i1); continue; }
    if (/^[ap]\./.test(w)) { push(w[0] + 'm', i0, i1); continue; }
    if (/^\d/.test(w)) { const t = w.match(/^(\d{1,2})[:.]00$/); if (t) w = String(+t[1]); push(NUM[w] || w, i0, i1); continue; }
    const slip = /'nt$/.test(w) && w.replace(/'/g, '');                 // did'nt statt didn't
    if (NOAPO[w] || NOAPO[slip]) { NOAPO[slip || w].split(' ').forEach(p => push(p, i0, i1, { apo: slip || m[0], slip: !!slip })); continue; }
    if (w === 'cannot') { push('can', i0, i1); push('not', i0, i1); continue; }
    if (w === "let's") { push('let', i0, i1); push('us', i0, i1); continue; }
    if (w === "o'clock") { push(w, i0, i1); continue; }
    let c;
    if ((c = w.match(/^(.+)n't$/))) { const k = i0 + c[1].length; push({ ca: 'can', wo: 'will', sha: 'shall' }[c[1]] || c[1], i0, k); push('not', k, i1); continue; }
    if ((c = w.match(/^(.+)'(ve|re|ll|m|d|s)$/))) {
      const k = i0 + c[1].length; push(c[1], i0, k); clit(c[2], k, i1); continue;
    }
    push(w.replace(/'/g, ''), i0, i1);
  }
  return out;
}
const same = (u, t) => u.a.some(x => t.a.includes(x));

/* ---------- Tippfehler ---------- */
function dist(a, b) {
  const n = a.length, m = b.length; if (Math.abs(n - m) > 2) return 9;
  let p2 = [], p = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const c = [i];
    for (let j = 1; j <= m; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
    }
    p2 = p; p = c;
  }
  return p[m];
}
const KNOWN = new Set();                                  // Wortschatz der App: Wer ein anderes richtiges Wort schreibt, hat sich nicht vertippt
const know = text => { for (const t of tokens(text)) if (t.w.length > 3) KNOWN.add(t.w); };
function typo(u, t, free) {
  const a = u.w, b = t.w; if (a + 's' === b || b + 's' === a) return !!free && b.length > 3;      // ein -s zu viel oder zu wenig ist Grammatik
  if (KNOWN.has(a)) return false;
  if (b.length < 4 || a.length < 3 || /^\d/.test(a + b) || a[0] === "'" || b[0] === "'") return false;
  if (FORMS[a] || REGULARISED[a] || FUNC.has(a) || FUNC.has(b)) return false;
  return dist(a, b) <= (b.length >= 8 ? 2 : 1);
}

/* ---------- Lösungsmuster ausschreiben ---------- */
const CACHE = new Map();
function expand(str) {
  if (CACHE.has(str)) return CACHE.get(str);
  let i = 0;
  const seq = stop => {
    let acc = [''];
    while (i < str.length && !stop.includes(str[i])) {
      const ch = str[i];
      if (ch === '[' || ch === '(') {
        const end = ch === '[' ? ']' : ')'; i++; let alts = [];
        for (;;) { alts = alts.concat(seq('|' + end)); if (str[i] === '|') { i++; continue; } if (str[i] !== end) throw new Error('Klammer fehlt: ' + str); i++; break; }
        if (ch === '(') alts.push('');
        const n = []; for (const x of acc) for (const y of alts) n.push(x + y); acc = n;
        if (acc.length > 6000) throw new Error('Zu viele Varianten: ' + str);
      } else { let j = i; while (j < str.length && !'[]()|'.includes(str[j])) j++; if (j === i) throw new Error('Unerwartet: ' + str); const t = str.slice(i, j); acc = acc.map(x => x + t); i = j; }
    }
    return acc;
  };
  const r = [...new Set(seq('').map(s => s.replace(/\s+/g, ' ').trim()))];
  if (i !== str.length) throw new Error('Muster nicht zu Ende gelesen: ' + str);
  const v = r.map(s => ({ s, t: tokens(s) }));
  CACHE.set(str, v); return v;
}
const variants = list => list.flatMap(expand);

/* ---------- Wort für Wort vergleichen ---------- */
function align(U, T) {
  const n = U.length, m = T.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)), B = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(''));
  for (let i = 1; i <= n; i++) { D[i][0] = i; B[i][0] = 'x'; } for (let j = 1; j <= m; j++) { D[0][j] = j; B[0][j] = 'm'; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const eq = same(U[i - 1], T[j - 1]), ty = !eq && typo(U[i - 1], T[j - 1]);
    const c = [[D[i - 1][j - 1] + (eq ? 0 : ty ? .25 : 1.01), eq ? '=' : ty ? '~' : 's'], [D[i - 1][j] + 1, 'x'], [D[i][j - 1] + 1, 'm']];
    c.sort((a, b) => a[0] - b[0]); D[i][j] = c[0][0]; B[i][j] = c[0][1];
  }
  const ops = []; let i = n, j = m;
  while (i || j) { const o = B[i][j]; if (o === 'x') { ops.push({ o, u: U[i - 1], i: --i }); } else if (o === 'm') { ops.push({ o, t: T[--j] }); } else { ops.push({ o, u: U[i - 1], t: T[j - 1], i: i - 1 }); i--; j--; } }
  return { cost: D[n][m], ops: ops.reverse() };
}
function nearest(U, vars) {
  let best = null;
  for (const v of vars) { if (best && Math.abs(v.t.length - U.length) > best.cost) continue; const r = align(U, v.t); if (!best || r.cost < best.cost) { best = r; best.v = v; if (!r.cost) break; } }
  return best;
}
function hit(U, vars) {              // richtig, ggf. mit Tippfehlern
  if (!U.length || !vars.length) return null;
  const b = nearest(U, vars);
  if (b.ops.every(o => o.o === '=')) return { v: b.v, typos: [], verb: false };
  if (b.ops.every(o => o.o === '=' || o.o === '~')) {
    const ty = b.ops.filter(o => o.o === '~');
    if (ty.length <= Math.max(1, Math.floor(U.length / 4))) return { v: b.v, typos: ty.map(o => [o.u, o.t]), verb: ty.some(o => FORMS[o.t.w]) };
  }
  return null;
}

/* ---------- Muster in einer freien Antwort finden ---------- */
function findSeq(U, P, tol) {
  const step = (i, k, i0) => {
    if (k === P.length) return [i0, i - 1];
    if (P[k].w === '…') { for (let g = 0; g <= 5; g++) { const r = step(i + g, k + 1, i0 < 0 ? i : i0); if (r) return r; if (i + g >= U.length) break; } return null; }
    if (i >= U.length) return null;
    if (same(U[i], P[k]) || (tol !== false && typo(U[i], P[k], true))) return step(i + 1, k + 1, i0 < 0 ? i : i0);
    return null;
  };
  for (let s = 0; s < U.length; s++) { const r = step(s, 0, -1); if (r) return r; }
  return null;
}
const findAny = (U, list, tol) => { for (const v of variants(list)) { const r = findSeq(U, v.t, tol); if (r) return r; } return null; };

/* ---------- Fehlerarten erkennen ---------- */
const BETWEEN = new Set('not never already just also ever recently finally once really probably only always last first i you he she it we they'.split(' '));
const WH = new Set('when what why how where who which ago long time'.split(' '));
const has = (u, ...w) => u.a.some(x => w.includes(x));
function perfect(U, okVerbs, un) {   // have/has + dritte Form; un = nur Stellen, die von der Lösung abweichen
  for (let i = 0; i < U.length; i++) if (has(U[i], 'have', 'has')) {
    const ask = i === 0 || U[i].brk || WH.has(U[i - 1].w); let j = i + 1;
    while (j < U.length && j < i + 6 && !U[j].brk && !isForm(U[j].w, null, ['pp']) && (BETWEEN.has(U[j].w) || ask)) j++;
    if (j < U.length && U[j].brk) continue;
    if (j < U.length && U[j].w !== 'had' && isForm(U[j].w, null, ['pp'])) {
      const f = FORMS[U[j].w].find(x => x.f === 'pp'); let v = f.v, e = j;
      if (v === 'be' && U[j + 1] && isForm(U[j + 1].w, null, ['pp', 'ing'])) { e = j + 1; v = FORMS[U[e].w][0].v; }
      if (v === 'get' && U[j + 1] && has(U[j + 1], 'to')) continue;     // have got to
      if (okVerbs && okVerbs.includes(v)) continue;
      if (un && !un.has(i) && !un.has(e)) continue;
      return { i, j: e, v, w: U.slice(i, e + 1) };
    }
  }
  return null;
}
function pastPerfect(U) {
  for (let i = 0; i < U.length - 1; i++) if (has(U[i], 'had')) { let j = i + 1; while (j < U.length && BETWEEN.has(U[j].w)) j++; if (j < U.length && isForm(U[j].w, null, ['pp']) && !has(U[j], 'had')) return { i, j }; }
  return null;
}
const CLAUSE = new Set('that what who which when where why how because if whether and but so before after than'.split(' '));   // hier beginnt ein neuer Teilsatz
function didPast(U) {                // did + zweite Form
  for (let i = 0; i < U.length; i++) if (has(U[i], 'did')) for (let j = i + 1; j < Math.min(U.length, i + 6); j++) {
    if (U[j].brk || (j > i + 1 && CLAUSE.has(U[j].w))) break;
    const f = FORMS[U[j].w]; if (!f) { if (REGULARISED[U[j].w]) return { i, j, v: REGULARISED[U[j].w] }; continue; }
    if (f.some(x => x.f === 'b')) break; if (f.every(x => x.f === 'ing')) continue;
    const p = f.find(x => x.f === 'p' || x.f === 's' || x.f === 'pp'); if (p && U[j].w !== 'did') return { i, j, v: p.v };
    break;
  }
  return null;
}
const FREE_BASE = new Set('did do does to not can could will would shall should may might must let'.split(' '));
function present(U, verbs) {         // Grund- oder s-Form, wo Vergangenheit stehen müsste
  for (let i = 0; i < U.length; i++) for (const v of verbs) {
    const e = VERB[v]; if (!e) continue;
    if (v === 'be') { if (has(U[i], 'is', 'am', 'are') && !(U[i].a.includes('has') && U[i + 1] && isForm(U[i + 1].w, null, ['pp']))) return { i, j: i, v }; continue; }
    if (U[i].w !== e.b && U[i].w !== e.s) continue; if (e.p.includes(U[i].w)) continue;
    let free = false; for (let k = Math.max(0, i - 4); k < i; k++) if (U[k].a.some(x => FREE_BASE.has(x))) free = true;
    if (!free) return { i, j: i, v };
  }
  return null;
}
const NOUNISH = new Set('last like work call phone text email message head show plan drop cut set cost watch study answer contact damage visit talk start finish read hit put'.split(' '));
const UNIT = /^(second|minute|hour|day|week|month|year|decade)s?$/;
const rng = (U, i, j) => [[U[i].i0, U[Math.min(j, U.length - 1)].i1]];
const em = s => '*' + s + '*';

const PHRASES = [['today morning', 'TODAYM', '„Heute Morgen“ heißt nicht *today morning*. Welches Wort steht statt *today*?'], ['yesterday night', 'YNIGHT', '*yesterday night* sagt man nicht. Wie heißt es kürzer?'],
  ['this night', 'TNIGHT', '*this night* sagt man selten. Für die vergangene Nacht gibt es eine andere Wendung.'],
  ...'monday tuesday wednesday thursday friday saturday sunday'.split(' ').map(d => ['in ' + d, 'INDAY', 'Vor einem Wochentag steht nicht *in*. Welches Wort passt hier?']),
  ...['negotiation', 'negotiations'].map(w => [w, 'NEGOT', '*negotiations* sind Vertragsverhandlungen. Wie heißt die Verhandlung vor Gericht?'])];
function phrase(U) { for (const [p, code, hint] of PHRASES) { const r = findSeq(U, tokens(p), false); if (r) return { code, hint, marks: rng(U, r[0], r[1]) }; } return null; }
function diagnose(ex, U, best) {
  const t = ex.t || 'past', v = ex.v, V = VERB[v] || null, sig = ex.sig; let r;
  const un = new Set(best.ops.filter(o => o.u && o.o !== '=').map(o => o.i)), inT = (...w) => best.v.t.some(x => has(x, ...w));
  const raw = (i, j) => U.slice(i, j + 1).map(x => x.w).join(' ');
  const out = (code, h, i, j) => ({ code, hint: (ex.h && ex.h[code]) || h, marks: i == null ? [] : rng(U, i, j == null ? i : j) });

  if (ex.ty === 'dict' || ex.ty === 'rep') {
    const o = best.ops.filter(x => x.o !== '=' && x.o !== '~'), mk = o.filter(x => x.u).map(x => [x.u.i0, x.u.i1]);
    return { code: 'HEAR', marks: mk, hint: mk.length ? 'Das Unterstrichene war anders.' : 'Da fehlt noch etwas.' };
  }
  // vor zwei Tagen
  if (inT('ago') && !U.some(x => x.w === 'ago')) for (let i = 0; i < U.length; i++) if (has(U[i], 'before', 'for', 'since')) {
    for (let j = i + 1; j < Math.min(U.length, i + 4); j++) if (UNIT.test(U[j].w)) return out('AGO', '„Vor“ steht im Englischen hinter der Zeitangabe. Welches Wort ist das?' + (t === 'past' && perfect(U, null, un) ? ' Auch die Zeitform passt noch nicht.' : ''), i, j);
    if (has(U[i], 'before')) return out('AGO', '*before* heißt „vorher“ oder „bevor“. Von heute aus gerechnet steht ein anderes Wort. Welches?', i);
  }
  for (const u of U) if (REGULARISED[u.w]) { const b = REGULARISED[u.w]; return out('IRR', `Das Verb ${em(b)} ist unregelmäßig. ${em(u.w)} gibt es nicht.`, U.indexOf(u)); }

  if (t === 'past' || t === 'did') {
    if ((r = perfect(U, null, un))) return out('PERF', sig ? `Schau auf ${em(sig)}. Welche Zeitform passt zu einem abgeschlossenen Zeitpunkt?` : t === 'did' && has(U[0], 'when') ? `Mit ${em('when')} fragst du nach einem Zeitpunkt. Welche Zeitform passt dazu?` : 'Der Zeitpunkt ist vorbei, auch wenn er nicht im Satz steht. Welche Zeitform passt dann?', r.i, r.j);
    if ((r = didPast(U)) && best.v.t.some(x => x.w === 'did')) return out('DIDPAST', `${em('did')} trägt die Vergangenheit schon. Welche Form steht danach?`, r.j);
    if ((r = pastPerfect(U)) && !best.v.t.some(x => x.w === 'had')) return out('HAD', `Mit ${em('had')} erzählst du von etwas, das noch davor lag. Hier genügt eine Zeitstufe.`, r.i, r.j);
  }
  if (t === 'did' && !U.some(x => has(x, 'did'))) {
    const d = U.findIndex(x => has(x, 'do', 'does'));
    if (d >= 0) return out('DODID', `Es geht um die Vergangenheit. Welche Form von ${em('do')} passt?`, d);
    return out('NEEDDID', `Fragen und Verneinungen in der Vergangenheit brauchen im Englischen ein Hilfsverb. Welches?`);
  }
  if (t === 'past' && V) {
    const c = U.findIndex((x, i) => has(x, 'was', 'were') && U[i + 1] && U[i + 1].w === V.ing);
    if (c >= 0 && v !== 'be') return out('CONT', `${em(raw(c, c + 1))} beschreibt etwas, das gerade lief. Hier zählt das abgeschlossene Ereignis.`, c, c + 1);
    if (v === 'be') { const w = U.findIndex(x => has(x, 'was', 'were')), tw = best.v.t.find(x => has(x, 'was', 'were')); if (w >= 0 && tw && !same(U[w], tw)) return out('WASWERE', `${em(U[w].w)} passt nicht zur Person im Satz.`, w); }
    const d = U.findIndex((x, i) => has(x, 'did') && U[i + 1] && U[i + 1].w === V.b);
    if (d >= 0 && !best.v.t.some(x => x.w === 'did')) return out('DIDAFF', `${em('did')} brauchst du nur in Fragen und Verneinungen. Setz das Verb selbst in die Vergangenheit.`, d, d + 1);
    if ((r = present(U, [v])) && best.v.t.some(x => V.p.includes(x.w))) return out('PRES', sig ? `${em(sig)} liegt in der Vergangenheit. Setz das Verb in die zweite Form.` : 'Das liegt in der Vergangenheit. Setz das Verb in die zweite Form.', r.i);
    const p = U.findIndex(x => V.pp.includes(x.w) && !V.p.includes(x.w));
    if (p >= 0 && v !== 'be') return out('PPALONE', `${em(U[p].w)} ist die dritte Form und steht nur mit ${em('have')}. Gesucht ist die zweite.`, p);
  }
  if (t === 'perf' && ex.sig2 && (r = perfect(U, [v], un))) return out('PERF', `Schau auf ${em(ex.sig2)}. Welche Zeitform passt zu einem abgeschlossenen Zeitpunkt?`, r.i, r.j);
  if (t === 'perf' && ['know', 'be', 'like'].includes(v)) { const i = U.findIndex((x, k) => x.w === V.ing && k && U[k - 1].w === 'been'); if (i >= 0) return out('STAT', `${em(V.b)} steht hier nicht in der Verlaufsform.`, i - 1, i); }
  if (t === 'perf' && V) {
    const hv = U.findIndex(x => has(x, 'have', 'has'));
    if (U.some(x => has(x, 'since')) && !best.v.t.some(x => x.w === 'since') && best.v.t.some(x => x.w === 'for')) { const i = U.findIndex(x => has(x, 'since')); if (U.slice(i + 1, i + 4).some(x => UNIT.test(x.w))) return out('SINCEFOR', `${em('since')} nennt den Beginn. Hier steht eine Dauer. Welches Wort passt dazu?`, i); }
    if (U.some(x => has(x, 'for')) && best.v.t.some(x => x.w === 'since') && !U.some(x => has(x, 'since'))) return out('SINCEFOR', `${em('for')} nennt eine Dauer. Hier steht der Beginn. Welches Wort passt dazu?`, U.findIndex(x => has(x, 'for')));
    if (hv >= 0) { const i = U.findIndex((x, k) => k > hv && V.p.includes(x.w) && !V.pp.includes(x.w)); if (i >= 0) return out('PPFORM', `Nach ${em('have')} steht die dritte Form. ${em(U[i].w)} ist die zweite.`, i); const b = U.findIndex((x, k) => k > hv && x.w === V.b && !V.pp.includes(V.b)); if (b >= 0) return out('PPFORM', `Nach ${em('have')} steht die dritte Form, nicht die Grundform.`, b); }
    if (hv < 0 && !U.some(x => has(x, 'had'))) {
      const i = U.findIndex((x, k) => V.p.includes(x.w) && (un.has(k) || V.pp.includes(x.w))), d = U.findIndex(x => has(x, 'did'));
      const now = ex.ong ? (sig ? `${em(sig)} reicht bis heute. Welche Zeitform verbindet Vergangenheit und Gegenwart?` : 'Es dauert bis heute an. Welche Zeitform verbindet Vergangenheit und Gegenwart?') : (sig ? `Schau auf ${em(sig)}. Welche Zeitform verbindet Vergangenheit und Gegenwart?` : 'Ein Zeitpunkt ist nicht genannt, nur das Ergebnis zählt. Welche Zeitform passt dazu?');
      if (d >= 0) return out('PASTPERF', now, d); if (i >= 0) return out('PASTPERF', now, i);
      const p = U.findIndex((x, k) => (un.has(k) && (x.w === V.b || x.w === V.s || (v === 'be' && has(x, 'am', 'are')))) || (x.w === V.ing && k && has(U[k - 1], 'am', 'is', 'are'))), dp = U.findIndex(x => has(x, 'do', 'does'));
      if (p >= 0 || dp >= 0) return out('PRESPERF', ex.ong ? 'Im Deutschen steht hier die Gegenwart, im Englischen nicht. Welche Zeitform reicht von damals bis heute?' : 'Das ist schon passiert, und das Ergebnis zählt jetzt. Welche Zeitform passt dazu?', p >= 0 ? (U[p].w === V.ing ? p - 1 : p) : dp, p >= 0 ? p : dp);
    }
  }

  const ph = phrase(U); if (ph) return Object.assign(ph, { hint: (ex.h && ex.h[ph.code]) || ph.hint });
  for (const o of best.ops) if (o.o === 's' && FORMS[o.u.w] && FORMS[o.t.w] && !FORMS[o.u.w].some(a => FORMS[o.t.w].some(b => a.v === b.v)) && dist(o.u.w, o.t.w) <= 2 && o.t.w.length > 3)
    return out('LOOK', `${em(o.u.w)} kommt von ${em(FORMS[o.u.w][0].v)}. Gesucht ist ${em(FORMS[o.t.w][0].v)}.`, o.i);
  // Reihenfolge, fehlende, überzählige und falsche Wörter
  const key = L => L.map(x => x.a.join('/')).sort().join(' ');
  const T = best.v.t;
  if (U.length === T.length && key(U) === key(T)) return out('ORDER', 'Alle Wörter stimmen, nur die Reihenfolge noch nicht.');
  const ops = best.ops.filter(o => o.o !== '=' && o.o !== '~'), miss = ops.filter(o => o.o === 'm'), extra = ops.filter(o => o.o === 'x'), sub = ops.filter(o => o.o === 's');
  const marks = ops.filter(o => o.u).map(o => [o.u.i0, o.u.i1]);
  const o2 = (code, h) => ({ code, hint: (ex.h && ex.h[code]) || h, marks });
  if (miss.length && !extra.length && !sub.length) {
    if (miss.every(o => has(o.t, 'a', 'an', 'the'))) return o2('ARTICLE', 'Da fehlt noch ein Artikel.');
    return o2('MISS', miss.length === 1 ? 'Da fehlt noch ein Wort.' : 'Da fehlt noch etwas.');
  }
  if (extra.length && !miss.length && !sub.length) return o2('EXTRA', extra.length === 1 ? 'Das unterstrichene Wort ist zu viel.' : 'Das Unterstrichene ist zu viel.');
  if (sub.length && sub.every(o => FORMS[o.u.w] && FORMS[o.t.w] && FORMS[o.u.w].some(a => FORMS[o.t.w].some(b => a.v === b.v)))) return o2('FORM', 'Prüf die Verbform.');
  if (ops.length === 1 && sub.length) { const a = sub[0].u.w, b = sub[0].t.w, n = Math.min(a.length, b.length); let k = 0; while (k < n && a[k] === b[k]) k++; if (n > 3 && k >= n - 2 && Math.abs(a.length - b.length) < 3) return o2('END', a + 's' === b || b + 's' === a ? 'Einzahl oder Mehrzahl? Prüf das unterstrichene Wort.' : 'Fast. Prüf die Endung des unterstrichenen Worts.'); }
  if (ops.length === 1) return o2('WORD', 'Das unterstrichene Wort passt noch nicht.');
  return o2('OTHER', ops.length > Math.max(3, T.length * .6) ? 'Das trifft es noch nicht. Lies die Aufgabe noch einmal.' : 'Das Unterstrichene passt noch nicht.');
}

/* ---------- Urteil ---------- */
// Verbote gelten nur für die Lesart, die gemeint ist: she’s right = is, he’s gone = has, I’d like = would, I’d been = had
const meant = U => U.meant || (U.meant = U.map((u, i) => {
  if (u.a.length < 2 || u.w[0] !== "'") return u;
  let j = i + 1; while (U[j] && !U[j].brk && BETWEEN.has(U[j].w)) j++;
  const n = U[j] && !U[j].brk ? U[j].w : '', f = (FORMS[n] || []).map(x => x.f), pp = f.includes('pp') || (!f.length && /[^e]ed$/.test(n) && n.length > 4);
  const a = u.w === "'s" ? (pp ? u.a : ['is', "'s"]) : n === 'better' || (pp && !f.includes('b')) ? ['had'] : pp ? u.a : ['would'];
  return Object.assign({}, u, { a });
}));
const banned = (U, m) => findAny(meant(U), m, false);
/* Typische Fehler, die in jeder Aufgabe falsch sind. Nur Muster, die es im richtigen Englisch so nicht gibt */
const words = t => new Set(t.split(' ')), DAY = 'monday tuesday wednesday thursday friday saturday sunday', MONTH = 'january february march april may june july august september october november december', SPAN = words('second seconds minute minutes hour hours day days week weeks month months year years decade decades century centuries');
const START = words(DAY + ' ' + MONTH + ' yesterday then christmas easter midnight noon childhood'), AFTERNUM = words("o'clock am pm yesterday in this last on and but so now already today they he she we i which that because"), COUNT = words('a an several many some few two three four five six seven eight nine ten eleven twelve fifteen twenty thirty forty fifty sixty hundred');
const LASTS = words(DAY + ' ' + MONTH + ' night week month year summer winter spring autumn weekend century time'), JOIN = words('and but because when while if that who which so although since until whether than as'), SUBJ = words('i you he she it we they'), ADV = words('not never always already also still just really only often usually probably now'), NUMW = new Set(Object.values(NUM));
const only = (w, f) => (FORMS[w] || []).length > 0 && FORMS[w].every(x => f.includes(x.f));
const ALWAYS = [
  [['[informations|evidences|advices|knowledges|feedbacks|equipments|homeworks|furnitures]'], w => `${em(w.replace(/s$/, ''))} hat keine Mehrzahl mit *-s*.`],
  [['discuss about', 'discussed about', 'discussing about'], () => '*discuss* steht ohne *about*.'],
  [['[explain|explained|explains] [me|us]'], () => 'Etwas erklären heißt *explain something to somebody*.'],
  [['[suggest|suggested|suggests] [me|us]'], () => 'Jemandem etwas vorschlagen heißt *suggest something to somebody*.'],
  [['[say|says|said] [me|us|him]'], () => 'Nach *say* steht die Person mit *to*. Ohne *to* passt *tell*.'],
  [['[depend|depends|depended|depending] [of|from]'], () => 'Welche Präposition steht nach *depend*?'],
  [['[am|is|are|was|were] (not) agree'], () => '*agree* ist ein Verb: *I agree*, ohne *am*.'],
  [['more [better|worse|easier|cheaper|faster|slower|older|younger|bigger|smaller|longer|shorter|higher|lower|harder|stricter|safer|stronger|weaker]'], () => 'Das ist schon gesteigert. *more* ist zu viel.'],
  [['[he|she|it] do not'], () => 'Bei *he*, *she* und *it* heißt es *doesn’t*.']
];
const MODALS = words('can could will would shall should must may might to'), isPP = w => isForm(w, null, ['pp']) || (!FORMS[w] && w.length > 4 && /[^e]ed$/.test(w));
function slip(U0) {
  const U = meant(U0), n = U.length, w = i => (U[i] ? U[i].w : ''), end = i => !U[i] || U[i].brk, out = (code, hint, i, j) => ({ code, hint, r: [i, j] });
  const aux = (i, set) => { for (let k = i - 1; k >= Math.max(0, i - 4) && !(U[k + 1] && U[k + 1].brk); k--) if (U[k].a.some(x => set.has(x))) return true; return false; };
  for (const [m, h] of ALWAYS) { const r = findAny(U0, m, false); if (r && !U0.slice(r[0] + 1, r[1] + 1).some(x => x.com)) return out('SLIP', h(w(r[0])), r[0], r[1]); }
  for (let k = 1; k < n; k++) if (w(k) === 'since' && !end(k) && !end(k + 1)) {
    // since + Dauer: since two years
    let d = k + 1; while (['about', 'almost', 'nearly', 'over', 'more', 'than', 'at', 'least'].includes(w(d))) d++; const d0 = d; while (COUNT.has(w(d)) || /^\d+$/.test(w(d))) d++;
    if (d > d0 && SPAN.has(w(d)) && !end(d) && w(d + 1) !== 'ago') return out('SINCEDUR', 'Eine Dauer steht mit *for*, ein Startpunkt mit *since*.', k, d);
    // Gegenwart + since + Startpunkt: he is there since eight
    const t = k + 1, num = NUMW.has(w(t)) || /^\d+$/.test(w(t));
    if (!(START.has(w(t)) || (w(t) === 'last' && LASTS.has(w(t + 1))) || (w(t) === 'this' && /^(morning|week|month|year|summer|spring|afternoon)$/.test(w(t + 1))) || (w(t) === 'the' && /^(beginning|start|morning)$/.test(w(t + 1))) || (num && (end(t + 1) || AFTERNUM.has(w(t + 1)))))) continue;
    for (let j = k - 1; j >= 0 && j > k - 10; j--) {
      if (/est$|^(first|second|only|most|least|best|worst|what|been|had|did)$/.test(w(j)) && w(j) !== 'arrest' || has(U[j], 'have', 'has') && !has(U[j], 'is')) break;
      if (has(U[j], 'is', 'am', 'are')) { if (has(U[j], 'has') && isForm(w(j + 1), null, ['pp'])) break; return out('SINCEPRES', 'Es dauert noch an. Mit *since* steht dann das present perfect: *has been*, *have known*.', j, k); }
      if (only(w(j), ['b', 's'])) { let q = j - 1; while (q >= 0 && ADV.has(w(q))) q--; if (aux(j, FREE_BASE) || !(SUBJ.has(w(q)) || w(q) === 'who' || (only(w(j), ['s']) && !NOUNISH.has(w(j).replace(/s$/, ''))))) break; return out('SINCEPRES', 'Es dauert noch an. Mit *since* steht dann das present perfect: *has been*, *have known*.', j, k); }
      if (isForm(w(j), null, ['p', 'pp'])) break; if (U[j].brk) break;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    const u = U[i];
    if (has(u, 'have', 'has')) {
      let j = i + 1; while (j < n && !end(j) && BETWEEN.has(w(j))) j++;
      if (end(j)) continue;
      if (only(w(j), ['p']) && !has(u, 'is') && !/^(was|were|did)$/.test(w(j)) && !SUBJ.has(w(i + 1))) return out('HAVEPAST', `Nach ${em(has(u, 'has') ? 'has' : 'have')} steht die dritte Form des Verbs.`, j, j);
      // present perfect + abgeschlossener Zeitpunkt: has arrested him yesterday
      if (isPP(w(j)) && !(w(j) === 'got' && w(j + 1) === 'to') && !aux(i, MODALS)) for (let k = j + 1; k < n && !end(k); k++) {
        if (JOIN.has(w(k)) || (k > j + 1 && (isForm(w(k), null, ['p']) || isPP(w(k))))) break;
        const y = w(k) === 'yesterday' && !has(U[k + 1] || { a: [] }, "'s"), l = w(k) === 'last' && LASTS.has(w(k + 1)) && w(k + 1) !== 'time' && !/^(the|for|over|during|of|by|before|from|this)$/.test(w(k - 1)), g = w(k) === 'ago';
        if (y || l || g) return out('PERFTIME', `${em(l ? 'last ' + w(k + 1) : w(k))} nennt einen abgeschlossenen Zeitpunkt. Welche Zeitform passt dann?`, i, j);
      }
    }
    if (u.a.length === 1 && /^(can|could|would|must|should)$/.test(u.w)) { let j = i + 1; while (j < n && !end(j) && (ADV.has(w(j)) || SUBJ.has(w(j)))) j++; if (!end(j) && only(w(j), ['p', 's']) && !/^(is|was|were|has|did|does|are|am)$/.test(w(j)) && !NOUNISH.has(w(j).replace(/s$/, ''))) return out('MODAL', `Nach ${em(u.w)} steht die Grundform.`, j, j); }
    if (/^(he|she)$/.test(u.w)) { let j = i + 1; while (j < n && !end(j) && ADV.has(w(j)) && w(j) !== 'not') j++; if (!end(j) && only(w(j), ['b']) && !aux(i, new Set([...FREE_BASE, 'had', 'have'])) && !U.some(x => /^(suggest|recommend|insist|demand|request|propose|important|essential|vital|necessary|require)/.test(x.w))) return out('THIRD', 'Bei *he*, *she* und *it* bekommt das Verb ein *-s*.', j, j); }
    if (/^(i|we|they)$/.test(u.w)) { let j = i + 1; while (j < n && !end(j) && ADV.has(w(j)) && w(j) !== 'not') j++; if (!end(j) && only(w(j), ['s']) && !/^(am|are)$/.test(w(j))) return out('SFORM', `Passt ${em(w(j))} zu ${em(u.w === 'i' ? 'I' : u.w)}?`, j, j); }
  }
  return null;
}
const typoNote = ty => ty.length ? 'Schreibweise: ' + ty.map(([u, t]) => em(t.w) + ' statt ' + em(u.w)).join(', ') + '.' : '';
const apoNote = U => { const a = U.find(x => x.apo); if (!a) return ''; const r = { ive: 'I’ve', im: 'I’m' }[a.apo.toLowerCase()] || a.apo.toLowerCase().replace(/nt$/, 'n’t').replace(/(ve|re)$/, '’$1'); return a.slip ? `Der Apostroph steht zwischen n und t: ${em(r)}.` : `Mit Apostroph: ${em(r)}.`; };
const right = (U, h, note) => ({ ok: true, typo: h.typos.length > 0, verbTypo: h.verb, note: [note, typoNote(h.typos), apoNote(U)].filter(Boolean).join(' '), marks: [] });

function judgeText(ex, ans, ok, alt) {
  const U = tokens(ans); if (!U.length) return { ok: false, empty: true, marks: [] };
  let no = null; for (const x of ex.ban || []) { const r = banned(U, x.m); if (r) { no = { ok: false, code: x.c || 'BAN', hint: x.h, marks: rng(U, r[0], r[1]) }; break; } }
  let h = hit(U, variants(ok)); if (h && !(no && h.typos.length)) return right(U, h);          // ein verbotenes Wort ist kein Tippfehler
  for (const a of alt || []) if ((h = hit(U, variants(a.m))) && !(no && h.typos.length)) return right(U, h, a.note);
  if (no) return no;
  const b = nearest(U, variants(ok)); return Object.assign({ ok: false }, diagnose(ex, U, b));
}
function judgeSlots(ex, ans) {
  const U = tokens(ans); if (!U.length) return { ok: false, empty: true, marks: [] };
  const bad = (code, hint, r) => ({ ok: false, code, hint: (ex.h && ex.h[code]) || hint, marks: r ? rng(U, r[0], r[1]) : [] });
  for (const b of ex.ban || []) { const r = banned(U, b.m); if (r) return bad(b.c || 'BAN', b.h, r); }
  for (const u of U) if (REGULARISED[u.w]) return bad('IRR', `Das Verb ${em(REGULARISED[u.w])} ist unregelmäßig. ${em(u.w)} gibt es nicht.`, [U.indexOf(u), U.indexOf(u)]);
  for (const p of ['i were', '[he|she|it] were', '[we|you|they] was']) { const r = findAny(U, [p], false); if (r && !(r[0] && has(U[r[0] - 1], 'if', 'whether', 'wish'))) return bad('WASWERE', `Passt ${em(U[r[1]].w)} zu ${em(U[r[0]].w === 'i' ? 'I' : U[r[0]].w)}?`, [r[1], r[1]]); }
  let r = didPast(U); if (r) return bad('DIDPAST', `${em('did')} trägt die Vergangenheit schon. Welche Form steht danach?`, [r.j, r.j]);
  if ((ex.t || 'past') === 'past') {
    if ((r = perfect(U, ex.perfOk))) return bad('PERF', ex.sig ? `Schau auf ${em(ex.sig)}. Welche Zeitform passt zu einem abgeschlossenen Zeitpunkt?` : 'Der Zeitpunkt ist vorbei. Welche Zeitform passt dann?', [r.i, r.j]);
    if (ex.vb && (r = present(U, ex.vb))) return bad('PRES', 'Du erzählst von etwas Vergangenem. Setz das Verb in die zweite Form.', [r.i, r.j]);
  }
  if ((r = slip(U))) return bad(r.code, r.hint, r.r);
  const miss = (ex.need || []).filter(s => !findAny(U, s.m));
  if (!miss.length) {
    const notes = (ex.say || []).filter(s => findAny(U, s.m)).map(s => s.note);
    return { ok: true, note: [...notes, apoNote(U)].filter(Boolean).join(' '), marks: [] };
  }
  const verb = U.some(x => x.a.some(w => (FORMS[w] && !NOUNISH.has(w)) || /^(will|would|can|could|should|must|might|may|let)$/.test(w) || (w.length > 5 && /(ed|ing)$/.test(w)))) || U.length > 7;
  if (!verb && ex.soft && (ex.core ? findAny(U, ex.core) : miss.length < (ex.need || []).length)) return { ok: false, soft: true, code: 'SOFT', hint: ex.soft, marks: [] };
  const ph = phrase(U); if (ph) return Object.assign({ ok: false }, ph);
  return Object.assign(bad('SLOT', miss[0].h), { open: miss.length });
}
// ex.ok: Liste von Mustern (bei Lücken: eine Liste je Lücke), ex.need: gesuchte Bausteine
function judge(ex, answer) {
  if (ex.need) return judgeSlots(ex, answer);
  if (ex.ty === 'gap') {
    const A = Array.isArray(answer) ? answer : [answer], res = A.map((a, i) => {
      const e = Object.assign({}, ex, ex.each ? ex.each[i] : {});
      const r = judgeText(e, a, ex.ok[i], (ex.alt || []).filter(x => (x.i || 0) === i)); if (r.ok || r.empty || A.length > 1) return r;
      const parts = ex.p.split('___'); if (parts.length === 2 && tokens(a).length > 3) { const full = judgeText(e, a, ex.ok[0].map(o => parts[0] + '[' + o + ']' + parts[1].split('. ')[0]), []); if (full.ok) return full; }
      return r;
    });
    const f = res.find(r => !r.ok);
    return Object.assign({}, f || res[0], { ok: !f, empty: res.some(r => r.empty), blanks: res, note: f ? '' : res.map(r => r.note).filter(Boolean).join(' '), typo: res.some(r => r.typo), verbTypo: res.some(r => r.verbTypo) });
  }
  return judgeText(ex, answer, ex.ok || [ex.a], ex.alt);
}
// Nachgesprochenes: Anteil der getroffenen Wörter, ohne Tippfehlerlogik
function compareSpoken(target, heard) {
  const T = tokens(target), U = tokens(heard); if (!U.length) return { ok: false, empty: true, marks: [], share: 0 };
  const r = align(U, T), good = r.ops.filter(o => o.o === '=' || o.o === '~').length, share = good / T.length;
  const bad = r.ops.filter(o => o.o === 's' || o.o === 'x'), verb = r.ops.some(o => (o.o === 's' || o.o === 'm') && FORMS[o.t.w]);   // Verbformen müssen stimmen
  return { ok: r.cost === 0 || (share >= .85 && bad.length <= 1 && !verb), exact: r.ops.every(o => o.o === '='), share, marks: bad.map(o => [o.u.i0, o.u.i1]), missing: r.ops.filter(o => o.o === 'm').map(o => o.t.w) };
}

const api = { judge, slip, tokens, expand, compareSpoken, dist, know, KNOWN, VERB, FORMS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LLCheck = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
