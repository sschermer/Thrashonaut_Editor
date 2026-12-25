# Trashonaut Studio

[Einzelne HTML-Datei herunterladen](https://github.com/sschermer/Thrashonaut_Editor/releases/download/v0.1.0/Trashonaut-Studio.html) und in Chrome oder Edge öffnen. Keine Installation oder Netzwerkverbindung zum Spielen erforderlich. Eine Bildschirmbreite ab 1180 Pixeln ist empfehlenswert.

## Strecke bauen

- Mit dem Schrottplatz beginnen. Module links anklicken oder in die Ansicht ziehen. Oben am Namen ziehen zum Umordnen. Umschalt + Klick erweitert die Auswahl. Änderungen rechts betreffen die gesamte Auswahl.
- Gelbe Punkte ziehen. Der mittlere Punkt steuert die Wölbung relativ zum geglätteten Anstieg. Beim Ziehen der gemeinsamen Grenze ändert sich die Länge des linken Moduls. Umschalt gleicht die Länge rechts aus. Die erste Position bleibt fest.
- Die Android-Prüfung begrenzt Länge, Steilheit, Modulzahl und Weltwerte. Bei ungültigen Werten bleibt der letzte gültige Stand erhalten. Erst das Portal verschieben, falls das Ziel davor liegen würde.
- Mausrad zoomt, Ziehen im Gelände verschiebt den Ausschnitt. Über die Miniatur direkt navigieren. Strg + Z und Strg + Y wechseln den Bearbeitungsstand.
- Strg + S speichert eine JSON-Datei. Strg + O öffnet eine Strecke oder die Welt aus einem Bericht. Lokale Entwürfe und Sicherungen hängen von Dateipfad, Browser und dessen Speicherfreigabe ab.

## Testen

F5 startet. Leertaste spannen und lösen, Pfeile links und rechts steuern die Pedale, 1 bis 4 lösen Items aus. R wiederholt, P pausiert und Esc kehrt zurück. „Start hier“ setzt einen freien Start am Anfang des ausgewählten Moduls. In „Ausrüstung & Start“ zum Katapult zurückkehren. Die Spannung in Prozent gilt für das automatische Katapult.

Ausrüstungsprofile separat speichern. Das Laden akzeptiert auch JSON mit gear und special im Spielstandformat 2.5.2. Keine automatische Verbindung zum Handy. Drei Sondertechnikplätze bleiben auch bei Vollausstattung die Grenze.

Automatik mit 1, 10, 50 oder 100 Läufen nutzt aufsteigende Zufallswerte und eine einfache Steuerung bei einer virtuellen Breite von 1080 Spieleinheiten. Die Ergebnisse dienen dem Vergleich. Bildschirmbreite und Steuerung können Fundorte und Verlauf beeinflussen. Berichte enthalten Strecke, Profil, Messreihen und Landungen. Die Weite ist die größte erreichte Streckenposition einschließlich Startversatz. Bis zu 20 Flugbahnen werden überlagert.

## Android

In Trashonaut 2.5.2 fünfmal in den Einstellungen auf die Versionszeile tippen. Vorhandenen Entwurf vor dem Import als JSON sichern. Die vom PC übertragene JSON-Datei mit „Import“ öffnen und im Testmodus spielen. Umgekehrt im mobilen Editor „JSON exportieren“ wählen und am PC öffnen. Die offizielle Strecke und der Spielstand bleiben getrennt. Das Format unterstützt zunächst den Schrottplatz.

## Entwicklung

Neben diesem Repository den [Android-Stand 2.5.2](https://github.com/sschermer/Trashonaut/tree/1ce3fe19bcfd44f4384dfdcc29b821ac38884514) als android auschecken. Python 3.12 mit python build.py android ausführen. Die HTML-Datei enthält die Originalskripte für Strecke, Physik, Zeichnung, Klang und Spiel. Der Build pausiert die Spielschleife außerhalb von Testflügen. Der Browser nutzt eine Systemschrift. Für den Test Chrome und das Python-Paket playwright installieren und python smoke.py starten. Für weitere Veröffentlichungen Versionsnummer im Workflow und Downloadlink anpassen.
