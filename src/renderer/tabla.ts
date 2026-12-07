// Comandos para editar una tabla ya insertada (REQ-006). Esta lista es su catálogo:
// la dibuja el menú contextual de la tabla (MenuContextualTabla.tsx).
// Extensión declarada: los textos no vienen de la SPEC, que no documenta la edición de tablas (L4337).
import type { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'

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
  { id: 'eliminar-tabla', texto: 'Eliminar tabla', accion: (e) => e.chain().focus().deleteTable().run() }
]
