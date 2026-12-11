/*
 * Kompakte Wunschkarte (öffnet das Detail-Fenster). Fester Aufbau, jede Zeile überall gleich hoch:
 *   Bild (Kategorie, Priorität, Status) / Titel (2 Zeilen) / Vorschlag (1 Zeile) / Labels
 */
import { esc, ic, money } from '../lib/util.js';
import { art } from '../lib/art.js';
import { wishGlyph } from '../lib/wishicon.js';
import { productFor, isSpecific } from '../lib/products.js';
import { ideasOf, aiStatus } from '../lib/ideas.js';
import { cat, PRIO } from '../data/content.js';

/**
 * Bild zum Wunsch: eigenes Foto; sonst ein ruhiges Symbol, das zum Wunsch passt (Pullover bei Kleidung, src/lib/wishicon.js), auf der Farbe der Kategorie.
 * Kein Katalogbild mehr, das passte oft nicht (Kopfhörer beim Staubsauger). Erlebnisse und Kategorie-Wünsche behalten ihr Motiv.
 */
export function WishArt(w,pr){
  // Lädt ein Bild nicht, tritt das Symbol an seine Stelle, damit nie eine leere Fläche bleibt (114)
  if(w.img)return `<span class="imgbox art" data-fb="${esc(WishGlyphArt(w))}"><img src="${esc(w.img)}" alt="" loading="lazy" decoding="async" onerror="var p=this.parentNode;p.outerHTML=p.dataset.fb"></span>`;
  return WishGlyphArt(w);
}
function WishGlyphArt(w){
  if(w.kind==='erlebnis'||w.kind==='kategorie'||w.kind==='frei')return art(w.a||cat(w.c).a,w.tone??cat(w.c).t??0);
  // Platzhalter färben nach Kategorie, damit die Liste ohne Bilder nicht einfarbig wirkt (098); Symbol statt Buchstabe (112)
  return `<span class="art mono t${(cat(w.c).t??w.tone??0)%6}" aria-hidden="true">${wishGlyph(w.t,w.c)}<small>${esc(cat(w.c).n)}</small></span>`;
}
const hostOf=u=>{try{const h=new URL(u).hostname.replace(/^www\./,'');return /(^|\.)amazon\./.test(h)||/amzn\./.test(h)?'Amazon':h}catch{return ''}};

/** Produkt und Zeile unter dem Titel (eigener Link, Vorschlag, Erlebnis …). */
function wishLine(w,p){
  const pr=(w.kind==='frei'||w.status==='selbst')?null:productFor(p,w);
  const ai=ideasOf('wish:'+w.id)[0],byAi=!!pr&&pr.source!=='link'&&!isSpecific(w)&&!w.link&&w.kind!=='erlebnis';
  // Unterzeile: beim eigenen Link der Shop (der Produktname steht schon im Titel), ohne Link ein klarer Hinweis auf Ideen von Wishtale.
  // Konkret statt allgemein: wo es das gibt, und bei ungenauen Wünschen der erste Tipp von Wishtale (klar als Tipp gekennzeichnet).
  const host=w.link?hostOf(w.link):'';
  const linkLine=!host?'Mit Link':host==='Amazon'?'Bei Amazon':`${host}, auch bei Amazon`;
  // Kurz und eindeutig statt abgeschnittener Produktnamen (098/103): Die Ideen selbst stehen in der Wunsch-Ansicht.
  const n=ideasOf('wish:'+w.id).length;
  const vague=aiStatus('wish:'+w.id)==='loading'?'Wishtale sucht passende Produkte …':n>1?`Wishtale hat ${n} Ideen dazu`:(ai||(pr&&!['erzeugt','link'].includes(pr.source)))?'Wishtale hat eine Idee dazu':'Ohne Link, Wishtale hat Ideen dazu';
  const line=w.status==='selbst'?'Schon vorhanden':w.link?linkLine:w.kind==='erlebnis'?'Erlebnis':w.kind==='frei'?'Ideen ansehen':w.noSuggest?'Bei Amazon suchen':byAi||w.kind==='kategorie'?vague:isSpecific(w)?'Bei Amazon zu finden':pr?'Wishtale hat eine Idee dazu':'';
  return {pr,line};
}

