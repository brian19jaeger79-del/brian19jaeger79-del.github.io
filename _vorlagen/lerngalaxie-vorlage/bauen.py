#!/usr/bin/env python3
"""Baut lernwelten-fortbildung/Lerngalaxie-Vorlage.zip aus dem aktuellen Stand der Lerngalaxie.

Aufruf (im Wurzelverzeichnis des Repos):   python3 _vorlagen/lerngalaxie-vorlage/bauen.py [Zielordner]
- nimmt nur die unten genannten Ordner, ersetzt Namen der Lernenden durch Fantasienamen (namen.json, Namen nur als Prüfsumme),
  die Lehrkraft durch „Herrn Muster“, Passwörter durch das Start-Passwort „lehrer“ und entfernt alle Script-Adressen,
- bricht ab, wenn danach noch etwas Privates drinsteht oder eine Ersetzung nicht mehr passt.
Texte der Vorlage (LIES-MICH, ANLEITUNG, klassen.js) liegen neben dieser Datei, das Google-Script ist _vorlagen/Lerngalaxie-Script.gs
(dasselbe steckt in lernwelten-fortbildung/Vorlagen-Paket.zip und wird dort mit ausgetauscht). Braucht ffmpeg und Pillow: Bilder und Ton werden etwas kleiner gerechnet,
damit das ZIP unter 30 MB bleibt (Grenze für Dateien im Claude-Chat, die auch mit der Gratis-Version sicher passt).
"""
import base64, hashlib, io, json, os, re, shutil, subprocess, sys, zipfile
from PIL import Image
HIER = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else "/tmp/lerngalaxie-vorlage-bau"
OUT = ZIEL + "/lerngalaxie-vorlage"; ZIP = R + "/lernwelten-fortbildung/Lerngalaxie-Vorlage.zip"

ORDNER = """academy academy-klassen abitur-lab arbeitsblatt-werkstatt assets blue christmas-carol circle-protocol doom-loop engineering-lab
exit-ticket fitness-test galaxie-v2 grand-theft-doener-3 grand-theft-doener-4 grand-theft-doener-5 grand-theft-doener-6 hoerverstehen ideen-board
lib operatoren-dojo peer-feedback qr-code randomizer schreibwerkstatt short-story-lab simple-past-quest slay-the-dragon sports-english statement-wand
talk-roulette tense-quest timer turnierplaner vokabel-duell welten whats-yours-is-mine wuerfel-workout zirkeltraining""".split()
# Live-Quiz der Grammatikseiten fehlt: Der Quiz-Server (Netlify) lässt nur brian19jaeger79-del.github.io zu, bei anderen liefe es nie.
# Nicht in der Vorlage: Räume mit eigenem Google-Script (Döner 1/2, TSST Lockdown, Romeo and Juliet), Kollegiums-Seiten, private Seiten
RAUS_RAEUME = ["grand-theft-doener-1", "grand-theft-doener-2", "lab-lockdown", "romeo-and-juliet", "the-vanishing-pattern"]   # letzter: braucht Brians gedrucktes Arbeitsblatt
# sternenhagel/klang/ (6 MB Musik) bleibt draußen, das Spiel nimmt dann seine einfache Melodie
RAUS = re.compile(r"""^(galaxie-v2/index\.html|galaxie-v2/assets/(chronik-der-lauren|grand-theft-gluehwein|lernwelten-fortbildung|the-vanishing-pattern|flug-\d(-klein)?)\.webp|lib/apps-script-werkzeuge\.gs|christmas-carol/voice/
  |academy/listening/|academy/arcade/ringdrift/|academy/arcade/sternenhagel/klang/|academy/design/schlacht\.js|academy/design/art/shop/w-schlacht-|academy/design/art/shop/bewegt/schlacht-
  |[a-z-]+/quiz-audio/|[a-z-]+/quiz(\.html|-client\.js|-music\.js|-podium\.js|-voice\.js|-qr\.js|-qr-LICENSE\.txt|-topics\.json)$|(abitur|engineering)-lab/fonts/|simple-past-quest/fonts/|[a-z-]+/site-qr\.svg)""".replace("\n  ", ""))
