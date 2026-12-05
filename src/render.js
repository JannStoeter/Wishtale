import { Guide, syncGuide } from './lib/guide.js';
import { recatOnce } from './lib/smartcats.js';
import { amzBackfillOnce } from './lib/amzfill.js';
import { imgBackfill } from './lib/imgfill.js';
import { priceBackfill } from './lib/pricefill.js';
import { nameFixOnce } from './lib/namefix.js';
import { loadIdeas, gkey, skey } from './lib/ideas.js';
import { isSpecific } from './lib/products.js';
import { guestPerson } from './state.js';
import { signalCount } from './lib/signals.js';
import { S, saveState, setDemo, ensureDraft, ghost } from './state.js';
import { $, esc } from './lib/util.js';
import { Header, GuestHeader, LoginHeader, LegalFoot } from './views/shared.js';
import { Start, Profil } from './views/profile.js';
import { Wuensche } from './views/wishes.js';
import { Historie } from './views/history.js';
import { Entdecken } from './views/inspiration.js';
import { homeIdeasVisible } from './lib/homeideas.js';
import { inspirationOn } from './lib/flags.js';
import { Menu } from './views/menu.js';
import { Geschmack } from './views/taste.js';
import { Mitverwalten } from './views/comember.js';
import { peekCoInvite, validCode as validCo, managersOf } from './lib/coparent.js';
import { loadAnswers } from './lib/cards.js';
import { Plan } from './views/plan.js';
import { loadPlan } from './lib/plan.js';
import { Gast } from './views/giver.js';
import { Login, Recovery } from './views/auth.js';
import { Einladung } from './views/invite.js';
import { peekInvite } from './lib/invite.js';
import { fetchPublic, scheduleSync } from './lib/remote.js';
import { loadPinterest, pinConsent } from './lib/social.js';
import { Modal } from './views/modals.js';
import { track } from './lib/track.js';
import { needContact } from './lib/contact.js';

export const VIEWS={plan:Plan,start:Start,profil:Profil,wuensche:Wuensche,historie:Historie,entdecken:Entdecken,geschmack:Geschmack,mitverwalten:Mitverwalten,gast:Gast,login:Login,recovery:Recovery,einladung:Einladung};
const DEFAULT_VIEW='wuensche';

