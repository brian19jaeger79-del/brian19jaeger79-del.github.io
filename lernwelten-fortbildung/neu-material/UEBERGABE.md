# Übergabe: Neues Startbild der Fortbildungsseite (Stand 23.12.2026)

Ziel: /lernwelten-fortbildung/ (Startbild intro.js, Unterseite index.html, vorbereitung/) optisch an die neue Lerngalaxie angleichen.
Erst als Testversion bauen, online stellen nur nach Brians Okay. Termin und Sperre (18.01.2027) sind schon umgestellt.

## Fertig in diesem Ordner
- frau-/mann-1-ankommen, 2-umdrehen, 3-losfliegen (.mp4): 8 s, 24 fps, 1280x1472. Obere Hälfte (736 px) = Farbe, untere Hälfte = Alpha-Maske.
  Im Browser per WebGL zusammensetzen (läuft auch in Firefox). Reihenfolge 1 > 2 > 3, Bild auf Bild passend.
- planet-karte.webp + planet-vorschau.html: drehbarer WebGL-Planet mit Bauplan-Hälfte; Regler B 0..1 baut ihn fertig.
- vorschau-szene.mp4: so soll der Ablauf aussehen. szene-choreografie.py: Zeiten, Größen, Flugbahnen daraus
  (Clips ca. 1,9-fach schnell; mann-2 nur bis Bild 88, dann weich ueberblenden in mann-3 HORIZONTAL GESPIEGELT ab Bild 6, damit er nach links zum Planeten fliegt; Hocke Bild 20-41 dreifach schnell; frau-3 beim Abflug um 34 Grad im Uhrzeigersinn drehen; Größe frau .40/.48, mann .40/.42).

## Fehlt noch (Nano Banana)
Weltraum-Hintergrund, sieben Symbole, vier Kartenbilder.

## Ablauf der Startseite
Überschrift, Termin, drehender halbfertiger Planet mit sieben Symbolen > Klick > Überschrift blendet aus, beide fliegen ein >
Rotstift löst Bauen aus > Planet fertig > beide drehen sich um > beide fliegen AUF DEN PLANETEN ZU, werden kleiner, tauchen ein > Kamera zoomt in den Planeten, heller Blitz > Unterseite.
Sichtbarer Knopf „Überspringen“, Klang wie bisher, prefers-reduced-motion beachten, auch Demo und mobil prüfen.
Danach: Lerngalaxie-Vorlage.zip auf neuen Stand bringen (noch vom 14.12.2026).
