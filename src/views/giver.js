import { S, initials, guestPerson } from '../state.js';
import { esc, ic, money, kwOf, gen } from '../lib/util.js';
import { thinProfile } from '../lib/tale.js';
import { ageText } from '../lib/age.js';
import { art } from '../lib/art.js';
import { CATS, crea, cprod } from '../data/content.js';
import { excluded, recommend } from '../logic.js';
import { densSeg, sortSeg, sortWishes, useList, PrioKey } from './wishes.js';
import { WishCard, WishRow } from './card.js';
import { Tip } from './tips.js';
import { AMAZON_DISCLOSURE, searchUrl } from '../lib/shops.js';
import { IdeaCard } from './inspiration.js';
import { wishGlyph } from '../lib/wishicon.js';
import { PastGifts } from './given.js';
import { ideasOf, aiStatus, gkey } from '../lib/ideas.js';
import { AiLoading } from './ailoading.js';
import { occLine } from './occasion.js';
import { IG_URL } from '../lib/iglink.js';

/* Gast-Ansicht: ein Freund öffnet den Link und sieht nur dieses eine Profil. */
export function Gast(){
  if(S.guest&&S.guest.handle===S.ui.person&&S.guest.status==='loading')return `<div class="wrap"><p class="muted" style="padding:60px 0;text-align:center" role="status">Profil wird geladen …</p></div>`;
  if(S.guest&&S.guest.handle===S.ui.person&&S.guest.status==='error')return `<div class="wrap"><div class="panel" style="max-width:520px;margin:40px auto;display:grid;gap:12px"><h2>Das hat nicht geklappt</h2><p class="muted">Das Profil lässt sich gerade nicht laden. Wirf bitte einen Blick auf deine Internetverbindung und versuche es gleich noch einmal.</p><button class="btn pri" data-act="guestretry" style="justify-self:start">Erneut versuchen</button></div></div>`;
  const p=guestPerson();
  if(!p)return `<div class="wrap"><div class="panel" style="max-width:520px;margin:40px auto;display:grid;gap:12px"><h2>Profil nicht gefunden</h2><p class="muted">Zu diesem Link finden wir leider kein Profil. Vielleicht hat sich beim Kopieren ein Zeichen verloren. Am einfachsten fragst du die Person noch einmal nach ihrem Link.</p><a class="btn pri" href="../" style="justify-self:start">Zu Wishtale</a></div></div>`;
  return GuestPage(p,{});
}

/* Dieselbe Seite sieht der Besitzer als "So sehen Schenkende es" (preview: ohne Reservierungen und Aktionen). */
export function GuestPage(p,{preview=false}={}){
  const wl=WishList(p,{preview});
  const none=!wl.count;
  return `<div class="${preview?'':'wrap'}">
   <div class="pgrid solo">
    <div class="pheadslot">${ProfileHead(p,{preview})}</div>
    <div class="pmain">
     ${preview?'':PastGifts(p)}
     ${none||preview||p.occasion?'':`<p class="jumpideas"><button class="jumpbtn" data-act="jump" data-to="mehr">${ic('spark','sm')}Ideen von Wishtale für ${esc(p.name)} ansehen</button></p>`}
     ${none?'':wl.html}
     ${p.occasion?(none?'<p class="muted">Auf dieser Liste stehen noch keine Wünsche.</p>':''):More(p,{preview,none,open:wl.open})}
     ${preview||S.auth?.user?'':GuestOwn(p)}
     <p class="disc">Die Links zu Shops sind Partnerlinks (Anzeige). ${AMAZON_DISCLOSURE} Preise können abweichen, maßgeblich ist immer der Preis im Shop.</p>
    </div>
   </div>
  </div>`;
}

/* Am Ende der Gastansicht: ruhige Einladung zum eigenen Wishtale (Wettbewerbsvergleich, Vorschlag 1). Nur für Gäste ohne Konto.
   Der Knopf hängt UTM-Kürzel an die Adresse (guestcta in actions.js), so zeigt die Auswertung, wie viele Konten aus geteilten Listen entstehen. */