let lastModalKey='';
function afterRender(){
  if(S.ui.focusTarget){const selector=S.ui.focusTarget;S.ui.focusTarget='';const t=document.querySelector(selector);if(t){const d=t.closest('details');if(d)d.open=true;t.scrollIntoView({block:'center',behavior:'instant'});t.focus({preventScroll:true})}}
  if(S.ui.modal==='tour'&&!document.activeElement?.closest('.tour'))document.querySelector('.tour .sheet-x')?.focus({preventScroll:true});
  syncGuide();
  if(S.ui.menu&&!document.activeElement?.closest?.('.drawer'))document.querySelector('.drawer .mclose')?.focus({preventScroll:true});
  if(S.ui.modal!=='pins'||!pinConsent())return;
  const box=document.querySelector('.pinwrap');if(!box)return;
  loadPinterest().then(ok=>{
    if(!document.body.contains(box))return;
    if(ok&&window.PinUtils){window.PinUtils.build(box)}
    else{const a=box.querySelector('a');box.innerHTML=`<p class="muted">Die Pins konnten nicht geladen werden. Vielleicht blockiert ein Werbeblocker Pinterest. Du kannst sie ${a?`<a href="${a.href}" target="_blank" rel="noopener noreferrer">direkt auf Pinterest öffnen</a>`:'direkt auf Pinterest öffnen'}.</p>`}
  });
}
export function render(top){
  const y=window.scrollY,v=S.ui.view;
  if(needContact()&&!S.ui.modal)S.ui.modal='kontakt'; // E-Mail vor der Wunschliste (145): hält Hintergrund-Neuzeichnen fern, solange das Fenster offen ist
  // Scrollposition im Fenster merken: gleiches Fenster bleibt, wo es war, ein neues beginnt ganz oben.
  const oldSheet=document.querySelector('.sheet');
  const sheetY=oldSheet?oldSheet.scrollTop:0;
  const modalKey=S.ui.modal?`${S.ui.modal}:${S.ui.pickId||''}:${S.ui.worldId||''}`:'';
  // Vorladen: Gast-Ideen und eigene Inspiration im Hintergrund holen, damit sie beim Öffnen schon da sind (der Server antwortet bei unverändertem Profil aus dem Zwischenspeicher).
  if(S.auth.user&&v==='wuensche'&&!S.ui.preview)recatOnce(()=>{if(!S.ui.modal)render()}); // einmal je Profil neu einordnen (100)
  if(S.auth.user&&v==='wuensche'&&!S.ui.preview)amzBackfillOnce(()=>{if(!S.ui.modal)render()}); // genaue Wünsche ohne Link einmal direkt mit Amazon verlinken (111)
  if(S.auth.user&&v==='wuensche'&&!S.ui.preview)imgBackfill(()=>{if(!S.ui.modal)render()}); // ältere Wünsche ohne Bild nach und nach mit echtem Produktbild (höchstens 8 je Tag)
  if(S.auth.user&&v==='wuensche'&&!S.ui.preview)nameFixOnce(()=>{if(!S.ui.modal)render()}); // ältere „Wunsch von …“ und Amazon-Suchwörter einmal durch den echten Namen ersetzen
  if(S.auth.user&&v==='wuensche'&&!S.ui.preview)priceBackfill(()=>{if(!S.ui.modal)render()}); // ältere Wünsche ohne Preis nach und nach mit echtem Preis einer Produktseite (höchstens 8 je Tag)
  if(S.auth.user&&S.me.handle&&v!=='gast'&&!S.me.occasion){if(v!=='entdecken'&&inspirationOn()&&(v!=='wuensche'||(!S.ui.preview&&homeIdeasVisible())))loadIdeas(skey(S.me.handle),{h:S.me.handle,mode:'self',n:signalCount()},()=>{if((S.ui.view==='entdecken'||(S.ui.view==='wuensche'&&!S.ui.preview&&homeIdeasVisible()))&&!S.ui.modal)render()})}
  if((v==='geschmack'||v==='wuensche')&&S.auth.user&&S.me.dbId&&!S.me.managed)loadAnswers().then(fresh=>{if(fresh&&S.ui.view===v&&!S.ui.modal&&!document.activeElement?.matches?.('input,textarea,select'))render()}).catch(()=>{});
  if(v==='geschmack'&&!S.auth.user)loadAnswers().then(fresh=>{if(fresh&&S.ui.view==='geschmack')render()}).catch(()=>{});
  if(v==='profil'&&S.auth.user&&S.me.managed&&S.me.dbId){S.ui.mgm=S.ui.mgm||{};if(!S.ui.mgm[S.me.dbId]){const id=S.me.dbId;S.ui.mgm[id]={loading:true};managersOf(id).then(d=>{S.ui.mgm[id]={data:d};if(S.ui.view==='profil'&&!S.ui.modal)render()}).catch(()=>{S.ui.mgm[id]={data:null};})}}
  // Tipps zu ungenauen Wünschen vorladen, damit die Liste konkret wird („Tipp von Wishtale: …“). Höchstens 12, der Server antwortet meist aus dem Zwischenspeicher.
  {const own=v==='wuensche'&&S.auth.user&&S.me.handle,gp=v==='gast'?guestPerson():null,p=own?S.me:gp&&gp.remote&&gp.handle?gp:null;
   if(p)p.wishes.filter(w=>(w.status==='offen')&&!w.link&&!w.noSuggest&&(w.kind==='produkt'||w.kind==='kategorie')&&!isSpecific(w)&&/^[0-9a-f-]{36}$/i.test(String(w.id))).slice(0,12)
    .forEach(w=>loadIdeas('wish:'+w.id,{h:p.handle,mode:'wish',w:w.id,t:w.t.slice(0,80)},()=>{if(S.ui.view===v&&!S.ui.modal)render()}));}
  if(v==='entdecken'&&S.auth.user&&S.me.handle)loadIdeas(skey(S.me.handle),{h:S.me.handle,mode:'self',n:signalCount()},()=>{if((S.ui.view==='entdecken'||(S.ui.view==='wuensche'&&!S.ui.preview&&homeIdeasVisible()))&&!S.ui.modal)render()});
  if((v==='profil'||v==='wuensche')&&S.ui.preview&&S.auth.user&&S.me.handle)loadIdeas(gkey(S.me.handle),{h:S.me.handle},()=>{if(S.ui.view===v&&S.ui.preview&&!S.ui.modal)render()});
  if(v==='plan'&&S.auth.user)loadPlan(()=>{if(S.ui.view==='plan'&&!S.ui.modal)render()});
  const body=VIEWS[v]();
  if(v==='login'||v==='recovery'||v==='einladung'||v==='mitverwalten'){
    $('#app').innerHTML=LoginHeader()+`<main id="main" class="appmain">${body}</main>`+LegalFoot();
    window.scrollTo(0,0);
    return;
  }
  if(v==='start'&&!S.auth.user){
    // Einrichtung ohne Konto: ruhige Seite ohne App-Navigation, das Konto kommt erst danach
    $('#app').innerHTML=LoginHeader()+`<main id="main" class="appmain">${body}</main>`+LegalFoot();
    window.scrollTo(0,top?0:y);
    saveState();
    return;
  }
  if(v==='gast'){
    $('#app').innerHTML=GuestHeader()+`<main id="main" class="appmain">${body}</main>`+LegalFoot()+Modal()+(S.auth.user?Menu():'')+Guide();
    window.scrollTo(0,top?0:y);
    const gs=document.querySelector('.sheet');
    if(gs)gs.scrollTop=(modalKey&&modalKey===lastModalKey)?sheetY:0;
    lastModalKey=modalKey;
    afterRender();
    return;
  }
  $('#app').innerHTML=Header(v)
    +(S.me.managed?`<div class="mgbar">Du verwaltest das Konto von ${esc(S.me.name)}.<button data-act="acct" data-id="me">Zurück zu ${esc(S.accounts.me.name)}</button></div>`:'')
    +`<main id="main" class="appmain">${body}</main>`
    +LegalFoot()+Modal()+Menu()+Guide();
  // Zurück zur Wunschliste: Position der Liste wiederherstellen; sonst ganz nach oben, bei Sprung zu einem Abschnitt dorthin
  window.scrollTo(0,top?(v==='wuensche'&&S.ui.homeY!=null?S.ui.homeY:0):y);
  if(v==='wuensche')S.ui.homeY=null;
  if(S.ui.scrollTo){const t=S.ui.scrollTo;S.ui.scrollTo='';setTimeout(()=>document.getElementById('sec-'+t)?.scrollIntoView({block:'start'}),30)}
  const sheet=document.querySelector('.sheet');
  if(sheet)sheet.scrollTop=(modalKey&&modalKey===lastModalKey)?sheetY:0;
  lastModalKey=modalKey;
  afterRender();
  if(needContact()){track('step',{label:'contact_view',once:true,path:'/app/'});const ce=document.getElementById('ce');if(ce&&!S.ui.contact?.busy&&document.activeElement!==ce)setTimeout(()=>ce.focus({preventScroll:true}),30)}
  saveState();
  scheduleSync();
}

