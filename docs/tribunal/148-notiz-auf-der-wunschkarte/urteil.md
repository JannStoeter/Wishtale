---
topic: 148-notiz-auf-der-wunschkarte
status: entschieden
option: Notiz als ruhiger Kasten auf Karte, Listenzeile und in der Wunschansicht
datum: 2026-12-07
umgesetzt: c51ac80
---
- Karte und Listenzeile (`WishCard`, `WishRow` in `src/views/card.js`, `noteOf()`) zeigen die Notiz unter der Unterzeile als leicht getönten Kasten (`.wnote`), höchstens zwei Zeilen, Zeilenumbrüche bleiben. Gilt für die eigene Liste und die Gastansicht (Gäste bekamen die Notiz schon über `public_profile`).
- Wunschansicht: Notiz als Kasten mit der Überschrift „Notiz“ (`.wm-note`) statt grauem Fließtext, ganz ohne Kürzung.
- In der kleinen Vorschau (`.swish`) bleibt sie aus.
