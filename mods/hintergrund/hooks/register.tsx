import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { gold, type GoldLage } from './gold'
import { makeColors } from './make-colors.js'
import { nacht, polar, tiefsee } from './scenes'

type Name = 'gold' | 'nacht' | 'polar' | 'tiefsee'
const ORDER: readonly Name[] = ['gold', 'nacht', 'polar', 'tiefsee']
const TITLE: Record<Name, string> = { gold: 'Nacht und Gold', nacht: 'Galaxie', polar: 'Polarlicht', tiefsee: 'Tiefsee' }
const ALT: Record<Name, string> = {
  gold: 'Dunkler Grund mit weichem Goldlicht, das langsam wandert, und feinen goldenen Ringen oben rechts',
  nacht: 'Eine Milchstraße quer über den Nachthimmel mit Spiralgalaxie, Ringplanet und funkelnden Sternen',
  polar: 'Grüne und violette Polarlichter wehen über einem Sternenhimmel und einer verschneiten Bergkette',
  tiefsee: 'Leuchtende Quallen steigen durch die Tiefsee, Lichtstrahlen fallen von oben, Plankton schwebt',
}

const goldColors = makeColors({
  label: 'Nacht und Gold',
  only: 'dark',
  roles: { accent: '#e9d5a1', danger: '#f2a38f', success: '#b9d9a6', warning: '#e0b25a', pro: '#b9a3e0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0b0c',
        'surface-1': '#0d0d0e',
        'surface-2': '#0f0f10',
        'surface-3': '#1a1a1b',
        'text-primary': '#f3f0e9',
        'text-secondary': '#bdb8ae',
        'text-muted': '#a39f96',
      },
    },
  },
})

const nachtColors = makeColors({
  label: 'Galaxie',
  only: 'dark',
  roles: { accent: '#d4a24c', danger: '#d0574a', success: '#6aa36b', warning: '#e0a53a', pro: '#9b84d6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07090f',
        'surface-1': '#0d1018',
        'surface-2': '#121622',
        'surface-3': '#161a26',
        'text-primary': '#f2ead8',
        'text-secondary': '#cfc5ae',
        'text-muted': '#a49a85',
      },
    },
  },
})

const polarColors = makeColors({
  label: 'Polarlicht',
  only: 'dark',
  roles: { accent: '#9a7cf0', danger: '#d9604f', success: '#4fbf86', warning: '#e0a53a', pro: '#d07cc0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#050a10',
        'surface-1': '#0a1219',
        'surface-2': '#0e1820',
        'surface-3': '#121c25',
        'text-primary': '#e8f2ee',
        'text-secondary': '#c0d0ca',
        'text-muted': '#94a69f',
      },
    },
  },
})

const tiefseeColors = makeColors({
  label: 'Tiefsee',
  only: 'dark',
  roles: { accent: '#3fc1d9', danger: '#d9604f', success: '#5fb37a', warning: '#e0a53a', pro: '#c47ad9' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#030b12',
        'surface-1': '#07121b',
        'surface-2': '#0b1823',
        'surface-3': '#0e1c28',
        'text-primary': '#e4f1f7',
        'text-secondary': '#bcd2dc',
        'text-muted': '#8fa8b4',
      },
    },
  },
})

const PROBLEMS: Record<Name, string[]> = {
  gold: goldColors.problems,
  nacht: nachtColors.problems,
  polar: polarColors.problems,
  tiefsee: tiefseeColors.problems,
}

const LOOKS: Record<Name, ThemeSetArgs> = {
  gold: {
    colors: goldColors.theme,
    overrideColorScheme: 'dark',
    backdrop: { scene: 'gold', glass: { blur: 3, tint: '#0b0b0c', opacity: 0.28 } },
  },
  nacht: {
    colors: nachtColors.theme,
    overrideColorScheme: 'dark',
    backdrop: { scene: 'nacht', glass: { blur: 4, tint: '#05070d', opacity: 0.32 } },
  },
  polar: {
    colors: polarColors.theme,
    overrideColorScheme: 'dark',
    backdrop: { scene: 'polar', glass: { blur: 4, tint: '#04080d', opacity: 0.34 } },
  },
  tiefsee: {
    colors: tiefseeColors.theme,
    overrideColorScheme: 'dark',
    backdrop: { scene: 'tiefsee', glass: { blur: 4, tint: '#020a10', opacity: 0.34 } },
  },
}