export function route(){
  const prevView=S.ui.view,prevY=window.scrollY;
  let h=location.hash.replace('#','');
  if(h==='login')h='anmelden';  // alter Link
  const guest=h.match(/^p\/([\w-]+)$/);
  const inv=h.match(/^einladung\/([0-9a-f]{16,100})$/i);
  const co=h.match(/^mitverwalten\/([0-9a-f]{16,100})$/i);
  const anon=!S.auth.user;
  if(S.ui.acct==='draft')S.ui.acct='me';
  if(co&&validCo(co[1])){S.ui.view='mitverwalten';startCo(co[1])}
  else if(inv){S.ui.view='einladung';startInvite(inv[1])}
  else if(guest){
    S.ui.person=guest[1];S.ui.view='gast';startGuest(guest[1]);
  }
  else if(!anon&&h==='neues-passwort'){S.ui.view='recovery'}
  else if(anon&&h==='demo'){setDemo(true);history.replaceState(null,'',location.pathname+'#wuensche');S.ui.view='wuensche'}
  else if(anon&&(h==='start'||h==='abfotografieren'||h==='ohne-konto'||(!S.auth.demo&&(h===''||h==='wuensche')&&(ensureDraft().wishes||[]).length&&S.accounts.draft.quick))){
    // Einstieg direkt in die Wunschliste (141): „Wunschliste anlegen“ öffnet sofort die eigene Liste. main.js legt still ein Gastkonto an (Suche, Ideen, Fotoimport wie mit Konto),
    // bis dahin und falls Supabase das nicht erlaubt, liegen die Wünsche im Entwurf im Browser (137) und wandern später mit (adoptDraft).
    setDemo(false);const d=ensureDraft();d.quick=true;S.ui.acct='draft';saveState();
    if(h!=='wuensche')history.replaceState(null,'',location.pathname+location.search+'#wuensche');
    S.ui.view='wuensche';
    window.dispatchEvent(new CustomEvent('wishtale:ghost',{detail:h||'wuensche'}));
  }
  else if(ghost()&&(h==='registrieren'||h==='anmelden'||h==='passwort-vergessen')){
    // Gastkonto sichern oder in ein bestehendes Konto wechseln (141)
    S.ui.authTab=h==='registrieren'?'up':h==='passwort-vergessen'?'forgot':'in';S.ui.view='login';
  }
  else if(!anon&&h==='abfotografieren'){S.ui.view='wuensche';history.replaceState(null,'',location.pathname+'#wuensche');S.ui.after='zettel'}
  else if(anon&&(h==='registrieren'||h==='anmelden'||h==='passwort-vergessen'||!S.auth.demo)){
    // Anmelden und Registrieren sind eigene Seiten und beenden die Demo
    setDemo(false);ensureDraft();
    S.ui.authTab=h==='registrieren'?'up':h==='passwort-vergessen'?'forgot':'in';S.ui.view='login';
  }
  else if(h==='schenken'){location.hash='#p/jonas';return}  // alter Link
  else S.ui.view=(h in VIEWS&&h!=='gast'&&h!=='login'&&h!=='recovery'&&!(anon&&h==='start'))?h:DEFAULT_VIEW;
  if(S.ui.view==='entdecken'&&!inspirationOn()){S.ui.view=DEFAULT_VIEW;history.replaceState(null,'',location.pathname+'#'+DEFAULT_VIEW)}
  if(prevView==='wuensche'&&S.ui.view!=='wuensche')S.ui.homeY=prevY;
  S.ui.menu=false;
  S.ui.modal=null;
  if(h==='start'&&anon)track('start',{once:true,path:'/app/'});
  if(h==='abfotografieren'&&anon)track('start',{once:true,label:'foto',path:'/app/'}); // Einstieg über „Wunschzettel abfotografieren“ (141)
  if(h==='ohne-konto'&&anon)track('step',{label:'ohne_konto',once:true,path:'/app/'}); // Funnel: Weg ohne Konto gewählt (138)
  if(S.ui.view==='login'&&(anon||ghost())&&S.ui.authTab!=='forgot')track('step',{label:S.ui.authTab==='up'?'register_view':'login_view',once:true,path:'/app/'}); // Funnel: Konto-Seite gesehen
  if(S.ui.view==='gast'){ // Aufruf über den geteilten Link /w/<kürzel> trägt ?via=link, die Markierung verschwindet danach aus der Adresse (105)
    const via=new URLSearchParams(location.search).get('via')==='link';
    track('guest_view',{once:true,path:'/app/',label:via?'link':undefined});
    if(via)history.replaceState(null,'',location.pathname+location.hash);
  }
  render(true);
  if(S.ui.after==='zettel'&&S.auth.user){S.ui.after=null;S.ui.zt=null;S.ui.modal='zettel';render()}
}

