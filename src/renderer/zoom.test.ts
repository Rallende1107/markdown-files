import { expect, test } from 'vitest'
import { contarPalabras } from './documento'
import { acercar, alejar, deslizadorDeZoom, zoomDeDeslizador } from './zoom'

test('contarPalabrasCuentaLoSeparadoPorEspacios', () => {
  expect(contarPalabras('')).toBe(0)
  expect(contarPalabras('   \n ')).toBe(0)
  expect(contarPalabras('hola')).toBe(1)
  expect(contarPalabras('  hola   mundo\notra línea  ')).toBe(4)
  expect(contarPalabras('año-nuevo, 2026 fin.')).toBe(3)
})

test('acercarYAlejarVanAlSiguienteMultiploDeDiez', () => {
  expect(acercar(100)).toBe(110)
  expect(alejar(100)).toBe(90)
  expect(acercar(95)).toBe(100)
  expect(alejar(95)).toBe(90)
})

test('zoomNoSaleDeSusLimites', () => {
  expect(acercar(500)).toBe(500)
  expect(alejar(10)).toBe(10)
  expect(zoomDeDeslizador(-5)).toBe(10)
  expect(zoomDeDeslizador(140)).toBe(500)
})

test('deslizadorTieneElCienPorCientoEnElCentro', () => {
  expect(zoomDeDeslizador(0)).toBe(10)
  expect(zoomDeDeslizador(50)).toBe(100)
  expect(zoomDeDeslizador(100)).toBe(500)
  expect(zoomDeDeslizador(75)).toBe(300)
  for (const zoom of [10, 50, 100, 250, 500]) expect(zoomDeDeslizador(deslizadorDeZoom(zoom))).toBe(zoom)
})