export function GuestOwn(p){
  return `<section class="gown" aria-labelledby="gown-h">
   <p class="eyebrow">Und du?</p>
   <h2 id="gown-h">Was wünschst du dir eigentlich</h2>
   <p>Mit Wishtale schreibst du deine Wünsche in wenigen Minuten auf oder fotografierst einfach deinen Wunschzettel ab. Dann wissen auch die Menschen, die dir etwas schenken möchten, was dich wirklich freut, so wie du es gerade bei ${esc(p.name)} siehst.</p>
   <div class="row" style="gap:12px;align-items:center"><button class="btn pri" data-act="guestcta" data-c="ende">Meine Wunschliste anlegen</button><span class="muted gown-s">Kostenlos, und es reicht der Browser.</span></div>
   <p class="gown-ig">Geschenkideen und kleine Geschichten rund ums Schenken findest du auch bei <a href="${IG_URL}" target="_blank" rel="noopener" data-ig="gast">@wishtale.de auf Instagram</a>.</p>
  </section>`;
}

/* Zweiter Teil: erst wenn auf der Liste nichts passt (oder es keine Wünsche gibt). Hier gilt der Preisrahmen. „Bitte nicht“ und „Hat schon“ stehen in der Seitenleiste. */
function More(p,{preview=false,none=false,open=0}={}){
  const ai=['ready','loading'].includes(aiStatus(gkey(p.handle||p.id)));
  return `<section class="more ideas-zone${none?' first':''}" id="mehr" aria-labelledby="mehr-h">
   <p class="eyebrow zone-eb">${ic('spark','sm')}Vorschläge von Wishtale</p>
   <h2 id="mehr-h">${none?`${esc(p.name)} lässt sich noch inspirieren`:'Ideen von Wishtale'}</h2>
   ${thinProfile(p)?`<p class="thinnote">${ic('spark','sm')}<span>${p.managed?`Das Profil von ${esc(p.name)} ist noch ganz frisch`:`${esc(gen(p.name))} Profil ist noch ganz frisch`}, darum sind unsere Ideen im Moment eher allgemein. Je mehr ${esc(p.name)} über sich erzählt, desto genauer treffen sie.${preview?' <a href="#profil" class="linkbtn">Profil ergänzen</a>':''}</span></p>`:''}
   ${PriceFilter()}
   ${AiIdeas(p)}
   ${ai?'':Curated(p,open)}
   ${preview?'':`<details class="sect ideacheck" id="ideen"><summary><span class="ic-t"><b>Eigene Idee prüfen</b><small>Wishtale schaut, ob sie passt und noch nicht vorhanden ist</small></span><span class="peek-go">Öffnen</span></summary><p class="muted" style="font-size:14.5px;margin:4px 0 12px">Du hast selbst eine Idee? Wir schauen für dich nach, ob sie zu ${esc(p.name)} passt und ob ${esc(p.name)} das schon hat.</p>${Ideen(p)}</details>`}
  </section>`;
}

/* Kopfbereich: Über mich, Interessen, Marken und No-Gos auf einen Blick, daneben der Anlass. */
export function ProfileHead(p,{preview=false}={}){
  if(p.occasion)return `<section class="phead compact" aria-label="${esc(p.name)}"><div class="top phbtn occ-head"><span class="av t${p.tone}">${ic('gift')}</span><span class="phtxt"><span class="eyebrow">${occLine(p)}</span><h1>${esc(p.name)}</h1></span></div></section>`; // Anlass-Liste: kein Profil dahinter
  const hide=k=>preview&&p.vis&&p.vis[k]==='privat';
  const likes=(hide('interests')?[]:p.interests).slice(0,3);
  const list=likes.length>1?likes.slice(0,-1).join(', ')+' und '+likes[likes.length-1]:likes[0]||'';
  return `<section class="phead compact" aria-label="Profil von ${esc(p.name)}">
    <button class="top phbtn" data-act="about" data-ctx="${preview?'own':'guest'}" aria-haspopup="dialog"><span class="av t${p.tone}">${initials(p.name)}</span><span class="phtxt"><span class="eyebrow">${p.occasion?occLine(p):p.managed?`Kind-Konto${p.age!=null?', '+ageText(p.age):''}`:'Wishtale'}</span><h1>${esc(p.name)}</h1>${list?`<span class="taste">${esc(p.name)} liebt ${esc(list)}.</span>`:''}</span><span class="phmore">Mehr über ${esc(p.name)} <i aria-hidden="true">›</i></span></button>
  </section>`;
}

