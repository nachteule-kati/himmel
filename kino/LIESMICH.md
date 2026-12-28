# Nachtkino

Einfacher Player für eigene Video- und Musikdateien, fürs Handy und den PC. Läuft nach dem ersten Öffnen auch ohne Internet.

Adresse: https://nachteule-kati.github.io/himmel/kino/

- Die Dateien werden in den Speicher der App auf dem Gerät kopiert und nirgends hochgeladen.
- `speicher.js` legt ab (Dateibereich OPFS, Ersatz IndexedDB), `kino.js` ist Übersicht und Player, `kapitel.js` liest Kapitel und Autor aus M4B, M4A und MP3, `jahreszeiten.js` zeichnet Schnee, Kirschblüten, Glühwürmchen und Blätter, `sprueche.js` wählt Jahreszeit und Spruch, `sw.js` hält die App offline bereit.
- Bei Änderungen die Fassung hochzählen: `fassung.txt`, `meta fassung` und `?v=` in `index.html`.
- Namen der Datenbank (`nachtkino`), des Ordners (`nachtkino`) und der Einstellungen (`kino_…`) nicht ändern, sonst sind gespeicherte Videos weg.
- Hörbücher aus mehreren Dateien haben `v.teile` (jede Datei mit eigenem Platz und `ab`, dem Beginn im Buch). Alle Zeiten im Player gelten für das ganze Buch.
- Eigenes Cover: `v.eigen` ist dann wahr, `v.bild` das eigene Bild und `v.bildAlt` das Bild aus der Datei für „Original-Cover wiederherstellen“.
- Schrift: Jost, SIL Open Font License (`schrift-LICENSE.txt`).
