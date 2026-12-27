import { expect, test } from 'claude-code/testing'

import { aussehen, KULISSEN, NAMEN } from './kulissen'
import { STAND } from './stand'

test('Jede Kulisse hat lesbare Farben und ein Standbild in erlaubter Größe', () => {
  expect(NAMEN.length).toBe(10)
  for (const name of NAMEN) {
    expect(aussehen(name).probleme.filter(z => z.startsWith("Desktop won't paint"))).toEqual([])
    expect(STAND[name].length).toBeGreaterThan(3000)
    expect(STAND[name].length).toBeLessThan(55000)
  }
})

test('/kulisse wechselt, merkt sich die Wahl und schaltet aus', async ($, on) => {
  const gesetzt: string[] = []
  let gemerkt: unknown
  on('theme.set', (_, e) => {
    gesetzt.push(((e as unknown as { backdrop: { scene: string } }).backdrop).scene)
    return { value: { isDrawn: true } } as never
  })
  on('theme.clear', () => ({ value: undefined }) as never)
  on('store.set', (_, e) => {
    gemerkt = (e as unknown as { value: unknown }).value
    return { value: undefined } as never
  })
  const rufe = async (args: string) => (await $.command.run({ command: 'kulisse', args } as never)) as unknown as { text: string }
  expect((await rufe('Kirschblüte')).text).toContain(KULISSEN.kirschbluete.titel)
  expect(gemerkt).toBe('kirschbluete')
  await rufe('weiter')
  expect(gesetzt).toEqual(['kirschbluete', 'wolkenmeer'])
  expect((await rufe('quatsch')).text).toContain('kenne ich nicht')
  await rufe('aus')
  expect(gemerkt).toBe('aus')
})
