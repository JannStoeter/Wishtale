---
titel: Neue Amazon-Partner-ID jannst26-2
art: aufgabe
status: umgesetzt
erstellt: 2026-12-02
von: jann
---
Wortlaut von Jann im Projekt (02.12.2026): „jannst26-2 – ich muss jetzt zügig 3 Verkäufe haben“. Das alte Amazon-Partnerkonto (`jannst-21`) wurde geschlossen, das neue hat die Partner-ID `jannst26-2`.

Umsetzung: `AMAZON_TAG` in `src/lib/shops.js` und `api/_lib/imgsearch.js`, fester Link in `src/actions.js`, Datenschutz Abschnitt 9, Tests, Promo-Skripte und CLAUDE.md auf `jannst26-2`. Gespeicherte Wunsch-Links mit der alten Kennung wurden in der Datenbank umgeschrieben; `partnerLink()` setzt die Kennung beim Anzeigen ohnehin neu. Keine Vercel-Umgebungsvariable betroffen.