LABS = ["abitur-lab", "engineering-lab", "simple-past-quest", "tense-quest"]
TEXT = (".html", ".js", ".css", ".json", ".svg", ".txt", ".gs")

def lies(p): return open(p, encoding="utf8").read()
def schreib(p, t):
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf8", newline="\n").write(t)
def ers(t, alt, neu, n=1, wo=""):
    """genau n-mal ersetzen, sonst Abbruch"""
    k = t.count(alt)
    if k != n: sys.exit(f"ABBRUCH {wo}: {k} statt {n} Treffer für {alt[:90]!r}")
    return t.replace(alt, neu)
def rers(t, muster, neu, n=1, wo=""):
    t, k = re.subn(muster, neu, t, flags=re.S)
    if (n is None and not k) or (n is not None and k != n): sys.exit(f"ABBRUCH {wo}: {k} statt {n} Treffer für /{muster[:90]}/")
    return t

# ---------- Namen ----------
NAMEN = json.load(open(HIER + "/namen.json")); H = lambda w: hashlib.sha256(("lgv:" + w).encode()).hexdigest()[:12]
def karte(ordner):
    if ordner in ("simple-past-quest", "engineering-lab"): return {**NAMEN["kurse"], **NAMEN["abi"]}
    if ordner == "abitur-lab": return NAMEN["abi"]
    if ordner.startswith("grand-theft-doener") or ordner == "slay-the-dragon": return NAMEN["kurse"]
    if ordner == "tense-quest": return {k: v for k, v in NAMEN["abi"].items() if k != H("Mia")}   # Mia und Tom sind dort Lehrbuchfiguren
    return {}
BLOB = re.compile(r"[A-Za-z0-9+/=]{200,}")
def namen(t, M):
    if not M: return t
    teile, i = [], 0
    def tausch(s): return re.sub(r"(?<![\w^|/])([A-Z][A-Za-z]{1,9})(?![\w|])", lambda m: M.get(H(m[1]), m[1]), s)
    for m in BLOB.finditer(t): teile += [tausch(t[i:m.start()]), m[0]]; i = m.end()
    return "".join(teile) + tausch(t[i:])

def lehrkraft(t):
    for a, b in [("Zurück zu Mr. Jaeger's Lerngalaxie", "Zurück zur Lerngalaxie"), ("Mr. Jaeger's Lerngalaxie Academy", "Herrn Musters Lerngalaxie Academy"),
                 ("Mr. Jaeger's Lerngalaxie", "Meine Lerngalaxie"), ("Mr. Jaeger\\'s Lerngalaxie", "Meine Lerngalaxie"),
                 ("Herrn Jaegers", "Herrn Musters"), ("Herr Jaegers", "Herrn Musters"), ("Mr. Jaeger", "Mr. Muster"), ("Mr Jaeger", "Mr Muster"),
                 ("https://brian19jaeger79-del.github.io", "https://deinname.github.io"), ("brian19jaeger79-del.github.io", "deinname.github.io"),
                 ("GI24a", "10a"), ("GI24b", "10b"), ("GG24", "11a"), ("GG26", "10a"), ("gg 26 Englisch", "10 a Englisch")]: t = t.replace(a, b)
    return t

# ---------- Escape-Room-Inhalte (Base64 + XOR) ----------
PACK = re.compile(r'(window\.__PACK__\s*=\s*")([^"]+)(")')
def pack(t, f):
    m = PACK.search(t)
    if not m: return t
    k = re.search(r'function unpack\(p\)\{.*?k\s*=\s*"([^"]+)"', t)[1].encode(); x = lambda b: bytes(c ^ k[i % len(k)] for i, c in enumerate(b))
    neu = f(x(base64.b64decode(m[2])).decode("utf8")); json.loads(neu)
    return t[:m.start(2)] + base64.b64encode(x(neu.encode("utf8"))).decode() + t[m.end(2):]

