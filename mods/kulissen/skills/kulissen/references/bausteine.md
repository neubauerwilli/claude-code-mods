# Bausteine für Szenen

## Welche Szene zeigt welche Technik

| Du brauchst | Schau in |
| --- | --- |
| Tiefe durch Schichten, Dunst dazwischen | `nebelwald.ts`, `wolkenmeer.ts` |
| Wasser mit Perspektive und Lichtstraße | `mondmeer.ts` |
| Spiegelung in einem See oder auf nasser Straße | `nordlicht.ts`, `neonstadt.ts` |
| Licht, das weich leuchtet und fließt | `nordlicht.ts` (Vorhänge), `goldfaden.ts` (Linien) |
| Glänzende Oberfläche | `seide.ts` |
| Brechung durch Tropfen oder Glas | `regen.ts` |
| Viele kleine Dinge, die treiben | `kirschbluete.ts` (Blütenblätter), `nebelwald.ts` (Glühwürmchen) |
| Echter Raum mit gebogenen Strahlen | `loch.ts` (teuer) |
| Häuser, Fenster, Reklame | `neonstadt.ts` |

## Gerüst

Jede Datei steht für sich, denn eine Szene darf nur aus `claude-code/shader` importieren. Alle Szenen teilen diesen Anfang:

- `lage.arbeit` ist 1, solange Claude arbeitet, sonst 0. Der Übergang läuft weich von selbst. Nutz ihn für etwas mehr Licht oder Tempo.
- `korn` ist eine Zufallstextur, die einmal gerechnet wird. `rausch(p)` liest daraus weiches Rauschen.
- `q` ist der Ort im Bild: Mitte 0, Höhe von -0.5 bis 0.5, Breite nach Seitenverhältnis. `y` zeigt nach oben.
- Zum Schluss `1 - exp(-c * 1.5)`, damit nichts ausbrennt, und ein Hauch Rauschen gegen Farbstreifen.

## Fallen

- **Zufall in Schleifen:** Hol ihn mit `korn.at(vec2(i * 5 + 3, 3))`. `hash(vec2(i, 3))` mit fester Laufnummer rundet auf manchen Grafikkarten zu null, dann liegen alle Lichter übereinander.
- **Vektoren benennen:** `vec3(a * b)` statt `a * b`, wenn das Ergebnis weiter als Vektor gebraucht wird, auch als Argument einer eigenen Funktion.
- **Rechenlast:** Rauschen in Schleifen ist am teuersten. Erst Durchläufe senken, dann Lagen. Bis etwa 2.000 Schritte läuft eine Szene fast überall.
- **Spitze Zacken in Wolken** entstehen durch `abs()`. Runde Kuppen macht `1 - (2n - 1) * (2n - 1)`.
- **Tropfen wie Steine** entstehen, wenn sie nur heller sind. Ein Tropfen dreht das Bild dahinter um: oben dunkel, unten hell, dazu ein kleiner Glanzpunkt.
- **Pfad der Szene:** Er muss als Text im Element `Shader` stehen. Kommt er aus einer Liste, erscheint nur das Standbild.
