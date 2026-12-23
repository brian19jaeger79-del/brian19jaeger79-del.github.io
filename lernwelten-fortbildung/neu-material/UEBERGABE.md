# Übergabe: Neues Startbild der Fortbildungsseite (Stand 23.12.2026)

Ziel: /lernwelten-fortbildung/ (Startbild intro.js, Unterseite index.html, vorbereitung/) optisch an die neue Lerngalaxie angleichen.
Erst als Testversion bauen, online stellen nur nach Brians Okay. Termin und Sperre (18.01.2027) sind schon umgestellt.

## Fertig in diesem Ordner
- **frau-komplett.mp4 und mann-komplett.mp4 (diese verwenden!)**: ganze Bewegung am Stück, 292 Bilder, 24 fps, in Echtzeit (1x) und synchron abspielen.
  1280x1472: obere Hälfte (736 px) = Farbe, untere Hälfte = Alpha-Maske; per WebGL zusammensetzen (läuft auch in Firefox).
  Clipwechsel sind schon weich eingerechnet, KEIN Schulterblick beim Mann (Brian fand ihn störend). Nur Position, Größe, Drehung steuert die Seite.
- szene-choreografie.py: Hauptschleife = Flugbahnen, Größen, Kamerazoom, Blitz (Zahlen 1:1 übernehmen). Planet baut sich in Bild 88-144.
- vorschau-szene.mp4: so soll es aussehen. planet-karte.webp + planet-vorschau.html: drehbarer WebGL-Planet, Regler B 0..1 baut ihn fertig.
- frau-/mann-1/2/3-*.mp4: nur Rohclips als Reserve.

## Fehlt noch (Nano Banana)
Weltraum-Hintergrund, sieben Symbole, vier Kartenbilder.

## Ablauf der Startseite
Überschrift, Termin, drehender halbfertiger Planet mit sieben Symbolen > Klick > Überschrift blendet aus, beide fliegen ein >
Rotstift löst Bauen aus > Planet fertig > beide drehen sich um > beide fliegen AUF DEN PLANETEN ZU, werden kleiner, tauchen ein > Kamera zoomt in den Planeten, heller Blitz > Unterseite.
Sichtbarer Knopf „Überspringen“, Klang wie bisher, prefers-reduced-motion beachten, auch Demo und mobil prüfen.
Danach: Lerngalaxie-Vorlage.zip auf neuen Stand bringen (noch vom 14.12.2026).
