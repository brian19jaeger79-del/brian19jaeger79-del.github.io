/* Neon Drift – Anschluss an den Spielserver für Online-Rennen. Erzeugt von nd-online/katalog.cjs.
   url    Adresse des Cloudflare-Dienstes, z. B. "wss://neon-drift-online.NAME.workers.dev/online". Leer = Online ist im Menü ausgeblendet
          (nur beim lokalen Test auf dem eigenen Computer sichtbar).
   offen  true = auch die Klassen in der Academy sehen „Online“ und können sich gegenseitig in private Räume einladen.
          false = nur Lehrkraft und Leute mit Einladungslink. Der freie Link /neon-drift/ ist davon unabhängig.
   build  muss zu online-strecken.json passen; beides schreibt katalog.cjs nach neuen Strecken oder Autos. */
window.ND_NET={
  url:"wss://neon-drift-online.mrjaeger.workers.dev/online",
  offen:true,
  protocol:2,
  build:"2bdca28bf221f485",
  courses:["Nachtstadt","Hafen","Autobahn","Industriegebiet","Bergstraße","Küstenstraße","Skyline-Bucht","Lichter von Münster","Burg Mondfall","Nullstadt","Sternenflut","Riviera del Sole"]
};