/* Ohne eigenen Shop-Link (oder mit Amazon-Link) ist der Preis ungefähr: Amazon-Preise lesen wir nicht, er stammt aus dem Eintrag oder von einer anderen Seite (Jann, 2026-11-25). */
const approx=w=>!w.link||/amazon\.|amzn\./i.test(w.link);
export const wPrice=w=>w.price?(approx(w)?'ca. ':'')+money(w.price):w.kind==='kategorie'&&w.budget?'bis '+money(w.budget):'';
const cardPrice=wPrice;
/* Notiz direkt auf Karte und Zeile (Jann: Konfiguration wie Größe oder Farbe soll man sofort sehen), höchstens zwei Zeilen, ganz in der Wunschansicht. */
const noteOf=w=>{const n=String(w.note||'').trim();return n?`<span class="wnote" title="${esc(n)}">${esc(n)}</span>`:''};

/** Listenzeile für viele Wünsche: kleines Bild, Titel, Zeile, Preis, Status und Priorität in einer Reihe. */
export function WishRow(w,p,o={}){
  const {pr,line}=wishLine(w,p);
  const price=wPrice(w);
  const res=o.reserve?`<button class="wres" data-act="${o.reserve==='preview'?'previewres':'reserve'}" data-id="${w.id}" aria-label="${esc(w.t)} reservieren">Reservieren</button>`:'';
  const row=`<div class="wrow ${o.status?'st-'+o.status.tone:''} ${o.taken?'taken':''} ${o.dim?'dim':''} ${w.status==='selbst'?'done':''} ${res?'has-res':''}" role="button" tabindex="0" data-act="wopen" data-id="${w.id}" data-ctx="${o.ctx||'guest'}">
   <span class="wrow-img">${WishArt(w,pr)}</span>
   <div class="wrow-b"><span class="wt">${esc(w.t)}</span><span class="wp">${esc(line)}</span>${noteOf(w)}${o.meta?`<span class="wm">${o.meta}</span>`:''}</div>
   <div class="wrow-m">${price?`<span class="wprice">${price}</span>`:''}${o.status?`<span class="wstate ${o.status.tone}">${ic('lock','sm')}${esc(o.status.text)}</span>`:''}<span class="dots" title="${PRIO[w.prio]}" aria-label="Priorität: ${PRIO[w.prio]}">${[1,2,3].map(n=>`<i class="${n<=w.prio?'on':''}"></i>`).join('')}</span></div>
  </div>`;
  // Reservieren sitzt neben der Zeile, nicht in ihr: ein Knopf in einem Knopf wäre für Screenreader und Tastatur nicht bedienbar (102)
  return res?`<div class="wrow-wrap">${row}${res}</div>`:row;
}

/** o.ctx: 'guest' | 'own' | 'preview'; o.status: {text,tone}; o.taken; o.dim; o.meta: HTML der Label-Zeile */
export function WishCard(w,p,o={}){
  const {pr,line}=wishLine(w,p);
  const res=o.reserve?`<button class="wres" data-act="${o.reserve==='preview'?'previewres':'reserve'}" data-id="${w.id}" aria-label="${esc(w.t)} reservieren">Reservieren</button>`:'';
  const card=`<div class="wcard compact ${o.status?'st-'+o.status.tone:''} ${noteOf(w)?'has-note':''} ${o.taken?'taken':''} ${o.dim?'dim':''} ${w.status==='selbst'?'done':''} ${res?'has-res':''}" role="button" tabindex="0" data-act="wopen" data-id="${w.id}" data-ctx="${o.ctx||'guest'}">
   <div class="wmedia">${WishArt(w,pr)}
    <div class="top"><span class="tag">${esc(cat(w.c).n)}</span><span class="dots" title="${PRIO[w.prio]}" aria-label="Priorität: ${PRIO[w.prio]}">${[1,2,3].map(n=>`<i class="${n<=w.prio?'on':''}"></i>`).join('')}</span></div>
    ${o.status?`<span class="wstate ${o.status.tone}">${ic('lock','sm')}${esc(o.status.text)}</span>`:''}
   </div>
   <div class="wbody">
    <h3 class="wt">${esc(w.t)}</h3>
    <p class="wp">${esc(line)}</p>
    ${noteOf(w)}
    <div class="wm">${o.meta||''}${cardPrice(w)?`<span class="wprice">${cardPrice(w)}</span>`:''}<span class="wgo">Ansehen ›</span></div>
   </div>
  </div>`;
  return res?`<div class="wcard-wrap">${card}${res}</div>`:card;
}
