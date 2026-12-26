import type { EngineInterface, Register } from 'claude-code'

// Zwei kleine Batterien ganz unten über der Eingabe: Kontext und Woche, je in einer
// leisen Glaskapsel wie die übrigen Knöpfe der App. Die Füllung zeigt, wie viel
// schon verbraucht ist, mit Farbverlauf und Glanz, daneben die Prozentzahl.
// Ein Lichtlauf geht über die Füllung. Ab 85 % verbraucht wird sie rot und pulsiert.
// Ersetzt die Text-Messzeile des werkstatt-Mods.

type Verlauf = readonly [string, string, string]
const KONTEXT: Verlauf = ['#a78bfa', '#f472b6', '#fb923c'] // Violett, Pink, Orange
const WOCHE: Verlauf = ['#22d3ee', '#60a5fa', '#c084fc'] // Türkis, Blau, Violett

const mess: { kontext?: number; woche?: number } = {}

const BALKEN = 50
const H = 28

const leiste = (x: number, id: string, name: string, belegt: number, v: Verlauf): { svg: string; breite: number } => {
  // Batterie: die Füllung zeigt, wie viel schon verbraucht ist, in fünf Zellen.
  const b = Math.max(0, Math.min(100, belegt))
  const knapp = b >= 85
  const text = `${Math.round(b)} %`
  const innen = 10 // Rand in der Kapsel
  const nameBreite = name.length * 6.2 + 16
  const bx = x + innen + nameBreite
  const bh = 18
  const by = (H - bh) / 2
  const pad = 2.5
  const gap = 2
  const n = 5
  const zw = (BALKEN - pad * 2 - gap * (n - 1)) / n
  const ladung = b / (100 / n)
  const takt = knapp ? '0.9s' : '2.4s'
  const rahmen = knapp ? '#f87171' : '#ffffff'
  const textBreite = text.length * 7.6
  const breite = innen + nameBreite + BALKEN + 4 + 8 + textBreite + innen

  let zellen = ''
  for (let i = 0; i < n; i++) {
    const zx = (bx + pad + i * (zw + gap)).toFixed(1)
    zellen += `<rect x="${zx}" y="${by + pad}" width="${zw.toFixed(1)}" height="${bh - pad * 2}" rx="1.5" fill="#ffffff" fill-opacity="0.07"/>`
    const anteil = Math.max(0, Math.min(1, ladung - i))
    if (anteil <= 0) {
      continue
    }
    const puls = anteil < 1 || knapp
    zellen += `<rect x="${zx}" y="${by + pad}" width="${(zw * anteil).toFixed(1)}" height="${bh - pad * 2}" rx="1.5" fill="url(#${id})">${
      puls ? `<animate attributeName="opacity" values="0.45;1;0.45" dur="${takt}" repeatCount="indefinite"/>` : ''
    }</rect>`
  }
  const fuellBreite = ((BALKEN - pad * 2) * b / 100).toFixed(1)

  const svg = `<defs>
<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${bx}" y1="0" x2="${bx + BALKEN}" y2="0">
<stop offset="0" stop-color="${v[0]}"/><stop offset="0.5" stop-color="${v[1]}"/><stop offset="1" stop-color="${v[2]}"/>
</linearGradient>
<linearGradient id="${id}t" gradientUnits="userSpaceOnUse" x1="${bx + BALKEN + 12}" y1="0" x2="${bx + BALKEN + 12 + textBreite}" y2="0">
<stop offset="0" stop-color="${knapp ? '#f87171' : v[1]}"/><stop offset="1" stop-color="${knapp ? '#fca5a5' : v[2]}"/>
</linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#ffffff" stop-opacity="0.4"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/>
</linearGradient>
<clipPath id="${id}c"><rect x="${bx + pad}" y="${by + pad}" width="${fuellBreite}" height="${bh - pad * 2}"/></clipPath>
</defs>
<rect x="${x + 0.5}" y="0.5" width="${(breite - 1).toFixed(1)}" height="${H - 1}" rx="${(H - 1) / 2}" fill="#ffffff" fill-opacity="0.05" stroke="#ffffff" stroke-opacity="0.1"/>
<text x="${x + innen}" y="${H / 2 + 4.3}" font-size="12.5" font-weight="500" fill="#ffffff" fill-opacity="0.8">${name}</text>
<rect x="${bx + 0.75}" y="${by + 0.75}" width="${BALKEN - 1.5}" height="${bh - 1.5}" rx="4" fill="none" stroke="${rahmen}" stroke-opacity="${knapp ? 0.95 : 0.6}" stroke-width="1.5"/>
<rect x="${bx + BALKEN + 1}" y="${H / 2 - 3.5}" width="3" height="7" rx="1.2" fill="${rahmen}" fill-opacity="${knapp ? 0.95 : 0.6}"/>
${zellen}
<g clip-path="url(#${id}c)">
<rect x="${bx}" y="${by + pad}" width="${BALKEN}" height="${(bh - pad * 2) / 2}" fill="url(#${id}g)"/>
<rect x="${bx - 16}" y="${by}" width="12" height="${bh}" fill="#ffffff" fill-opacity="0.55">
<animate attributeName="x" values="${bx - 16};${bx + BALKEN + 4}" dur="3s" repeatCount="indefinite"/></rect>
</g>
<text x="${bx + BALKEN + 12}" y="${H / 2 + 4.5}" font-size="13.5" font-weight="700" fill="url(#${id}t)">${text}</text>`
  return { svg, breite: breite + 8 }
}

