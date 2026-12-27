// Die Liste der Kulissen: eine Zeile je Szene. Eine neue Szene braucht eine Zeile hier, einen Fall in register.tsx,
// eine Datei in szenen/ und ein Standbild in stand/.
import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

export type Name =
  | 'loch' | 'regen' | 'seide' | 'nordlicht' | 'nebelwald' | 'mondmeer' | 'neonstadt' | 'kirschbluete' | 'wolkenmeer' | 'goldfaden'

type Ton = NonNullable<ThemeSetArgs['sound']>
type Zeile = {
  titel: string
  was: string
  /** Grund, Text, Akzent, dann Lila-Ton für Zahlen im Code. */
  farben: readonly [grund: string, text: string, akzent: string, zweit: string]
  schleier: number
  ton?: Ton
}

const REGEN: Ton = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.5, filter: { type: 'bandpass', hz: 900, to: 1300 }, tremolo: { hz: 0.125, depth: 0.25 } },
      { wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 3200, to: 4200 }, tremolo: { hz: 0.1875, depth: 0.35 } },
    ],
  },
}
const MEER: Ton = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.7, filter: { type: 'bandpass', hz: 260, to: 620 }, tremolo: { hz: 0.125, depth: 0.7 } },
      { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 1800, to: 3000 }, tremolo: { hz: 0.125, depth: 0.8 } },
    ],
  },
}
const WALD: Ton = {
  ambience: {
    reverb: 0.3,
    layers: [
      { wave: 'pink', drone: true, gain: 0.35, filter: { type: 'bandpass', hz: 420, to: 760 }, tremolo: { hz: 0.125, depth: 0.5 } },
      { wave: 'sine', notes: ['E6', 'F#6', 'A6'], scatter: 0.05, glide: -2, attack: 0.02, release: 0.14, gain: 0.05 },
    ],
  },
}

export const KULISSEN: Record<Name, Zeile> = {
  loch: { titel: 'Schwarzes Loch', was: 'Glühende Scheibe um ein schwarzes Loch, das Licht biegt sich darum', farben: ['#0a0706', '#f5ece4', '#f0935a', '#c9a2e0'], schleier: 0.3 },
  regen: { titel: 'Regenfenster', was: 'Tropfen laufen über eine beschlagene Scheibe, dahinter die Lichter der Stadt', farben: ['#080a10', '#eaeef6', '#f2a65e', '#a9b4f0'], schleier: 0.42, ton: REGEN },
  seide: { titel: 'Flüssige Seide', was: 'Dunkler Stoff mit Glanz in Kupfer und Violett, der langsam fließt', farben: ['#0a090e', '#f2edf2', '#ee9468', '#a9a2f0'], schleier: 0.4 },
  nordlicht: { titel: 'Nordlicht', was: 'Grüne Lichtvorhänge über Schneebergen und einem Bergsee', farben: ['#040c10', '#e6f4ee', '#4fe0a0', '#b594ee'], schleier: 0.55 },
  nebelwald: { titel: 'Nebelwald', was: 'Tannen im Mondlicht, ziehender Dunst und Glühwürmchen', farben: ['#050d0d', '#e8f2ec', '#c5e06a', '#8fd0c4'], schleier: 0.38, ton: WALD },
  mondmeer: { titel: 'Mondmeer', was: 'Offene See bei Vollmond mit glitzernder Lichtstraße', farben: ['#050a13', '#e8eef6', '#e6d9a8', '#9db4ee'], schleier: 0.32, ton: MEER },
  neonstadt: { titel: 'Neonstadt', was: 'Hochhäuser im Regen, Neon in Pink und Türkis spiegelt sich auf der Straße', farben: ['#0a0612', '#f3eaf6', '#ff6ab0', '#5fdcf5'], schleier: 0.42, ton: REGEN },
  kirschbluete: { titel: 'Kirschblüte', was: 'Blütenäste vor einem Berg im Abendlicht, Blütenblätter treiben vorbei', farben: ['#0f0812', '#f8ebf0', '#f79ab8', '#c6a2ee'], schleier: 0.45 },
  wolkenmeer: { titel: 'Wolkenmeer', was: 'Über den Wolken, kurz bevor die Sonne verschwindet', farben: ['#0c0912', '#f7ece8', '#f7a06a', '#c9a0ec'], schleier: 0.45 },
  goldfaden: { titel: 'Goldfäden', was: 'Ein Band aus feinen Lichtfäden auf Schwarz, dazwischen Goldstaub', farben: ['#0b0a09', '#f3f0e9', '#e8c77a', '#bba4e2'], schleier: 0.3 },
}
export const NAMEN = Object.keys(KULISSEN) as Name[]

const teil = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
/** Mischt zwei Farben: 0 ist a, 1 ist b. */
const misch = (a: string, b: string, t: number): string =>
  '#' + [0, 1, 2].map(i => Math.round(teil(a, i) * (1 - t) + teil(b, i) * t).toString(16).padStart(2, '0')).join('')

export const aussehen = (name: Name): { args: ThemeSetArgs; probleme: readonly string[] } => {
  const { titel, farben: [grund, text, akzent, zweit], schleier, ton } = KULISSEN[name]
  const { theme, problems } = makeColors({
    label: titel,
    only: 'dark',
    roles: { accent: akzent, danger: '#ee8272', success: '#86cf98', warning: '#e8b45c', pro: zweit },
    dark: {
      gray: {
        anchors: {
          'surface-0': grund,
          'surface-1': misch(grund, text, 0.025),
          'surface-2': misch(grund, text, 0.045),
          'surface-3': misch(grund, text, 0.07),
          'text-primary': text,
          'text-secondary': misch(text, grund, 0.2),
          'text-muted': misch(text, grund, 0.34),
        },
      },
    },
  })
  return {
    args: {
      colors: theme,
      overrideColorScheme: 'dark',
      backdrop: { scene: name, glass: { blur: 3, tint: grund, opacity: schleier } },
      ...(ton === undefined ? {} : { sound: ton }),
    },
    probleme: problems,
  }
}
