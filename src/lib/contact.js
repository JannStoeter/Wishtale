/**
 * E-Mail vor der Wunschliste (145, Jann: „E-Mail-Adresse eingeben, damit nichts verloren geht“, Pflicht, ohne Überspringen).
 * Gastkonten (141) geben vor der eigenen Liste eine Adresse an. Daraus entsteht kein Konto: Die Adresse steht nur in user_metadata.contact
 * des Gastkontos, damit wir die Person zu ihrer Liste erreichen können. Sie verschwindet mit dem Gastkonto (Cron nach 30 Tagen) oder wird beim Sichern zum Konto.
 * Im Browser merkt sich `wishtale:contact` die Adresse, falls das Speichern im Konto gerade scheitert; beim nächsten Start wird es nachgeholt.
 */
import { S, ghost } from '../state.js';
import { sb } from './supabase.js';

const K = 'wishtale:contact';
export const validEmail = e => /^[^\s@]{1,64}@[^\s@]+\.[^\s@.]{2,}$/.test(e) && e.length <= 254;
const local = () => { try { return localStorage.getItem(K) || ''; } catch { return ''; } };
const remote = () => S.auth.user?.user_metadata?.contact?.email || '';

/** Steht vor der Liste noch die Abfrage? Nur für Gastkonten, nie auf der Anmeldeseite. */
export const needContact = () => ghost() && !remote() && !local() && !['login', 'recovery', 'gast'].includes(S.ui.view);

/** Adresse am Gastkonto speichern. Liefert true, sobald sie mindestens im Browser liegt. */
export async function saveContact(email) {
  try { localStorage.setItem(K, email); } catch { /* ohne Speicher zählt nur das Konto */ }
  S.ui.authEmail = S.ui.authEmail || email; // „Mit E-Mail sichern“ ist dann schon ausgefüllt
  try {
    const { data, error } = await sb.auth.updateUser({ data: { contact: { email, at: new Date().toISOString() } } });
    if (error) throw error;
    if (data?.user) S.auth.user = data.user;
    return true;
  } catch (e) { console.warn('kontakt', e?.message || e); return !!local(); }
}

/** Beim Start: Liegt die Adresse nur im Browser, wird sie ins Gastkonto nachgetragen. */
export function syncContact() {
  const e = local();
  if (e && ghost() && !remote()) saveContact(e);
  else if (e && !S.ui.authEmail) S.ui.authEmail = e;
}
