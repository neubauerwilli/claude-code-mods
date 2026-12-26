import type { EngineInterface, Register } from 'claude-code'

// ---------------------------------------------------------------------------
// Sparschranke
// 1. Kosten: Bevor Claude über einen verbundenen Dienst (Higgsfield, vidIQ, OpenRouter
//    und ähnliche) etwas erzeugt, fragt der Mod dich. Mit /freigabe 5 laufen die
//    nächsten fünf Aufträge ohne Rückfrage.
// 2. Modelle: Ein Unteragent ohne `model` läuft auf dem teuren Hauptmodell. Solche
//    Aufrufe gehen zurück an Claude, bis ein Modell gesetzt ist.
// ---------------------------------------------------------------------------

// Diese Agent-Typen erben das Hauptmodell. Eigene Agenten bleiben frei, sie können ihr
// Modell in ihrer Datei festlegen.
const ERBT_HAUPTMODELL = new Set(['', 'general-purpose', 'claude', 'Plan'])

const AGENT_SPERRE =
  'Sparschranke: Agent ohne `model`. Setz `model` ausdrücklich und ruf erneut auf. ' +
  'haiku für Mechanisches (suchen, auflisten, umwandeln), sonnet für Recherche und normalen Code, ' +
  'opus für schwierige Aufgaben und das letzte Gegenlesen.'

// Werkzeugnamen, hinter denen üblicherweise eine bezahlte Generierung steht. Fehlt dir einer: hier ergänzen.
export const KOSTET =
  /^mcp__.+__(?:[a-z0-9]+_)?(generate[-_][\w-]+|(image|voiceover|audio|sound_effect)_generate|upscale_\w+|media_upscale|motion_graphics|motion_control|video_motion_control|video_lip_sync|edit_media|refine_thumbnail|analyze_video|outpaint_image|remove_background|reframe|dubbing|voice_change|create_voice\w*|execute_preset|send-batch|ads_studio_generate|ai_influencer_generate|gpu_generate|gpu_rent|gpu_rental_generate|gpu_job_start|scene_builder_3d_generate_\w+)$/i

const KOMMANDOZEILE = /\bhiggsfield(\.exe)?\s+(generate|image|video|audio|upscale|reframe|soul)\b/i

const ABGELEHNT =
  'Sparschranke: nicht freigegeben. Sag zuerst, was du erzeugen willst und was es kostet, und warte auf ein Ja. ' +
  'Mehrere Aufträge lassen sich mit /freigabe <Anzahl> auf einmal freigeben.'

const JA = 'Ja, erzeugen'

const kurz = (wert: unknown, laenge: number): string => {
  const text = typeof wert === 'string' ? wert : (JSON.stringify(wert) ?? '')
  return text.length > laenge ? `${text.slice(0, laenge)} …` : text
}

const objekt = (wert: unknown): Record<string, unknown> =>
  typeof wert === 'object' && wert !== null ? (wert as Record<string, unknown>) : {}

const verbraucheFreigabe = async ($: EngineInterface): Promise<number | null> => {
  const rest = Number((await $.store.get('freigabe')) ?? 0)
  if (!(rest > 0)) {
    return null
  }
  await $.store.set('freigabe', rest - 1)
  return rest - 1
}

const darf = async ($: EngineInterface, frage: string): Promise<boolean> => {
  const rest = await verbraucheFreigabe($)
  if (rest !== null) {
    $.ui.toast(`Aus deiner Freigabe, noch ${rest} übrig.`)
    return true
  }
  const antwort = await $.ui.ask(frage, { header: 'Guthaben', options: [JA, 'Nein'] }).catch(() => 'Nein')
  return antwort === JA
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'freigabe',
      description: 'So viele kostenpflichtige Aufträge ohne Rückfrage erlauben (0 nimmt die Freigabe zurück)',
    })
    return next(e)
  })

  on('command.run', { command: 'freigabe' }, async ($, e) => {
    const eingabe = e.args.trim()
    if (!/^\d+$/.test(eingabe)) {
      const rest = Number((await $.store.get('freigabe')) ?? 0)
      return { text: `Offene Freigabe: ${rest} Aufträge. Neu setzen mit /freigabe <Anzahl>.` }
    }
    const anzahl = Number(eingabe)
    await $.store.set('freigabe', anzahl)
    return {
      text:
        anzahl === 0
          ? 'Freigabe zurückgenommen. Ab jetzt fragt die Sparschranke wieder jedes Mal.'
          : `${anzahl} Aufträge freigegeben. Danach fragt die Sparschranke wieder.`,
    }
  })

  // --- Agenten nur mit Modell ------------------------------------------------

  on('tool.call', { tool: 'Agent' }, ($, e, next) => {
    const args = e as unknown as Record<string, unknown>
    const modell = args['model']
    const typ = typeof args['subagent_type'] === 'string' ? args['subagent_type'] : ''
    if ((typeof modell === 'string' && modell !== '') || !ERBT_HAUPTMODELL.has(typ)) {
      return next(e)
    }
    return { deny: AGENT_SPERRE }
  }).catch(($, e, next) => next(e))

  // --- Rückfrage vor bezahlten Generierungen -----------------------------------

  on('tool.call', async ($, e, next) => {
    const args = e as unknown as Record<string, unknown>

    if (e.tool === 'Bash' || e.tool === 'PowerShell') {
      const befehl = String(args['command'] ?? '')
      if (!KOMMANDOZEILE.test(befehl)) {
        return next(e)
      }
      return (await darf($, `Dieser Befehl kann Guthaben kosten. Ausführen? ${kurz(befehl, 200)}`))
        ? next(e)
        : { deny: ABGELEHNT }
    }

    if (!KOSTET.test(e.tool)) {
      return next(e)
    }
    const params = objekt(args['params'])
    const wert = (name: string): unknown => params[name] ?? args[name]
    // Reine Preisabfragen erzeugen nichts.
    if (wert('get_cost') === true || wert('quoteOnly') === true) {
      return next(e)
    }
    const werkzeug = e.tool.slice(e.tool.lastIndexOf('__') + 2)
    const modell = kurz(wert('model') ?? '', 40)
    const motiv = kurz(wert('prompt') ?? wert('script') ?? wert('video_url') ?? wert('url') ?? wert('video_id') ?? '', 160)
    const frage =
      `${werkzeug}${modell === '' || modell === '""' ? '' : ` mit ${modell}`} kann Guthaben kosten. Ausführen?` +
      (motiv === '' || motiv === '""' ? '' : ` Inhalt: ${motiv}`)
    return (await darf($, frage)) ? next(e) : { deny: ABGELEHNT }
  }).catch(($, e, next) =>
    next.called ? next(e) : { deny: 'Sparschranke: Prüfung fehlgeschlagen, nichts ausgeführt.' },
  )
}
