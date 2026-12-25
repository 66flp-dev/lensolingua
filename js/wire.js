/* LensoLingua – Austausch zwischen App und Kartentrainer
   Zwei Arten von Paketen, beide als JSON:
     karten      App → Trainer: bekannte Karten beider Sprachen, ihr Stand, die letzten Übungstage
     ergebnisse  Trainer → App: jede Antwort mit Zeitpunkt, dazu die Runden
   Als Datei bleibt das JSON lesbar. Zum Kopieren wird es gepackt und beginnt mit „LENSO1:“. Gelesen wird beides. */
(function (root) {
'use strict';
const MARK = 'LENSO1:', VERSION = 1;
const WHY = {
  leer: 'Da ist kein Text angekommen. Kopier noch einmal und setz ihn dann ein.',
  fremd: 'Dieser Text gehört nicht zu LensoLingua. Kopier noch einmal und setz ihn dann ein.',
  kaputt: 'Der Text ist unvollständig angekommen. Kopier noch einmal oder nimm die Datei.',
  neu: 'Das Paket stammt aus einer neueren Fassung. Öffne diese App einmal mit Internet und versuch es dann noch einmal.',
  alt: 'Dieses Gerät kann den kopierten Text nicht entpacken. Nimm stattdessen die Datei.'
};
const fail = code => { const e = new Error(WHY[code]); e.code = code; return e; };
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
function toText(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); }
function toBytes(text) { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

/* json: fertiges JSON. Ohne Packverfahren auf dem Gerät bleibt es, wie es ist */
async function encode(json) {
  if (typeof CompressionStream === 'undefined' || json.length < 6000) return json;
  try { return MARK + toText(await through(new TextEncoder().encode(json), new CompressionStream('gzip'))); } catch (e) { return json; }
}
async function decode(text) {
  let s = String(text || '').replace(/^\ufeff/, '').trim(); if (!s) throw fail('leer'); const i = s.indexOf(MARK);
  if (i >= 0) {
    if (typeof DecompressionStream === 'undefined') throw fail('alt');
    s = s.slice(i + MARK.length).replace(/\s+/g, '').replace(/[^A-Za-z0-9+/=].*$/, '');
    try { s = new TextDecoder().decode(await through(toBytes(s), new DecompressionStream('gzip'))); } catch (e) { throw fail('kaputt'); }
  } else { const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0) throw fail('fremd'); s = s.slice(a, b + 1); }
  let o; try { o = JSON.parse(s); } catch (e) { throw fail(/LensoLingua/.test(s.slice(0, 200)) ? 'kaputt' : 'fremd'); }
  if (!o || o.app !== 'LensoLingua' || !/^(karten|ergebnisse)$/.test(o.art)) throw fail('fremd'); if (!(o.v <= VERSION)) throw fail('neu');
  return o;
}
/* in die Zwischenablage, sofort im Klick; ersatzweise über ein Textfeld */
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* zweiter Weg */ }
  const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0'; document.body.appendChild(t);
  let ok = false; try { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) { ok = false; } t.remove(); return ok;
}
const api = { VERSION, WHY, encode, decode, copy };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LLWire = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
