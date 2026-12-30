"""Baut Symbole und Manifeste der Arcade-Apps (siehe ../app.js).  Aufruf im Hauptordner:  python3 academy/arcade/app/bauen.py
Symbole entstehen aus academy/design/art/arcade-<id>.webp. Nach Änderungen ?v= der Symbole hier und in app.js erhöhen."""
import json, os
from PIL import Image, ImageChops
ORT = "academy/arcade/app/"
# id: Name, Kurzname, Beschreibung, Farbe oben, Farbe unten, Startfarbe (Hintergrund beim Öffnen), Ausrichtung
S = {
 "kometenritt": ("Kometenritt", "Kometenritt", "Bring den kleinen Kometen Juno durch die Kristallschlucht.", "#cfe6ff", "#eef7ff", "#dcecff", 0),
 "paper-garden": ("Paper Garden", "Paper Garden", "Englische Wörter auf Papierblüten zerschneiden.", None, None, "#dcecff", 0),
 "sternenhagel": ("Sternenhagel", "Sternenhagel", "Weltraum-Shooter mit Extrawaffen und riesigen Bossen.", "#bcd3ff", "#e6dcff", "#07071a", 1),
 "zuckersturz": ("Zuckersturz", "Zuckersturz", "Süßigkeiten stapeln und Reihen sprengen.", None, None, "#f6cfe0", 1),
 "station-schabernack": ("Station Schabernack", "Schabernack", "24 Räume voller Gemeinheiten.", "#c5eef0", "#eefafa", "#07071a", 0),
 "imbiss": ("Imbiss am Ende der Milchstraße", "Imbiss", "Kochen, Dach verteidigen, Imbiss ausbauen.", "#ffd9b8", "#fff1df", "#07071a", 0),
 "neon-drift": ("Neon Drift", "Neon Drift", "Straßenrennen mit Drift und Boost.", "#a9ecf5", "#e4dcff", "#050a12", 1),
 "sternenhof": ("Sternenhof", "Sternenhof", "Dein Bauernhof auf einem kleinen Planeten.", "#a9d8ff", "#e3f4ff", "#dcecff", 0),
}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def symbol(i, o, u):
    b = Image.open(f"academy/design/art/arcade-{i}.webp").convert("RGBA")
    if not o: return b.convert("RGB").resize((512, 512), Image.LANCZOS)
    g = Image.new("RGB", (1, 512)); O, U = rgb(o), rgb(u)
    for y in range(512): g.putpixel((0, y), tuple(round(a + (c - a) * y / 511) for a, c in zip(O, U)))
    g = g.resize((512, 512)); w = Image.new("RGBA", b.size, "white"); durchsichtig = b.getpixel((2, 2))[3] == 0
    n = 392; b = b.resize((n, n), Image.LANCZOS); p = ((512 - n) // 2,) * 2   # Platz am Rand: Android schneidet Symbole rund zu
    if durchsichtig: g.paste(b, p, b); return g
    weiss = Image.new("RGB", (512, 512), "white"); weiss.paste(b.convert("RGB"), p); return ImageChops.multiply(g, weiss)
for i, (name, kurz, text, o, u, start, frei) in S.items():
    im = symbol(i, o, u)
    for g in (180, 192, 512): im.resize((g, g), Image.LANCZOS).quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(f"{ORT}{i}-{g}.png", optimize=True)
    for art, url in (("", f"/academy/arcade/{i}/"), ("-lk", f"/academy/arcade/{i}/?lg")) + ((("-frei", f"/{i}/"),) if frei else ()):
        sym = [{"src": f"/{ORT}{i}-{g}.png?v=1", "sizes": f"{g}x{g}", "type": "image/png", "purpose": z} for g in (192, 512) for z in ("any", "maskable")]
        json.dump({"id": url, "name": name, "short_name": kurz, "description": text, "lang": "de", "start_url": url, "scope": url.split("?")[0], "display": "fullscreen",
                   "background_color": start, "theme_color": start, "icons": sym}, open(f"{ORT}{i}{art}.webmanifest", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