/* Preisrahmen für die Ideen: viele Geschenke liegen um 20 Euro, nicht um 100. */
export function PriceFilter(){
  const pb=S.ui.pb||0;
  return `<div class="occ pocc pbar"><span class="pb-l" id="pb-l">Preis</span><div class="seg" role="group" aria-labelledby="pb-l">${[[0,'Egal'],[20,'bis 20 €'],[50,'bis 50 €'],[100,'bis 100 €']].map(([k,l])=>`<button class="${pb===k?'on':''}" data-act="pb" data-v="${k}">${l}</button>`).join('')}</div></div>`;
}

/* Die Wunschliste: steht direkt unter dem Profilkopf. */
export function WishList(p,{preview=false}={}){
  const only=S.ui.onlyOpen&&!preview;
  const rel=()=>1;
  const all=sortWishes(p.wishes.filter(w=>w.status==='offen'&&w.vis!=='privat'));
  const vw=all.map(w0=>preview?{...w0,res:null,bought:false}:w0);
  const shown=only?vw.filter(w=>w.res!=='other'):vw;
  const cardOf=w=>{
    const r=rel(w),isMine=w.res==='me',taken=w.res==='other';
    let status=null;
    if(w.bought)status={text:'Von dir gekauft',tone:'me'};
    else if(isMine)status={text:'Von dir reserviert',tone:'me'};
    else if(taken)status={text:'Reserviert',tone:'res'};
    const meta=(w.via?`<span class="chip gold">Tipp</span>`:'')+(w.kind==='kategorie'?`<span class="chip">bis ${w.budget?money(w.budget):'offen'}</span>`:'');
    return (useList(all.length)?WishRow:WishCard)(w,p,{ctx:preview?'preview':'guest',meta,status,taken:taken||(w.bought&&!isMine),dim:r===0&&!taken,reserve:!w.res&&!w.bought?(preview?'preview':true):false});
  };
  const free=vw.filter(w=>w.res!=='other').length;
  const html=`<section id="wunschliste" aria-label="Wunschliste von ${esc(p.name)}">
   <div class="row" style="justify-content:space-between;margin-bottom:8px"><div><p class="eyebrow">Wunschliste · ${only?`${shown.length} offen`:`${all.length} ${all.length===1?'Wunsch':'Wünsche'}`}</p><h2 style="font-size:clamp(30px,4vw,44px)">${p.occasion?'Die Wünsche':`Was ${esc(p.name)} sich wünscht`}</h2></div>
    <div class="row" style="gap:8px">${preview?'':`<div class="seg" role="group" aria-label="Filter"><button class="${!only?'on':''}" data-act="onlyopen" data-v="0">Alle</button><button class="${only?'on':''}" data-act="onlyopen" data-v="1">Nur offene${free!==all.length?` (${free})`:''}</button></div>`}${sortSeg()}<span class="desk-only">${densSeg(all.length)}</span></div></div>
   <p class="muted" style="font-size:14px;margin-bottom:14px">${ic('lock','sm')} ${p.managed?`${p.parent?`${esc(p.parent)} sieht`:'Die Eltern sehen'}, was reserviert ist, ${esc(p.name)} nicht.`:`Tippe bei einem Wunsch auf „Reservieren“, dann schenkt niemand doppelt. Deine Reservierung bleibt anonym, ${p.occasion?'niemand erfährt, von wem das Geschenk kommt':`und ${esc(p.name)} erfährt nie davon`}.`}</p>
   ${preview?'':Tip('guest')}
   ${PrioKey()}<div class="${useList(all.length)?'wlist':'wgrid'}">${shown.map(cardOf).join('')||`<p class="muted">Alle Wünsche sind schon vergeben. Schau dir unten die Ideen an.</p>`}</div></section>`;
  return {html,open:free,count:all.length};
}

