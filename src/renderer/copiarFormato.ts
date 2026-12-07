// Copiar formato (REQ-020): se pulsa sobre el origen y se aplica una vez al destino (D-02).
// El formato pendiente vive en el estado del editor (como Mostrar todo): no entra en el historial,
// no se guarda y la cinta deriva de él si el botón está activado.
import { Extension, type Editor } from '@tiptap/core'
import type { Mark, ResolvedPos } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'

const MARCAS = ['bold', 'italic', 'underline', 'strike', 'code'] // D-01: el vínculo no se copia
const LISTAS = ['bulletList', 'orderedList', 'taskList'] as const

export type Bloque = { nivel: number | null; cita: boolean; lista: (typeof LISTAS)[number] | null } // nivel null = párrafo normal
export type Formato = { marcas: { tipo: string; attrs: Record<string, unknown> }[]; bloque: Bloque }

function bloqueEn($pos: ResolvedPos): Bloque {
  let cita = false
  let lista: Bloque['lista'] = null
  for (let profundidad = $pos.depth; profundidad > 0; profundidad--) {
    const nombre = $pos.node(profundidad).type.name
    if (nombre === 'blockquote') cita = true
    if (!lista && (LISTAS as readonly string[]).includes(nombre)) lista = nombre as Bloque['lista']
  }
  return { nivel: $pos.parent.type.name === 'heading' ? $pos.parent.attrs.level : null, cita, lista }
}

/** Marcas del origen: las del primer texto seleccionado o, sin selección, las del cursor. */
function marcasEn(state: EditorState): readonly Mark[] {
  const { from, to, empty, $from } = state.selection
  if (empty) return state.storedMarks ?? $from.marks()
  let marcas: readonly Mark[] | null = null
  state.doc.nodesBetween(from, to, (nodo) => {
    if (marcas === null && nodo.isText) marcas = nodo.marks
    return marcas === null
  })
  return marcas ?? $from.marks()
}

/** Formato del texto donde está el cursor o la selección. */
export function leerFormato(editor: Editor): Formato {
  const marcas = marcasEn(editor.state)
    .filter((marca) => MARCAS.includes(marca.type.name))
    .map((marca) => ({ tipo: marca.type.name, attrs: marca.attrs }))
  return { marcas, bloque: bloqueEn(editor.state.selection.$from) }
}

const mismoBloque = (a: Bloque, b: Bloque) => a.nivel === b.nivel && a.cita === b.cita && a.lista === b.lista

/**
 * Aplica el formato a la selección, reemplazando el que tenía (CAMBIO-01). El tipo de bloque va al
 * párrafo entero (D-04); las marcas, solo al texto seleccionado o, con un clic sin selección, a todo
 * el párrafo. Dentro de una tabla solo se aplican las marcas (una celda GFM no admite títulos ni listas).
 * Un solo paso de deshacer.
 */
export function aplicarFormato(editor: Editor, formato: Formato): void {
  const cadena = editor.chain().focus()
  if (!editor.isActive('table') && !mismoBloque(bloqueEn(editor.state.selection.$from), formato.bloque)) {
    cadena.clearNodes()
    const { nivel, lista, cita } = formato.bloque
    if (nivel) cadena.setHeading({ level: nivel as 1 | 2 | 3 | 4 | 5 | 6 })
    if (lista === 'bulletList') cadena.toggleBulletList()
    if (lista === 'orderedList') cadena.toggleOrderedList()
    if (lista === 'taskList') cadena.toggleTaskList()
    if (cita) cadena.setBlockquote()
  }
  cadena
    .command(({ tr, state }) => {
      const { empty, $from } = tr.selection
      const desde = empty ? $from.start() : tr.selection.from
      const hasta = empty ? $from.end() : tr.selection.to
      for (const nombre of MARCAS) tr.removeMark(desde, hasta, state.schema.marks[nombre])
      for (const { tipo, attrs } of formato.marcas) tr.addMark(desde, hasta, state.schema.marks[tipo].create(attrs))
      return true
    })
    .run()
}

const clave = new PluginKey<Formato | null>('copiarFormato')

export const formatoPendiente = (editor: Editor): Formato | null => clave.getState(editor.state) ?? null

function fijarPendiente(editor: Editor, formato: Formato | null): void {
  editor.commands.command(({ tr }) => {
    tr.setMeta(clave, formato).setMeta('addToHistory', false)
    return true
  })
}

/** Botón «Copiar formato»: recuerda el formato del origen o, si ya había uno pendiente, cancela. */
export function alternarCopiarFormato(editor: Editor): void {
  fijarPendiente(editor, formatoPendiente(editor) ? null : leerFormato(editor))
}

/** Al soltar el ratón sobre la hoja: aplica el formato pendiente y el botón se desactiva. */
export function aplicarPendiente(editor: Editor): void {
  const formato = formatoPendiente(editor)
  if (!formato) return
  aplicarFormato(editor, formato)
  fijarPendiente(editor, null)
}

export const CopiarFormato = Extension.create({
  name: 'copiarFormato',
  addProseMirrorPlugins: () => [
    new Plugin<Formato | null>({
      key: clave,
      state: {
        init: () => null,
        apply: (tr, pendiente) => {
          const meta = tr.getMeta(clave)
          return meta === undefined ? pendiente : meta
        }
      },
      props: {
        // Esc cancela sin aplicar nada.
        handleKeyDown: (view, evento) => {
          if (evento.key !== 'Escape' || !clave.getState(view.state)) return false
          view.dispatch(view.state.tr.setMeta(clave, null).setMeta('addToHistory', false))
          return true
        }
      }
    })
  ]
})