# ---------- Einzelne Dateien ----------
EXEC = r'"https://script\.google\.com/macros/s/[\w-]+/exec"'
LADEN = """  /* Script-Adresse nachladen, falls die Seite sie nicht selbst einbindet */
  if (!window.LW_TOOLS_API && !document.querySelector('script[src*="tools-config.js"]')) { var cf = document.createElement("script"); cf.src = "/lib/tools-config.js"; (document.head || document.documentElement).appendChild(cf); }
"""
def kacheln(t, wo):
    for r in RAUS_RAEUME: t = rers(t, r'    \{ icon: "[^"]+", title: "[^"]+", info: "[^\n]*?href: "/' + r + r'/"[^\n]*\},\n', "", 1, wo)
    return t
def startseite(t):
    w = "index.html"; t = kacheln(t, w)
    t = rers(t, r'  \{ id: "kollegium".*?\n  \]\},\n', "", 1, w)
    t = ers(t, "// Katalog aus der Hauptseite", "// INHALT der Startseite: alle Reiter und Kacheln. Kurztext, Schlagworte und Bild einer Kachel stehen darunter in „portraits“.", 1, w)
    t = ers(t, '<div class="owner">Mr. Jaeger\'s</div>', '<div class="owner">Herrn Musters</div>', 1, w)
    t = ers(t, "TSST  ·  Sternzeit", "Sternzeit", 1, w); t = ers(t, "Link: brian19jaeger79-del.github.io/academy", "Link: eure-adresse.github.io/academy", 1, w)
    t = ers(t, "'grand-theft-gluehwein','hoerverstehen'", "'hoerverstehen'", 1, w); t = ers(t, "'lernwelten-fortbildung','operatoren-dojo'", "'operatoren-dojo'", 1, w)
    t = rers(t, r'  "/(grand-theft-gluehwein|lernwelten-fortbildung|grand-theft-doener-[12]|lab-lockdown|romeo-and-juliet|the-vanishing-pattern)/": \[[^\n]*\n', "", 7, w); t = ers(t, "'the-vanishing-pattern',", "", 1, w)
    t = ers(t, " und für Live-Quizze in der Klasse", "", 1, w); t = ers(t, "Spickzettel & Live-Quiz", "Spickzettel", 4, w); t = ers(t, ", mit Spickzettel und Live-Quiz", ", mit Spickzettel", 1, w); t = ers(t, " · früher Tense Quest", "", 1, w)
    # Kacheln bearbeiten: ohne Script vorerst nur auf diesem Gerät; das Script lernt die eigene Webseite kennen
    t = ers(t, "body:JSON.stringify(body)})", "body:JSON.stringify({site:location.origin,...body})})", 1, w)
    t = ers(t, "async function saveEdits(){\n const text=JSON.stringify(EDIT),", "async function saveEdits(){\n if(!toolsApi()){try{localStorage.setItem('lw-kacheln',JSON.stringify(EDIT))}catch(e){}return}\n const text=JSON.stringify(EDIT),", 1, w)
    t = ers(t, "try{await saveEdits();toast(okMsg);return true}", "try{await saveEdits();toast(toolsApi()?okMsg:'Gespeichert, vorerst nur auf diesem Gerät (für alle Geräte fehlt noch das Google-Script).');return true}", 1, w)
    return t
