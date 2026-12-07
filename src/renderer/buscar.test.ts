import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { buscarSiguiente, coincidencias, fijarBusqueda, reemplazar, reemplazarTodos } from './buscar'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const

function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  // Sin interfaz, Tiptap no carga los plugins (búsqueda, deshacer): se registran a mano.
  for (const plugin of editor.extensionManager.plugins) editor.registerPlugin(plugin)
  return editor
}

const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)

test('buscarCuentaLasCoincidencias', () => {
  const editor = editorCon('# casa\n\nUna casa y otra casa.\n\n| casa | b |\n| --- | --- |\n| c | d |\n')
  fijarBusqueda(editor, 'casa')
  expect(coincidencias(editor)).toBe(4)
})

test('buscarNoDistingueMayusculas', () => {
  const editor = editorCon('Casa, CASA y casa.\n')
  fijarBusqueda(editor, 'casa')
  expect(coincidencias(editor)).toBe(3)
})

test('buscarVacioNoResaltaNada', () => {
  const editor = editorCon('casa\n')
  fijarBusqueda(editor, 'casa')
  fijarBusqueda(editor, '')
  expect(coincidencias(editor)).toBe(0)
})

test('buscarNoMiraLaSintaxisMarkdown', () => {
  const editor = editorCon('Texto en **negrita**.\n')
  fijarBusqueda(editor, '**')
  expect(coincidencias(editor)).toBe(0)
})

test('reemplazarCambiaSoloLaCoincidenciaActual', () => {
  const editor = editorCon('uno dos uno\n')
  fijarBusqueda(editor, 'uno', 'tres')
  buscarSiguiente(editor)
  reemplazar(editor)
  expect(guardado(editor)).toBe('tres dos uno\n')
})

test('reemplazarTodosCambiaTodasYConservaElFormato', () => {
  const editor = editorCon('Una **casa** grande y otra casa.\n')
  fijarBusqueda(editor, 'casa', 'torre')
  reemplazarTodos(editor)
  expect(guardado(editor)).toBe('Una **torre** grande y otra torre.\n')
})

test('reemplazarTodosSeDeshaceDeUnaVez', () => {
  const editor = editorCon('uno uno uno\n')
  fijarBusqueda(editor, 'uno', 'dos')
  reemplazarTodos(editor)
  editor.commands.undo()
  expect(guardado(editor)).toBe('uno uno uno\n')
})
