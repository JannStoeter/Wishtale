---
topic: 143-vertbaudet-spielemax-awin
status: entschieden
option: Wie Otto als Awin-Händler, in der Wunschsuche berücksichtigt, keine neue Oberfläche
datum: 2026-12-02
umgesetzt: c2821f2a5229890f75c8071e4a5277c7035f1219
---
Vertbaudet (`11730`) und Spielemax (`118573`) stehen in `AWIN_MERCHANTS` (`src/lib/shops.js`). Jeder Link zu diesen Shops (eigener Wunsch-Link, Suchtreffer, Verschenkt-Historie) wird beim Anzeigen zum Awin-Deeplink mit Click Reference und trägt „Anzeige“; `shop_click` zählt sie als `vertbaudet` bzw. `spielemax`. Die Wunschsuche fragt in derselben Brave-Websuche Otto, Vertbaudet und Spielemax (`searchOtto(…, { partners: true })`), höchstens zwei Treffer der beiden Shops, nur gelesene Produktseiten mit Bild; ohne Treffer wie bisher nur Otto. Keine eigenen Knöpfe, Ideenkarten und Kaufkasten bleiben bei Amazon und Otto. Datenschutz Abschnitt 9 nennt beide Shops.

Nachtrag (Jann, 02.12. abends, Screenshot „Zauber Maltafel“: nur Otto-Treffer, die ersten drei ohne Foto): Die Otto-Suche läuft wieder wie vorher allein, Vertbaudet und Spielemax kommen aus einer zweiten, parallelen Websuche (ein Brave-Aufruf mehr je Suche). Treffer ohne Bild bekommen wie in der Amazon-Suche ein Foto aus der Bildersuche (`pictures()`, höchstens 6 Sekunden). Das Log `suche-shops` zeigt je Suche, wie viele Otto- und welche Partner-Treffer kamen.