def gate(t):
    w = "lw-gate"; chk = hashlib.sha256(("lw-gate-check:" + hashlib.sha256(b"lw-gate:lehrer").hexdigest()).encode()).hexdigest()
    t = rers(t, r'var CHECK = "[0-9a-f]{64}";', f'var CHECK = "{chk}"; /* Start-Passwort: lehrer */', 1, w)
    # Hinweis nur für die Lehrkraft (Startseite, entsperrt), solange noch das Start-Passwort gilt
    t = ers(t, '  addEventListener("hashchange", check);\n', """  addEventListener("hashchange", check);
  /* Erinnerung auf der Startseite, solange noch das öffentlich bekannte Start-Passwort gilt (verschwindet mit dem neuen CHECK) */
  function startPw() {
    if (!ok || CHECK !== "%s" || !/^\\/(index\\.html)?$/.test(location.pathname) || !D.body) return;
    var n = D.createElement("div"); n.setAttribute("role", "status");
    n.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:2147480000;max-width:min(360px,calc(100vw - 28px));box-sizing:border-box;background:#fff6d6;color:#3b2c00;border:2px solid #e0a100;border-radius:16px;padding:14px 46px 14px 16px;font:15px/1.45 system-ui,sans-serif";
    n.innerHTML = '<b>⚠️ Hier gilt noch das Start-Passwort.</b> Jede Person kann es nachlesen. Sag Claude: „Ändere das Passwort meiner Lerngalaxie.“<button type="button" aria-label="Schließen" style="position:absolute;right:6px;top:6px;width:36px;height:36px;border:0;border-radius:50%%;background:#0000;color:inherit;font-size:17px;cursor:pointer">✕</button>';
    n.querySelector("button").onclick = function () { n.remove(); }; D.body.appendChild(n);
  }
  setTimeout(startPw, 1500);
""" % chk, 1, w)
    # Passwort zuerst, der Weg für Lernende nur klein darunter
    t = rers(t, r"<h2>Bereich für Lehrkräfte</h2>' \+\n.*?Einmal pro Gerät entsperren</div>' \+\n",
      "<h2>Eure Lerngalaxie</h2>' +\n      \"<p><b>Lehrkraft?</b> Passwort eingeben – dann öffnet sich eure Lerngalaxie mit allen Werkzeugen. Nur einmal pro Gerät nötig.</p>\" +\n", 1, w)
    t = ers(t, "📋 Satz kopieren</button></div>' +\n", "📋 Satz kopieren</button></div>' +\n      '<div class=\"lwg-sep\" style=\"margin-top:20px\">Ihr seid Lernende?</div>' +\n      '<a class=\"lwg-stu\" href=\"/academy/\" data-no-warp>🚀 Zur Lerngalaxie Academy</a>' +\n", 1, w)
    t = ers(t, 'if (mode === "all") return; try { inp.focus(); }', 'try { if (mode === "all" && window.matchMedia && matchMedia("(pointer:coarse)").matches) return; inp.focus(); }', 1, w)
    return t
