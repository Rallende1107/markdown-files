import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'
import { cambiarMayusculas, cambiarTexto, MODOS_DE_MAYUSCULAS } from './mayusculas'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const

/** Editor sin interfaz con el Markdown dado y todo seleccionado. */
function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  editor.commands.selectAll()
  return editor
}

const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)

test('menuTraeLasCincoEntradasDeLaSpec', () => {
  expect(MODOS_DE_MAYUSCULAS.map((modo) => modo.nombre)).toEqual([
    'Tipo oración.',
    'minúscula',
    'MAYÚSCULAS',
    'Poner En Mayúsculas Cada Palabra',
    'tIPO iNVERSO'
  ])
})

test('mayusculasPasaLaSeleccionAMayusculas', () => {
  expect(cambiarTexto('el ñandú veloz', 'mayusculas')).toBe('EL ÑANDÚ VELOZ')
})

test('minusculasPasaLaSeleccionAMinusculas', () => {
  expect(cambiarTexto('El ÑANDÚ Veloz', 'minusculas')).toBe('el ñandú veloz')
})

test('tipoOracionPoneMayusculaAlEmpezarCadaOracion', () => {
  expect(cambiarTexto('hola a todos. ¿cómo están? bien.\notro párrafo', 'oracion')).toBe(
    'Hola a todos. ¿Cómo están? Bien.\nOtro párrafo'
  )
  // un punto sin espacio detrás no empieza oración, y el resto de las letras no se toca
  expect(cambiarTexto('mide 3.5 m en MADRID', 'oracion')).toBe('Mide 3.5 m en MADRID')
})

test('cadaPalabraPoneMayusculaInicialEnCadaPalabra', () => {
  expect(cambiarTexto('el ÁRBOL de la esquina', 'cada-palabra')).toBe('El Árbol De La Esquina')
})

test('tipoInversoInvierteCadaLetra', () => {
  expect(cambiarTexto('Hola Mundo 123', 'inverso')).toBe('hOLA mUNDO 123')
})

test('cambiarMayusculasConservaNegritaYVinculos', () => {
  const editor = editorCon('una **casa** y un [vínculo](https://ejemplo.cl)\n')
  cambiarMayusculas(editor, 'mayusculas')
  expect(guardado(editor)).toBe('UNA **CASA** Y UN [VÍNCULO](https://ejemplo.cl)\n')
})

test('tipoOracionMiraLaOracionAunqueCambieElFormato', () => {
  const editor = editorCon('hola **mundo**. *otra* frase\n\nsegundo párrafo\n')
  cambiarMayusculas(editor, 'oracion')
  expect(guardado(editor)).toBe('Hola **mundo**. *Otra* frase\n\nSegundo párrafo\n')
})

test('cambiarMayusculasSoloTocaLaSeleccionYLaConserva', () => {
  const editor = editorCon('uno dos tres\n')
  editor.commands.setTextSelection({ from: 5, to: 8 }) // «dos»
  cambiarMayusculas(editor, 'mayusculas')
  expect(guardado(editor)).toBe('uno DOS tres\n')
  expect(editor.state.selection).toMatchObject({ from: 5, to: 8 })
})

test('cambiarMayusculasEnTablaConservaLaTabla', () => {
  const editor = editorCon('| a | b |\n| --- | --- |\n| c | d |\n')
  cambiarMayusculas(editor, 'mayusculas')
  expect(guardado(editor)).toBe('| A | B |\n| --- | --- |\n| C | D |\n')
})
