#!/usr/bin/env python3
"""Rechnet bonus-handout.html zum PDF und zum Vorschaubild der Fortbildungsseite. Braucht playwright, pdftoppm, Pillow."""
import os, subprocess
from PIL import Image
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); Z = H + "/../../lernwelten-fortbildung/"
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto("file://" + H + "/bonus-handout.html"); g.wait_for_timeout(500)
    print("Höhe des Inhalts:", g.evaluate("document.body.scrollHeight"), "von", g.evaluate("document.body.clientHeight"))
    g.pdf(path=Z + "Bonus-Eure-eigene-Lerngalaxie.pdf", format="A4", print_background=True, prefer_css_page_size=True); b.close()
subprocess.run(["pdftoppm", "-r", "110", "-png", "-singlefile", Z + "Bonus-Eure-eigene-Lerngalaxie.pdf", "/tmp/bonus"], check=True)
Image.open("/tmp/bonus.png").convert("RGB").resize((580, 820), Image.LANCZOS).save(Z + "bonus.jpg", quality=86)
