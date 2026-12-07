import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { CINTA_INICIO, controlesDe } from './cintaInicio'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'
import { ordenar } from './ordenar'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const BOTON = controlesDe(CINTA_INICIO).find((control) => control.id === 'ordenar')!

/** Editor sin interfaz con el Markdown dado y el cursor dentro del texto indicado. */
function editorCon(markdown: string, cursorEn?: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  if (cursorEn) {
    editor.state.doc.descendants((nodo, posicion) => {
      if (nodo.isText && nodo.text!.includes(cursorEn)) editor.commands.setTextSelection(posicion + 1)
    })
  } else editor.commands.selectAll()
  return editor
}

const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)

test('ordenarListaAlfabeticamenteSinDistinguirTildes', () => {
  const editor = editorCon('- pera\n- Árbol\n- banana\n- avión', 'pera')
  ordenar(editor)
  expect(guardado(editor)).toBe('- Árbol\n- avión\n- banana\n- pera\n')
})

test('ordenarPoneLosNumerosPorSuValor', () => {
  const editor = editorCon('1. capítulo 10\n2. capítulo 2\n3. capítulo 1', 'capítulo 10')
  ordenar(editor)
  expect(guardado(editor)).toBe('1. capítulo 1\n2. capítulo 2\n3. capítulo 10\n')
})

test('ordenarMueveCadaElementoConSusSubelementos', () => {
  const editor = editorCon('- zorro\n  - uno\n  - dos\n- abeja\n  - tres', 'zorro')
  ordenar(editor)
  expect(guardado(editor)).toBe('- abeja\n  - tres\n- zorro\n  - uno\n  - dos\n')
})

test('ordenarSoloElNivelDelCursor', () => {
  const editor = editorCon('- zorro\n  - uno\n  - dos\n- abeja', 'uno')
  ordenar(editor)
  expect(guardado(editor)).toBe('- zorro\n  - dos\n  - uno\n- abeja\n')
})

test('ordenarDosVecesInvierteElOrden', () => {
  const editor = editorCon('- b\n- c\n- a', 'b')
  ordenar(editor)
  expect(guardado(editor)).toBe('- a\n- b\n- c\n')
  ordenar(editor)
  expect(guardado(editor)).toBe('- c\n- b\n- a\n')
})

test('ordenarParrafosSeleccionados', () => {
  const editor = editorCon('pera\n\nmanzana\n\nuva')
  ordenar(editor)
  expect(guardado(editor)).toBe('manzana\n\npera\n\nuva\n')
  ordenar(editor) // la selección sigue sobre los párrafos
  expect(guardado(editor)).toBe('uva\n\npera\n\nmanzana\n')
})

test('ordenarConservaElFormato', () => {
  const editor = editorCon('- **pera** dulce\n- [manzana](https://example.com)\n- *uva*', 'pera')
  ordenar(editor)
  expect(guardado(editor)).toBe('- [manzana](https://example.com)\n- **pera** dulce\n- *uva*\n')
})

test('ordenarListaDeTareasConservaCadaCasilla', () => {
  const editor = editorCon('- [x] pera\n- [ ] uva\n- [x] manzana', 'pera')
  ordenar(editor)
  expect(guardado(editor)).toBe('- [x] manzana\n- [x] pera\n- [ ] uva\n')
})

test('ordenarSoloDisponibleEnUnaListaOConVariosParrafos', () => {
  expect(estadoDe(BOTON, editorCon('- b\n- a', 'b')).deshabilitado).toBe(false)
  expect(estadoDe(BOTON, editorCon('uno\n\ndos')).deshabilitado).toBe(false)
  expect(estadoDe(BOTON, editorCon('uno\n\ndos', 'uno')).deshabilitado).toBe(true) // sin selección
  expect(estadoDe(BOTON, editorCon('- solo', 'solo')).deshabilitado).toBe(true) // un único elemento
  expect(estadoDe(BOTON, editorCon('# título\n\npárrafo')).deshabilitado).toBe(true) // no son solo párrafos
})
