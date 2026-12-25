/* LensoLingua Kartentrainer – Inhalte
   Der Trainer selbst enthält keine einzige Karte. Alles, was er abfragt, kommt mit dem Kartenpaket aus der App:
   Hier werden daraus die Stellen gebaut, die Übungen, Antwortprüfung und Wiederholungsplan erwarten. */
(function (root) {
'use strict';
const str = x => typeof x === 'string', obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const okId = x => str(x) && /^[a-z0-9_]{2,40}$/i.test(x) && !(x in {});
/* Bilder sind reine Zeichnungen; alles andere wird nicht angenommen */
const drawing = s => str(s) && /^<svg [^>]*>/.test(s) && /<\/svg>$/.test(s) && !/<\s*(script|foreignobject|iframe|object|embed|image|use|a|style|animate|set)[\s>/]/i.test(s) && !/\son\w+\s*=|javascript:|url\s*\(\s*[^#\s]/i.test(s);
const drawings = o => Object.fromEntries(Object.entries(obj(o) ? o : {}).filter(([k, s]) => okId(k) && drawing(s)));

/* passt das Paket? '' oder der Grund */
function check(p) {
  if (!p.en && !p.fr) return 'In diesem Paket sind noch keine Karten. Mach in LensoLingua zuerst eine Lektion.';
  const bad = 'Das Paket ist beschädigt. Kopier die Karten noch einmal.';
  if (p.en && !(Array.isArray(p.en.karten) && p.en.karten.every(e => obj(e) && okId(e.id) && str(e.ty) && str(e.s)) && obj(p.en.stand) && Array.isArray(p.en.lektionen))) return bad;
  if (p.fr && !(Array.isArray(p.fr.karten) && p.fr.karten.every(c => obj(c) && okId(c.id) && str(c.s) && str(c.show) && str(c.de) && Array.isArray(c.alt)) && obj(p.fr.stand) && Array.isArray(p.fr.lektionen) && obj(p.fr.module) && obj(p.fr.lex))) return bad;
  return '';
}

function english(e) {
  const ALL = Object.create(null), LESSONS = e.lektionen.map(l => ({ id: l.id, mod: l.mod, strand: l.strand, title: l.title, terms: [], who: 'claire' })), extra = new Set(e.uebung || []); e.karten.forEach(c => { ALL[c.id] = c; });
  const lesson = id => LESSONS.find(l => l.id === id) || { id, mod: String(id).slice(0, 2), strand: String(id)[0].toLowerCase(), title: '', terms: [], who: 'claire' };
  root.LLContent = { ALL, CARDS: e.karten.filter(c => !extra.has(c.id) && !c.own), EX: [], LESSONS, TERMS: e.karten.filter(c => c.ty === 'term'), TOTAL: 90, TAGS: e.TAGS || {}, GROUPS: [], STRANDS: e.STRANDS || {}, MODULES: {}, SOURCES: e.SOURCES || {}, PEOPLE: Object.assign({ claire: { name: 'Claire' } }, e.PEOPLE), LEVELS: e.LEVELS || {}, PICS: e.PICS || {}, LABEL: e.LABEL || {}, SCENES: [], PICTURES: [], EXAMS: {}, lesson };
  String(e.wort || '').split(' ').forEach(w => w && root.LLCheck.KNOWN.add(w));
}
function french(f) {
  root.LLFrLex = { V: f.lex.V || {}, W: f.lex.W || '', IPA: {} }; const ALL = {}; f.karten.forEach(c => { ALL[c.id] = c; });
  const has = L => (Array.isArray(L) ? L : []).filter(i => ALL[i]), LESSONS = f.lektionen.map(l => ({ id: l.id, mod: l.mod, strand: l.strand, title: l.title, words: has(l.words), sents: has(l.sents), sound: [], rules: [], asks: [], talk: null, text: null, who: 'lea' })), lesson = id => LESSONS.find(l => l.id === id) || null;
  root.LLFr = { STRANDS: { a: { name: 'Alltag' }, l: { name: 'Lesen' }, r: { name: 'Recht' } }, MODULES: f.module, LESSONS, ALL, ORDER: Object.keys(f.module), TOTAL: 120, SOURCES: {}, PEOPLE: { lea: { name: 'Léa' } }, SCENES: [], NAMES: f.namen || [], adopt() {}, lesson, next: () => null,
    nb: s => String(s).replace(/ ([?!;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/'/g, '’'), cap: s => s.replace(/^./, c => c.toUpperCase()) };
}
const NONE = { lektionen: [], karten: [], stand: {}, LEVELS: { 1: { rate: .85 }, 2: { rate: 1 }, 3: { rate: 1.15 } } };
function install(p) {
  const en = p && p.en, fr = p && p.fr; english(en || NONE); if (fr) french(fr);
  const b = (en && en.bild) || {}; root.LLIll.given.person = drawings(b.person); root.LLIll.given.begriff = drawings(b.begriff); root.LLIll.given.uebung = drawings(b.uebung);
  /* Was es nur in der App gibt: Kursplan, Einstufung, Gespräche mit Claude */
  root.LLCourse = { next: () => null, plan: () => [] }; root.LLPlace = {}; root.LLAi = { state: 'none', init: async () => false };
  return { en: !!(en && en.karten.length), fr: !!(fr && fr.karten.length) };
}
root.LLInhalt = { check, install, drawing };
})(typeof globalThis !== 'undefined' ? globalThis : this);
