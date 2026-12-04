# Projekt: Verbrecher-Stadt (Arbeitstitel)

Privates Spaß-Projekt von Vater und Kind. **Die beiden schreiben keinen Code.** Sie liefern Ideen, testen und geben Feedback. Du baust. Details zum Spiel stehen in `GAME.md` (dort auch der Fortschritt).

## So arbeiten wir
- Antworte auf Deutsch, kurz und ohne Fachchinesisch. Nach jedem Schritt: höchstens 5 Zeilen, was neu ist, plus **eine konkrete Test-Anleitung** ("Öffne die Seite, fahre zur Bank, tippe auf …").
- **Token sparen:** Dateien gezielt mit Edit ändern, nie komplett neu schreiben. Eine Datei höchstens etwa 300 Zeilen, sonst aufteilen. Keine Screenshot-Orgien; die Rückmeldung kommt vom Testen auf dem iPhone. Ein Browser-Check pro Meilenstein reicht.
- Immer nur **einen Schritt** aus `GAME.md` bearbeiten, dann committen (kurze deutsche Commit-Message) und den Haken in `GAME.md` setzen.
- Bei Unklarheit: eine kurze Rückfrage mit Vorschlag stellen, nicht raten und nicht lange diskutieren.
- Subagenten nur, wenn ausdrücklich verlangt (Stufe 3/4), und nacheinander, nicht parallel.

## Technik (fest)
- Reines HTML + JavaScript (ES-Module), **kein Build-Schritt**, läuft direkt auf GitHub Pages (Branch `main`, Ordner `/`).
- 3D mit **three.js**, lokal im Ordner `lib/` abgelegt (kein CDN). Einstieg: `index.html` und `js/main.js`.
- Module in `js/`: `world`, `player`, `car`, `npc`, `combat`, `police`, `shop`, `ui`, `input`, `save`.
- Grafik nur aus **einfachen Formen und Farben** (Roblox-Look, Low-Poly). Keine Modelle, keine großen Texturen.
- Fahrphysik: einfache Arcade-Physik, keine Physik-Engine.
- Speichern in `localStorage`.

## Steuerung (Desktop und Touch, automatisch erkennen)
- **Desktop:** Pfeiltasten oder WASD fahren und laufen, Maus zum Umsehen, Klick auf Gegner = Angriff, `E` = Aktion, `Esc` oder Menü-Button = Menü.
- **iPhone/iPad:** unten rechts Links/Rechts-Pfeil, Gas und Bremse/Rückwärts. Links unten virtueller Joystick zum Laufen. Oben links Menü (drei Punkte): Auto wechseln, Waffen, Shop, Taschen. Kontext-Button am Rand ("Auto öffnen", "Tresor", "Einsteigen"). **Tippen auf eine Figur = Angriff.**

## iOS-Regeln (immer beachten)
- Viewport-Meta, `touch-action: none`, Zoomen und Scrollen verhindern, Vollbild-Canvas.
- Pixel-Ratio auf höchstens 2 begrenzen, wenig Lichter und kaum Schatten, Objekte gleicher Art mit Instancing.
- Audio erst nach der ersten Berührung starten.
- FPS-Anzeige per Menü zuschaltbar.

## Inhalt
- Cartoon-Stil, **kein Blut**. Besiegte Figuren sind "K.O." und liegen kurz da.
- Öffentliches Repo: keine persönlichen Daten, keine Schlüssel, keine echten Marken (der Start-Wagen ist ein "Käfer-ähnlicher Kleinwagen").
