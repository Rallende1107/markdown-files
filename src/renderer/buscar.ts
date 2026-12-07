// Buscar y reemplazar (REQ-012). La búsqueda, el resaltado y el reemplazo son de la librería
// prosemirror-search (D-04); aquí solo se conecta con el editor.
import { Extension, type Editor } from '@tiptap/core'
import type { Command } from '@tiptap/pm/state'
import { findNext, findPrev, getMatchHighlights, replaceAll, replaceNext, search, SearchQuery, setSearchState } from 'prosemirror-search'

/** Añade al editor el estado de búsqueda y el resaltado de coincidencias. */
export const Buscar = Extension.create({
  name: 'buscar',
  addProseMirrorPlugins: () => [search()]
})

const ejecutar = (editor: Editor, comando: Command) =>
  editor.commands.command(({ state, dispatch }) => comando(state, dispatch))

/** Fija qué se busca y con qué se reemplaza. No distingue mayúsculas (D-03). Texto vacío = sin búsqueda. */
export function fijarBusqueda(editor: Editor, texto: string, reemplazo = ''): void {
  ejecutar(editor, (state, dispatch) => {
    dispatch?.(setSearchState(state.tr, new SearchQuery({ search: texto, replace: reemplazo })))
    return true
  })
}

/** Cuántas veces aparece en la hoja lo que se busca. */
export function coincidencias(editor: Editor): number {
  return getMatchHighlights(editor.state).find().length
}

/** Seleccionan la coincidencia siguiente o anterior al cursor, dando la vuelta al llegar al final. */
export const buscarSiguiente = (editor: Editor) => ejecutar(editor, findNext)
export const buscarAnterior = (editor: Editor) => ejecutar(editor, findPrev)

/** Reemplaza la coincidencia seleccionada y pasa a la siguiente; si no hay ninguna seleccionada, la selecciona. */
export const reemplazar = (editor: Editor) => ejecutar(editor, replaceNext)

/** Reemplaza todas de una vez: se deshace con un solo Ctrl+Z. */
export const reemplazarTodos = (editor: Editor) => ejecutar(editor, replaceAll)

/** Texto seleccionado en una sola línea, para proponerlo al abrir la barra. */
export function textoSeleccionado(editor: Editor): string {
  const { from, to } = editor.state.selection
  const texto = editor.state.doc.textBetween(from, to, '\n')
  return texto.includes('\n') ? '' : texto
}