export const leisten = (kontext: number | undefined, woche: number | undefined): string => {
  let x = 0
  let inhalt = ''
  if (kontext !== undefined) {
    const l = leiste(x, 'k', 'Kontext', kontext, KONTEXT)
    inhalt += l.svg
    x += l.breite
  }
  if (woche !== undefined) {
    const l = leiste(x, 'w', 'Woche', woche, WOCHE)
    inhalt += l.svg
    x += l.breite
  }
  const W = Math.ceil(x)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Segoe UI, sans-serif">${inhalt}</svg>`
}

// Cache-Stand rechts in der Leiste. Der Mod cache-keeper aus diesem Repository schreibt ihn je Sitzung
// nach ~/.claude/mods-data/cache-keeper/live/<sitzung>.json.
type CacheStand = {
  lastActivity: number
  ttlMin: number
  keepWarm: boolean
  keepWarmUntil: number
  ctx: number
  bigTokens: number
  rewriteUsd: number
}
let cache: CacheStand | undefined
let jetzt = 0
let pfad = ''

const geld = (usd: number): string =>
  usd < 0.995 ? `${Math.round(usd * 100)} ct` : `${usd.toFixed(2).replace('.', ',')} $`

const minuten = (ms: number): string => {
  const m = Math.max(0, Math.round(ms / 60000))
  return m >= 60 ? `${Math.floor(m / 60)} Std ${m % 60} Min` : `${m} Min`
}

export const cacheKapsel = (c: CacheStand, now: number): { svg: string; alt: string } => {
  const rest = c.ttlMin * 60000 - (now - c.lastActivity)
  const gross = c.ctx >= c.bigTokens
  let farbe = '#4ade80'
  let text = `Cache warm ${minuten(rest)}`
  let puls = false
  if (c.keepWarm) {
    const d = new Date(c.keepWarmUntil)
    farbe = '#22d3ee'
    text = `Cache warmgehalten bis ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  } else if (rest <= 0) {
    farbe = gross ? '#f87171' : '#9ca3af'
    text = gross ? `Cache kalt · Neustart ≈ ${geld(c.rewriteUsd)}` : 'Cache kalt'
    puls = gross
  } else if (rest <= 5 * 60000) {
    farbe = '#facc15'
    text = gross ? `Cache kühlt in ${minuten(rest)} · /keepwarm` : `Cache kühlt in ${minuten(rest)}`
    puls = true
  }
  const innen = 10
  const breite = Math.ceil(innen + 14 + text.length * 6.6 + innen)
  const blinken = puls ? '<animate attributeName="opacity" values="1;0.35;1" dur="1.4s" repeatCount="indefinite"/>' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${H}" viewBox="0 0 ${breite} ${H}" font-family="Inter, Segoe UI, sans-serif">
<rect x="0.5" y="0.5" width="${breite - 1}" height="${H - 1}" rx="${(H - 1) / 2}" fill="#ffffff" fill-opacity="0.05" stroke="#ffffff" stroke-opacity="0.1"/>
<circle cx="${innen + 4}" cy="${H / 2}" r="4" fill="${farbe}">${blinken}</circle>
<text x="${innen + 14}" y="${H / 2 + 4.3}" font-size="12.5" font-weight="500" fill="#ffffff" fill-opacity="0.8">${text}</text>
</svg>`
  return { svg, alt: text }
}

async function cacheLesen($: EngineInterface): Promise<void> {
  try {
    if (!pfad) {
      const home = ((await $.env.get('USERPROFILE')) || (await $.env.get('HOME')) || '').replace(/\\/g, '/')
      pfad = `${home}/.claude/mods-data/cache-keeper/live/`
    }
    const datei = `${pfad}${await $.session.id()}.json`
    cache = (await $.fs.exists(datei)) ? (JSON.parse(await $.fs.read(datei)) as CacheStand) : undefined
    jetzt = await $.clock.now()
  } catch {
    cache = undefined
  }
  $.ui.invalidate('ui.render')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await cacheLesen($)
    $.clock.every(15000, () => {
      cacheLesen($).catch(() => {})
    })
    return next(e)
  })

  on('session.measure', ($, e, next) => {
    mess.kontext = e.context.percent
    mess.woche = e.rateLimits.find(r => r.kind === 'seven_day')?.percentUsed
    cacheLesen($).catch(() => {})
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    const hatCache = cache !== undefined && cache.lastActivity > 0
    if (e.props.hasSurvey || e.surface !== 'desktop' || (mess.kontext === undefined && mess.woche === undefined && !hatCache)) {
      return next(e)
    }
    const { Svg, Box } = $.ui.resolve(e)
    const teile = [
      mess.kontext === undefined ? '' : `Kontext ${Math.round(mess.kontext)} Prozent verbraucht`,
      mess.woche === undefined ? '' : `Woche ${Math.round(mess.woche)} Prozent verbraucht`,
    ].filter(t => t !== '')
    const links =
      teile.length === 0 ? <Box /> : <Svg source={leisten(mess.kontext, mess.woche)} alt={teile.join(', ')} height={H} />
    if (!hatCache || cache === undefined) {
      return links
    }
    const k = cacheKapsel(cache, jetzt)
    return (
      <Box flexDirection="row" justifyContent="space-between" width="100%">
        {links}
        <Svg source={k.svg} alt={k.alt} height={H} />
      </Box>
    )
  })

  // Die alte Text-Messzeile des werkstatt-Mods weicht, die Leisten stehen ganz unten.
  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) => {
    const zeilen = e.props.rows
    const eigene = zeilen.filter(r => r.plugin.startsWith('batterie'))
    if (eigene.length === 0) {
      return next(e)
    }
    const andere = zeilen.filter(r => !r.plugin.startsWith('batterie') && !r.plugin.startsWith('werkstatt') && !r.plugin.startsWith('cache-keeper'))
    return next({ ...e, props: { ...e.props, rows: [...andere, ...eigene] } })
  })
}
