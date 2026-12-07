import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { CINTA_INICIO, controlesDe } from './cintaInicio'
import { alternarMarcas, marcasDe, marcasVisibles } from './marcas'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const MOSTRAR_TODO = controlesDe(CINTA_INICIO).find((c) => c.id === 'mostrar-todo')!

function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  // Sin interfaz, Tiptap no carga los plugins (marcas, deshacer): se registran a mano.
  for (const plugin of editor.extensionManager.plugins) editor.registerPlugin(plugin)
  return editor
}

/** Símbolos de las marcas en orden, con el texto que va justo antes de cada una. */
const simbolos = (markdown: string) => {
  const editor = editorCon(markdown)
  return marcasDe(editor.state.doc).map(({ pos, simbolo }) => editor.state.doc.textBetween(Math.max(0, pos - 3), pos, '') + simbolo)
}

test('mostrarTodoAlternaYQuedaMarcado', () => {
  const editor = editorCon('hola')
  expect(MOSTRAR_TODO.deshabilitado).toBeFalsy()
  expect(estadoDe(MOSTRAR_TODO, editor).activo).toBe(false) // D-03: parte oculto
  MOSTRAR_TODO.accion!(editor)
  expect(marcasVisibles(editor)).toBe(true)
  expect(estadoDe(MOSTRAR_TODO, editor).activo).toBe(true)
  alternarMarcas(editor)
  expect(marcasVisibles(editor)).toBe(false)
})

test('marcasDeParrafoYSaltoDeLinea', () => {
  // Título, párrafo con salto de línea (dos espacios al final) y elemento de lista.
  expect(simbolos('# uno\n\ndos  \ntres\n\n- cua')).toEqual(['uno¶', 'dos↵', 'res¶', 'cua¶'])
})

test('sinParrafoEnCeldasNiEnCodigo', () => {
  expect(simbolos('| a | b |\n| --- | --- |\n| c | d |\n\n```\ncódigo\n```\n\nfin')).toEqual(['fin¶'])
})

test('mostrarTodoNoCambiaElMarkdownNiElHistorial', () => {
  const markdown = '# uno\n\ndos  \ntres\n'
  const editor = editorCon(markdown)
  alternarMarcas(editor)
  expect(guardarMarkdown(editor.getJSON(), LF)).toBe(guardarMarkdown(abrirMarkdown(markdown).documento, LF))
  expect(editor.can().undo()).toBe(false) // no entra en el historial de deshacer
})