SHARE = """<script src="/lib/qr.js"></script><script>/* Link und QR-Code zeigen immer die eigene Adresse */
(function(){var u=location.origin+location.pathname.replace(/index\\.html$/,""),c=document.getElementById("siteShareUrl");if(!c||!window.RoomQRCode)return;c.textContent=u;
var q=new RoomQRCode(-1,1);q.addData(u);q.make();var n=q.getModuleCount(),s=n+8,p="";for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))p+="M"+(x+4)+","+(y+4)+"h1v1h-1z";
var d="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+s+" "+s+'" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h'+s+"v"+s+'H0z"/><path d="'+p+'"/></svg>');
document.querySelectorAll('a[href="site-qr.svg"]').forEach(function(a){a.href=d});document.querySelectorAll('.shareQR img').forEach(function(i){i.src=d})})();</script>"""
def besonders(f, t):
    if f == "index.html": return startseite(t)
    if f == "lib/lw-gate.js":
        t = gate(t)
        t = ers(t, '"#lwGate .lwg-sep{', '"#lwGate .lwg-stu{display:inline-flex;align-items:center;gap:8px;border:2px solid #e7e0d3;color:#16284a;text-decoration:none;border-radius:14px;padding:9px 16px;font-weight:800;font-size:15px;background:#fff}#lwGate .lwg-stu:hover{border-color:#d8ad74}" +\n    "#lwGate .lwg-sep{', 1, f)
        return t
    if f == "warp-in.js":
        t = ers(t, r"var HOME = /^(https?:\/\/brian19jaeger79-del\.github\.io)?\/(index\.html)?(#[\w-]*)?$/i;", r"var HOME = /^\/(index\.html)?(#[\w-]*)?$/i, ORIGIN = location.origin;", 1, f)
        t = ers(t, "t.replace(/Mr. Jaeger's Lerngalaxie|Mr. Jaeger's Lerngalaxie|Lerngalaxie/g,", r"t.replace(/(?:[A-ZÄÖÜ][\wäöüß.']*\s){0,2}Lerngalaxie/g,", 1, f)
        t = ers(t, 'var h = a && a.getAttribute && a.getAttribute("href");\n', 'var h = a && a.getAttribute && a.getAttribute("href");\n    if (h != null && h.indexOf(ORIGIN + "/") === 0) h = h.slice(ORIGIN.length);\n', 1, f)
        t = rers(t, r"var api = window\.ER_API \|\| " + EXEC + ";", 'var api = window.ER_API || window.LW_TOOLS_API; if (!api) return;', 1, f)
        return ers(t, "(„← Mr. Jaeger's Lerngalaxie“,", "(„← Meine Lerngalaxie“,", 1, f)
    if f == "academy/track.js":
        t = rers(t, r"  var FALLBACK = " + EXEC + r";\n  if \(!window\.LW_TOOLS_API\) window\.LW_TOOLS_API = FALLBACK;\n", LADEN, 1, f)
        return ers(t, "    try { fetch(window.LW_TOOLS_API,", "    if (!window.LW_TOOLS_API) return;\n    try { fetch(window.LW_TOOLS_API,", 1, f)
    if f == "academy/arcade/core.js":
        t = rers(t, r"  var API = window\.ER_API \|\| " + EXEC + r";\n  var TOOLS = window\.LW_TOOLS_API \|\| " + EXEC + r";\n",
          LADEN + "  /* EIN Google-Script für alles: beide Adressen sind gleich. Ohne Script bleibt alles auf dem Gerät. */\n  var api = function () { return window.ER_API || window.LW_TOOLS_API || \"\"; }, tools = function () { return window.LW_TOOLS_API || window.ER_API || \"\"; };\n", 1, f)
        t = rers(t, r"call\(API \+", "call(api() +", None, f); t = rers(t, r"call\(TOOLS,", "call(tools(),", None, f)
        t = rers(t, r"  if \(DEMO\) window\.LW_TOOLS_API = TOOLS;[^\n]*\n", "", 1, f)
        t = ers(t, "function call(url, opt, ms) {\n", "function call(url, opt, ms) {\n    if (!/^https:/.test(url)) return Promise.reject(new Error(\"Dafür fehlt noch das Google-Script eurer Lehrkraft.\"));\n", 1, f)
        t = ers(t, '"Mr. Jaeger"', '"Lehrkraft"', 1, f)   # Name in der Bestenliste, wird beim Einrichten angepasst
        return rers(t, r',?\s*\["w\.schlacht"[^\]]*\]', "", 1, f)
    if f == "academy/design/look.js":
        t = rers(t, r"    schlacht: \{[^\n]*\n", "", 1, f); return ers(t, " (Die Welt „schlacht“ hat ihre Szene in schlacht.js.)", "", 1, f)
    if f == "academy/design/motion.js": return rers(t, r"const OWN = \{ schlacht: \[[^\]]*\] \}", "const OWN = {}", 1, f)
    if f == "academy/missionen.js": return kacheln(t, f)
    if f == "academy/index.html":
        t = ers(t, 'id="h1a">Mr. Jaeger\'s Lerngalaxie<', 'id="h1a">Herrn Musters Lerngalaxie<', 1, f)
        return ers(t, '<script src="/academy/academy.js"></script>', '<script src="/lib/tools-config.js"></script>\n<script src="/er-config.js"></script>\n<script src="/academy/academy.js"></script>', 1, f)
    if f == "lib/lw-kit.js":
        t = ers(t, '<a href="/lib/apps-script-werkzeuge.gs" target="_blank">apps-script-werkzeuge.gs</a>', '<a href="/apps-script/lerngalaxie.gs" target="_blank">lerngalaxie.gs</a>', 1, f)
        return ers(t, "JSON.stringify(Object.assign({ action }, payload))", "JSON.stringify(Object.assign({ action, site: location.origin }, payload))", 1, f)
    if f == "lib/lw-verbund.js": return ers(t, "JSON.stringify(Object.assign({ action: action }, payload))", "JSON.stringify(Object.assign({ action: action, site: location.origin }, payload))", 1, f)
    if f == "academy-klassen/index.html":   # ohne Script verständlich sagen, was fehlt
        return ers(t, 'const $ = (id) => document.getElementById(id), esc = LW.esc;\n', 'const $ = (id) => document.getElementById(id), esc = LW.esc;\n{ const roh = LW.toolsRaw; LW.toolsRaw = (...a) => window.LW_TOOLS_API ? roh(...a) : Promise.reject(new Error("Dafür fehlt noch das Google-Script. Sag Claude: „Hilf mir, mein Lerngalaxie-Script einzurichten.“")); }\n', 1, f)
    if f == "hoerverstehen/index.html": return ers(t, "Dein Projekt <b>„Herr Jaegers Lerngalaxie“</b> öffnen", "Dein Projekt mit dem <b>Lerngalaxie-Script</b> öffnen", 1, f)
    d, _, n = f.partition("/")
    if d in LABS and d != "tense-quest" and "fonts/" in t: t = re.sub(r"(?<![\w/])(\./)?fonts/(?=[\w-]+\.woff2)", "/tense-quest/fonts/", t)
    if d in LABS:
        if n == "index.html":
            t = ers(t, "<script>document.getElementById('siteShareCopy')", SHARE + "<script>document.getElementById('siteShareCopy')", 1, f)
            t = ers(t, '<a class="btn btnLight" href="quiz.html">⚔️ Play live</a>', "", 1, f)
            t = ers(t, '<img src="site-qr.svg"', "<img", 1, f); return ers(t, 'aria-hidden="true">J</span>', 'aria-hidden="true">M</span>', 1, f)
    return t
