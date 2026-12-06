---
topic: 145-email-vor-der-wunschliste
status: entschieden
option: Pflichtabfrage der E-Mail direkt nach „Wunschliste anlegen“, ohne Konto
datum: 2026-12-05
umgesetzt: 62b368d
---
Gastkonten (141) sehen vor der eigenen Liste das Fenster „Damit nichts verloren geht“ (`ContactModal()` in `src/views/modals.js`, Logik `src/lib/contact.js`). Ohne Überspringen und ohne Schließen, nur „Ich habe schon ein Konto“ führt zur Anmeldung. Die Adresse steht in `user_metadata.contact` des Gastkontos ({email, at}), ein Konto entsteht nicht. Verwendung nur für Nachrichten zur eigenen Wunschliste, nicht für Werbung (Datenschutz Abschnitt 3). CMS „Auswertung“ zeigt „Gäste mit E-Mail“ über `admin_guest_contacts()` (`0035`). Zähler `step` mit `contact_view` und `contact_ok`.
