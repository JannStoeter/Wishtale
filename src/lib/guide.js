/* Freiwillige Klickführung auf echten Bedienelementen. Keine Eingaben oder Speicheraktionen. */
import { S } from '../state.js';
import { esc, ic } from './util.js';

const step = (target, text, action = '', value = '', last = false) => ({ target, text, action, value, last });
export const GUIDES = {
  // Erste Schritte (141, Jann: „Man landet immer erstmal in der leeren Wunsch Ansicht … und wird dann direkt geführt“).
  // Startet beim Einstieg mit leerer Liste einmal je Browser von selbst (firstGuide()) und bleibt in der Hilfe wählbar.
  wish: { icon: 'plus', title: 'Wunschliste erstellen', steps: [
    step('.fw-add, .fab [data-v="wish"]', 'Tippe hier, um einen Wunsch hinzuzufügen. Du musst noch nicht genau wissen, was du dir wünschst.', 'modal', 'wish'),
    step('#wt, .wpane:not([hidden]) input, .wtabs', () => S.auth.user // mit Konto (auch Gastkonto) hat das Fenster die Reiter Ideen, Suchen, Eingeben
      ? 'Schreib einfach auf, was dir gefällt, ein Produkt, ein Erlebnis oder nur eine Richtung wie „etwas Schönes zum Lesen“. Unter „Suchen“ findest du Produkte mit Bild und Preis, unter „Ideen“ Vorschläge von Wishtale. Zum Schluss tippst du auf „Wunsch speichern“.'
      : 'Schreib einfach auf, was dir gefällt, ein Produkt, ein Erlebnis oder nur eine Richtung wie „etwas Schönes zum Lesen“. Hast du einen Shop-Link, füg ihn darunter ein. Zum Schluss tippst du auf „Wunsch speichern“.'),
    step('.wlist > :first-child, .wgrid > :first-child', 'Dein Wunsch steht jetzt auf deiner Liste. Tippst du ihn an, kannst du jederzeit einen Link, die Wichtigkeit oder eine Notiz ergänzen.', 'next'),
    step('.fab [data-v="wish"]', 'Füg ruhig gleich noch ein, zwei Wünsche hinzu. Sind ein paar beisammen, schickst du deine Liste oben über „Teilen“ an Familie und Freunde.', '', '', true),
  ] },
  upload: { icon: 'gift', title: 'Eine Liste hochladen', steps: [
    step('.newbar, .wq-chip[data-v="zettel"], .fw-alt button', 'Öffne hier den Import für ein Foto oder den Text deiner Wunschliste.', 'modal', 'zettel'),
    step('#zt-f', 'Wähle ein Foto deiner Liste oder füge darunter den Text ein. Nach „Wünsche herauslesen“ prüfst du jeden Wunsch, bevor du ihn übernimmst.', '', '', true),
  ] },
  profile: { icon: 'user', title: 'Profil ergänzen', steps: [
    step('.acctbtn', 'Tippe auf deinen Avatar. Dahinter findest du dein Profil und die weiteren Bereiche.', 'menu'),
    step('[data-act="mgo"][data-v="profil"]', 'Öffne „Profil und Persönlichkeit“. Hier entsteht die persönliche Note deiner Wunschliste.', 'mgo', 'profil'),
    step('#about', 'Erzähl etwas über dich. Darunter kannst du Interessen, Lieblingsmarken und Dinge ergänzen, die du lieber nicht möchtest. Der Hinweis „Als Nächstes“ bringt dich direkt zum nächsten passenden Punkt.', '', '', true),
  ] },
  taste: { icon: 'spark', title: 'Geschmack schärfen', steps: [
    step('.acctbtn', 'Öffne dein Menü über den Avatar.', 'menu'),
    step('[data-act="mgo"][data-v="geschmack"]', 'Wähle „Geschmack schärfen“, um die Karten zu finden.', 'mgo', 'geschmack'),
    step('.tastecats, #card-h', 'Such dir ein Thema und starte eine Kartenrunde. „Gefällt mir“ hilft Wishtale beim Kennenlernen und legt keinen Wunsch an. „Habe ich schon“ bezieht sich auf die konkrete gezeigte Idee.', '', '', true),
  ] },
  share: { icon: 'link', title: 'Wunschliste teilen', steps: [
    step('.homebar [data-act="preview"]', 'Schau zuerst nach, wie deine Freunde deine Wunschliste sehen.', 'preview', '1'),
    step('[data-act="preview"][data-v="0"]', 'Das ist deine Vorschau für Schenkende. Gehe jetzt zurück zu deinen eigenen Wünschen.', 'preview', '0'),
    step('.homebar [data-act="share"]', 'Über „Teilen“ öffnest du das Teilen-Menü deines Geräts oder kopierst deinen Link. Du entscheidest selbst, an wen du ihn schickst.', '', '', true),
  ] },
};
export const currentGuideStep = () => { const g = S.ui.guide; return g && GUIDES[g.id]?.steps[g.index]; };
export function beginGuide(id) {
  if (!GUIDES[id] || (id === 'taste' && S.me.managed) || (id === 'share' && !S.me.wishes.length)) return false;
  S.ui.guide = { id, index: 0 };
  S.ui.modal = null; S.ui.menu = false; S.ui.preview = false;
  return true;
}
export function endGuide() { S.ui.guide = null; }
/** Vor der echten Aktion voranschreiten, damit deren Render schon den nächsten Hinweis zeigt. */
export function guideClick(el) {
  const s = currentGuideStep();
  if (!s || !s.action || el.dataset.act !== s.action || (s.value && el.dataset.v !== s.value)) return;
  if (!el.matches(s.target)) return;
  S.ui.guide.index++;
}
/** Der Schritt im Wunschfenster ist erledigt, sobald ein neuer Wunsch gespeichert wird. */
export function guideSubmit(form) {
  if (S.ui.guide?.id === 'wish' && S.ui.guide.index === 1 && form.dataset.form === 'wish' && !S.ui.editWish) S.ui.guide.index++;
}
/** Schritte ohne eigene Aktion gehen mit „Weiter“ voran. */
export function guideNext() { if (currentGuideStep()?.action === 'next') S.ui.guide.index++; }
const FIRST = 'wishtale:guide-first';
/** Beim Einstieg mit leerer Liste einmal je Browser die ersten Schritte zeigen (141). */
export function firstGuide() {
  if (S.ui.guide || S.ui.modal || S.me.wishes.length || S.me.managed || S.me.occasion) return false;
  try { if (localStorage.getItem(FIRST)) return false; localStorage.setItem(FIRST, '1'); } catch { /* ohne Speicher trotzdem zeigen */ }
  return beginGuide('wish');
}
export function Guide() {
  const g = S.ui.guide, s = currentGuideStep(); if (!s) return '';
  const text = typeof s.text === 'function' ? s.text() : s.text;
  return `<aside class="guide-coach" role="region" aria-label="Geführter Rundgang" tabindex="-1">
   <div class="guide-head"><p class="eyebrow">${esc(GUIDES[g.id].title)} · ${g.index + 1} von ${GUIDES[g.id].steps.length}</p><button type="button" class="iconbtn" data-act="guideend" aria-label="Rundgang beenden">${ic('x','sm')}</button></div>
   <p class="guide-text" role="status">${esc(text)}</p>
   <p class="guide-missing" hidden>Der Bereich ist gerade nicht sichtbar. Du kannst den Rundgang beenden und später neu starten.</p>
   <div class="guide-actions"><button type="button" class="btn ${s.last?'pri':'ghost'} sm" data-act="guideend">${s.last?'Hier selbst weitermachen':'Rundgang beenden'}</button>${s.action === 'next' ? '<button type="button" class="btn pri sm" data-act="guidenext">Weiter</button>' : !s.last ? '<button type="button" class="linkbtn" data-act="guidefocus">Markierten Bereich zeigen</button>' : ''}</div>
  </aside>`;
}
let shown = '', frame, positionFrame;
/** Das erste sichtbare Ziel in der Reihenfolge der Auswahl, nicht der Seite (z. B. erst das Namensfeld, dann die Reiter). */
function targetOf(s) {
  for (const sel of s.target.split(',')) { const el = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length); if (el) return el; }
  return null;
}
export function focusGuideTarget() {
  const s = currentGuideStep(), target = s && targetOf(s); if (!target) return;
  // nur scrollen, wenn das Ziel nicht ganz zu sehen ist, damit Überschrift und Zusammenhang stehen bleiben
  const r = target.getBoundingClientRect();
  if (r.top < 72 || r.bottom > innerHeight - 8) target.scrollIntoView({ block: 'center', behavior: 'instant' });
  (target.matches('input,button,textarea,a,select') ? target : target.querySelector('input,button,a,select'))?.focus({ preventScroll: true });
  positionGuide();
}
export function positionGuide() {
  const s = currentGuideStep(), box = document.querySelector('.guide-coach'); if (!s || !box) return;
  const target = targetOf(s), missing = box.querySelector('.guide-missing');
  missing.hidden = !!target;
  if (!target) return;
  target.classList.add('guide-target');
  // Der Hinweis steht direkt über dem Ziel, sonst darunter, damit Ziel und Knöpfe wie „Speichern“ frei bleiben (141).
  const r = target.getBoundingClientRect(), h = box.getBoundingClientRect().height, gap = 14, top = 72;
  let y;
  if (r.top - gap - h >= top) y = r.top - gap - h;
  else if (r.bottom + gap + h <= innerHeight - 8) y = r.bottom + gap;
  else y = r.top + r.height / 2 > innerHeight / 2 ? top : Math.max(top, innerHeight - h - 16);
  box.style.top = `${Math.round(y)}px`;
}
export function syncGuide() {
  document.querySelectorAll('.guide-target').forEach(el => el.classList.remove('guide-target'));
  const s = currentGuideStep(), box = document.querySelector('.guide-coach');
  if (!s || !box) { shown = ''; return; }
  // Bei offenem Dialog gehört die Hilfe in dessen zugänglichen Bereich.
  const dialog = document.querySelector('.sheet,.drawer');
  if (dialog) dialog.append(box);
  const key = S.ui.guide.id + ':' + S.ui.guide.index;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    if (key !== shown && targetOf(s)) { shown = key; focusGuideTarget(); }
    positionGuide();
  });
}
if (typeof window !== 'undefined') {
  window.addEventListener('resize', positionGuide);
  window.addEventListener('scroll', () => { cancelAnimationFrame(positionFrame); positionFrame = requestAnimationFrame(positionGuide); }, true);
}
