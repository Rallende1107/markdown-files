// Mostrar todo (REQ-016): dibuja ¶ al final de cada párrafo y ↵ en cada salto de línea (D-01).
// Son decoraciones del editor, no parte del documento: no se guardan ni se copian.
import { Extension, type Editor } from '@tiptap/core'
import type { Node as Nodo } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

const clave = new PluginKey<boolean>('marcas')

export type Marca = { pos: number; simbolo: '¶' | '↵' }

const SIN_PARRAFO = ['tableCell', 'tableHeader'] // D-04: sin ¶ en las celdas

/** Dónde va cada marca. Sin marcas en los bloques de código (D-04). */
export function marcasDe(doc: Nodo): Marca[] {
  const marcas: Marca[] = []
  doc.descendants((nodo, pos, padre) => {
    if (nodo.type.name === 'codeBlock') return false
    if (nodo.type.name === 'hardBreak') marcas.push({ pos, simbolo: '↵' })
    else if (nodo.isTextblock && !SIN_PARRAFO.includes(padre?.type.name ?? '')) {
      marcas.push({ pos: pos + nodo.nodeSize - 1, simbolo: '¶' })
    }
    return true
  })
  return marcas.sort((a, b) => a.pos - b.pos) // el ¶ de un párrafo se anota antes que sus ↵
}

function dibujar(simbolo: string): HTMLElement {
  const span = document.createElement('span')
  span.className = 'marca-de-formato'
  span.textContent = simbolo
  return span
}

export const Marcas = Extension.create({
  name: 'marcas',
  addProseMirrorPlugins: () => [
    new Plugin<boolean>({
      key: clave,
      state: {
        init: () => false, // D-03: siempre parte oculto
        apply: (tr, visible) => tr.getMeta(clave) ?? visible
      },
      props: {
        decorations: (state) =>
          clave.getState(state)
            ? DecorationSet.create(
                state.doc,
                marcasDe(state.doc).map(({ pos, simbolo }) =>
                  Decoration.widget(pos, () => dibujar(simbolo), { side: simbolo === '¶' ? 1 : -1, key: simbolo })
                )
              )
            : null
      }
    })
  ]
})

export const marcasVisibles = (editor: Editor) => clave.getState(editor.state) ?? false

/** Muestra u oculta las marcas. No cambia el documento ni entra en el historial de deshacer. */
export function alternarMarcas(editor: Editor): void {
  const visible = marcasVisibles(editor)
  editor.commands.command(({ tr }) => {
    tr.setMeta(clave, !visible).setMeta('addToHistory', false)
    return true
  })
}
