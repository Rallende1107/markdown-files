import { expect, test } from 'vitest'
import { nombreDe, tituloDeVentana } from './documento'

test('tituloMuestraNombreDeArchivo', () => {
  expect(tituloDeVentana('C:\\docs\\notas de reunión.md')).toBe('notas de reunión.md - MD Editor')
  expect(tituloDeVentana('/home/u/leeme.md')).toBe('leeme.md - MD Editor')
})

test('documentoSinGuardarSeLlamaDocumento1', () => {
  expect(nombreDe(null)).toBe('Documento1')
  expect(tituloDeVentana(null)).toBe('Documento1 - MD Editor')
})
