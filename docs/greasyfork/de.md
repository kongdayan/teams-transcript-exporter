## Teams Meeting Exporter

**Transkript ohne Scrollen herunterladen.** Auf unterstützten SharePoint-Stream-Seiten wird das Transkript vorbereitet, während das Video weiterläuft.

1. Installiere [Tampermonkey](https://www.tampermonkey.net/), klicke oben auf **Dieses Skript installieren** und bestätige in Tampermonkey.
2. Lade die Teams-Besprechungszusammenfassung oder die Stream-Aufzeichnung neu und öffne das Transkript.
3. Sobald **Bereit** erscheint, wähle **TXT** für Notizen, **VTT** für Untertitel oder **JSON** für Daten. Klicke auf **Exportieren**. Du kannst mehrere Formate gleichzeitig wählen.

Fehlt **Bereit**, versuche **Exportieren**. Falls **Durch Scrollen erfassen** erscheint, pausiere die Wiedergabe und lass den Tab im Vordergrund.

![TXT und VTT ohne Scrollen exportieren](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

### Anweisung für einen KI-Assistenten mit Browserzugriff

```text
Installiere Teams Meeting Exporter in meinem aktuellen Browserprofil.
Die Projektseite ist https://github.com/kongdayan/teams-transcript-exporter
Falls Tampermonkey fehlt, öffne über https://www.tampermonkey.net/ den offiziellen Erweiterungsshop
des Browsers und starte die Installation. Lass mich die Berechtigungen bestätigen.
Öffne https://greasyfork.org/de/scripts/593870-teams-transcript-exporter
Prüfe die Nummer 593870, den Autor wild goose und den Namen Teams-Transkript-Exporter.
Klicke auf „Dieses Skript installieren“ und schließe die Installation in Tampermonkey ab.
Vermeide Duplikate. Prüfe im Dashboard, dass genau eine Kopie aktiv ist, und nenne die Version.
Halte bei Einschränkungen an. Öffne keine Besprechungen und lade keine Transkripte herunter.
```

Die Dateien entstehen im Browser. Speichere nur Transkripte, die du behalten darfst. Audio- und Videoexport sowie KI-Analyse sind geplant.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Unabhängiges Projekt ohne Verbindung zu Microsoft.
