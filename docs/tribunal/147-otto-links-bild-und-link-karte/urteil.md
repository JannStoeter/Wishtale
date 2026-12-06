---
topic: 147-otto-links-bild-und-link-karte
status: entschieden
option: Browserkennung beim zweiten Versuch, Suchmaschinen-Ausweg für lange Adressen, Link-Karte mit Haken
datum: 2026-12-06
umgesetzt: 550f2b9
---
- `fetchPage()` (`api/_lib/inspect.js`) fragt nach einem Fehlerstatus einmal mit Browserkennung nach, Log `seite-status` (Host, erster und zweiter Status).
- `linkKey()` liest Produktnummern auch aus langen Adressteilen (bis 200 Zeichen, Otto „C2021195931“), `titleForLink()` sucht zusätzlich mit den Wörtern der Adresse (`site:<shop> <Name aus der Adresse>`).
- `imageForWish()`: Lässt sich der eigene Link nicht lesen, nimmt Wishtale das Vorschaubild genau dieser Seite aus der Suchmaschine (`via: 'link-suche'`).
- Wunschdialog: Was aus dem eigenen Link kommt, steht als Karte mit Bild, Name, Preis und Shop (`LinkCard()` in `src/views/wishprev.js`), ein runder Haken speichert den Wunsch (`wrsave`). Hatte die Person schon einen Namen, bleibt er, „Namen aus dem Link nehmen“ tauscht ihn.
- Name aus der Adresse beim Speichern setzt auch die Kategorie. Bild- und Preis-Nachfüllen laufen in jedem Browser einmal neu (`wishtale:img-tried9`, `wishtale:price-tried5`).