/* "Das würde auch gut passen": von uns kuratiert. Steht bewusst unter der Wunschliste. */
/* Ideen von der KI (api/ideas.js): Produktarten mit Suchbegriff, klar als Vorschlag von Wishtale gekennzeichnet. */
export function AiIdeas(p){
  const st=aiStatus(gkey(p.handle||p.id));
  if(st==='loading')return `<section class="sect curated" id="ideen-ki">${AiLoading(`Wishtale erstellt individuelle Empfehlungen für ${esc(p.name)} …`)}</section>`;
  const list=ideasOf(gkey(p.handle||p.id));if(!list.length)return '';
  return `<section class="sect curated ideas-quiet" id="ideen-ki"><p class="muted" style="font-size:14px;margin:0 0 12px">Passend zu ${esc(p.name)}, als Anregung und nicht als Wunsch.<span class="swipe-only"> Wische für weitere Ideen.</span></p>
   <div class="recs grid">${list.map(i=>IdeaCard(i,{ref:'gast',k:gkey(p.handle||p.id)})).join('')}</div></section>`;
}
export function Curated(p,openWishes){
  const few=openWishes<4;
  return `<section class="sect curated" id="passt"><p class="muted" style="font-size:14px;margin:0 0 12px">${few?`${esc(p.name)} hat noch nicht viele Wünsche eingetragen, hier ein paar Ideen mehr.`:'Vorschläge von Wishtale, passend zu den Interessen und Marken.'}</p>
   ${Recs(p)}</section>`;
}
export function Ideen(p){
  const u=S.ui,r=u.ideaRes;
  let out='';
  if(r){
    const bad=r.res.length>0;
    const cards=r.res.map(x=>{
      if(x.type==='wish')return `<div class="res-card bad"><strong>Steht schon auf der Liste</strong><p>${esc(x.w.t)}${x.w.res==='other'?' ist bereits von jemandem reserviert.':' ist noch frei.'}</p>${x.w.res?'':`<div class="row">${x.w.kind==='kategorie'?`<button class="btn gold sm" data-act="suggest" data-id="${x.w.id}">Produkt vorschlagen</button>`:''}<button class="btn pri sm" data-act="reserve" data-id="${x.w.id}" data-stay="1">Jetzt reservieren</button></div>`}</div>`;
      if(x.type==='have')return `<div class="res-card bad"><strong>Das hat ${esc(p.name)} schon</strong><p>${esc(p.name)} hat sich bereits selbst gekauft: ${esc(x.w.t)}.</p></div>`;
      if(x.type==='given')return `<div class="res-card bad"><strong>Das gibt es schon</strong><p>${esc(p.name)} hat so etwas schon bekommen.</p></div>`;
      return `<div class="res-card bad"><strong>Lieber nicht</strong><p>${esc(p.name)} möchte keine ${esc(x.n)} geschenkt bekommen.</p></div>`;
    }).join('');
    let verdict='';
    if(!bad){
      const f=r.hitTags.length||r.fits.length;
      verdict=`<div class="res-card ${f?'good':'info'}"><strong>${f?'Gute Idee':'Kein Konflikt gefunden'}</strong><p>${f?`Passt zu ${esc(gen(p.name))} Interessen${r.fits.length?`: ${r.fits.map(esc).join(', ')}`:''}. Außerdem steht es weder auf der Wunschliste, noch ist es schon vorhanden.`:`Nichts spricht dagegen, aber wir sehen keinen direkten Bezug zu ${esc(gen(p.name))} Interessen. Schau dir die Ideen unten an.`}</p></div>`;
    }
    const rc=recommend(p).good.filter(g=>!r.ctags.length||g.it.tags.some(t=>r.ctags.includes(t))||g.it.comp).slice(0,3);
    const sug=(rc.length?rc:recommend(p).good.slice(0,3));
    out=`${cards}${verdict}<section class="sect"><h3>${bad?'Stattdessen passt vielleicht':'Dazu passen auch'}</h3><div class="recs grid">${sug.map(RecCard).join('')}</div></section>`;
  }
  return `<form data-form="idea" class="ibar"><label for="idea" style="position:absolute;left:-9999px">Deine Geschenkidee</label><input id="idea" name="idea" class="inp" placeholder="Deine Idee, z. B. Kaffeemühle, Pfanne, Duftkerze" value="${esc(u.idea)}" autocomplete="off"><button class="btn pri" type="submit">${ic('search','sm')}Prüfen</button></form>
   <div class="chips" style="margin-bottom:6px"><span class="muted" style="font-size:13px;align-self:center">Probier:</span>${['Kaffeemühle','Pfanne','Duftkerze','Vase'].map(x=>`<button class="chip" data-act="try" data-v="${x}">${x}</button>`).join('')}</div>
   ${out}`;
}
export function RecCard(g){
  const {it,why}=g,saved=S.ui.saved[it.id];
  return `<article class="rec"><span class="art mono t${(CATS.find(c=>c.id===it.c)?.t??0)%6}" aria-hidden="true">${wishGlyph(it.t,it.c)}</span><div>
   <h3>${esc(it.t)}</h3>
   <p class="why">${why.slice(0,3).join(' ')}</p>
   <div class="row" style="gap:6px"><span class="chip" title="Schätzung, kein Live-Preis">Preisrahmen ca. ${money(it.p)}</span><span class="chip ${it.k==='erlebnis'?'gold':''}">${it.k==='erlebnis'?'Erlebnis':'Geschenk'}</span>${it.k==='ding'?`<a class="btn amz sm" href="${searchUrl.amazon(it.q||it.t)}" target="_blank" rel="noopener noreferrer sponsored nofollow">Bei Amazon suchen</a>`:''}<button class="chip ${saved?'on':''}" data-act="save" data-id="${it.id}" aria-pressed="${!!saved}">${saved?'Gemerkt':'Merken'}</button></div></div></article>`;
}
export function StyleBlock(p){
  const out=(p.style||[]).map(x=>{
    const c=crea(x.id);
    const items=c.items.map(cprod).filter(it=>it.p<=S.ui.budget&&!excluded(p,{kw:kwOf(it.t)})).slice(0,3);
    if(!items.length)return '';
    return `<section class="panel" style="margin-bottom:20px;display:grid;gap:10px"><div><p class="eyebrow" style="color:var(--gold)">Im Notfall</p><h3 style="font-size:26px;margin-top:4px">${esc(c.scope)} von ${esc(c.handle)}</h3>
     <p class="muted" style="font-size:14.5px;margin-top:4px">${esc(p.name)} verweist auf diesen Stil. Wenn dir nichts Konkretes einfällt, passt etwas aus der Liste.</p></div>
     <div class="recs grid">${items.map(it=>`<article class="rec">${art(it.a,it.tone)}<div><h3>${esc(it.t)}</h3><p class="quote" style="margin:4px 0 8px">„${esc(it.note)}“</p><div class="row" style="gap:6px"><span class="chip" title="Schätzung, kein Live-Preis">Preisrahmen ca. ${money(it.p)}</span><button class="chip on" data-act="cbuy" data-id="${it.id}" data-cid="${c.id}">Ansehen · Anzeige</button></div></div></article>`).join('')}</div>
     <p class="disc" style="margin:0">Anzeige: Kaufst du über diese Links, erhält ${esc(c.handle)} eine Provision. Für dich ändert sich der Preis nicht.</p></section>`;
  }).join('');
  return out;
}
export function Recs(p){
  const u=S.ui,{good,skip}=recommend(p);
  const list=good.filter(g=>(u.kind==='alle'||g.it.k===u.kind)&&g.it.p<=u.budget).slice(0,8);
  return `${StyleBlock(p)}<div class="row" style="justify-content:space-between;margin-bottom:14px">
    <div class="seg" role="group" aria-label="Art">${[['alle','Alle'],['ding','Geschenke'],['erlebnis','Erlebnisse']].map(([k,l])=>`<button class="${u.kind===k?'on':''}" data-act="kind" data-v="${k}">${l}</button>`).join('')}</div>
    <label class="range" for="bud">Preisrahmen bis <b style="color:var(--ink)" id="budv">${money(u.budget)}</b><input id="bud" type="range" min="20" max="100" step="5" value="${u.budget}"></label></div>
  <div class="recs grid">${list.map(RecCard).join('')||'<p class="muted">Nichts im Budget. Erhöhe es etwas.</p>'}</div>
  ${skip.length?`<div class="skipped"><p class="eyebrow">Bewusst ausgelassen</p>${skip.slice(0,5).map(s=>`<span>${ic('x','sm')} ${esc(s.it.t)}: ${esc(s.why)}</span>`).join('')}</div>`:''}`;
}

export function RecSection(p,openWishes){
  const few=openWishes<4;
  return `<section class="sect recsec"><details ${few?'open':''}><summary><span class="eyebrow">${few?'Noch wenig auf der Liste':'Zusätzlich'}</span><h3>Produkte, die wir auf Basis der Vorlieben empfehlen</h3></summary>
   <p class="muted" style="font-size:14.5px;margin:6px 0 16px">${few?`${esc(p.name)} hat wenig offene Wünsche. Diese Produkte passen zu Interessen, Marken und Anlass:`:`Nur falls nichts von der Wunschliste passt: Ideen aus ${esc(gen(p.name))} Profil.`}</p>
   ${Recs(p)}</details></section>`;
}
