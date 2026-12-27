import type { ElementConstructor, EngineInterface, Register, RenderElement, ShaderProps } from 'claude-code'

import { aussehen, KULISSEN, NAMEN, type Name } from './kulissen'
import { STAND } from './stand'

const SPEICHER = 'kulisse'
let jetzt: Name | undefined
let arbeitet = false

// Der Pfad muss als Text im Element stehen, eine Liste mit Pfaden erkennt Claude Code nicht.
const mitShader = (Shader: ElementConstructor<ShaderProps> | undefined, name: Name, stand: RenderElement): RenderElement => {
  if (Shader === undefined) return stand
  const werte = { arbeit: arbeitet ? 1 : 0 }
  switch (name) {
    case 'loch': return <Shader module="./szenen/loch.ts" values={werte}>{stand}</Shader>
    case 'regen': return <Shader module="./szenen/regen.ts" values={werte}>{stand}</Shader>
    case 'seide': return <Shader module="./szenen/seide.ts" values={werte}>{stand}</Shader>
    case 'nordlicht': return <Shader module="./szenen/nordlicht.ts" values={werte}>{stand}</Shader>
    case 'nebelwald': return <Shader module="./szenen/nebelwald.ts" values={werte}>{stand}</Shader>
    case 'mondmeer': return <Shader module="./szenen/mondmeer.ts" values={werte}>{stand}</Shader>
    case 'neonstadt': return <Shader module="./szenen/neonstadt.ts" values={werte}>{stand}</Shader>
    case 'kirschbluete': return <Shader module="./szenen/kirschbluete.ts" values={werte}>{stand}</Shader>
    case 'wolkenmeer': return <Shader module="./szenen/wolkenmeer.ts" values={werte}>{stand}</Shader>
    case 'goldfaden': return <Shader module="./szenen/goldfaden.ts" values={werte}>{stand}</Shader>
  }
}

const istName = (wert: unknown): wert is Name => typeof wert === 'string' && (NAMEN as string[]).includes(wert)

// „Schwarzes Loch“, „kirschblüte“ und „nord“ führen alle zur richtigen Kulisse.
const glatt = (text: string): string =>
  text.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]/g, '')
export const finde = (eingabe: string): Name | undefined => {
  const e = glatt(eingabe)
  if (e === '') return undefined
  return NAMEN.find(n => n === e || glatt(KULISSEN[n].titel) === e) ?? NAMEN.find(n => n.startsWith(e) || glatt(KULISSEN[n].titel).includes(e))
}

const setze = async ($: EngineInterface, name: Name): Promise<string | undefined> => {
  const { args } = aussehen(name)
  jetzt = name
  let gesetzt
  try {
    gesetzt = await $.theme.set(args)
  } catch {
    // Ältere Fassungen kennen keinen Ton: dieselbe Kulisse ohne ihn.
    const { sound: _, ...ohneTon } = args
    gesetzt = await $.theme.set(ohneTon)
  }
  $.ui.invalidate('ui.render')
  return gesetzt.isDrawn ? undefined : gesetzt.reason
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'kulisse',
      description: 'Kulisse wechseln: /kulisse regen, /kulisse weiter, /kulisse liste oder /kulisse aus',
    })
    const gemerkt = await $.store.get(SPEICHER)
    if (gemerkt !== 'aus') await setze($, istName(gemerkt) ? gemerkt : 'loch')
    return next(e)
  })

  on('command.run', { command: 'kulisse' }, async ($, e) => {
    const wort = glatt(e.args ?? '')
    if (wort === 'aus') {
      jetzt = undefined
      await $.theme.clear()
      await $.store.set(SPEICHER, 'aus')
      return { text: 'Kulisse aus. Mit /kulisse weiter kommt sie zurück.' }
    }
    if (wort === 'liste') {
      return { text: NAMEN.map(n => `${n === jetzt ? '▸' : '·'} ${n}: ${KULISSEN[n].was}`).join('\n') }
    }
    const naechste = NAMEN[((jetzt === undefined ? -1 : NAMEN.indexOf(jetzt)) + 1) % NAMEN.length]
    const name = wort === '' || wort === 'weiter' ? naechste : finde(wort)
    if (name === undefined) {
      return { text: `Diese Kulisse kenne ich nicht. Es gibt: ${NAMEN.join(', ')}.` }
    }
    const grund = await setze($, name)
    await $.store.set(SPEICHER, name)
    const ton = KULISSEN[name].ton === undefined ? '' : ' Den Ton dazu schaltest du mit dem Lautsprecher oben in der Leiste ein.'
    return { text: `${KULISSEN[name].titel} ist an.${ton}${grund === undefined ? '' : ` Dieses Fenster zeigt sie nicht: ${grund}`}` }
  })

  // Solange Claude arbeitet, wird die Szene lebendiger. Unteragenten zählen nicht mit.
  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined && !arbeitet) {
      arbeitet = true
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    const ergebnis = await next(e)
    if (e.agentId === undefined) {
      arbeitet = false
      $.ui.invalidate('ui.render')
    }
    return ergebnis
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || !istName(e.props.scene)) return next(e)
    const name = e.props.scene
    const { Shader, Svg } = $.ui.resolve(e)
    return mitShader(Shader, name, <Svg source={STAND[name]} alt={KULISSEN[name].was} />)
  })
}
