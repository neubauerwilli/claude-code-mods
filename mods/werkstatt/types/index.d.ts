export type Stueck = {
  pfad: string
  titel: string
  status: string
}

export type Tafel = {
  stuecke: Stueck[]
  ordner: string
  stand: string
  fehler: string | null
}

declare module 'claude-code' {
  interface PluginState {
    werkstatt: { tafel: Shaped<Tafel>; ansicht: string }
  }
}
