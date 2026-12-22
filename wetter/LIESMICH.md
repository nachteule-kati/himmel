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

Die Stadtansicht ist frei zusammengestellt, die Türme stammen aus der Himmel-App. Die Wettersymbole sind selbst gezeichnet.

## Dateien

wetter.js (Ablauf und Anzeige), quellen.js (Abrufe), himmelbild.js (Startbild), karte.js (Regen, Wolken, Warnungen), symbole.js, sterne.js. Bei jeder Änderung die Fassung hochzählen: fassung.txt, meta fassung und ?v= in index.html.
