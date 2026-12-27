---
name: kulissen
description: Bewegte Hintergründe für die Claude-App wechseln oder selbst bauen. Nutzen bei „Kulisse“, „Hintergrund für Claude“, „mach mir einen Hintergrund mit …“, „bau mir eine eigene Kulisse“, „anderer Look für die Claude-App“. Nicht für Hintergründe von Websites, Videos oder Folien.
---

# Kulissen

Der Mod `kulissen` bringt zehn Szenen mit. Dieser Skill hilft beim Auswählen und baut auf Wunsch eine eigene Szene.

## Wechseln

Die Befehle tippt der Mensch selbst: `/kulisse liste`, `/kulisse regen`, `/kulisse weiter`, `/kulisse aus`. Fragt jemand nach einer Empfehlung, nenn genau eine Kulisse mit einem Grund. Zum langen Lesen passen Goldfäden, Mondmeer und Nebelwald, weil die Mitte dort ruhig bleibt.

| Name | Bild | Ton |
| --- | --- | --- |
| loch | Schwarzes Loch mit glühender Scheibe | |
| regen | Tropfen auf der Scheibe, Stadtlichter dahinter | ja |
| seide | fließender Stoff in Kupfer und Violett | |
| nordlicht | Lichtvorhänge über Bergsee | |
| nebelwald | Tannen, Mond, Glühwürmchen | ja |
| mondmeer | offene See bei Vollmond | ja |
| neonstadt | Hochhäuser im Regen | ja |
| kirschbluete | Blütenäste, Berg, Abendlicht | |
| wolkenmeer | über den Wolken bei Sonnenuntergang | |
| goldfaden | goldene Lichtfäden auf Schwarz | |

## Eine eigene Kulisse bauen

1. **Skill `plugin-authoring` laden.** Er legt die Typen ab und sagt, in welchen Ordner der neue Mod kommt. Seine Datei `look.md` lesen.
2. **Idee klären.** Eine Frage reicht, wenn Motiv oder Stimmung fehlen. Hat der Mensch ein Bild als Vorbild, übernimm Stimmung, Farben und Aufteilung, nie eine fremde Figur, ein Logo oder das Bild selbst.
3. **Von der nächsten Szene ausgehen.** Die zehn Szenen liegen in `${CLAUDE_SKILL_DIR}/../../hooks/szenen/`. Welche welche Technik zeigt, steht in `references/bausteine.md`. Diese Datei vor dem Schreiben lesen.
4. **Eigener kleiner Mod.** Nie in den installierten Mod schreiben, ein Update würde das überschreiben. Der neue Mod braucht `plugin.json`, `hooks.json`, `register.tsx`, `make-colors.js` und `make-colors.d.ts` (aus `../../hooks/` kopieren), die Szene und ein Standbild als SVG. `register.tsx` aus diesem Mod kürzen: eine Kulisse, ein eigener Befehlsname.
5. **Prüfen.** `claude plugin validate <ordner>`. Die Ausgabe nennt je Szene die Rechenlast. Ziel: „runs on any GPU“. Steht dort „needs a fast GPU“, vereinfachen.
6. **Ansehen.** `scripts/vorschau.mjs` schreibt eine HTML-Seite, die die Szene im Browser zeigt (Aufruf steht im Kopf der Datei). Prüf ein Bild mit den Punkten unten, bevor du die Szene übergibst.
7. **Übergeben.** Sag dem Menschen, dass immer nur ein Mod den Hintergrund bestimmt. Für die eigene Kulisse gibt er vorher `/kulisse aus` ein.

## Daran erkennst du eine gute Kulisse

- Die Mitte ist ruhig und dunkel, dort steht der Text. Das Motiv sitzt am Rand oder oben rechts.
- Es gibt genau ein Motiv und zwei bis drei Farben.
- Die Bewegung ist langsam. Nichts blinkt öfter als dreimal in der Sekunde.
- Vorn, Mitte und hinten unterscheiden sich: vorn dunkler, hinten heller und blasser.
- Die Maus ändert etwas Kleines, das zum Motiv passt.
- Das Standbild sieht auch ohne Bewegung fertig aus.
- Farben der Oberfläche stammen aus dem Bild. Rot bleibt Fehler, Grün bleibt Erfolg.
