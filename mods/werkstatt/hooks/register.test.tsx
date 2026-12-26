import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'werkstatt',
  component: 'Pane',
  requestId: 'werkstatt-tafel',
  props: { title: 'Tafel', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('Die Tafel zeigt Dateien mit Status aus dem gewählten Ordner', async ($, on) => {
  const lager: Record<string, unknown> = {}
  on('store.get', (_, e) => ({ value: lager[(e as unknown as { key: string }).key] }) as never)
  on('store.set', (_, e) => {
    const x = e as unknown as { key: string; value: unknown }
    lager[x.key] = x.value
    return { value: undefined } as never
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('clock.now', () => ({ value: 1_790_000_000_000 }) as never)
  on('fs.list', (_, e) => {
    const pfad = (e as unknown as { path: string }).path
    return {
      value: pfad.endsWith('/projekte')
        ? [{ name: 'kurs', kind: 'dir', size: 0, mtimeMs: 0 }, { name: 'notiz.md', kind: 'file', size: 9, mtimeMs: 0 }]
        : [{ name: 'plan.md', kind: 'file', size: 9, mtimeMs: 0 }],
    } as never
  })
  on('fs.read', (_, e) => {
    const pfad = (e as unknown as { path: string }).path
    return { value: pfad.endsWith('plan.md') ? '---\nstatus: In Arbeit # bald\n---\n# Kochkurs planen\n' : 'ohne Kopf' } as never
  })

  await $.command.run({ command: 'tafel', args: 'C:\\projekte' } as never)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.find({ type: 'Text', text: /Kochkurs/ })
  expect((await ui.find({ type: 'Text', text: /Kochkurs/ }))?.text).toBe('Kochkurs planen')
  await ui.unmount()
})
