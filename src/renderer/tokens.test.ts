import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

test('colorDeTituloSeGeneraComoVariable', () => {
  expect(css).toContain('--color-background-titlebar: #185ABD;')
})

test('medidaNumericaLlevaPx', () => {
  expect(css).toContain('--size-titlebarHeight: 48px;')
})

test('objetoAnchoAltoGeneraDosVariables', () => {
  expect(css).toContain('--size-searchBox-width: 368px;')
  expect(css).toContain('--size-searchBox-height: 32px;')
})

test('camposDescriptivosNoGeneranVariables', () => {
  expect(css).not.toMatch(/--[\w-]*(source|note|meta|approximate|estimated|fromSystem)/)
})
