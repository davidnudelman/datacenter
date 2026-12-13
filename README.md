# Datacenter Manager · Campus Edition

[Jetzt spielen](https://ipcjk.github.io/datacenter/) · [Handbuch](https://ipcjk.github.io/datacenter/SPIELERHANDBUCH.html) · [Player guide](https://ipcjk.github.io/datacenter/PLAYERGUIDE.html)

![Isometrische Ansicht des Alpenparks](campus.png)

Baue und betreibe ein Rechenzentrum. Verbinde Server mit Strom und Kühlung, vermiete Kapazität und halte deine Infrastruktur im Störfall am Laufen.

- Drei Standorte mit verschiedenen Kostenstrukturen und Zielen
- Isometrische Kamera, klassische Draufsicht, Tastatur- und Touchsteuerung
- Lastpfade für freie Racks, Folgeaufträge und sechs Forschungsprojekte
- Ausgestatteter Start, leeres Grundstück und geführtes Tutorial
- Acht lokale Spielstände, zwei automatische Monatsstände und JSON-Transfer
- Deutsch und Englisch, umschaltbar unter Optionen · English and German, switchable in Options

## Lokal spielen

Öffne `index.html` direkt im Browser. Die Einzeldateien `datacenter.html` und `datacenter.min.html` enthalten auch Schriften und Spielhilfe. Der Spielstand liegt im Browser. Vor einem Wechsel der Adresse oder des Geräts in „Spielstände“ als JSON exportieren und anschließend importieren.

## Entwicklung

`index.html` lädt die Dateien im Ordner `src/` in fester Reihenfolge. `simulation.js` enthält das Netzmodell, Verträge, Störungen und die klassische Draufsicht. `campus.js` verwaltet den Standort, Lastpfade und Forschung. `art.js` und `view.js` zeichnen den Campus. `interface.js`, `input.js`, `audio.js` und `style.css` bilden die Bedienoberfläche. `i18n.js` übersetzt die Anzeige beim Rendern, `i18n-en.js` enthält das englische Wörterbuch (deutscher Text als Schlüssel, `{}` für Laufzeitwerte).

Für das Spiel sind keine Installation und kein Server nötig. Für die Entwicklung mit Node.js stehen folgende Befehle bereit.

```sh
npm install --no-save esbuild playwright
node tools/offline.cjs
node tests/play.cjs
```

Der Test nutzt lokal installiertes Chrome. Mit der Umgebungsvariable `EDGE=1` verwendet er Edge.

## Herkunft

Campus Edition von [Niklas](https://github.com/niklasxi/datacenter) auf Basis des Originalspiels von Joerg Kost und Erik Kost. Das [klassische Handbuch](Handbuch-Klassik.html) dokumentiert die ursprüngliche Fassung. Der aktuelle Einstieg steht im [Campus-Handbuch](SPIELERHANDBUCH.html).

Schriften unter SIL Open Font License 1.1 · [Manrope](fonts/manrope-LICENSE.txt) und [IBM Plex Mono](fonts/plex-LICENSE.txt).