import { Editor } from '@tiptap/core'
import { expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { CINTA_INICIO, controlesDe } from './cintaInicio'
import { alternarCopiarFormato, aplicarFormato, aplicarPendiente, formatoPendiente, leerFormato } from './copiarFormato'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const BOTON = controlesDe(CINTA_INICIO).find((control) => control.id === 'copiar-formato')!

function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  // Sin interfaz, Tiptap no carga los plugins (formato pendiente, deshacer): se registran a mano.
  for (const plugin of editor.extensionManager.plugins) editor.registerPlugin(plugin)
  return editor
}

/** Posición justo antes de la primera aparición del texto. */
function posicionDe(editor: Editor, texto: string): number {
  let posicion = -1
  editor.state.doc.descendants((nodo, pos) => {
    if (posicion < 0 && nodo.isText && nodo.text!.includes(texto)) posicion = pos + nodo.text!.indexOf(texto)
  })
  return posicion
}

const cursorEn = (editor: Editor, texto: string) => editor.commands.setTextSelection(posicionDe(editor, texto) + 1)
const seleccionar = (editor: Editor, texto: string) => {
  const desde = posicionDe(editor, texto)
  editor.commands.setTextSelection({ from: desde, to: desde + texto.length })
}
const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)

/** Copia el formato del origen y lo aplica al destino, como el botón y el ratón. */
function copiar(editor: Editor, origen: string, destino: () => void): void {
  cursorEn(editor, origen)
  alternarCopiarFormato(editor)
  destino()
  aplicarPendiente(editor)
}

test('copiarFormatoLlevaLasMarcasAlDestino', () => {
  const editor = editorCon('***origen*** y\n\ndestino uno dos')
  copiar(editor, 'origen', () => seleccionar(editor, 'uno dos'))
  expect(guardado(editor)).toBe('***origen*** y\n\ndestino ***uno dos***\n')
})

test('copiarFormatoLlevaElTituloAlDestino', () => {
  const editor = editorCon('## Origen\n\nun párrafo normal')
  copiar(editor, 'Origen', () => cursorEn(editor, 'párrafo'))
  expect(guardado(editor)).toBe('## Origen\n\n## un párrafo normal\n')
})

test('tituloSeAplicaAlParrafoEnteroYLasMarcasSoloALoSeleccionado', () => {
  const editor = editorCon('## **Origen**\n\nun párrafo normal')
  copiar(editor, 'Origen', () => seleccionar(editor, 'párrafo'))
  expect(guardado(editor)).toBe('## **Origen**\n\n## un **párrafo** normal\n')
})

test('copiarFormatoReemplazaLasMarcasDelDestino', () => {
  const editor = editorCon('*cursiva* y\n\n**negrita** ~~tachado~~')
  copiar(editor, 'cursiva', () => seleccionar(editor, 'negrita'))
  expect(guardado(editor)).toBe('*cursiva* y\n\n*negrita* ~~tachado~~\n')
})

test('copiarFormatoConvierteElDestinoEnLista', () => {
  const editor = editorCon('- [ ] tarea\n\n# Un título')
  copiar(editor, 'tarea', () => cursorEn(editor, 'título'))
  expect(guardado(editor)).toBe('- [ ] tarea\n- [ ] Un título\n')
})

test('copiarFormatoDeCitaYDeParrafoNormal', () => {
  const editor = editorCon('> cita\n\n- elemento\n\notro')
  copiar(editor, 'cita', () => cursorEn(editor, 'otro'))
  expect(guardado(editor)).toBe('> cita\n\n- elemento\n\n> otro\n')
  copiar(editor, 'elemento', () => cursorEn(editor, 'cita')) // cita a lista: la cita se quita
  expect(guardado(editor)).toMatch(/^- cita\n/)
})

test('copiarFormatoNoCopiaElVinculo', () => {
  const editor = editorCon('[**sitio**](https://example.com) y\n\ndestino')
  expect(leerFormato((cursorEn(editor, 'sitio'), editor)).marcas.map((m) => m.tipo)).toEqual(['bold'])
  copiar(editor, 'sitio', () => seleccionar(editor, 'destino'))
  expect(guardado(editor)).toBe('[**sitio**](https://example.com) y\n\n**destino**\n')
})

test('copiarFormatoConservaElVinculoDelDestino', () => {
  const editor = editorCon('**origen**\n\n[sitio](https://example.com)')
  copiar(editor, 'origen', () => seleccionar(editor, 'sitio'))
  expect(guardado(editor)).toBe('**origen**\n\n[**sitio**](https://example.com)\n')
})

test('enUnaTablaSoloSeCopianLasMarcas', () => {
  const editor = editorCon('## **Origen**\n\n| a | b |\n| --- | --- |\n| uno | dos |')
  copiar(editor, 'Origen', () => cursorEn(editor, 'uno'))
  expect(guardado(editor)).toBe('## **Origen**\n\n| a | b |\n| --- | --- |\n| **uno** | dos |\n')
})

test('copiarFormatoSeDeshaceConUnSoloPaso', () => {
  const editor = editorCon('## **Origen**\n\nnormal')
  copiar(editor, 'Origen', () => cursorEn(editor, 'normal'))
  expect(guardado(editor)).toBe('## **Origen**\n\n## **normal**\n')
  editor.commands.undo()
  expect(guardado(editor)).toBe('## **Origen**\n\nnormal\n')
})

test('botonSeActivaYSeDesactivaTrasUnUso', () => {
  const editor = editorCon('**origen**\n\nuno\n\ndos')
  cursorEn(editor, 'origen')
  expect(estadoDe(BOTON, editor).activo).toBe(false)
  alternarCopiarFormato(editor)
  expect(estadoDe(BOTON, editor).activo).toBe(true)
  cursorEn(editor, 'uno')
  aplicarPendiente(editor)
  expect(estadoDe(BOTON, editor).activo).toBe(false)
  cursorEn(editor, 'dos')
  aplicarPendiente(editor) // D-02: un solo uso
  expect(guardado(editor)).toBe('**origen**\n\n**uno**\n\ndos\n')
})

test('pulsarOtraVezCancelaSinAplicar', () => {
  const editor = editorCon('**origen**\n\ndestino')
  cursorEn(editor, 'origen')
  alternarCopiarFormato(editor)
  alternarCopiarFormato(editor)
  expect(formatoPendiente(editor)).toBeNull()
  cursorEn(editor, 'destino')
  aplicarPendiente(editor)
  expect(guardado(editor)).toBe('**origen**\n\ndestino\n')
  expect(editor.can().undo()).toBe(false) // pulsar el botón no entra en el historial
})

test('aplicarFormatoNormalQuitaTituloYMarcas', () => {
  const editor = editorCon('normal\n\n# **Título**')
  cursorEn(editor, 'normal')
  const formato = leerFormato(editor)
  cursorEn(editor, 'Título')
  aplicarFormato(editor, formato)
  expect(guardado(editor)).toBe('normal\n\nTítulo\n')
})
