// Cambiar mayúsculas y minúsculas (REQ-013). Cambia las letras mismas, así que se guarda en el .md.
import type { Editor } from '@tiptap/core'
import type { Mark } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'

/** Entradas del menú, con los textos de la SPEC (L1430–1434). */
export const MODOS_DE_MAYUSCULAS = [
  { id: 'oracion', nombre: 'Tipo oración.' },
  { id: 'minusculas', nombre: 'minúscula' },
  { id: 'mayusculas', nombre: 'MAYÚSCULAS' },
  { id: 'cada-palabra', nombre: 'Poner En Mayúsculas Cada Palabra' },
  { id: 'inverso', nombre: 'tIPO iNVERSO' }
] as const

export type ModoDeMayusculas = (typeof MODOS_DE_MAYUSCULAS)[number]['id']

const mayus = (letra: string) => letra.toLocaleUpperCase('es')
const minus = (letra: string) => letra.toLocaleLowerCase('es')
const esLetra = (caracter: string) => /\p{L}/u.test(caracter)

/** El texto letra a letra ya cambiado. Un salto de línea separa párrafos. */
function porLetra(texto: string, modo: ModoDeMayusculas): string[] {
  let inicioDeOracion = true // la próxima letra empieza una oración
  let trasPunto = false // se acaba de pasar un . ! ?: si sigue un espacio, empieza otra oración
  let enPalabra = false

  return texto.split('').map((caracter) => {
    const letra = esLetra(caracter)
    const empiezaPalabra = letra && !enPalabra
    const empiezaOracion = letra && inicioDeOracion
    enPalabra = letra || (enPalabra && caracter === "'")

    if (caracter === '\n') inicioDeOracion = true
    else if (/[.!?]/.test(caracter)) trasPunto = true
    else if (/\s/.test(caracter)) inicioDeOracion ||= trasPunto
    else if (letra || /\d/.test(caracter)) inicioDeOracion = false
    if (!/[.!?]/.test(caracter)) trasPunto = false

    switch (modo) {
      case 'oracion':
        return empiezaOracion ? mayus(caracter) : caracter
      case 'minusculas':
        return minus(caracter)
      case 'mayusculas':
        return mayus(caracter)
      case 'cada-palabra':
        return empiezaPalabra ? mayus(caracter) : minus(caracter)
      case 'inverso':
        return caracter === mayus(caracter) ? minus(caracter) : mayus(caracter)
    }
  })
}

export const cambiarTexto = (texto: string, modo: ModoDeMayusculas): string => porLetra(texto, modo).join('')

/** Aplica el cambio al texto seleccionado; conserva el formato de cada tramo y la selección. */
export function cambiarMayusculas(editor: Editor, modo: ModoDeMayusculas): boolean {
  return editor
    .chain()
    .focus()
    .command(({ tr, state, dispatch }) => {
      const { from, to } = state.selection
      // Tramos de texto de la selección, con su posición en el documento y en el texto completo.
      const tramos: { desde: number; hasta: number; inicio: number; marcas: readonly Mark[] }[] = []
      let texto = ''
      state.doc.nodesBetween(from, to, (nodo, posicion) => {
        if (nodo.isTextblock && texto) texto += '\n'
        if (!nodo.isText) return
        const desde = Math.max(from, posicion)
        const hasta = Math.min(to, posicion + nodo.nodeSize)
        tramos.push({ desde, hasta, inicio: texto.length, marcas: nodo.marks })
        texto += nodo.text!.slice(desde - posicion, hasta - posicion)
      })
      if (!tramos.length) return false
      if (!dispatch) return true

      const letras = porLetra(texto, modo)
      // De atrás hacia delante: un cambio no mueve las posiciones de los tramos anteriores.
      for (const { desde, hasta, inicio, marcas } of tramos.reverse()) {
        const nuevo = letras.slice(inicio, inicio + hasta - desde).join('')
        tr.replaceWith(desde, hasta, state.schema.text(nuevo, marcas))
      }
      tr.setSelection(TextSelection.create(tr.doc, from, tr.mapping.map(to)))
      return true
    })
    .run()
}
