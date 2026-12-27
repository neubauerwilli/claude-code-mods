# Sieben Mods für Claude Code

Meine sieben Mods für Claude Code, auf Deutsch. Du kannst jeden einzeln installieren. Sie gehören zur Lektion „Hooks und Mods“ in [KI Kompass Plus](https://www.skool.com/ki-kompass-plus/about).

| Mod | Was er macht |
| --- | --- |
| `batterie` | Zeigt über der Eingabe, wie voll dein Kontext und dein Wochenlimit sind. Nur in der Claude-App. |
| `sparschranke` | Fragt dich, bevor Claude über Dienste wie Higgsfield, vidIQ oder OpenRouter etwas erzeugt, das Guthaben kostet. Unteragenten laufen nur, wenn Claude ihnen ein Modell gibt. |
| `werkstatt` | Spielt einen Ton, wenn Claude fertig ist oder auf dich wartet. Mit `/tafel` siehst du den Stand deiner Projekte neben dem Chat. |
| `hintergrund` | Bewegte Hintergründe für die Claude-App: Nacht und Gold, Galaxie, Polarlicht und Tiefsee. |
| `cache-keeper` | Zeigt, wie lange dein Cache noch warm ist, und fragt dich vor einem teuren Neustart. Von Nate Herk, von mir angepasst. |
| `goal-meter` | Zeigt als Balken, wie weit Claude mit deinem `/goal` ist. Von Nate Herk, von mir angepasst. |
| `kulissen` | Zehn weitere Hintergründe für die Claude-App, dazu ein Skill, mit dem dir Claude eigene baut. |

## Installieren

**In der Claude-App:** Klick im Code-Bereich neben dem Eingabefeld auf +, dann auf Plugins und auf „Marketplace hinzufügen“. Gib `neubauerwilli/claude-code-mods` ein und wähl die Mods aus, die du haben willst.

**Im Terminal:** Starte Claude Code und gib für jeden Mod eine Zeile ein:

```
/plugin install batterie --marketplace neubauerwilli/claude-code-mods
/plugin install sparschranke --marketplace neubauerwilli/claude-code-mods
/plugin install werkstatt --marketplace neubauerwilli/claude-code-mods
/plugin install hintergrund --marketplace neubauerwilli/claude-code-mods
/plugin install cache-keeper --marketplace neubauerwilli/claude-code-mods
/plugin install goal-meter --marketplace neubauerwilli/claude-code-mods
/plugin install kulissen --marketplace neubauerwilli/claude-code-mods
```

Bestätige mit `y` und starte danach eine neue Sitzung. Du brauchst eine aktuelle Version von Claude Code, mindestens 2.1.287.

Ein Mod ist Code und darf an deinem Rechner alles, was du auch darfst. Lass Claude ihn deshalb vorher lesen:

> Lies dir bitte den Code von https://github.com/neubauerwilli/claude-code-mods durch und erklär mir, was jeder Mod macht und worauf er Zugriff hat.

## Befehle

| Befehl | Mod | Was passiert |
| --- | --- | --- |
| `/hintergrund galaxie` | `hintergrund` | Wechselt den Hintergrund. Möglich sind gold, galaxie, polarlicht und tiefsee. |
| `/kulisse liste` | `kulissen` | Zeigt alle zehn Kulissen. `/kulisse regen` wechselt, `/kulisse aus` stellt das normale Aussehen wieder her. |
| `/tafel` | `werkstatt` | Öffnet die Tafel für den Ordner, in dem du gerade arbeitest. |
| `/tafel C:\Mein Ordner` | `werkstatt` | Nimmt einen anderen Ordner. `/tafel hier` wechselt zurück, `/tafel aus` schließt die Tafel. |
| `/freigabe 5` | `sparschranke` | Die nächsten fünf Aufträge laufen ohne Rückfrage. `/freigabe 0` nimmt das zurück. |
| `/keepwarm` | `cache-keeper` | Hält den Cache vier Stunden warm. Das verbraucht ein wenig von deinem Limit. `/keepwarm off` schaltet es aus. |
| `/board` | `cache-keeper` | Zeigt alle offenen Sitzungen an deinem Rechner. |
| `/goals` | `goal-meter` | Zeigt alle Aufgaben zu deinem Ziel. |

`cache-keeper` und `goal-meter` zeigen einige Texte auf Englisch, so wie im Original.

## So liest die Tafel deine Projekte

Die Tafel sucht im Ordner nach Markdown-Dateien, die oben eine Zeile `status:` haben:

```
---
status: in arbeit
---
# Neue Webseite für den Laden
```

Den Status bestimmst du selbst. Steht dort `erledigt`, `online`, `done`, `archiv` oder `veröffentlicht`, zählt das Projekt nicht mehr als offen.

## Was die Mods auf deinem Rechner tun

- Keiner der Mods schickt deine Daten an eine eigene Adresse im Internet.
- `/keepwarm` schickt kurze Anfragen an Claude, solange du es eingeschaltet hast.
- `cache-keeper` und `goal-meter` speichern ihren Stand unter `~/.claude/mods-data`. `cache-keeper` legt dort auch deine Übergaben ab, `goal-meter` liest das Ende des Chat-Protokolls deiner Sitzung.
- `werkstatt` liest Markdown-Dateien nur, solange die Tafel offen ist.
- Die `sparschranke` erkennt Dienste am Namen ihrer Werkzeuge. Sie ersetzt kein Ausgabenlimit beim Anbieter. Fehlt dir ein Werkzeug, ergänz es in `mods/sparschranke/hooks/register.ts`.

## 🎁 Geschenk: zehn Hintergründe

`kulissen` bringt zehn bewegte Hintergründe mit: loch, regen, seide, nordlicht, nebelwald, mondmeer, neonstadt, kirschbluete, wolkenmeer und goldfaden. Sie reagieren auf deine Maus. Vier davon haben einen leisen Ton, den du mit dem Lautsprecher oben in der Leiste einschaltest.

- Es kann immer nur ein Mod den Hintergrund bestimmen. Schalt `hintergrund` aus, bevor du `kulissen` nimmst.
- Die Kulissen laufen nur in der Claude-App und stellen den dunklen Modus ein.
- Das Schwarze Loch braucht eine schnelle Grafikkarte. Auf schwachen Rechnern siehst du ein Standbild.

Mit dem Skill baut dir Claude auch einen eigenen Hintergrund. Schreib einfach, was du sehen willst:

> Bau mir eine eigene Kulisse: ein ruhiger Bergsee im ersten Morgenlicht, leichter Nebel überm Wasser, Farben Blaugrau und zartes Orange.

## Lizenz

MIT, siehe [LICENSE](LICENSE). `cache-keeper` und `goal-meter` stammen aus [nateherkai/claude-code-mods](https://github.com/nateherkai/claude-code-mods), Copyright (c) 2026 Nate Herk, ebenfalls MIT. Seine Lizenz liegt in beiden Ordnern.
