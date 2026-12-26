import { expect, test } from 'claude-code/testing'

type Antwort = { deny?: string; text?: string }
const grund = (r: unknown): string => String((r as Antwort).deny ?? (r as Antwort).text ?? '')
const agent = (extra: Record<string, unknown>) => ({ tool: 'Agent', description: 'Test', prompt: 'Test', ...extra }) as never
const bild = (extra: Record<string, unknown> = {}) =>
  ({ tool: 'mcp__higgsfield__generate_image', params: { prompt: 'Ein Leuchtturm', ...extra } }) as never

test('Agent ohne model geht zurück', async ($, on) => {
  on('tool.call', () => ({ result: 'lief' }) as never)
  expect(grund(await $.tool.call(agent({ subagent_type: 'general-purpose' })))).toContain('Sparschranke')
  expect(grund(await $.tool.call(agent({})))).toContain('Sparschranke')
})

test('Agent mit model und eigener Agent laufen', async ($, on) => {
  on('tool.call', () => ({ result: 'lief' }) as never)
  expect(((await $.tool.call(agent({ model: 'sonnet' }))) as Antwort).deny).toBeUndefined()
  expect(((await $.tool.call(agent({ subagent_type: 'mein-agent' }))) as Antwort).deny).toBeUndefined()
})

// $.ui.ask läuft als AskUserQuestion durch tool.call: dieselbe Attrappe beantwortet die Frage.
const frage = (e: unknown, antwort: string) => {
  const q = (e as { questions: { question: string }[] }).questions[0]?.question ?? ''
  return { result: { questions: [], answers: { [q]: antwort } } } as never
}

test('Nein sperrt, Ja lässt durch', async ($, on) => {
  let antwort = 'Nein'
  let lief = 0
  on('tool.call', (_, e) => {
    if (e.tool === 'AskUserQuestion') return frage(e, antwort)
    lief += 1
    return { result: 'lief' } as never
  })
  on('store.get', () => ({ value: undefined }) as never)
  expect(grund(await $.tool.call(bild()))).toContain('nicht freigegeben')
  expect(lief).toBe(0)
  antwort = 'Ja, erzeugen'
  await $.tool.call(bild())
  expect(lief).toBe(1)
})

test('Preisabfrage und lesende Werkzeuge laufen ohne Frage', async ($, on) => {
  let gefragt = 0
  let lief = 0
  on('tool.call', (_, e) => {
    if (e.tool === 'AskUserQuestion') {
      gefragt += 1
      return frage(e, 'Nein')
    }
    lief += 1
    return { result: 'lief' } as never
  })
  await $.tool.call(bild({ get_cost: true }))
  await $.tool.call({ tool: 'mcp__higgsfield__balance' } as never)
  await $.tool.call({ tool: 'mcp__github__list_issues' } as never)
  expect(lief).toBe(3)
  expect(gefragt).toBe(0)
})

test('Freigabe für einen Auftrag gilt genau einmal', async ($, on) => {
  let rest = 1
  let lief = 0
  on('store.get', () => ({ value: rest }) as never)
  on('store.set', (_, e) => {
    rest = (e as unknown as { value: number }).value
    return { value: undefined } as never
  })
  on('ui.toast', () => ({ value: undefined }) as never)
  on('tool.call', (_, e) => {
    if (e.tool === 'AskUserQuestion') return frage(e, 'Nein')
    lief += 1
    return { result: 'lief' } as never
  })
  await $.tool.call(bild())
  await $.tool.call(bild())
  expect(lief).toBe(1)
})
