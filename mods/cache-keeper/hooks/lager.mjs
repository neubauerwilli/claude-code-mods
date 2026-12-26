// Eigener Speicher statt $.store (Anpassung von Willi Neubauer). $.store hält alles in EINER Datei, die
// alle offenen Chats beschreiben. Ist sie einmal
// beschädigt, wirft jeder Zugriff einen Fehler und der Mod bleibt stumm. Hier hat jeder Eintrag
// seine eigene Datei: Eine kaputte kostet nur diesen Eintrag und wird weggeräumt.

const NAME = /^[A-Za-z0-9_.-]+$/

export function lager($, home) {
  const ordner = `${home || '.'}/.claude/mods-data/cache-keeper/lager`.replace(/\\/g, '/')
  const datei = (key) => {
    const name = String(key).replace(':', '__')
    if (!NAME.test(name)) throw new Error('ungültiger Schlüssel')
    return `${ordner}/${name}.json`
  }
  const weg = async (key) => {
    try {
      if (await $.fs.exists(datei(key))) await $.fs.remove(datei(key))
    } catch {
      // ein anderer Chat hat sie gerade offen: nächster Takt
    }
  }
  return {
    async get(key) {
      let text
      try {
        if (!(await $.fs.exists(datei(key)))) return undefined
        text = await $.fs.read(datei(key))
      } catch {
        return undefined
      }
      try {
        return JSON.parse(text)
      } catch {
        // nur Nullbytes sind sicher kaputt, alles andere kann ein halber Schreibvorgang sein
        if (text && !text.replace(/\0/g, '')) await weg(key)
        return undefined
      }
    },
    async set(key, wert) {
      try {
        await $.fs.write(datei(key), JSON.stringify(wert))
      } catch {
        // gesperrt: der nächste Takt schreibt wieder
      }
    },
    delete: weg,
    async keys() {
      try {
        const liste = await $.fs.list(ordner)
        return liste.filter((d) => d.kind === 'file' && d.name.endsWith('.json')).map((d) => d.name.slice(0, -5).replace('__', ':'))
      } catch {
        return [] // Ordner gibt es noch nicht
      }
    },
  }
}
