# Nachtkino

Einfacher Player für eigene Video- und Musikdateien, fürs Handy und den PC. Läuft nach dem ersten Öffnen auch ohne Internet.

Adresse: https://nachteule-kati.github.io/himmel/kino/

- Die Dateien werden in den Speicher der App auf dem Gerät kopiert und nirgends hochgeladen.
- `speicher.js` legt ab (Dateibereich OPFS, Ersatz IndexedDB), `kino.js` ist Übersicht und Player, `jahreszeiten.js` zeichnet Schnee, Kirschblüten, Glühwürmchen und Blätter, `sprueche.js` wählt Jahreszeit und Spruch, `sw.js` hält die App offline bereit.
- Bei Änderungen die Fassung hochzählen: `fassung.txt`, `meta fassung` und `?v=` in `index.html`.
- Namen der Datenbank (`nachtkino`), des Ordners (`nachtkino`) und der Einstellungen (`kino_…`) nicht ändern, sonst sind gespeicherte Videos weg.
- Schrift: Jost, SIL Open Font License (`schrift-LICENSE.txt`).
