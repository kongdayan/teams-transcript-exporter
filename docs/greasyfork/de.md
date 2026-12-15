## Teams Meeting Exporter

**Teams-Transkripte und SharePoint-Stream-Audio mit einem Klick exportieren — ohne Scrollen.** Markiere direkt die gewünschten Zeilen für **TXT / VTT / JSON** (optional nach Sprecher getrennt) und **M4A / WAV**-Audio — inklusive automatischer Erkennung, manueller Markierung und **KI-freundlicher Verlaufstabelle**.

1. Installiere [Tampermonkey](https://www.tampermonkey.net/), klicke oben auf **Dieses Skript installieren** und bestätige in Tampermonkey.
2. Lade die Teams-Besprechungszusammenfassung oder die Stream-Aufzeichnung neu und öffne das Transkript (auf Stream einmal abspielen oder aktualisieren, um den Audiostream zu laden).
3. Wähle **Transkript** und/oder **Audio** aus (Klick auf die Zeile öffnet Optionen wie **TXT / VTT / JSON**, **Nach Sprecher** und **M4A / WAV**) und klicke auf **Kombi-Export**.
4. **Auto-Erkennung & Manuell markieren**: Bereits exportierte Meetings bleiben still. Ältere, bereits gesicherte Aufnahmen lassen sich über **Bereits geladen? Als manuell markieren** abhaken.
5. **Tabellenseite (`🕒`)**: Durchsuche und filtere **Skript / Manuell**, kopiere per Klick eine Markdown-Tabelle (**Für KI kopieren**) oder exportiere **TXT / CSV**.

Fehlt **Bereit**, versuche **Exportieren**. Falls **Durch Scrollen erfassen** erscheint, pausiere die Wiedergabe und lass den Tab im Vordergrund.

![Helle und dunkle Oberfläche mit Kombi-Export und Auto-Erkennung](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![Eigenständige Verlaufstabelle mit KI-Kopie sowie TXT- und CSV-Export](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table.png)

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

Dateien und Verlaufsmetadaten entstehen ausschließlich lokal im Browser. Speichere nur Inhalte, die du behalten darfst. Videoexport und integrierte KI-Analyse sind geplant.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Unabhängiges Projekt ohne Verbindung zu Microsoft.
