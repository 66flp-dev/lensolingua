# LensoLingua Kartentrainer

Kleine Web-App zum Üben mit Karteikarten auf dem iPhone, auch ohne Internet. Sie gehört zum Sprachkurs LensoLingua.

Diese Seite enthält nur das Programm. Karten, Lernstand und Ergebnisse kommen aus dem Kurs, werden von Hand eingesetzt (Kopieren oder Datei) und bleiben auf dem Gerät. Der Trainer sendet nichts ins Internet.

- Adresse: https://66flp-dev.github.io/lensolingua/
- Installieren: in Safari öffnen, Teilen, „Zum Home-Bildschirm“

## Aufbau

| Datei | Aufgabe |
|---|---|
| `index.html`, `style.css`, `trainer.css` | Seite und Gestaltung |
| `sw.js`, `manifest.webmanifest` | Betrieb ohne Internet, Installation |
| `js/ablage.js` | Datenbank auf dem Gerät |
| `js/inhalt.js` | baut aus dem Kartenpaket die Übungen |
| `js/wire.js` | Austausch mit dem Kurs |
| `js/trainer.js` | Startseite, Austausch, Fehlerheft, Einstellungen |
| `js/app.js`, `js/fr-app.js` | Übungen, gemeinsam mit dem Kurs |
| `js/check.js`, `js/fr-check.js` | Prüfung der Antworten |
| `js/srs.js`, `js/fr-plan.js` | Wiederholungsplan |

Die Dateien werden aus dem Kurs gebaut. Bestandteile Dritter und ihre Lizenzen stehen in `LIZENZEN.txt`.