/* Gast-Profil aus der Datenbank laden. Gibt es das Handle dort nicht, greifen die lokalen Demo-Profile. */
function startCo(code){
  if(S.ui.co&&S.ui.co.code===code&&S.ui.co.status!=='bad')return;
  S.ui.co={code,status:'loading',data:null};
  peekCoInvite(code).then(d=>{if(S.ui.co?.code!==code)return;S.ui.co=d?{code,status:'ok',data:d}:{code,status:'bad'};if(S.ui.view==='mitverwalten')render(true)})
   .catch(()=>{if(S.ui.co?.code!==code)return;S.ui.co={code,status:'bad'};if(S.ui.view==='mitverwalten')render(true)});
}
function startInvite(code){
  if(S.ui.inv&&S.ui.inv.code===code&&S.ui.inv.status!=='bad')return;
  S.ui.inv={code,status:'loading',data:null,keep:[],name:undefined};
  peekInvite(code).then(d=>{if(S.ui.inv?.code!==code)return;S.ui.inv=d?{code,status:'ok',data:d,keep:(d.tips||[]).map(()=>true),name:undefined}:{code,status:'bad'};if(S.ui.view==='einladung')render(true)})
   .catch(()=>{if(S.ui.inv?.code!==code)return;S.ui.inv={code,status:'bad'};if(S.ui.view==='einladung')render(true)});
}
function startGuest(handle){
  if(S.guest&&S.guest.handle===handle&&S.guest.status!=='error'){return}
  S.guest={handle,status:'loading',person:null};
  fetchPublic(handle)
    .then(p=>{if(S.guest?.handle!==handle)return;S.guest={handle,status:'ready',person:p};if(S.ui.view==='gast')render(true);if(!p.occasion)loadIdeas(gkey(handle),{h:handle},()=>{if(S.ui.view==='gast'&&!S.ui.modal)render()})})
    .catch(e=>{console.error(e);if(S.guest?.handle!==handle)return;S.guest={handle,status:S.people[handle]?'ready':'error',person:null};if(S.ui.view==='gast')render(true)});
}
export function refreshGuest(){
  const h=S.guest?.handle;if(!h)return Promise.resolve();
  return fetchPublic(h).then(p=>{if(S.guest?.handle===h){S.guest.person=p;render()}});
}
