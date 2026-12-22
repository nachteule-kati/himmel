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

## Ortsfotos

Himmel und Kräne entfernt, Farben angepasst, zugeschnitten:

- dresden-tag-*.webp: [Dresden Skyline 03](https://commons.wikimedia.org/wiki/File:Dresden_Skyline_03.JPG) von Ad Meskens, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), die Bearbeitung steht unter derselben Lizenz
- dresden-nacht-*.webp: [Elberadweg-pano, Dresden Altstadt bei Nacht](https://commons.wikimedia.org/wiki/File:Elberadweg-pano-DSC06346_Dresden_Altstadt_bei_Nacht.jpg) von Kolossos, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

## Dateien

wetter.js (Ablauf und Anzeige), quellen.js (Abrufe), himmelbild.js (Startbild), karte.js (Regen, Wolken, Warnungen), symbole.js, sterne.js. Bei jeder Änderung die Fassung hochzählen: fassung.txt, meta fassung und ?v= in index.html.
- berlin-tag-*.webp: [Berlin Mitte June 2023 01](https://commons.wikimedia.org/wiki/File:Berlin_Mitte_June_2023_01.jpg) von ArildV, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- berlin-nacht-*.webp: [Blick von der Fischerinsel auf Berlin](https://commons.wikimedia.org/wiki/File:Blick_von_der_Fischerinsel_auf_Berlin_-_Flickr_-_abbilder.jpg) von abbilder, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0)
- papstdorf-tag-*.webp: [Papstdorf-Blick-6](https://commons.wikimedia.org/wiki/File:Papstdorf-Blick-6.jpg) von SchiDD, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- fehmarn-tag-*.webp und fehmarn-abend-*.webp: [Fehmarn (28694161535)](https://commons.wikimedia.org/wiki/File:Fehmarn_(28694161535).jpg) und [Fehmarn (28694150125)](https://commons.wikimedia.org/wiki/File:Fehmarn_(28694150125).jpg) von Thomas Woodtli, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0)
- heringsdorf-tag-*.webp: [Heringsdorf, Germany (9)](https://commons.wikimedia.org/wiki/File:Heringsdorf,_Germany_-_panoramio_(9).jpg) von hh oldman, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- heringsdorf-nacht-*.webp: [Seebrücke Heringsdorf](https://commons.wikimedia.org/wiki/File:Seebr%C3%BCcke_Heringsdorf_(204453787).jpeg) von Ivan Záruba, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- volarice-tag-*.webp: eigene Aufnahme der Betreiberin, alle Rechte vorbehalten, nicht zur Weiterverwendung freigegeben

Bearbeitungen von Fotos unter CC BY-SA stehen unter derselben Lizenz. Neue Orte: Liste ORTB in himmelbild.js.
