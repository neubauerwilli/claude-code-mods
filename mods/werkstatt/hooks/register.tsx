import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Stueck, Tafel } from '../types'

// ---------------------------------------------------------------------------
// Tafel: sucht in einem Ordner nach Markdown-Dateien mit einer Zeile `status:` im Kopf
// und zeigt sie nach Status geordnet in einem Seitenfenster.
// ---------------------------------------------------------------------------

const PANE = 'werkstatt-tafel'
const TITEL = 'Tafel'

const tafel = atom({ plugin: 'werkstatt', key: 'tafel' } as const, { stuecke: [], ordner: '', stand: '', fehler: null }, {
  shape: 'tafel-2',
})
const ansicht = atom({ plugin: 'werkstatt', key: 'ansicht' } as const, 'offen')

// Was am nächsten am Ziel ist, steht oben. Unbekannte Status kommen danach, nach Alphabet.
const REIHENFOLGE = ['fertig', 'review', 'in arbeit', 'läuft', 'doing', 'offen', 'todo', 'idee']
const ERLEDIGT = new Set(['erledigt', 'online', 'done', 'archiv', 'veröffentlicht'])
const PRO_GRUPPE = 25
const MAX_DATEIEN = 500
const MAX_TIEFE = 5
const UEBERSPRINGEN = new Set(['node_modules', 'dist', 'build', 'vendor'])

const rang = (status: string): number => {
  const i = REIHENFOLGE.indexOf(status)
  return i === -1 ? REIHENFOLGE.length : i
}

