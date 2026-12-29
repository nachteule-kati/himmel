# Nachtkino

Einfacher Player für eigene Video- und Musikdateien, fürs Handy und den PC. Läuft nach dem ersten Öffnen auch ohne Internet.

Adresse: https://nachteule-kati.github.io/himmel/kino/

- Die Dateien werden in den Speicher der App auf dem Gerät kopiert (vom Gerät oder aus der Dropbox) und nirgends hochgeladen.
- `speicher.js` legt ab (Dateibereich OPFS, Ersatz IndexedDB), `kino.js` ist Übersicht und Player, `kapitel.js` liest Kapitel und Autor aus M4B, M4A und MP3, `jahreszeiten.js` zeichnet Schnee, Kirschblüten, Glühwürmchen und Blätter, `sprueche.js` wählt Jahreszeit und Spruch, `sw.js` hält die App offline bereit.
- Bei Änderungen die Fassung hochzählen: `fassung.txt`, `meta fassung` und `?v=` in `index.html`.
- Namen der Datenbank (`nachtkino`), des Ordners (`nachtkino`) und der Einstellungen (`kino_…`) nicht ändern, sonst sind gespeicherte Videos weg.
- Hörbücher aus mehreren Dateien haben `v.teile` (jede Datei mit eigenem Platz und `ab`, dem Beginn im Buch). Alle Zeiten im Player gelten für das ganze Buch.
- Eigenes Cover: `v.eigen` ist dann wahr, `v.bild` das eigene Bild und `v.bildAlt` das Bild aus der Datei für „Original-Cover wiederherstellen“.
- Sicherung: JSON mit `art: nachtkino-sicherung`, allen Einträgen samt Bildern, Playlists und Einstellungen, aber ohne Mediendateien. Beim Einspielen werden fehlende Titel als ausgelagert (`v.fern`) angelegt und finden ihre Datei über Name und Größe wieder. Neue Felder an `v` kommen von selbst mit, neue Einstellungen müssen in `sicherungBauen` und `einspielen` dazu.
- Dropbox: `wolke.js` meldet sich mit PKCE an (App key gibt Kati in der App ein, kein Secret, `files.metadata.read` und `files.content.read`, für Sicherung und Hörstellen auch `files.content.write`) und listet Ordner auf. `Speicher.ziehe` lädt direkt in die Ablage und setzt nach Abrissen fort. Der Zugang liegt nur in `kino_wolke` auf dem Gerät. In die Sicherung kommen App key und Ordner, nie der Zugang.
- Hörbücher aus dem Dropbox-Ordner, die nicht auf dem Gerät sind, stehen als `regal` unter der Liste (keine Einträge in `videos`, gemerkt unter `wolkenregal` in `dateien`). Bild aus dem JPG im Buchordner, sonst wie Autor und Dauer über `Wolke.fern` aus wenigen Stücken der Datei.
- Covergröße in den Listen: `einst.cover` mit `mittel` oder `gross` je Reiter (Musik und Hörbücher), kommt so mit in die Sicherung. Breite Bilder bei Musik bekommen die Klasse `breit`.
- Schreibrecht (`files.content.write`, freiwillig): `autoSichern` legt höchstens einmal am Tag `/Sicherung/Nachtkino-Sicherung JJJJ-MM-TT Gerät.json` ab und behält sieben je Gerät. `stellenAbgleich` führt `/Sicherung/Hörstellen.json` zusammen (Schlüssel aus Größe und Dateiname, der neueste `standAm` gewinnt, Schreiben nur auf die gelesene Fassung `rev`). `wolke.js` lässt nur diese Dateinamen in diesem Ordner zu, das muss so bleiben.
- Begleithefte: PDFs im Buchordner der Dropbox stehen als `hefte` am Regaleintrag. `hefteNachholen` legt sie zu Büchern auf dem Gerät in die Ablage (`v.hefte` mit `opfs`), `heft.js` zeigt sie mit pdf.js 4.10.38 (Ordner `pdf`, legacy-Fassung, Apache 2.0). Die Endung ist `.js` statt `.mjs`, damit der Dateityp überall stimmt.
- Reihen und Genres (nur Hörbücher): `reihen.js` errät Reihe, Teil und Genre aus dem Dateinamen (Tabelle `WISSEN`, sonst „Name, Book 3“ oder „Band 3“). Katis Änderungen stehen in `kino_einteilung` (Schlüssel wie bei den Hörstellen, `r`, `n`, `g`, `t`) und gehen vor. Sie reisen in `Hörstellen.json` unter `einteilung` und in der Sicherung mit, die neueste Änderung gewinnt. Deutsche und englische Ausgaben sind getrennte Reihen.
- Ab zwei Teilen wird eine Reihe ein Stapel (`einheiten`, `stapelZeile`), auch wenn nur ein Teil auf dem Gerät ist. Bei Suche, in Playlists und mit `einst.gruppen === false` stehen alle Bücher einzeln. `sichtbar` hält, was in `#liste` steht, davon hängt das Ziehen ab. Oben steht immer das aktuelle Buch (`weiterBuch`). Am Buchende bietet `teilAnbieten` den nächsten Teil an, startet ihn aber nie von selbst.
- `kurz` zeigt bei Audible-Dateien („Titel_ Untertitel“) nur den Titel, `v.titel` bleibt unverändert.
- Filter über der Liste (bei Hörbüchern stehen Playlists und Genres hinter „Sammlungen“): Alle, Runtergeladen, Dropbox und Playlists (eine Zeile, seitlich wischbar). Angefangen, neu und gehört gibt es nur als Sortierung (`SORT`, `STANDSORT`). Titel ohne Download (`v.fern`) stehen im Abschnitt „In der Dropbox“ (`dortAuswahl`), nur in Playlists bleiben sie an ihrem Platz.
- Über der Liste stehen nur Kopfzeile, Reiter, Suche, Sortierung und Filter. Das große Cover gibt es nur im Player.
- Schrift: Jost, SIL Open Font License (`schrift-LICENSE.txt`).
