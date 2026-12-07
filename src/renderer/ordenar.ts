// Ordenar (REQ-015): ordena los elementos de una lista o los párrafos seleccionados.
// Sin diálogo (D-01): un clic deja de la A a la Z; si ya estaba así, de la Z a la A.
import type { Editor } from '@tiptap/core'
import { Fragment, type Node } from '@tiptap/pm/model'
import { TextSelection, type EditorState } from '@tiptap/pm/state'

const LISTAS = ['bulletList', 'orderedList', 'taskList']

/** Orden alfabético en español: sin distinguir mayúsculas ni tildes, y los números por su valor. */
export const compararTextos = new Intl.Collator('es', { numeric: true, sensitivity: 'base' }).compare

/** Los nodos de A a Z; si ya lo estaban, de Z a A. Los iguales conservan su orden relativo. */
export function ordenados<T>(nodos: T[], texto: (nodo: T) => string): T[] {
  const ascendente = [...nodos].sort((a, b) => compararTextos(texto(a), texto(b)))
  if (ascendente.some((nodo, i) => nodo !== nodos[i])) return ascendente
  return [...nodos].sort((a, b) => compararTextos(texto(b), texto(a)))
}

/** El tramo que se ordenaría: los elementos de la lista del cursor o los párrafos seleccionados. */
function tramo(state: EditorState): { desde: number; nodos: Node[] } | null {
  const { $from, $to } = state.selection

  // Dentro de una lista: los elementos del nivel donde está el cursor.
  for (let nivel = $from.depth; nivel > 0; nivel--) {
    const lista = $from.node(nivel)
    if (LISTAS.includes(lista.type.name)) return { desde: $from.start(nivel), nodos: lista.content.content.slice() }
  }

  // Fuera de una lista: dos o más párrafos seguidos seleccionados.
  const rango = $from.blockRange($to)
  if (!rango) return null
  const nodos: Node[] = []
  for (let i = rango.startIndex; i < rango.endIndex; i++) nodos.push(rango.parent.child(i))
  if (nodos.length < 2 || nodos.some((nodo) => nodo.type.name !== 'paragraph')) return null
  return { desde: rango.start, nodos }
}

export const puedeOrdenar = (editor: Editor): boolean => (tramo(editor.state)?.nodos.length ?? 0) > 1

export function ordenar(editor: Editor): boolean {
  return editor
    .chain()
    .focus()
    .command(({ tr, state, dispatch }) => {
      const actual = tramo(state)
      if (!actual || actual.nodos.length < 2) return false
      if (!dispatch) return true

      // Un elemento de lista se ordena por su primer bloque y se mueve con sus subelementos;
      // en una lista de tareas la casilla no cuenta (D-03).
      const nuevos = ordenados(actual.nodos, (nodo) => (nodo.isTextblock ? nodo : (nodo.firstChild ?? nodo)).textContent)
      const hasta = actual.desde + actual.nodos.reduce((total, nodo) => total + nodo.nodeSize, 0)
      tr.replaceWith(actual.desde, hasta, Fragment.from(nuevos))

      // La selección queda sobre lo ordenado, para que otro clic invierta el orden.
      const enLista = !actual.nodos[0].isTextblock
      tr.setSelection(
        enLista
          ? TextSelection.near(tr.doc.resolve(actual.desde + 1))
          : TextSelection.create(tr.doc, actual.desde + 1, hasta - 1)
      )
      return true
    })
    .run()
}
