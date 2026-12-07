import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'
import { COMANDOS_DE_TABLA } from './tabla'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const TABLA = '| a | b |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |\n'

/** Editor con el Markdown dado y el cursor dentro del texto indicado. */
function editorEn(markdown: string, texto: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  let posicion = 0
  editor.state.doc.descendants((nodo, pos) => {
    if (nodo.isText && nodo.text === texto) posicion = pos
  })
  editor.commands.setTextSelection(posicion)
  return editor
}

/** Ejecuta los comandos indicados y devuelve el Markdown que se guardaría. */
function ejecutar(editor: Editor, ...ids: string[]): string {
  for (const id of ids) COMANDOS_DE_TABLA.find((comando) => comando.id === id)!.accion(editor)
  return guardarMarkdown(editor.getJSON(), LF)
}

test('insertarFilaYColumnaAmplianLaTabla', () => {
  expect(ejecutar(editorEn(TABLA, '1'), 'fila-encima')).toBe('| a | b |\n| --- | --- |\n|  |  |\n| 1 | 2 |\n| 3 | 4 |\n')
  expect(ejecutar(editorEn(TABLA, '1'), 'fila-debajo')).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |\n|  |  |\n| 3 | 4 |\n')
  expect(ejecutar(editorEn(TABLA, 'a'), 'columna-izquierda')).toBe('|  | a | b |\n| --- | --- | --- |\n|  | 1 | 2 |\n|  | 3 | 4 |\n')
  expect(ejecutar(editorEn(TABLA, '2'), 'columna-derecha')).toBe('| a | b |  |\n| --- | --- | --- |\n| 1 | 2 |  |\n| 3 | 4 |  |\n')
})

test('insertarFilaEncimaDelEncabezadoDejaLaNuevaComoEncabezado', () => {
  const guardado = ejecutar(editorEn(TABLA, 'a'), 'fila-encima')
  expect(guardado).toBe('|  |  |\n| --- | --- |\n| a | b |\n| 1 | 2 |\n| 3 | 4 |\n')
  expect(guardarMarkdown(abrirMarkdown(guardado).documento, LF)).toBe(guardado) // y se vuelve a leer igual
})

test('eliminarFilaYColumnaReducenLaTabla', () => {
  expect(ejecutar(editorEn(TABLA, '3'), 'eliminar-fila')).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |\n')
  expect(ejecutar(editorEn(TABLA, '2'), 'eliminar-columna')).toBe('| a |\n| --- |\n| 1 |\n| 3 |\n')
})

test('eliminarFilaDeEncabezadoDejaOtroEncabezado', () => {
  const editor = editorEn(TABLA, 'a')
  expect(ejecutar(editor, 'eliminar-fila')).toBe('| 1 | 2 |\n| --- | --- |\n| 3 | 4 |\n')
  expect(editor.state.doc.firstChild?.firstChild?.firstChild?.type.name).toBe('tableHeader')
})

test('eliminarLaUltimaFilaOColumnaEliminaLaTabla', () => {
  expect(ejecutar(editorEn('antes\n\n| a | b |\n| --- | --- |\n', 'a'), 'eliminar-fila')).toBe('antes\n')
  expect(ejecutar(editorEn('antes\n\n| a |\n| --- |\n| 1 |\n', '1'), 'eliminar-columna')).toBe('antes\n')
})

test('eliminarTablaNoDejaRestos', () => {
  expect(ejecutar(editorEn('antes\n\n' + TABLA + '\ndespués\n', '2'), 'eliminar-tabla')).toBe('antes\n\ndespués\n')
})

test('comandosDeTablaFueraDeUnaTablaNoHacenNada', () => {
  const editor = editorEn('solo texto\n', 'solo texto')
  expect(ejecutar(editor, ...COMANDOS_DE_TABLA.map((comando) => comando.id))).toBe('solo texto\n')
})