// Die festen Szenen einmal bauen; Gold wird je Lage neu gebaut.
const SCENES: Record<Name, string> = { gold: gold(), nacht: nacht(), polar: polar(), tiefsee: tiefsee() }

// Was Claude gerade tut, für die lebende Gold-Szene.
const lage: GoldLage = { aktiv: false, blitzNr: 0, sekunden: 0 }
let start = 0
let blitzBis = 0
let goldAn = false

const neuZeichnen = ($: EngineInterface): void => {
  if (goldAn) {
    $.ui.invalidate('ui.render')
  }
}

const blitze = async ($: EngineInterface, art: 'fertig' | 'fehler'): Promise<void> => {
  lage.blitz = art
  lage.blitzNr += 1
  blitzBis = (await $.clock.now()) + 3000
  neuZeichnen($)
}

const isName = (value: unknown): value is Name =>
  typeof value === 'string' && (ORDER as readonly string[]).includes(value)

const WORDS: Record<string, Name> = {
  gold: 'gold', marke: 'gold', standard: 'gold', schlicht: 'gold', ruhig: 'gold',
  nacht: 'nacht', nachthimmel: 'nacht', galaxie: 'nacht', weltall: 'nacht', all: 'nacht', sterne: 'nacht',
  polar: 'polar', polarlicht: 'polar', nordlicht: 'polar', aurora: 'polar', berge: 'polar',
  tiefsee: 'tiefsee', meer: 'tiefsee', ozean: 'tiefsee', quallen: 'tiefsee', see: 'tiefsee', wasser: 'tiefsee',
}

// Neuer Schlüssel ab 0.3.0, damit alle mit Nacht und Gold starten.
const KEY = 'variante-3'

const apply = async ($: EngineInterface, name: Name): Promise<string | undefined> => {
  const unpainted = PROBLEMS[name].find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  goldAn = name === 'gold'
  const set = await $.theme.set(LOOKS[name])
  if (!set.isDrawn) {
    $.ui.status(set.reason)
    return set.reason
  }
  $.ui.status(undefined)
  return undefined
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'hintergrund',
      description: 'Hintergrund wechseln: gold, galaxie, polarlicht oder tiefsee (ohne Angabe der nächste)',
    })
    start = await $.clock.now()
    const stored = await $.store.get(KEY)
    await apply($, isName(stored) ? stored : 'gold')

    return next(e)
  })

  // Hauptschleife arbeitet: Licht atmet. Unteragenten zählen nicht.
  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined && !lage.aktiv) {
      lage.aktiv = true
      neuZeichnen($)
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId === undefined) {
      lage.aktiv = false
      await blitze($, 'fertig')
    }
    return result
  })

  // Ein Werkzeug scheitert: kurzer roter Schimmer am Boden.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    if ((result as { isError?: boolean }).isError === true) {
      await blitze($, 'fehler')
    }
    return result
  })

  // Kontext und 5-Stunden-Limit füllen die Ringe.
  on('session.measure', ($, e, next) => {
    lage.kontext = e.context.percent
    lage.limit = e.rateLimits.find(r => r.kind === 'five_hour')?.percentUsed
    neuZeichnen($)
    return next(e)
  })

  on('command.run', { command: 'hintergrund' }, async ($, e) => {
    const stored = await $.store.get(KEY)
    const current: Name = isName(stored) ? stored : 'gold'
    const word = e.args.trim().toLowerCase()
    let target: Name
    if (word === '') {
      target = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? 'gold'
    } else {
      const found = WORDS[word]
      if (found === undefined) {
        return { text: `„${word}“ kenne ich nicht. Möglich sind: gold, galaxie, polarlicht, tiefsee.` }
      }
      target = found
    }
    await $.store.set(KEY, target)
    const reason = await apply($, target)

    return {
      text:
        reason === undefined
          ? `Hintergrund: ${TITLE[target]}`
          : `Hintergrund: ${TITLE[target]} (gerade nicht sichtbar: ${reason})`,
    }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const scene = (e.props as { scene?: unknown }).scene
    const name: Name = isName(scene) ? scene : 'gold'
    const { Svg } = $.ui.resolve(e)

    if (name !== 'gold') {
      return <Svg source={SCENES[name]} alt={ALT[name]} isInteractive />
    }
    const jetzt = await $.clock.now()
    if (lage.blitz !== undefined && jetzt > blitzBis) {
      lage.blitz = undefined
    }
    lage.sekunden = start === 0 ? 0 : (jetzt - start) / 1000

    return <Svg source={gold(lage)} alt={ALT.gold} isInteractive />
  })
}
