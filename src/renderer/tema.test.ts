import { expect, test } from 'vitest'
import { temaInicial } from './tema'

test('temaGuardadoMandaSobreElModoDeWindows', () => {
  expect(temaInicial('claro', true)).toBe('claro')
  expect(temaInicial('oscuro', false)).toBe('oscuro')
})

test('sinTemaGuardadoSeSigueElModoDeWindows', () => {
  expect(temaInicial(null, true)).toBe('oscuro')
  expect(temaInicial(null, false)).toBe('claro')
})

test('temaGuardadoDesconocidoSeIgnora', () => {
  expect(temaInicial('azul', false)).toBe('claro')
})
