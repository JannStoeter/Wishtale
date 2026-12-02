---
titel: Einstieg direkt in die Wunschliste, Konto erst beim Teilen oder Verlassen
art: aufgabe
status: in-arbeit
erstellt: 2026-11-27
von: jann
---
Wortlaut von Jann im Projekt (27.11.2026): „Lass uns den Einstieg in die App nochmal überarbeiten. Wir starten jetzt direkt mit dem Wunsch (momentan kommen wir da nur über ‚erstmal ohne Konto starten‘ hin). Wenn jemand auf ‚Wunschliste anlegen‘ klickt kommt er in seine Wunschliste. Mit richtiger Suche und allem. Das volle Erlebnis. Wenn er rausgeht oder es teilen will braucht er ein Konto damit die Daten bleiben. Wenn er über die Website zu ‚Wunschliste abfotografieren‘ geht kommt er ohne registrieren genau da hin. Ansonsten gleiche Procedere.“

Umsetzung (Pull Request):
- **Stilles Gastkonto:** `#start`, `#ohne-konto` und neu `#abfotografieren` öffnen sofort die eigene Wunschliste. Im Hintergrund legt `startGhost()` (`src/lib/auth.js`) ein anonymes Supabase-Konto an (`signInAnonymously`). Damit gelten alle Wege mit Konto: Suche über Otto mit Bild und Preis, Amazon- und Otto-Links, Ideen, Bilder im eigenen Speicher, Fotoimport. Keine Datenbankänderung, die Regeln (RLS) gelten für Gastkonten wie für andere Konten.
- **Ohne Erlaubnis in Supabase** (Anonymous sign-ins aus) bleibt es beim Entwurf im Browser aus 137, der Einstieg führt trotzdem direkt in die Liste.
- **Sichern:** Teilen öffnet das Fenster „Sichere deine Wunschliste, dann bekommst du deinen Link“ (`SaveModal()`, Google in einem Klick oder E-Mail). Google hängt sich an dasselbe Konto (`linkIdentity`), dieselbe Nutzer-ID, nichts zieht um. E-Mail ist eine ganz normale Registrierung mit Passwort und der Mail „Bestätige dein Wishtale“ (Nachtrag unten).
- **Bestehendes Konto:** Gehört das Google-Konto oder die Adresse schon jemandem, meldet sich die Person dort an; die Wünsche des Gastkontos liegen vorher als Entwurf im Browser (`stashGhost()`) und kommen über `adoptDraft()` mit.
- **Verlassen:** Einmal je Sitzung fragt das Fenster „Bevor du gehst, sichere deine Wunschliste“: am Computer, wenn die Maus oben aus der Seite geht, am Handy, wenn man nach mehr als 15 Sekunden in einer anderen App zurückkommt, oder ab dem dritten Wunsch. Kein Browser-Dialog beim Schließen (zeigt nur einen festen, irreführenden Text und greift am Handy kaum).
- **Aufräumen:** Der tägliche Cron löscht Gastkonten 30 Tage nach der letzten Änderung samt Bildern (`api/_lib/ghosts.js`). Datenschutz Abschnitt 3, 7 und 14 ergänzt.
- **Landingpage:** „Wunschzettel abfotografieren“ im Einstieg (`hero.foto`) und bei Weihnachten für Kinder (`weihnachten.foto`), beide auf `/app/#abfotografieren`.
- **Zähler:** `start` mit Label `foto`, `step` mit `ghost_start`, `ghost_wish`, `save_prompt:<share|exit|back|third|hdr|menu>`, `ghost_save:<google|email>…`, `ghost_saved:<google|email>`, `ghost_save:exists`.

Nötig in Supabase (Jann, erledigt am 29.11.2026): „Allow anonymous sign-ins“ und „Allow manual linking“ an. Empfohlen: CAPTCHA später, falls Missbrauch auftaucht (Supabase begrenzt anonyme Anmeldungen je IP auf 30 pro Stunde).

Nachtrag Jann (29.11.2026): „Mergen. Nur das Email Template habe ich noch nicht geändert - wofür brauche ich das Template? … auch wenn wir ein stilles Konto anlegen muss es für den Nutzer wie eine Registration sein“. Darum sichert E-Mail jetzt per normaler Registrierung (`signUp`, Mail „Confirm signup“), die Wünsche reisen als Entwurf mit (`stashGhost()`, `user_metadata.draft`, `adoptDraft()`), das Gastkonto löscht der Cron nach 30 Tagen. Die Vorlage „Change email address“ bleibt unverändert und wird nicht gebraucht.

Nachtrag Jann (29.11.2026): „Ich finde die Wunschliste muss wie in echt passieren … Ich hätte da ja gern die ganz normale Wunsch hinzufügen Ansicht“. `#start` öffnet jetzt gleich das Fenster „Neuer Wunsch“ mit Ideen, Suchen und Eingeben (ohne Gastkonto nur das Formular).

Nachtrag Jann (29.11.2026): „Man landet immer erstmal in der leeren Wunsch Ansicht in der man per Button aufgefordert wird einen Wunsch einzugeben? … maximal niedrige Hürde. Man wird dann direkt geführt … mit einem Guide den wir schon haben aber etwas verbessern sollten“. Das Fenster öffnet nicht mehr von selbst. Die leere Wunschliste zeigt Platzhalter-Zeilen, den Knopf „Ersten Wunsch hinzufügen“ und „Noch keine Idee? Lass dich inspirieren“ (Reiter Ideen). Der Rundgang „Wunschliste erstellen“ startet einmal je Browser von selbst und hat vier Schritte (Knopf, Namensfeld, erster Wunsch mit „Weiter“, weitere Wünsche und Teilen). Verbessert: Der Hinweis steht direkt über oder unter dem markierten Bereich und verdeckt „Wunsch speichern“ nicht mehr, die Seite springt nur, wenn das Ziel nicht zu sehen ist, Schritte ohne eigene Aktion haben „Weiter“.

Nachtrag Jann (29.11.2026): „Aber bitte im Cms daran denken, dass ein neues Konto dann erst nach abgeschlossener Registrierung vorliegt. Das andere ist dann nur ein neuer potenzieller Nutzer … legt ein potenzieller Nutzer einen Wunsch an? Legt er dann ein Konto an?“ Migration `0034` (von Jann freigegeben): Konten zählen nur, wenn sie nicht anonym und bestätigt sind; neue Karte „Vom Gast zum Konto“ in der Auswertung.

Nachtrag Jann (29.11.2026): „Nee Einstieg nicht gut - das ist überladen. Ich möchte einfach in der ganz normalen Wishtale Konto Seite starten ohne Wünsche - den Guide stelle ich mir viel dezenter vor“. Die eigene Startseite für leere Listen ist wieder weg: Man landet in der normalen Wunschliste ohne Wünsche, mit einem kleinen Hinweis „Hier fügst du deinen ersten Wunsch hinzu“ über dem Knopf „Wunsch hinzufügen“. Der Rundgang startet nicht mehr von selbst und bleibt unter „Hilfe und Rundgang“.

Nachtrag Jann (02.12.2026): „Login und signup muss trotzdem oben rechts bleiben auch beim leichten Einstieg“. Gäste sehen in der Kopfzeile wieder „Anmelden“ und „Konto anlegen“ (statt „Sichern“), „Konto anlegen“ öffnet das Sichern-Fenster, damit die Wünsche mitkommen.
