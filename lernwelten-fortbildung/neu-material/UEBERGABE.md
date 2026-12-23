# Fortbildungsseite: Stand 24.12.2026 – neues Design ist ONLINE

Von Brian am 23.12.2026 freigegeben. Seite: /lernwelten-fortbildung/, Demo-Fassung: /demo/lernwelten-fortbildung/ (nutzt dieselben Bilder und Skripte, nur eigene index.html).

## Aufbau
- intro.js: Startbild. Vor dem Klick live per WebGL (Sterne, Planet, 3D-Titel aus bilder/titel-relief.webp, sieben Symbole). Nach dem Klick läuft der fertige Film
  bilder/szene-q.mp4 (Querformat 2112x1008, 60 B/s), szene-h.mp4 (Hochformat 900x1800) oder szene-q-klein.mp4 (langsame Geräte). Erstes Filmbild = Planetenstellung T=2, Zeitachse j = Bild bei 24 B/s (0..292).
- szenen.css / szenen.js: bewegte Kartenbilder (Galaxie, schwebender Planet, Kompass, Schloss); laufen nur, solange sichtbar.
- stil.css: gemeinsamer Look, auch für vorbereitung/.
- Reihenfolge der Seite: Vorab zu Hause > Vorlagen-Paket > B4 Geschenk > ganz unten Präsentation und Handouts. Alles ab „Vorlagen-Paket“ bis 18.01.2027 gesperrt (Vorschau: ?vorschau, aus: ?vorschau=aus).
- Bonus-Handout erscheint erst nach dem Codewort.

## Film neu rechnen
werkzeuge/1 bis 3 der Reihe nach (Pfade /tmp/w anpassen; braucht das Weltraumbild und frau-/mann-komplett.mp4). frau-/mann-komplett.mp4 sind die von Brian abgenommenen Bewegungen, ohne Schulterblick beim Mann.

## Lerngalaxie-Vorlage.zip neu bauen
`python3 _vorlagen/lerngalaxie-vorlage/bauen.py` nimmt den aktuellen Stand der Lerngalaxie, ersetzt Namen, Passwörter und Script-Adressen, prüft auf private Reste und
schreibt das ZIP (unter 30 MB halten). Texte der Vorlage (LIES-MICH, ANLEITUNG, Beispielklassen) liegen im selben Ordner. Das Google-Script `_vorlagen/Lerngalaxie-Script.gs`
kommt dabei auch ins Vorlagen-Paket.zip. Bonus-PDF: `bonus-handout.html` ändern, dann `handout.py`.
Nicht enthalten: Döner 1/2, TSST Lockdown, Romeo and Juliet (eigene Google-Scripts), Glühwein, Chroniken, Welt „Sternenschlacht“ (Star-Wars-Schiffe),
Live-Quiz (der Netlify-Server lässt nur Brians Adresse zu).

## Seite
- „Überspringen“ erscheint 5,5 Sekunden nach dem Klick, „Hier geht's los“ 2,5 Sekunden nach dem Film (szenen.js/.css).
- Startbereich und „Vorab zu Hause“ richten sich nach der Fensterhöhe. Titel oben: dieselben Shader wie im Startbild (szenen.js).
- Ton (von Brian am 24.12.2026 abgenommen, Stift = Variante B „Sternenstaub“): bilder/klang-weltraum.mp3 (Schleife vor dem Klick) und bilder/klang-szene.mp3 (ab dem Klick).
  Neu bauen: `python3 werkzeuge/klang-szene.py` (Pfade im Skript anpassen, `A` als Zusatz = andere Stift-Variante), als MP3 mit 128k (Szene) und 80k (Weltraum) nach bilder/,
  dann in intro.js die Nummer hinter .mp3?v= und in beiden index.html die Nummer hinter intro.js?v= erhöhen.
