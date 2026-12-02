---
titel: Neue Amazon-Partner-ID jannst26-21
art: aufgabe
status: umgesetzt
erstellt: 2026-12-02
von: jann
---
Wortlaut von Jann im Projekt (02.12.2026): „jannst26-21 – ich muss jetzt zügig 3 Verkäufe haben“. Das alte Amazon-Partnerkonto (`jannst-21`) wurde geschlossen, das neue hat die Partner-ID `jannst26-21`.

Umsetzung: `AMAZON_TAG` in `src/lib/shops.js` und `api/_lib/imgsearch.js`, fester Link in `src/actions.js`, Datenschutz Abschnitt 9, Tests, Promo-Skripte und CLAUDE.md auf `jannst26-21`. 11 gespeicherte Wunsch-Links tragen in der Datenbank noch die alte Kennung; `partnerLink()` ersetzt sie beim Anzeigen durch die neue. Keine Vercel-Umgebungsvariable betroffen.
