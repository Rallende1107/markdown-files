// Índice: tabla de contenido con vínculos a los títulos (REQ-017).
// Sin interfaz: se prueba directamente en indice.test.ts.
import type { Editor, JSONContent } from '@tiptap/core'
import type { Node as NodoPM } from '@tiptap/pm/model'
import GithubSlugger from 'github-slugger'

export type Titulo = { nivel: number; texto: string; ancla: string; posicion: number }

const NIVEL_MAXIMO = 3 // D-04: los títulos que ofrece la cinta

/**
 * Títulos del documento con su ancla según la regla de GitHub (D-05). Se recorren todos los niveles,
 * porque GitHub numera los repetidos (`-1`, `-2`) contando cualquier título.
 */
export function titulosDe(documento: NodoPM): Titulo[] {
  const slugger = new GithubSlugger()
  const titulos: Titulo[] = []
  documento.descendants((nodo, posicion) => {
    if (nodo.type.name !== 'heading') return true
    titulos.push({ nivel: nodo.attrs.level, texto: nodo.textContent, ancla: slugger.slug(nodo.textContent), posicion })
    return false
  })
  return titulos
}

const elemento = (titulo: Titulo): JSONContent => ({
  type: 'listItem',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: titulo.texto, marks: [{ type: 'link', attrs: { href: `#${titulo.ancla}` } }] }] }]
})

/** Lista de viñetas anidada según el nivel; un salto de nivel (1 a 3) anida solo uno más. */
function listaDe(titulos: Titulo[]): JSONContent {
  const raiz: JSONContent = { type: 'bulletList', content: [] }
  const pila: { nivel: number; lista: JSONContent }[] = [{ nivel: 0, lista: raiz }]
  for (const titulo of titulos) {
    while (pila.length > 1 && pila[pila.length - 1].nivel >= titulo.nivel) pila.pop()
    const padre = pila[pila.length - 1]
    const item = elemento(titulo)
    padre.lista.content!.push(item)
    const sublista: JSONContent = { type: 'bulletList', content: [] }
    item.content!.push(sublista)
    pila.push({ nivel: titulo.nivel, lista: sublista })
  }
  return quitarListasVacias(raiz)
}

function quitarListasVacias(nodo: JSONContent): JSONContent {
  if (!nodo.content) return nodo
  const content = nodo.content.filter((hijo) => !(hijo.type === 'bulletList' && hijo.content?.length === 0)).map(quitarListasVacias)
  return { ...nodo, content }
}

const esVinculoInterno = (nodo: NodoPM) => nodo.marks.some((marca) => marca.type.name === 'link' && String(marca.attrs.href).startsWith('#'))

/** Un índice es una lista de viñetas donde cada elemento es solo un vínculo `#…` (y sus sublistas). */
function esIndice(lista: NodoPM): boolean {
  let valido = lista.childCount > 0
  lista.forEach((item) => {
    item.forEach((hijo, _desplazamiento, i) => {
      if (i === 0) {
        const textos: NodoPM[] = []
        hijo.forEach((t) => textos.push(t))
        if (hijo.type.name !== 'paragraph' || textos.length !== 1 || !textos[0].isText || !esVinculoInterno(textos[0])) valido = false
      } else if (hijo.type.name !== 'bulletList' || !esIndice(hijo)) valido = false
    })
  })
  return valido
}

/** Posición y tamaño del primer índice del documento, si lo hay. */
function indiceExistente(documento: NodoPM): { desde: number; hasta: number } | null {
  let encontrado: { desde: number; hasta: number } | null = null
  documento.descendants((nodo, posicion) => {
    if (encontrado) return false
    if (nodo.type.name === 'bulletList' && esIndice(nodo)) {
      encontrado = { desde: posicion, hasta: posicion + nodo.nodeSize }
      return false
    }
    return true
  })
  return encontrado
}

const titulosDelIndice = (documento: NodoPM) => titulosDe(documento).filter((titulo) => titulo.nivel <= NIVEL_MAXIMO)

export const puedeInsertarIndice = (editor: Editor) => titulosDelIndice(editor.state.doc).length > 0

/** Inserta el índice en el cursor o, si ya hay uno, lo reemplaza en su sitio (D-02). Un solo paso de deshacer. */
export function insertarIndice(editor: Editor): void {
  const titulos = titulosDelIndice(editor.state.doc)
  if (titulos.length === 0) return
  const lista = listaDe(titulos)
  const existente = indiceExistente(editor.state.doc)
  if (existente) editor.chain().focus().insertContentAt({ from: existente.desde, to: existente.hasta }, lista).run()
  else editor.chain().focus().insertContent(lista).run()
}

/** Ctrl+clic en un vínculo `#…` (D-03): lleva el cursor al título. Devuelve si lo encontró. */
export function irAlTitulo(editor: Editor, href: string): boolean {
  if (!href.startsWith('#')) return false
  let ancla = href.slice(1)
  try {
    ancla = decodeURIComponent(ancla)
  } catch {
    // un % suelto: se compara tal cual
  }
  const titulo = titulosDe(editor.state.doc).find((t) => t.ancla === ancla.toLowerCase() || t.ancla === ancla)
  if (!titulo) return false
  editor.chain().focus().setTextSelection(titulo.posicion + 1).scrollIntoView().run()
  return true
}