def zugaenge(t):
    """Escape Rooms: Start-Passwort lehrer, Lehrercode SKIP"""
    for n, w in (("TEACHER_PIN", "lehrer"), ("DEFAULT_PW", "lehrer"), ("SKIP_CODE", "SKIP"), ("DEFAULT_SKIP", "SKIP")):
        t = re.sub(r'\b(const |,)' + n + r'="[^"]*"', lambda m: m[1] + n + f'="{w}"', t)
    t = re.sub(r'\b(START_HASH|DEFAULT_PUB)="[0-9a-f]+"', r'\1=""', t)   # Prüfsummen des echten Passworts bleiben draußen
    return t
def ton(q, z, *wie): subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", q, "-map_metadata", "-1", *wie, z], check=True)
def bild(q, z, f):
    n = os.path.getsize(q); shutil.copyfile(q, z)
    if n < 25000 or "/gemaelde/" in f: return
    im = Image.open(q)
    if getattr(im, "is_animated", False): return
    im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
    if "/rahmen/" in f: im = im.resize((1600, 1600), Image.LANCZOS)
    o = io.BytesIO(); im.save(o, "WEBP", quality=64, alpha_quality=80, method=5)
    if o.tell() < n * .92: open(z, "wb").write(o.getvalue())

def main():
    shutil.rmtree(OUT, ignore_errors=True); fs = ["index.html", "timer-widget.js", "warp-in.js", ".nojekyll"]
    for d in ORDNER:
        for r, _, x in os.walk(f"{R}/{d}"): fs += [os.path.relpath(f"{r}/{n}", R) for n in x]
    for f in sorted(fs):
        if RAUS.match(f): continue
        q, z = f"{R}/{f}", f"{OUT}/{f}"; os.makedirs(os.path.dirname(z), exist_ok=True)
        if f in ("academy/klassen.js",): schreib(z, lies(HIER + "/klassen.js")); continue
        if f == "lib/tools-config.js": schreib(z, lies(HIER + "/tools-config.js")); continue
        if f.startswith("academy/abi-simulator/audio/"): ton(q, z, "-ac", "1", "-ar", "24000", "-b:a", "32k"); continue   # Sprache
        if f.endswith(".webp"): bild(q, z, f); continue
        if not f.endswith(TEXT) or f == "lib/jspdf.umd.min.js" or f.startswith("lib/extern/"): shutil.copyfile(q, z); continue
        M = karte(f.split("/")[0]); fertig = lambda t: lehrkraft(namen(t, M))
        t = fertig(besonders(f, lies(q)))
        if f.endswith("index.html"): t = zugaenge(t)
        schreib(z, pack(t, fertig))
    schreib(OUT + "/er-config.js", lies(HIER + "/er-config.js")); schreib(OUT + "/apps-script/lerngalaxie.gs", lies(R + "/_vorlagen/Lerngalaxie-Script.gs"))
    for n in ("LIES-MICH.txt", "ANLEITUNG-FUER-CLAUDE.txt"): schreib(f"{OUT}/{n}", lies(f"{HIER}/{n}"))
    pruefen()
    if os.path.exists(ZIP): os.remove(ZIP)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for r, ds, x in sorted(os.walk(OUT)):
            for n in sorted(x): p = f"{r}/{n}"; z.write(p, os.path.relpath(p, ZIEL))
    paket = R + "/lernwelten-fortbildung/Vorlagen-Paket.zip"; alt = zipfile.ZipFile(paket); teile = [(i, alt.read(i)) for i in alt.infolist()]; alt.close()
    neu = open(R + "/_vorlagen/Lerngalaxie-Script.gs", "rb").read()
    raum = open(R + "/_vorlagen/escape-room/index.html", "rb").read(); inhalt = dict((i.filename, d) for i, d in teile)
    tausch = {"Lerngalaxie-Script.gs": neu, "escape-room-vorlage/index.html": raum}
    if any(inhalt[n] != d for n, d in tausch.items()):
        with zipfile.ZipFile(paket, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for i, d in teile: z.writestr(i.filename if i.filename in tausch else i, tausch.get(i.filename, d), zipfile.ZIP_DEFLATED)
        print("Script und Raum im Vorlagen-Paket ausgetauscht")
    print("fertig:", ZIP, round(os.path.getsize(ZIP) / 1e6, 1), "MB")

def pruefen():
    schlecht = []; alle = {**NAMEN["kurse"], **NAMEN["abi"]}
    verboten = re.compile(r"AKfycb|brian19|(?<![a-z])Jaeger|Jäger(?!s|n| feuern)|gg26-|gi26-|gg24-|gi24a-|\bG[GI]2[46]", re.I)
    for r, _, x in os.walk(OUT):
        for n in x:
            p = f"{r}/{n}"; f = os.path.relpath(p, OUT)
            if not f.endswith(TEXT) or f == "lib/jspdf.umd.min.js" or f.startswith("lib/extern/"): continue
            t = lies(p); m = PACK.search(t)
            if m:
                inhalt = []; pack(t, lambda s: (inhalt.append(s), s)[1]); t = PACK.sub("", t) + inhalt[0]
            t = BLOB.sub(" ", t)
            for m in verboten.finditer(t):
                stelle = t[max(0, m.start() - 40):m.end() + 40]
                if re.search(r'jaeger(TenseQuest|EngineeringLab|AbiturLab|PastQuest|s-escaperooms)|Brian Jaeger\b', stelle, re.I): continue
                schlecht.append((f, stelle))
            if karte(f.split("/")[0]):
                for m in re.finditer(r"(?<![\w^|/])([A-Z][A-Za-z]{1,9})(?![\w|])", t):
                    if H(m[1]) in karte(f.split("/")[0]): schlecht.append((f, m[0]))
    for s in schlecht[:60]: print("!!", *s)
    if schlecht: sys.exit(f"ABBRUCH: {len(schlecht)} private Stellen gefunden")
if __name__ == "__main__": main()
