import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { CINTA_INICIO, controlesDe, type Control } from './cintaInicio'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const CONTROLES = controlesDe(CINTA_INICIO)
const LF = { frontMatter: '', saltoDeLinea: '\n' } as const

/** Editor sin interfaz con el Markdown dado y todo seleccionado. */
function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  editor.commands.selectAll()
  return editor
}

/** Pulsa los controles indicados y devuelve el Markdown que se guardaría. */
function pulsar(editor: Editor, ...ids: string[]): string {
  for (const id of ids) {
    const control = CONTROLES.find((c) => c.id === id)
    if (!control?.accion) throw new Error(`Control sin acción: ${id}`)
    control.accion(editor)
  }
  return guardarMarkdown(editor.getJSON(), LF)
}

test('cintaDeInicioTieneSusSieteGruposEnOrden', () => {
  expect(CINTA_INICIO.map((grupo) => grupo.nombre)).toEqual(['Portapapeles', 'Fuente', 'Párrafo', 'Estilos', 'Insertar', 'Edición', 'Tema'])
})

test('soloQuedanDeshabilitadosLosSeisControlesConReqPendiente', () => {
  const deshabilitados = CONTROLES.filter((control) => control.deshabilitado).map((control) => control.id)

  expect(deshabilitados.sort()).toEqual(
    // REQ-008 D-02: hasta REQ-012 a REQ-016
    ['mayusculas', 'lista-multinivel', 'ordenar', 'mostrar-todo', 'buscar', 'reemplazar'].sort()
  )
  expect(CONTROLES).toHaveLength(24 + 5) // 24 controles y 5 estilos
})

test('ningunaFlechaSinMenu', () => {
  const flechas = (CONTROLES as Control[]).filter((control) => control.flecha && !control.deshabilitado && !control.abre)
  expect(flechas.map((control) => control.id)).toEqual([])
})

test('todoControlHabilitadoActuaOAbreAlgo', () => {
  const sinAccion = (CONTROLES as Control[]).filter((control) => !control.deshabilitado && !control.accion && !control.abre)
  expect(sinAccion.map((control) => control.id)).toEqual([])
})

test('negritaCursivaYTachadoGeneranSuMarkdown', () => {
  expect(pulsar(editorCon('hola'), 'negrita')).toBe('**hola**\n')
  expect(pulsar(editorCon('hola'), 'cursiva')).toBe('*hola*\n')
  expect(pulsar(editorCon('hola'), 'tachado')).toBe('~~hola~~\n')
  expect(pulsar(editorCon('**hola**'), 'negrita')).toBe('hola\n') // alterna
})

test('subrayadoSeGuardaComoEtiquetaU', () => {
  const guardado = pulsar(editorCon('hola'), 'subrayado')
  expect(guardado).toBe('<u>hola</u>\n')
  expect(guardarMarkdown(abrirMarkdown(guardado).documento, LF)).toBe(guardado) // y se vuelve a leer
})

test('borrarFormatoQuitaLasMarcas', () => {
  expect(pulsar(editorCon('**a** *b* ~~c~~ `d` [e](https://example.com)'), 'borrar-formato')).toBe('a b c d e\n')
})

test('vinetasYNumeracionGeneranListas', () => {
  expect(pulsar(editorCon('uno\n\ndos'), 'vinetas')).toBe('- uno\n- dos\n')
  expect(pulsar(editorCon('uno\n\ndos'), 'numeracion')).toBe('1. uno\n2. dos\n')
  expect(pulsar(editorCon('- uno\n- dos'), 'vinetas')).toBe('uno\n\ndos\n') // alterna
})

test('aumentarSangriaAnidaElElemento', () => {
  const editor = editorCon('- uno\n- dos')
  editor.commands.setTextSelection(editor.state.doc.content.size - 2) // cursor en «dos»
  expect(pulsar(editor, 'aumentar-sangria')).toBe('- uno\n  - dos\n')
  expect(pulsar(editor, 'disminuir-sangria')).toBe('- uno\n- dos\n')
})

test('sangriaSoloDisponibleDentroDeUnaLista', () => {
  const sangria = CONTROLES.find((c) => c.id === 'disminuir-sangria')!
  expect(estadoDe(sangria, editorCon('texto')).deshabilitado).toBe(true)
  const enLista = editorCon('- uno')
  enLista.commands.setTextSelection(4)
  expect(estadoDe(sangria, enLista).deshabilitado).toBe(false)
})

test('estilosGeneranTitulosYCita', () => {
  expect(pulsar(editorCon('hola'), 'titulo-1')).toBe('# hola\n')
  expect(pulsar(editorCon('hola'), 'titulo-2')).toBe('## hola\n')
  expect(pulsar(editorCon('hola'), 'titulo-3')).toBe('### hola\n')
  expect(pulsar(editorCon('hola'), 'cita')).toBe('> hola\n')
  expect(pulsar(editorCon('# hola'), 'normal')).toBe('hola\n')
  expect(pulsar(editorCon('> hola'), 'normal')).toBe('hola\n')
})

test('lineaHorizontalGeneraTresGuiones', () => {
  const editor = editorCon('antes')
  editor.commands.setTextSelection(6) // cursor al final
  expect(pulsar(editor, 'bordes')).toContain('antes\n\n---')
})

test('botonesReflejanElFormatoDelCursor', () => {
  const editor = editorCon('# **hola**')
  const activos = CONTROLES.filter((control) => estadoDe(control, editor).activo).map((control) => control.id)
  expect(activos.sort()).toEqual(['negrita', 'titulo-1'])
})

test('cortarYCopiarRequierenSeleccion', () => {
  const editor = editorCon('hola')
  const copiar = CONTROLES.find((c) => c.id === 'copiar')!
  expect(estadoDe(copiar, editor).deshabilitado).toBe(false)
  editor.commands.setTextSelection(2)
  expect(estadoDe(copiar, editor).deshabilitado).toBe(true)
})
