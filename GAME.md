# GAME.md: Spielbeschreibung und Fortschritt

## Idee in einem Satz
Ein Singleplayer-Browserspiel (Roblox-Optik) in einer fiktiven Kleinstadt. Man startet mit einem einfachen Kleinwagen, macht Beute bei Banken, Läden und Juwelieren, kauft Autos, Waffen und Upgrades und muss dabei Polizei, böse NPCs, Hunger und Durst überleben. Wie ein Verbrecherleben, nur als Cartoon.

## Regeln und Entscheidungen
- **Welt:** fiktive Kleinstadt (klein anfangen, später erweitern), Fluss, später Berge, Seilbahn, Strand/Meer.
- **Auto:** Man kann nur **eigene** Autos öffnen ("Auto öffnen" erscheint in der Nähe). Fremde Autos klaut man, indem man den Fahrer K.O. schlägt. Geklaute Autos kann man verkaufen.
- **Waffen:** müssen erst besorgt (geklaut oder gekauft) werden. Ohne Waffe kein Überfall. Kämpfen = auf die Figur tippen (Desktop: klicken). Mehrfach tippen = mehrfach schießen, mit Auto-Zielen.
- **Geld:** Man trägt es in einer **Tasche mit festem Limit** (größere Taschen im Laden). Zuhause gibt es einen **Tresor**, dort ist das Geld sicher.
- **Tod** (durch Beschuss oder tiefen Sturz): alle Waffen weg **und** etwa 25 % des Geldes in der Tasche weg (Wert später einstellbar). Der Tresor bleibt unberührt. Danach Respawn zuhause.
- **Gefängnis:** Bei Festnahme verliert man die Waffen. Die Haftzeit kann man vorspulen.
- **Hunger und Durst:** zwei Anzeigen. Sind sie leer, wird man langsamer. Essen und Trinken kauft man in Läden, Trinkwasser gibt es auch an Quellen.
- **Polizei:** Fahndungslevel steigt bei Straftaten. Sieht die Polizei das Gesicht, wird man leichter verfolgt. Mit **Maske** wird man nicht erkannt.
- **NPCs:** sitzen in Autos und laufen herum. Manche sind gut, manche böse und greifen den Spieler an.
- **Läden:** Autohaus (Autos kaufen und verkaufen), Werkstatt (Upgrades), Waffenladen, Supermarkt (Essen, Trinken, Taschen, Masken, Schutzkleidung, Marken-Kleidung).
- **Überfälle:** Bank, Supermarkt, Juwelier. Beute ist Bargeld oder Ware, die man verkaufen kann.
- **Zeit:** Tag und Nacht, später Jahreszeiten.

## Fortschritt (immer nur einen Schritt auf einmal)

### Stufe 1: Kern (Tag 1)
- [x] 1. Projektgerüst: `index.html`, three.js lokal, leere Szene, läuft auf GitHub Pages
- [x] 2. Kleinstadt aus Blöcken: Straßen, Häuser, Boden
- [x] 3. Eingabe: Desktop und Touch, Kamera hinter dem Spieler
- [x] 4. Spielfigur läuft (Roblox-Figur aus Quadern)
- [x] 5. Eigenes Auto: "Auto öffnen", einsteigen, fahren, aussteigen
- [x] 6. Bank mit Waffe ausrauben, Geld in Tasche (Limit), Tresor zuhause
- [x] 7. Menü oben links (Waffen, Auto wechseln, Shop)
- [x] 8. Autohaus: Auto kaufen
- [x] 9. Tod und Respawn mit Verlust, Speichern in `localStorage`

### Stufe 2: Ausbau (Tag 2 und 3)
- [x] 10. Verkehr und Passanten als NPCs, gute und böse
- [x] 11. Kämpfen per Tippen, Auto-Zielen, K.O.
- [x] 12. Fremde Autos klauen, Auto verkaufen
- [x] 13. Polizei mit Fahndungslevel und Verfolgung, Maske, Gefängnis
- [x] 14. Supermarkt und Juwelier ausrauben
- [x] 15. Werkstatt: Auto-Upgrades, Waffenladen, Taschen kaufen
- [x] 16. Hunger und Durst, Quelle
- [x] 17. Tag und Nacht
- [x] 18. Fluss mit Brücke

### Stufe 3: Später, jeweils als kleiner Prototyp (ein Subagent pro Punkt)
- [x] Seilbahn über die Stadt (Gondel auf fester Linie, einsteigen und mitfahren)
- [x] Boote und Schiffe
- [x] Berge mit Fallschirm und Paraglider
- [x] Jahreszeiten (Optik: Herbst, Winter, Sommer)

### Stufe 4: Wunschliste, ganz später
- [ ] Flugzeuge und Flughafen
- [ ] Surfen (wechselnde Wellen)
- [ ] Skateboard und Skatepark
- [ ] Basketball
- [ ] Winter: Schlitten, Bäume fällen mit Axt, Schlittenmacher
- [ ] Sommer: Touristen, Drachen im Herbst
- [ ] Gesichtserkennung der Polizei feiner, Marken-Kleidung mit Werten

### Stufe 5: Korrekturen und Häuser
- [x] 19. Böse NPCs entschärft (Regler in `js/config.js`: Reichweite, Pause, Anzahl, Schaden)
- [x] 20. Häuser begehbar: Tür, Innenraum mit Bett (heilen), Kühlschrank (essen), Truhe (Beute), Ausgang; drinnen versteckt man sich vor der Polizei. 
- [x] 21. Auch Zuhause, Bank und alle Läden sind begehbar; ihre Funktion (Tresor, Überfall, Kaufen) ist drinnen am Tresen.

### Nächste Schritte (Vorschlag)
- [ ] Missionen und Story: Aufträge vom Hehler (z. B. "Hol Paket", "Fahr Kurier"), kleine Geschichte mit Zielen
- [ ] Polizei und Fahndung ausbauen: Roadblocks, Hubschrauber bei 5 Sternen, Verstecke (Häuser) nutzen, Bestechung
- [ ] Speichern ausbauen: mehrere Spielstände, Position merken, Export
- [ ] Sound: Motor, Schüsse, Sirenen, Musik (erst nach erster Berührung)
- [ ] Performance auf iPhone: Instancing prüfen, Sichtweite/Nebel, FPS testen, Pixel-Ratio
- [ ] Mehr Inhalt in Häusern: Möbel zufällig, Bewohner (NPC) drin, Alarmanlage

## Offene Ideen und Feedback
(Hier trägt Claude nach jedem Test das Feedback von Vater und Kind ein.)
* Stand: Stufe 1 bis 3 sind gebaut. Noch auf dem iPhone/iPad zu testen: Joystick, Kontext-Button, Menü scrollen, Flüssigkeit der FPS (Menü > FPS-Anzeige).
* Tipp zum Testen: Zuhause (Schublade) > Pistole > Bank überfallen > Geld im Tresor einzahlen.
