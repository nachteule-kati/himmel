# Wetterwarte

Wetter für Handy und PC mit Daten des Deutschen Wetterdienstes. Das Startbild zeigt den Himmel passend zum echten Wetter, Sonne, Mond, Planeten und Sterne stehen an der gerechneten Stelle.

Adresse: https://nachteule-kati.github.io/himmel/wetter/

Der Standort bleibt auf dem Gerät und wird für die Abfragen auf etwa 1 km gerundet.

## Quellen

- Messwerte, Vorhersage (MOSMIX), Radar (Komposit RV, 2 Stunden voraus) und amtliche Warnungen: [Deutscher Wetterdienst](https://www.dwd.de), abgerufen über [Bright Sky](https://brightsky.dev)
- DWD-Modell ICON (Wolkenschichten, gefühlte Temperatur, Schneedecke), Ensemble des ECMWF, UV-Index, Ortssuche und Luftqualität (CAMS): [Open-Meteo](https://open-meteo.com), CC BY 4.0
- Warnkarte: DWD, maps.dwd.de
- Satellitenbilder: Meteosat (MTG, GeoColour), © EUMETSAT, view.eumetsat.int
- Karte: [OpenFreeMap](https://openfreemap.org), © OpenMapTiles, © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, Darstellung mit MapLibre GL JS
- Himmelsrechnung: [Astronomy Engine](https://github.com/cosinekitty/astronomy), MIT. Sterne: HYG-Katalog, CC BY-SA 4.0. Mondkarte: Ruslan Kabatsayev aus LROC-Daten, CC BY-SA 4.0
- Schrift: Bricolage Grotesque, SIL Open Font License (schrift-LICENSE.txt)

Die Wettersymbole sind selbst gezeichnet.

## Fotos der Altstadt

Himmel und Kräne entfernt, Farben angepasst, zugeschnitten:

- dresden-tag-*.webp: [Dresden Skyline 03](https://commons.wikimedia.org/wiki/File:Dresden_Skyline_03.JPG) von Ad Meskens, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), die Bearbeitung steht unter derselben Lizenz
- dresden-nacht-*.webp: [Elberadweg-pano, Dresden Altstadt bei Nacht](https://commons.wikimedia.org/wiki/File:Elberadweg-pano-DSC06346_Dresden_Altstadt_bei_Nacht.jpg) von Kolossos, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

## Dateien

wetter.js (Ablauf und Anzeige), quellen.js (Abrufe), himmelbild.js (Startbild), karte.js (Regen, Wolken, Warnungen), symbole.js, sterne.js. Bei jeder Änderung die Fassung hochzählen: fassung.txt, meta fassung und ?v= in index.html.
