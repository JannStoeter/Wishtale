---
topic: 144-gast-hinweis-sichern
status: entschieden
option: Ehrlicher Hinweis über der Liste plus kurze Meldung nach dem ersten Wunsch
datum: 2026-12-03
umgesetzt: offen
---
Der Hinweis über der Liste (`SaveHint()` in `src/views/wishes.js`) sagt jetzt mit Schloss-Symbol „Deine Liste ist noch nicht gesichert“ und „Dein Wunsch liegt bisher nur auf diesem Gerät. Mit Google sicherst du sie mit einem Klick …“, Google als einziger Knopf, darunter leise „Lieber mit E-Mail“. Nach dem ersten Wunsch ohne Konto erscheint einmal die Meldung „Gespeichert, vorerst nur auf diesem Gerät.“ mit „Sichern“ (öffnet `SaveModal()`, Zähler `save_prompt:toast`). Neu gezählt: `ghost_save:back`, wenn jemand von Google ohne Ergebnis zurückkommt.
