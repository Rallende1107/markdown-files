import { expect, test } from 'vitest'
import { CINTA_INICIO, controlesDe } from './cintaInicio'

test('cintaDeInicioTieneLosCincoGruposEnOrden', () => {
  expect(CINTA_INICIO.map((grupo) => grupo.nombre)).toEqual([
    'Portapapeles',
    'Fuente',
    'Párrafo',
    'Estilos',
    'Edición'
  ])
})

test('controlesSinEquivalenteMarkdownEstanDeshabilitados', () => {
  const deshabilitados = controlesDe(CINTA_INICIO)
    .filter((control) => control.deshabilitado)
    .map((control) => control.id)

  // REQ-002 D-01
  expect(deshabilitados.sort()).toEqual(
    [
      'copiar-formato',
      'fuente',
      'tamano-fuente',
      'agrandar-fuente',
      'encoger-fuente',
      'efectos-texto',
      'color-fuente',
      'alinear-izquierda',
      'centrar',
      'alinear-derecha',
      'justificar',
      'interlineado',
      'sombreado',
      'sin-espaciado',
      'titulo'
    ].sort()
  )
})
