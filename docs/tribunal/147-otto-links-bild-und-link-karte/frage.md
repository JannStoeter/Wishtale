---
titel: Otto-Links ohne Bild und Preis, Produkt aus dem Link sichtbar mit Haken bestätigen
art: aufgabe
status: umgesetzt
erstellt: 2026-12-06
von: jann
---
Wortlaut von Jann im Projekt (06.12.2026): „Wieder kein Bild“ (Screenshot: Wunsch „Lego Kreative Fahrzeuge 10474 …“ in Levins Kind-Konto mit Otto-Link, nur Symbol, kein Preis) und „Außerdem muss das Feedback besser werden wenn man einen link einliest, da muss das Produkt eigentlich sichtbar angezeigt werden und dann geht man nur noch auf einen Haken“.

Befund: Otto antwortet unserem Leser (Kennung `WishtaleLinkReader`) aus Vercel mit einem Fehlerstatus („Die Seite wurde nicht gefunden.“), die Seite existiert aber. Danach fiel alles aus: Name kam nur aus der Adresse, Kategorie blieb „Sonstiges“, Bild und Preis fehlten. Der Ausweg über die Suchmaschine griff nicht, weil `linkKey()` Adressteile über 80 Zeichen übersprang und Otto-Adressen länger sind.
