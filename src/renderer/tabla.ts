// Comandos para editar una tabla ya insertada (REQ-006). Esta lista es su catálogo:
// la dibuja el menú contextual de la tabla (MenuContextualTabla.tsx).
// Extensión declarada: los textos no vienen de la SPEC, que no documenta la edición de tablas (L4337).
import type { Editor } from '@tiptap/core'
import { Fragment, type Node } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import { compararTextos } from './ordenar'

export type ComandoDeTabla = {
  id: string
  texto: string
  separadorAntes?: boolean
  accion: (editor: Editor) => void
}

/** La tabla donde está el cursor, si la hay. */
function tablaActual(editor: Editor): Node | null {
  const { $from } = editor.state.selection
  for (let nivel = $from.depth; nivel > 0; nivel--) {
    if ($from.node(nivel).type.name === 'table') return $from.node(nivel)
  }
  return null
}

const eliminar = (parte: 'deleteRow' | 'deleteColumn') => (editor: Editor) => {
  const tabla = tablaActual(editor)
  if (!tabla) return
  // Quitar la única fila o columna que queda es quitar la tabla.
  const cuantas = parte === 'deleteRow' ? tabla.childCount : (tabla.firstChild?.childCount ?? 0)
  if (cuantas <= 1) {
    editor.chain().focus().deleteTable().run()
    return
  }
  // GFM exige una fila de encabezado: si se elimina, la primera que queda pasa a serlo.
  // En una sola cadena, para que Deshacer lo revierta de una vez.
  if (parte === 'deleteRow' && editor.isActive('tableHeader')) editor.chain().focus().deleteRow().toggleHeaderRow().run()
  else editor.chain().focus()[parte]().run()
}

/**
 * Ordena las filas de la tabla por la columna del cursor (REQ-019), con el criterio de REQ-015.
 * El encabezado no se mueve, las celdas vacías van al final y los iguales conservan su orden.
 */
export function ordenarFilas(editor: Editor, descendente: boolean): boolean {
  return editor
    .chain()
    .focus()
    .command(({ tr, state, dispatch }) => {
      const { $from } = state.selection
      let nivel = $from.depth
      while (nivel > 0 && $from.node(nivel).type.name !== 'table') nivel--
      if (nivel === 0) return false

      const tabla = $from.node(nivel)
      const columna = $from.index(nivel + 1) // la celda del cursor dentro de su fila
      const filas = tabla.content.content.slice()
      const conEncabezado = filas[0]?.firstChild?.type.name === 'tableHeader'
      const encabezado = conEncabezado ? filas.slice(0, 1) : []
      const datos = conEncabezado ? filas.slice(1) : filas
      if (datos.length < 2) return false
      if (!dispatch) return true

      const texto = (fila: Node) => (columna < fila.childCount ? fila.child(columna).textContent.trim() : '')
      const nuevos = [...datos].sort((a, b) => {
        const [ta, tb] = [texto(a), texto(b)]
        if (!ta || !tb) return (ta ? 0 : 1) - (tb ? 0 : 1) // vacías al final en ambos sentidos
        return descendente ? compararTextos(tb, ta) : compararTextos(ta, tb)
      })

      // Se reemplazan las filas (no la tabla): el tamaño no cambia y el cursor queda donde estaba.
      const desde = $from.start(nivel)
      tr.replaceWith(desde, desde + tabla.content.size, Fragment.from([...encabezado, ...nuevos]))
      tr.setSelection(TextSelection.near(tr.doc.resolve($from.pos)))
      return true
    })
    .run()
}

export const COMANDOS_DE_TABLA: ComandoDeTabla[] = [
  {
    id: 'fila-encima',
    texto: 'Insertar fila encima',
    accion: (e) => {
      // Encima del encabezado, la fila nueva pasa a ser el encabezado y la anterior una fila normal.
      if (e.isActive('tableHeader')) e.chain().focus().toggleHeaderRow().addRowBefore().toggleHeaderRow().run()
      else e.chain().focus().addRowBefore().run()
    }
  },
  { id: 'fila-debajo', texto: 'Insertar fila debajo', accion: (e) => e.chain().focus().addRowAfter().run() },
  { id: 'columna-izquierda', texto: 'Insertar columna a la izquierda', accion: (e) => e.chain().focus().addColumnBefore().run() },
  { id: 'columna-derecha', texto: 'Insertar columna a la derecha', accion: (e) => e.chain().focus().addColumnAfter().run() },
  { id: 'eliminar-fila', texto: 'Eliminar fila', separadorAntes: true, accion: eliminar('deleteRow') },
  { id: 'eliminar-columna', texto: 'Eliminar columna', accion: eliminar('deleteColumn') },
  { id: 'eliminar-tabla', texto: 'Eliminar tabla', accion: (e) => e.chain().focus().deleteTable().run() },
  // REQ-019 D-01: dos entradas, una por sentido.
  { id: 'ordenar-a-z', texto: 'Ordenar de la A a la Z', separadorAntes: true, accion: (e) => ordenarFilas(e, false) },
  { id: 'ordenar-z-a', texto: 'Ordenar de la Z a la A', accion: (e) => ordenarFilas(e, true) }
]
