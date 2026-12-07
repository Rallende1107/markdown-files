import { Editor } from '@tiptap/core'
import { afterEach, expect, test } from 'vitest'
import { estadoDe } from './Cinta'
import { controlesDe, type Control } from './cintaInicio'
import { aplicarVinculo, CINTA_INSERTAR, insertarImagen, insertarTabla, quitarVinculo, vinculoActual } from './cintaInsertar'
import { abrirMarkdown, EXTENSIONES, fijarCarpetaDeImagenes, guardarMarkdown, rutaDeImagen, rutaParaGuardar } from './markdown'

const CONTROLES = controlesDe(CINTA_INSERTAR) as Control[]
const LF = { frontMatter: '', saltoDeLinea: '\n' } as const

function editorCon(markdown: string): Editor {
  return new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
}

/** Escribe en el cursor como lo haría el teclado (respeta el formato activo). */
const escribir = (editor: Editor, texto: string) => editor.commands.command(({ tr }) => Boolean(tr.insertText(texto)))
const guardado = (editor: Editor) => guardarMarkdown(editor.getJSON(), LF)
/** Abre y vuelve a guardar: lo guardado se tiene que leer igual. */
const idaYVuelta = (markdown: string) => guardarMarkdown(abrirMarkdown(markdown).documento, LF)

afterEach(() => fijarCarpetaDeImagenes(''))

test('cintaDeInsertarSoloTraeLoQueMarkdownPermite', () => {
  expect(CINTA_INSERTAR.map((grupo) => grupo.nombre)).toEqual(['Tablas', 'Ilustraciones', 'Vínculos'])
  expect(CONTROLES.map((control) => control.id)).toEqual(['tabla', 'imagenes', 'vinculo'])
})

test('todoControlHabilitadoDeInsertarActuaOAbreAlgo', () => {
  const sinAccion = CONTROLES.filter((control) => !control.deshabilitado && !control.accion && !control.abre)
  expect(sinAccion.map((control) => control.id)).toEqual([])
})

test('tablaDeTresPorDosGeneraTablaGfm', () => {
  const editor = editorCon('')
  insertarTabla(editor, 3, 2)
  escribir(editor, 'a') // el cursor queda en la primera celda
  const texto = guardado(editor)
  const filas = texto.trim().split('\n')
  expect(filas).toHaveLength(3) // encabezado, separador y una fila
  expect(filas[0]).toMatch(/^\| a +\| +\| +\|$/)
  expect(filas[1]).toMatch(/^\| -+ \| -+ \| -+ \|$/)
  expect(idaYVuelta(texto)).toBe(texto)
})

test('tablaNoDisponibleDentroDeUnaTabla', () => {
  const tabla = CONTROLES.find((control) => control.id === 'tabla')!
  const editor = editorCon('texto')
  expect(estadoDe(tabla, editor).deshabilitado).toBe(false)
  insertarTabla(editor, 2, 2)
  expect(estadoDe(tabla, editor).deshabilitado).toBe(true)
})

test('imagenInsertadaGeneraSuMarkdown', () => {
  const editor = editorCon('')
  fijarCarpetaDeImagenes('C:\\docs')
  insertarImagen(editor, 'C:\\docs\\img\\foto.png')
  expect(guardado(editor)).toBe('![foto](img/foto.png)\n')
})

test('rutaDeImagenRelativaALaCarpetaDelDocumento', () => {
  expect(rutaParaGuardar('C:\\docs\\img\\foto.png', 'C:\\docs')).toBe('img/foto.png')
  expect(rutaParaGuardar('C:\\docs\\foto.png', 'c:/DOCS')).toBe('foto.png')
  expect(rutaParaGuardar('C:\\fotos\\foto.png', 'C:\\docs\\notas')).toBe('../../fotos/foto.png')
  expect(rutaParaGuardar('D:\\fotos\\foto.png', 'C:\\docs')).toBe('D:/fotos/foto.png') // otra unidad
  expect(rutaParaGuardar('C:\\fotos\\foto.png', '')).toBe('C:/fotos/foto.png') // documento sin guardar
})

test('imagenConEspaciosYTildesSeGuardaYSeVuelveALeer', () => {
  const editor = editorCon('')
  fijarCarpetaDeImagenes('C:\\mis docs')
  insertarImagen(editor, 'C:\\mis docs\\mi carpeta\\año nuevo.png')
  const texto = guardado(editor)
  expect(texto).toBe('![año nuevo](mi%20carpeta/año%20nuevo.png)\n')
  expect(idaYVuelta(texto)).toBe(texto)
  // y se muestra desde el disco, sin codificar dos veces
  expect(rutaDeImagen('mi%20carpeta/año%20nuevo.png', 'C:\\mis docs')).toBe(
    'file:///C:/mis%20docs/mi%20carpeta/a%C3%B1o%20nuevo.png'
  )
  expect(rutaDeImagen('C:/fotos/foto.png', '')).toBe('file:///C:/fotos/foto.png')
})

test('vinculoSobreSeleccionGeneraSuMarkdown', () => {
  const editor = editorCon('ver **sitio** ya')
  editor.commands.setTextSelection({ from: 5, to: 10 }) // «sitio»
  const inicial = vinculoActual(editor)
  expect(inicial).toEqual({ texto: 'sitio', direccion: '', existente: false })
  aplicarVinculo(editor, inicial.texto, ' https://example.com ', inicial.texto)
  expect(guardado(editor)).toBe('ver [**sitio**](https://example.com) ya\n') // conserva la negrita
})

test('vinculoSinSeleccionInsertaElTexto', () => {
  const editor = editorCon('ver')
  editor.commands.setTextSelection(4) // cursor al final
  escribir(editor, ' ')
  aplicarVinculo(editor, 'sitio', 'https://example.com', '')
  escribir(editor, ' fin') // lo siguiente ya no es vínculo
  expect(guardado(editor)).toBe('ver [sitio](https://example.com) fin\n')

  const sinTexto = editorCon('')
  aplicarVinculo(sinTexto, '', 'https://example.com', '')
  expect(guardado(sinTexto)).toBe('[https://example.com](https://example.com)\n')
})

test('vinculoExistenteSeEditaCompleto', () => {
  const editor = editorCon('ir a [sitio web](https://example.com) ya')
  editor.commands.setTextSelection(8) // cursor dentro del vínculo
  const inicial = vinculoActual(editor)
  expect(inicial).toEqual({ texto: 'sitio web', direccion: 'https://example.com', existente: true })
  aplicarVinculo(editor, 'otro', 'https://example.org', inicial.texto)
  expect(guardado(editor)).toBe('ir a [otro](https://example.org) ya\n')
})

test('quitarVinculoDejaElTexto', () => {
  const editor = editorCon('ir a [sitio web](https://example.com) ya')
  editor.commands.setTextSelection(8)
  quitarVinculo(editor)
  expect(guardado(editor)).toBe('ir a sitio web ya\n')
})

test('botonVinculoSeActivaSobreUnVinculo', () => {
  const vinculo = CONTROLES.find((control) => control.id === 'vinculo')!
  const editor = editorCon('ir a [sitio](https://example.com) ya')
  editor.commands.setTextSelection(2)
  expect(estadoDe(vinculo, editor).activo).toBe(false)
  editor.commands.setTextSelection(8)
  expect(estadoDe(vinculo, editor).activo).toBe(true)
})
