import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { CINTA_INICIO, controlesDe, type Control } from './cintaInicio'
import { insertarIndice, irAlTitulo, titulosDe } from './indice'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const BOTON = controlesDe(CINTA_INICIO).find((control) => control.id === 'tabla-de-contenido') as Control

function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  editor.commands.setTextSelection(1) // cursor al inicio
  return editor
}

const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)
const anclas = (markdown: string) => titulosDe(editorCon(markdown).state.doc).map((titulo) => titulo.ancla)

test('indiceSeGeneraAnidadoSegunElNivelDeLosTitulos', () => {
  const editor = editorCon('inicio\n\n# Introducción\n\n## Alcance\n\n### Detalle\n\n#### Fuera\n\n# Instalación')
  insertarIndice(editor)
  expect(guardado(editor)).toBe(
    '- [Introducción](#introducción)\n' +
      '  - [Alcance](#alcance)\n' +
      '    - [Detalle](#detalle)\n' +
      '- [Instalación](#instalación)\n\n' +
      'inicio\n\n# Introducción\n\n## Alcance\n\n### Detalle\n\n#### Fuera\n\n# Instalación\n'
  )
})

test('anclasSiguenLaReglaDeGitHub', () => {
  expect(anclas('# Instalación Rápida\n\n## ¿Qué es? (v2.0)\n\n## Año_nuevo & más')).toEqual([
    'instalación-rápida',
    'qué-es-v20',
    'año_nuevo--más'
  ])
})

test('titulosRepetidosRecibenSufijo', () => {
  expect(anclas('# Uso\n\n## Uso\n\n#### Uso\n\n## Uso')).toEqual(['uso', 'uso-1', 'uso-2', 'uso-3'])
})

test('saltoDeNivelAnidaSoloUnNivel', () => {
  const editor = editorCon('x\n\n# Uno\n\n### Tres\n\n## Dos')
  insertarIndice(editor)
  expect(guardado(editor)).toMatch(/^- \[Uno\]\(#uno\)\n {2}- \[Tres\]\(#tres\)\n {2}- \[Dos\]\(#dos\)\n\n/)
})

test('actualizarReemplazaElIndiceExistente', () => {
  const editor = editorCon('Texto\n\n- [Viejo](#viejo)\n\n# Nuevo\n\n## Otro')
  // Sin interfaz, Tiptap no carga el plugin de deshacer: se registra a mano (como en buscar.test.ts).
  for (const plugin of editor.extensionManager.plugins) editor.registerPlugin(plugin)
  editor.commands.setTextSelection(editor.state.doc.content.size - 1) // cursor lejos del índice
  insertarIndice(editor)
  expect(guardado(editor)).toBe('Texto\n\n- [Nuevo](#nuevo)\n  - [Otro](#otro)\n\n# Nuevo\n\n## Otro\n')
  editor.commands.undo()
  expect(guardado(editor)).toBe('Texto\n\n- [Viejo](#viejo)\n\n# Nuevo\n\n## Otro\n')
})

test('listaConVinculosExternosNoSeTomaPorIndice', () => {
  const editor = editorCon('- [Sitio](https://example.com)\n\n# Título')
  editor.commands.setTextSelection(editor.state.doc.content.size - 1)
  insertarIndice(editor)
  expect(guardado(editor)).toContain('- [Sitio](https://example.com)')
  expect(guardado(editor)).toContain('- [Título](#título)')
})

test('sinTitulosElBotonEstaDeshabilitado', () => {
  expect(estadoDe(BOTON, editorCon('solo texto\n\n#### Nivel cuatro')).deshabilitado).toBe(true)
  expect(estadoDe(BOTON, editorCon('# Uno')).deshabilitado).toBe(false)
})

test('indiceSeConservaAlGuardarYAbrir', () => {
  const editor = editorCon('x\n\n# Introducción\n\n## Alcance')
  insertarIndice(editor)
  const texto = guardado(editor)
  expect(guardarMarkdown(abrirMarkdown(texto).documento, LF)).toBe(texto)
})

test('vinculoInternoEncuentraSuTitulo', () => {
  const editor = editorCon('- [Instalación](#instalación)\n\n# Uso\n\n# Instalación')
  expect(irAlTitulo(editor, '#instalaci%C3%B3n')).toBe(true)
  expect(editor.state.selection.$from.parent.textContent).toBe('Instalación')
  expect(irAlTitulo(editor, '#no-existe')).toBe(false)
  expect(irAlTitulo(editor, 'https://example.com')).toBe(false)
})
