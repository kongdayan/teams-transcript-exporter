## Überblick

Exportieren Sie Besprechungstranskripte aus Microsoft Teams und SharePoint Stream als **TXT**, **WebVTT** oder **JSON** über eine elegante **Microsoft Fluent 2**-Symbolleiste — selbst wenn die integrierte Download-Schaltfläche nicht verfügbar ist.

- **Fluent 2 / Teams-Design**: Transluzente Acryl-Leiste, automatischer Hell-/Dunkelmodus, Live-Fortschrittsbalken und Ein-Klick-Minimierung.
- **6 Sprachen integriert**: Automatische Erkennung der Seiten- oder Browsersprache für **English, 简体中文, Français, Deutsch, 한국어, 日本語**, ohne manuelle Sprachauswahl.
- **100 % lokal & datenschutzfreundlich**: Die gesamte Verarbeitung erfolgt lokal im Browser. Es werden keine Besprechungsdaten hochgeladen.

## Verwendung

1. Öffnen Sie eine Teams-Besprechungszusammenfassung oder SharePoint-Stream-Aufzeichnung und wechseln Sie zum Tab **Transkript**.
2. Leeren Sie ggf. die Transkript-Suche. Pausieren Sie vor der DOM-Erfassung die Videowiedergabe und lassen Sie den Tab im Vordergrund.
3. Wählen Sie ein oder mehrere Formate (`TXT`, `VTT`, `JSON`) und klicken Sie auf **Exportieren**. Alle gewählten Dateien werden aus einem Erfassungslauf erstellt. Der Fortschritt wird live angezeigt und kann jederzeit abgebrochen werden.
   Ziehen Sie die Leiste am Griff mit sechs Punkten oder verschieben Sie das eingeklappte Symbol. Formate und Position werden lokal gespeichert.
4. Mit der Minimieren-Schaltfläche (`—`) lässt sich die Leiste bei Bedarf kompakt einklappen.

## Vollständigkeit & Formate

- Bevorzugt die nativen strukturierten Transkriptdaten von Teams; fällt andernfalls automatisch auf virtuelles Scrollen mit stabilen Eintrags-IDs, Vollständigkeits- und Reihenfolgeprüfung, langsamem Wiederholungsdurchlauf und Wiederherstellung der Scrollposition zurück.
- Unterstützt natives JSON und WebVTT (`text/vtt`) und führt bis zu 50 Seiten automatisch zusammen, mit HTTPS-/Hostprüfung und Schleifenerkennung. Lange Anfragen nutzen getrennte Zeitlimits und bis zu drei Wiederholungen bei vorübergehenden Fehlern.
- Die DOM-Erfassung pausiert in ausgeblendeten Tabs und läuft im Vordergrund weiter, mit Screen Wake Lock, falls verfügbar. Scheitert die Vollständigkeitsprüfung nach der Erfassung von Einträgen, ist ein ausdrücklich unvollständiger Export mit `-partial` möglich; nicht nach Abbruch, Besprechungswechsel, aktiver Suche oder laufender Videowiedergabe.
- Liefert die Seite keine Gesamtzahl, wird der Export ausdrücklich als `unverified` gekennzeichnet.
- **TXT** und **JSON** behalten Besprechungsereignisse bei; **VTT** enthält ausschließlich gesprochene Beiträge.

## KI-Installation & Links

- [GitHub-Repository & Releases](https://github.com/kongdayan/teams-transcript-exporter)
- [KI-Auto-Installationsanleitung (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [Problem melden](https://github.com/kongdayan/teams-transcript-exporter/issues)

## Haftungsausschluss

Exportieren Sie ausschließlich Inhalte, zu deren Zugriff und Aufbewahrung Sie berechtigt sind. Fügen Sie öffentlichen Issues niemals vertrauliche Transkripte, Cookies, Tokens oder signierte URLs hinzu. Bereitgestellt **WIE BESEHEN** unter der [MIT-Lizenz](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE) von **wild goose**; nicht mit der Microsoft Corporation verbunden oder von ihr unterstützt.