export const lies = (datei: string, pfad: string): Stueck | null => {
  // Manche Dateien beginnen mit einem BOM, das würde den Kopf verdecken.
  const text = datei.replace(/^\uFEFF/, '')
  const kopf = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  const status = kopf === null ? undefined : /^status:[ \t]*["']?([^"'#\r\n]+)/m.exec(kopf[1] ?? '')?.[1]?.trim().toLowerCase()
  if (kopf === null || status === undefined || status === '') {
    return null
  }
  const teile = pfad.split('/')
  const name = (teile[teile.length - 1] ?? pfad).replace(/\.md$/i, '')
  const titel = /^#\s+(.+)$/m.exec(text.slice(kopf[0].length))?.[1]?.trim() ?? name.replace(/-/g, ' ')
  return { pfad, titel, status }
}

const sammle = async ($: EngineInterface, start: string): Promise<Stueck[]> => {
  const stuecke: Stueck[] = []
  let gelesen = 0
  const gehe = async (ordner: string, tiefe: number): Promise<void> => {
    const eintraege = await $.fs.list(ordner)
    for (const x of eintraege) {
      if (gelesen >= MAX_DATEIEN) {
        return
      }
      const pfad = `${ordner}/${x.name}`
      if (x.kind === 'file' && /\.md$/i.test(x.name)) {
        gelesen += 1
        const text = await $.fs.read(pfad).catch(() => null)
        const stueck = typeof text === 'string' ? lies(text, pfad) : null
        if (stueck !== null) {
          stuecke.push(stueck)
        }
      } else if (x.kind === 'dir' && tiefe < MAX_TIEFE && !x.name.startsWith('.') && !UEBERSPRINGEN.has(x.name)) {
        await gehe(pfad, tiefe + 1).catch(() => undefined)
      }
    }
  }
  await gehe(start, 0)
  return stuecke.sort((a, b) => a.titel.localeCompare(b.titel))
}

const auffrischen = async ($: EngineInterface): Promise<void> => {
  const gemerkt = await $.store.get('ordner')
  const ordner = (typeof gemerkt === 'string' && gemerkt !== '' ? gemerkt : await $.session.cwd())
    .replace(/\\/g, '/')
    .replace(/\/+$/, '')
  const stand = new Date(await $.clock.now()).toTimeString().slice(0, 5)
  const neu = await sammle($, ordner).then(
    (stuecke): Tafel => ({ stuecke, ordner, stand, fehler: null }),
    (fehler: unknown): Tafel => ({ stuecke: [], ordner, stand, fehler: String(fehler).slice(0, 200) }),
  )
  await update($, tafel, () => neu)
}

// Ohne offene Tafel liest der Mod keine Dateien.
const auffrischenWennOffen = async ($: EngineInterface): Promise<void> => {
  if ((await $.store.get('tafelOffen')) === true) {
    await auffrischen($)
  }
}

// ---------------------------------------------------------------------------
// Render-Signal: Klang, Hinweis und Systemmeldung, wenn ein langer Render fertig ist.
// ---------------------------------------------------------------------------

const RENDER = /remotion\s+render|npx\s+remotion|hyperframes\s+render|render[-_.]?\w*\.(mjs|cjs|js|ts|py)|\bffmpeg\b/i
const LANG_MS = 30_000

const melde = async ($: EngineInterface, text: string): Promise<void> => {
  $.ui.toast(text, { timeoutMs: 8000 })
  await $.ui.notify(text, { title: 'Render fertig' }).catch(() => undefined)
  await $.audio.play({ asset: 'sounds/fertig.wav' }).catch(() => undefined)
}

// Zählt Züge, damit ein Render im Hintergrund erst nach dem Zug meldet, der ihn gestartet hat.
const lauf: { zuege: number; hintergrundSeit: number | null } = { zuege: 0, hintergrundSeit: null }

const nachLauf = async (
  $: EngineInterface,
  befehl: string,
  imHintergrund: boolean,
  start: number,
  ran: { deny?: string; isError?: boolean },
): Promise<void> => {
  if (!RENDER.test(befehl) || ran.deny !== undefined) {
    return
  }
  if (imHintergrund) {
    lauf.hintergrundSeit = lauf.zuege
    return
  }
  const dauer = (await $.clock.now()) - start
  if (dauer >= LANG_MS) {
    const min = Math.max(1, Math.round(dauer / 60_000))
    void melde($, ran.isError === true ? `Render abgebrochen nach ${min} Min.` : `Render fertig nach ${min} Min.`)
  }
}

// ---------------------------------------------------------------------------
// Warte-Signal und Messzeile.
// ---------------------------------------------------------------------------

// Ab dieser Zugdauer meldet sich Claude, wenn es fertig ist: kurze Antworten bleiben still.
const WARTEN_AB_MS = 60_000
let zugStart = 0

const rufe = async ($: EngineInterface, text: string): Promise<void> => {
  $.ui.toast(text, { timeoutMs: 8000 })
  await $.ui.notify(text, { title: 'Claude wartet auf dich' }).catch(() => undefined)
  await $.audio.play({ asset: 'sounds/dran.wav' }).catch(() => undefined)
}

const mess: {
  kontext?: number
  fuenf?: number
  fuenfReset?: string
  woche?: number
  kontextGewarnt: boolean
  limitGewarnt: boolean
} = { kontextGewarnt: false, limitGewarnt: false }

const uhrzeit = (iso: string | undefined): string => {
  if (iso === undefined) {
    return '?'
  }
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '?'
    : d.toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' })
}

const kurz = (wert: unknown, laenge: number): string => {
  const text = typeof wert === 'string' ? wert : JSON.stringify(wert) ?? ''
  return text.length > laenge ? `${text.slice(0, laenge)} …` : text
}

// ---------------------------------------------------------------------------

export const register: Register = on => {

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'tafel',
      description: 'Tafel öffnen: /tafel, /tafel <Ordner> oder /tafel aus',
    })
    void auffrischenWennOffen($)
    $.clock.every(10 * 60_000, () => auffrischenWennOffen($))
    if ((await $.store.get('tafelOffen')) === true) {
      void $.ui.open({ id: PANE, title: TITEL })
    }

    return next(e)
  })

  // --- Tafel ----------------------------------------------------------------

  on('command.run', { command: 'tafel' }, async ($, e) => {
    const eingabe = e.args.trim().replace(/^["']|["']$/g, '')
    if (eingabe.toLowerCase() === 'aus') {
      await $.store.set('tafelOffen', false)
      await $.ui.close({ id: PANE }).catch(() => undefined)
      return { text: 'Tafel zu.' }
    }
    if (eingabe !== '') {
      // „hier“ heißt: wieder den Ordner nehmen, in dem Claude Code gerade läuft.
      await $.store.set('ordner', eingabe.toLowerCase() === 'hier' ? '' : eingabe)
    }
    await $.store.set('tafelOffen', true)
    void auffrischen($)
    await $.ui.open({ id: PANE, title: TITEL })
    return { text: 'Tafel offen.' }
  })

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const ran = await next(e)
    if (/\.md$/i.test(e.file_path)) {
      void auffrischenWennOffen($)
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const ran = await next(e)
    if (/\.md$/i.test(e.file_path)) {
      void auffrischenWennOffen($)
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const daten = await read($, tafel)
    const wahl = await read($, ansicht)
    const alle = [...new Set(daten.stuecke.map(s => s.status))].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b))
    const offene = alle.filter(s => !ERLEDIGT.has(s))
    const gewaehlt = wahl !== 'offen' && alle.includes(wahl) ? wahl : 'offen'
    const gruppen = gewaehlt === 'offen' ? offene : [gewaehlt]
    const zaehle = (status: string): number => daten.stuecke.filter(s => s.status === status).length
    const knopf = (wert: string, label: string): JSX.Element => (
      <Button
        key={`zeige-${wert}`}
        label={label}
        variant={wert === gewaehlt ? 'primary' : undefined}
        dimColor={wert !== gewaehlt}
        onPress={() => update($, ansicht, () => wert)}
      />
    )

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {knopf('offen', `Alles Offene ${daten.stuecke.filter(s => !ERLEDIGT.has(s.status)).length}`)}
          {alle.filter(s => s !== 'offen').map(s => knopf(s, `${s} ${zaehle(s)}`))}
        </Box>
        {daten.stand === '' && <Text dimColor>Lese den Ordner …</Text>}
        {daten.fehler !== null && <Text color="red">Lesen fehlgeschlagen: {daten.fehler}</Text>}
        {daten.stand !== '' && daten.fehler === null && daten.stuecke.length === 0 && (
          <Text dimColor>Keine Markdown-Datei mit einer Zeile „status:“ im Kopf gefunden. Anderer Ordner: /tafel mit dem Pfad.</Text>
        )}
        {gruppen.map(status => {
          const liste = daten.stuecke.filter(s => s.status === status)
          const gezeigt = liste.slice(0, PRO_GRUPPE)
          return (
            <Box key={`gruppe-${status}`} flexDirection="column">
              <Text bold>
                {status} <Text dimColor>{liste.length}</Text>
              </Text>
              {gezeigt.map(s => (
                <Text key={`s-${s.pfad}`}>{s.titel}</Text>
              ))}
              {liste.length > gezeigt.length && <Text dimColor>und {liste.length - gezeigt.length} weitere</Text>}
            </Box>
          )
        })}
        <Box flexDirection="row" gap={1}>
          <Button key="neu-laden" label="Neu laden" dimColor onPress={() => auffrischen($)} />
          {daten.stand !== '' && <Text dimColor>{daten.ordner}, Stand {daten.stand}</Text>}
        </Box>
      </Box>
    )
  })

  // --- Render-Signal -------------------------------------------------------

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const start = await $.clock.now()
    const ran = await next(e)
    await nachLauf($, e.command, e.run_in_background === true, start, ran)
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const befehl = String((e as { command?: unknown }).command ?? '')
    const hinten = (e as { run_in_background?: unknown }).run_in_background === true
    const start = await $.clock.now()
    const ran = await next(e)
    await nachLauf($, befehl, hinten, start, ran)
    return ran
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    lauf.zuege += 1
    if (lauf.hintergrundSeit !== null && lauf.zuege - 1 > lauf.hintergrundSeit) {
      lauf.hintergrundSeit = null
      void melde($, 'Der Render im Hintergrund ist durch.')
    }
    const result = await next(e)
    // Warte-Signal: ein langer Zug der Hauptschleife ist durch, du bist dran.
    if (e.agentId === undefined && zugStart > 0) {
      const dauer = (await $.clock.now()) - zugStart
      zugStart = 0
      if (dauer >= WARTEN_AB_MS) {
        void rufe($, `Claude ist fertig nach ${Math.max(1, Math.round(dauer / 60_000))} Min. Du bist dran.`)
      }
    }
    return result
  })

  // --- Warte-Signal: Claude braucht dich -------------------------------------

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      zugStart = await $.clock.now()
    }
    return next(e)
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    const frage = (e as { questions?: readonly { question?: string }[] }).questions?.[0]?.question ?? ''
    void rufe($, frage === '' ? 'Claude hat eine Frage an dich.' : `Frage: ${kurz(frage, 120)}`)
    return next(e)
  }).catch(($, e, next) => next(e))

  // --- Messzeile: Kontext und Limits über dem Eingabefeld ------------------

  on('session.measure', ($, e, next) => {
    mess.kontext = e.context.percent
    const fuenf = e.rateLimits.find(r => r.kind === 'five_hour')
    const woche = e.rateLimits.find(r => r.kind === 'seven_day')
    mess.fuenf = fuenf?.percentUsed
    mess.fuenfReset = fuenf?.resetsAt
    mess.woche = woche?.percentUsed
    if (mess.kontext !== undefined && mess.kontext >= 80 && !mess.kontextGewarnt) {
      mess.kontextGewarnt = true
      $.ui.toast(`Kontext zu ${mess.kontext} % voll. Bald eine neue Sitzung starten.`, { timeoutMs: 10_000 })
    }
    if (mess.fuenf !== undefined && mess.fuenf >= 90 && !mess.limitGewarnt) {
      mess.limitGewarnt = true
      $.ui.toast(`5-Stunden-Limit zu ${Math.round(mess.fuenf)} % verbraucht, frei ab ${uhrzeit(mess.fuenfReset)}.`, {
        timeoutMs: 10_000,
      })
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.props.hasSurvey || (mess.kontext === undefined && mess.fuenf === undefined)) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const farbe = (wert: number): string | undefined => (wert >= 85 ? 'red' : wert >= 70 ? 'yellow' : undefined)
    const teil = (name: string, wert: number | undefined, zusatz = ''): JSX.Element | null =>
      wert === undefined ? null : (
        <Text key={`m-${name}`} dimColor={farbe(wert) === undefined} color={farbe(wert)}>
          {name} {Math.round(wert)} %{zusatz}
        </Text>
      )

    return (
      <Box flexDirection="row" gap={2}>
        {teil('Kontext', mess.kontext)}
        {teil('5 Std.', mess.fuenf, mess.fuenfReset === undefined ? '' : `, frei ab ${uhrzeit(mess.fuenfReset)}`)}
        {teil('Woche', mess.woche)}
      </Box>
    )
  })
}
