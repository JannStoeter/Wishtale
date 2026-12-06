import { sb } from '../lib/supabase.js';
import { esc } from './util.js';

const nf = n => new Intl.NumberFormat('de-DE').format(+n || 0);
const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) + ' %' : '–');
const AREA = { landing: 'Landingpage', app: 'Eigene App', guest: 'Gast-Link' };
const DEV = { mobile: 'Handy', desktop: 'Computer', tablet: 'Tablet', unbekannt: 'Unbekannt' };
const day = d => new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });

export async function mount(el) {
  let days = 1, src = '', data = null, err = '';
  const load = async () => {
    el.innerHTML = head() + '<p class="muted">Wird geladen …</p>';
    const [{ data: d, error }, dv, fn, gc] = await Promise.all([sb.rpc('admin_usage', { p_days: days }), sb.rpc('admin_usage_devices', { p_days: days }), sb.rpc('admin_funnel', { p_days: days, p_source: src || null }), sb.rpc('admin_guest_contacts', { p_days: Math.max(days, 30) })]);
    if (error) { err = error.message; data = null; } else { data = d; data.byArea = dv.error ? null : dv.data; data.fn = fn.error ? null : fn.data; data.contacts = gc.error ? null : gc.data; err = ''; }
    draw();
  };
  const head = () => `<div class="head"><div><h1>Auswertung</h1><p class="muted">${days === 1 ? `Heute seit Mitternacht, Stand ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr. ` : ''}So wird Wishtale genutzt. Die Zahlen kommen ohne Cookies und ohne Wiedererkennung einzelner Menschen zustande.</p></div>
    <div class="seg" role="group" aria-label="Zeitraum">${[1, 7, 30, 90].map(n => `<button class="btn ${days === n ? 'pri' : 'sec'} sm" data-days="${n}">${n === 1 ? 'Heute' : n + ' Tage'}</button>`).join(' ')}</div></div>`;
  const bars = (rows, key, label) => {
    const max = Math.max(1, ...rows.map(r => +r[key]));
    return `<div class="bars" role="img" aria-label="${label}">${rows.map(r => `<span class="cbar" title="${day(r.d)}: ${nf(r[key])}"><i style="height:${Math.max(2, Math.round(+r[key] / max * 100))}%"></i></span>`).join('')}</div>
     <div class="barsx"><span>${day(rows[0].d)}</span><span>${day(rows[rows.length - 1].d)}</span></div>`;
  };
  const table = (title, rows, cols) => `<section class="card"><h2>${title}</h2>${rows.length ? `<table><tbody>${rows.map(r => `<tr>${cols.map((c, i) => `<td ${i ? 'style="text-align:right"' : ''}>${c(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="muted">Noch keine Daten.</p>'}</section>`;
  const ERR = { exists: 'E-Mail schon registriert', password: 'Passwort zu kurz oder zu einfach', email: 'E-Mail ungültig', ratelimit: 'Zu viele Mails in kurzer Zeit', network: 'Keine Verbindung', other: 'Anderer Fehler' };
  const CTA = l => { const [w, z] = String(l).split(':'); return `${{ kopfzeile: 'Kopfzeile', start: 'Einstieg', seite: 'Seite' }[w] || w} → ${{ start: 'Wishtale erstellen', anmelden: 'Anmelden', registrieren: 'Registrieren', app: 'App' }[z] || z || 'App'}`; };
  const funnel = F => {
    const s = F.steps;
    const steps = [
      ['Seite besucht', s.landing, 'Landingpage oder Ratgeber'],
      ['Hauptknopf geklickt', s.cta, 'Wishtale erstellen, Anmelden oder Registrieren'],
      ['Einrichtung gestartet', s.start, ''],
      ['Vorname eingegeben', s.name, ''],
      ['Konto-Seite gesehen', s.register_view, 'Hier entscheidet sich, ob jemand ein Konto anlegt.'],
      ['Registrierung abgeschickt', s.submit + s.google, `${nf(s.submit)} mit E-Mail, ${nf(s.google)} mit Google`],
      ['„Schau in dein Postfach“ gesehen', s.sent, 'Danach fehlt nur noch der Klick auf den Link in der Mail.'],
      ['Neue Konten (Registrierung abgeschlossen)', F.accounts, 'Aus der Datenbank, inklusive Google, ohne Gäste'],
      ['Davon mit mindestens einem Wunsch', F.with_wish, ''],
    ];
    const top = Math.max(1, ...steps.map(x => +x[1] || 0));
    let worst = -1, wv = 101;
    steps.forEach(([, n], i) => { if (i && i < 7 && steps[i - 1][1] >= 5) { const p = n / steps[i - 1][1] * 100; if (p < wv) { wv = p; worst = i; } } });
    const opts = ['', ...F.sources.map(x => x.source)];
    if (src && !opts.includes(src)) opts.push(src);
    return `<section class="card"><div class="head" style="margin:0 0 8px"><h2 style="margin:0">Wo Besucher abspringen</h2>
      <label class="muted" style="display:flex;gap:6px;align-items:center">Herkunft <select class="inp sm" data-src style="width:auto">${opts.map(o => `<option value="${esc(o)}" ${o === src ? 'selected' : ''}>${o ? esc(o) + ` (${nf((F.sources.find(x => x.source === o) || {}).visitors)})` : 'Alle'}</option>`).join('')}</select></label></div>
     <ol class="funnel">${steps.map(([l, n, h], i) => `<li${i === worst ? ' class="fworst"' : ''}><div class="frow"><span>${esc(l)}</span><b>${nf(n)}</b></div><div class="fbar"><i style="width:${Math.min(100, Math.round(n / top * 100))}%"></i></div><small class="muted">${i ? `${pct(n, steps[i - 1][1])} vom Schritt davor` : ''}${h ? (i ? ' · ' : '') + esc(h) : ''}</small></li>`).join('')}</ol>
     ${worst > 0 ? `<p class="hint"><b>Größter Verlust:</b> zwischen „${esc(steps[worst - 1][0])}“ und „${esc(steps[worst][0])}“, hier gehen ${Math.round(100 - wv)} % verloren.</p>` : ''}
     <p class="hint">Bei der Einrichtung wählten ${nf(s.quick)} „Direkt Wünsche aufschreiben“ und ${nf(s.profile)} „Erst mein Profil einrichten“. Schritte innerhalb eines Tages gehören zusammen, über Tage hinweg erkennt Wishtale niemanden wieder. Konten werden der Herkunft über das Kürzel utm_source zugeordnet.</p>
     ${s.ghost ? `<p class="hint"><b>Einstieg ohne Konto:</b> ${nf(s.ghost)} Gastlisten begonnen, ${nf(s.ghost_wish)} mit erstem Wunsch, ${nf(s.save_prompt)} haben „Sichern“ gesehen, ${nf(s.ghost_saved)} gesichert (Messung, nur innerhalb eines Tages verknüpft).</p>` : ''}
     ${F.errors.length ? `<p class="hint"><b>Fehler bei der Registrierung:</b> ${F.errors.map(e => `${esc(ERR[e.kind] || e.kind)} (${nf(e.n)})`).join(', ')}</p>` : ''}
     ${F.ctas.length ? `<p class="hint"><b>Geklickte Knöpfe:</b> ${F.ctas.map(c => `${esc(CTA(c.label))} (${nf(c.visitors)})`).join(', ')}</p>` : ''}</section>`;
  };
  const draw = () => {
    if (err) { el.innerHTML = head() + `<div class="banner warn2" role="alert"><b>Die Auswertung konnte nicht geladen werden.</b> ${esc(err)}<br>Falls die Datenbank-Änderung <code>0011_usage.sql</code> noch fehlt, wende sie zuerst an.</div>`; bind(); return; }
    const f = data.funnel, t = data.totals;
    const steps = [
      ['Besucher der Startseite', f.visitors, 'Pro Tag gezählt. Wer an drei Tagen kommt, zählt dreimal.'],
      ['Klick auf „Wishtale erstellen“ oder „Anmelden“', f.cta, ''],
      ['Einrichtung gestartet', f.start, ''],
      ['Konto-Formular abgeschickt', f.submit, 'Ein Teil bestätigt die E-Mail nicht.'],
      ['Neue Konten (Registrierung abgeschlossen)', f.accounts, 'Aus der Datenbank, ohne Gäste.'],
      ['Davon mit mindestens einem Wunsch', f.with_wish, 'Das ist die Zahl, auf die es ankommt.'],
    ];
    const top = Math.max(1, f.visitors, f.accounts);
    el.innerHTML = head() + `
    <div class="stats">${[['Besucher', f.visitors], ['Neue Konten', f.accounts], ['Mit erstem Wunsch', f.with_wish], ['Neue Wünsche', t.wishes_period], ['Gast-Aufrufe', t.guest_views], ['Reservierungen', t.reserved]].map(([l, n]) => `<div class="stat"><b>${nf(n)}</b><span>${l}</span></div>`).join('')}</div>
    ${data.fn ? funnel(data.fn) : `<section class="card"><h2>Der Weg vom Besuch zum Wunsch</h2>
     <ol class="funnel">${steps.map(([l, n, h], i) => `<li><div class="frow"><span>${esc(l)}</span><b>${nf(n)}</b></div><div class="fbar"><i style="width:${Math.min(100, Math.round(n / top * 100))}%"></i></div><small class="muted">${i ? `${pct(n, steps[i - 1][1])} vom Schritt davor` : ''}${h ? (i ? ' · ' : '') + esc(h) : ''}</small></li>`).join('')}</ol>
     <p class="hint">Bei der Einrichtung wählten ${nf(f.quick)} „Direkt Wünsche aufschreiben“ und ${nf(f.profile)} „Erst mein Profil einrichten“. Besucher, die „Do Not Track“ nutzen, werden nicht gezählt, die Zahlen sind deshalb etwas niedriger als die Wirklichkeit.</p></section>`}
    ${data.ghosts ? (() => { const g = data.ghosts, gs = [
      ['Potenzielle Nutzer', g.potential, 'Haben über „Wunschliste anlegen“ oder „Abfotografieren“ eine eigene Liste ohne Konto begonnen.'],
      ['Davon mit mindestens einem Wunsch', g.with_wish, ''],
      ['Davon mit Konto', g.saved, 'Registrierung abgeschlossen, mit Google oder bestätigter E-Mail.'],
    ], gt = Math.max(1, g.potential); return `<section class="card"><h2>Vom Gast zum Konto</h2>
     <ol class="funnel">${gs.map(([l, n, h], i) => `<li><div class="frow"><span>${esc(l)}</span><b>${nf(n)}</b></div><div class="fbar"><i style="width:${Math.min(100, Math.round(n / gt * 100))}%"></i></div><small class="muted">${i ? `${pct(n, gs[i - 1][1])} vom Schritt davor` : ''}${h ? (i ? ' · ' : '') + esc(h) : ''}</small></li>`).join('')}</ol>
     <p class="hint">Gäste zählen nicht als Konto. Gerade offen sind ${nf(g.open)} Gastlisten ohne Konto, Wishtale löscht sie 30 Tage nach der letzten Änderung. Darum werden ältere Zeiträume bei den potenziellen Nutzern mit der Zeit kleiner.</p></section>`; })() : ''}
    ${data.contacts ? `<section class="card"><h2>Gäste mit E-Mail</h2>${data.contacts.length ? `<table><tbody>${data.contacts.map(c => `<tr><td>${esc(c.email || '')}</td><td style="text-align:right">${new Date(c.at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</td><td style="text-align:right">${nf(c.wishes)} Wünsche</td><td style="text-align:right">${c.saved ? 'Konto' : 'Gast'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Noch keine.</p>'}
     <p class="hint">Adressen, die Gäste vor ihrer Wunschliste angegeben haben (letzte 30 Tage oder der gewählte Zeitraum). Sie dürfen nur für Nachrichten zur eigenen Wunschliste genutzt werden, nicht für Werbung. Ungesicherte Gastkonten löscht Wishtale nach 30 Tagen samt Adresse.</p></section>` : ''}
    ${data.byArea && data.byArea.links ? (() => { const L = data.byArea.links; return `<section class="card"><h2>Geteilte Links</h2>
     <div class="stats">${[['Geöffnet', L.opens], ['Verschiedene Menschen', L.visitors], ['Davon am Handy', L.visitors ? pct(L.mobile, L.visitors) : '–'], ['Alle Gastaufrufe', L.guest_all]].map(([l, n]) => `<div class="stat"><b>${typeof n === 'number' ? nf(n) : n}</b><span>${l}</span></div>`).join('')}</div>
     ${days > 1 ? bars(L.daily, 'n', 'Geöffnete geteilte Links pro Tag') : ''}
     <p class="hint">Gezählt wird, wie oft jemand über einen geteilten Link (wishtale.de/w/…) eine Wunschliste geöffnet hat. Links aus der Zeit vor dem 22.11.2026 und direkt aufgerufene Gastansichten zählen nur unter „Alle Gastaufrufe“. Menschen mit „Do Not Track“ fehlen, Admins zählen nicht mit.</p></section>`; })() : ''}
    ${days > 1 ? `<div class="grid2">
     <section class="card"><h2>Besucher pro Tag</h2>${bars(data.daily, 'visitors', 'Besucher pro Tag')}</section>
     <section class="card"><h2>Neue Konten pro Tag</h2>${bars(data.daily, 'signups', 'Neue Konten pro Tag')}</section>
    </div>` : ''}
    <div class="grid2">
     ${table('Woher die Besucher kommen', data.sources, [r => esc(r.source), r => nf(r.visitors)])}
     ${table('Woher die neuen Konten kommen', data.account_sources, [r => esc(r.source), r => nf(r.accounts)])}
     ${table('Aktionen und Anzeigen (UTM-Kürzel)', data.campaigns, [r => esc(r.campaign), r => nf(r.visitors) + ' Besucher', r => nf(r.accounts) + ' Konten'])}
     ${table('Geräte (Landingpage)', data.devices, [r => esc(DEV[r.device] || r.device), r => nf(r.visitors)])}
     ${data.byArea ? `<section class="card"><h2>Geräte je Bereich</h2><table><thead><tr><th>Bereich</th><th style="text-align:right">Handy</th><th style="text-align:right">Computer</th><th style="text-align:right">Tablet</th><th style="text-align:right">Anteil Handy</th></tr></thead><tbody>${data.byArea.areas.map(r => `<tr><td>${esc(AREA[r.area] || r.area)}</td><td style="text-align:right">${nf(r.mobile)}</td><td style="text-align:right">${nf(r.desktop)}</td><td style="text-align:right">${nf(r.tablet)}</td><td style="text-align:right">${r.total ? pct(r.mobile, r.total) : '–'}</td></tr>`).join('')}</tbody></table>
      <p class="hint">Eigene App zählt Menschen, die angemeldet ihre Wunschliste öffnen; davon ${nf(data.byArea.app_mode.pwa)} vom Home-Bildschirm und ${nf(data.byArea.app_mode.browser)} im Browser. Gast-Link zählt Aufrufe fremder Wunschlisten. Admins werden nicht mitgezählt, sobald sie einmal angemeldet waren.</p></section>` : ''}
     ${table('Länder', data.countries, [r => esc(r.country), r => nf(r.visitors)])}
     <section class="card"><h2>Gesamt</h2><table><tbody>
      <tr><td>Konten insgesamt</td><td style="text-align:right">${nf(t.accounts)}</td></tr>
      <tr><td>Konten mit Wünschen</td><td style="text-align:right">${nf(t.accounts_with_wish)} (${pct(t.accounts_with_wish, t.accounts)})</td></tr>
      <tr><td>Wünsche insgesamt</td><td style="text-align:right">${nf(t.wishes)}</td></tr>
      <tr><td>Im Zeitraum reserviert / gekauft</td><td style="text-align:right">${nf(t.reserved)} / ${nf(t.bought)}</td></tr>
      <tr><td>Demo ausprobiert</td><td style="text-align:right">${nf(t.demo)}</td></tr></tbody></table></section>
    </div>
    <section class="card"><h2>So kannst du die Zahlen lesen</h2><ul class="steps">
     <li><b>Kürzel für Anzeigen:</b> Hänge an deine Links <code>?utm_source=instagram&amp;utm_campaign=black-week</code>. Dann siehst du oben, wie viele Besucher und Konten dazu gehören.</li>
     <li><b>Vorsicht bei kleinen Zahlen:</b> Unter etwa 100 Besuchern sagt eine Veränderung von ein paar Prozent nichts aus.</li>
     <li><b>Was nicht gemessen wird:</b> Wer die Seite nach einer Woche wieder besucht, ist für uns ein neuer Besucher. Das schützt die Privatsphäre, macht aber „Wer kommt zurück?“ unscharf. Dafür helfen die Konten: Wie viele Wünsche legen sie an?</li></ul></section>`;
    bind();
  };
  const bind = () => {
    el.querySelectorAll('[data-days]').forEach(b => { b.onclick = () => { days = +b.dataset.days; load(); }; });
    const sel = el.querySelector('[data-src]'); if (sel) sel.onchange = () => { src = sel.value; load(); };
  };
  await load();
}
