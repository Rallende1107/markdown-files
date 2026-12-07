// Grupo Insertar de la cinta de Inicio y lo que hace cada control (REQ-005; REQ-008 lo pasó a Inicio).
// Solo lo que Markdown permite (D-01): tabla, imagen y vínculo. Nombres según SPEC.md L2029–2057.
// REQ-017: tabla de contenido.
import type { Editor } from '@tiptap/core'
import { Image, Link, Table, TableOfContents } from 'lucide-react'
import type { Grupo } from './cintaInicio'
import { insertarIndice, puedeInsertarIndice } from './indice'
import { imagenDesde } from './markdown'

/** Tamaño de la cuadrícula del menú Tabla (screenshots/11-insertar-m03-tabla.png). */
export const CUADRICULA_DE_TABLA = { columnas: 7, filas: 6 }

/** Tabla con la primera fila como encabezado (GFM lo exige); el cursor queda en la primera celda. */
export function insertarTabla(editor: Editor, columnas: number, filas: number): void {
  editor.chain().focus().insertTable({ cols: columnas, rows: filas, withHeaderRow: true }).run()
}

/** Inserta en el cursor la imagen de esa ruta del equipo (D-04: cómo se guarda la ruta). */
export function insertarImagen(editor: Editor, ruta: string): void {
  editor.chain().focus().setImage(imagenDesde(ruta)).run()
}

async function elegirImagen(editor: Editor): Promise<void> {
  const ruta = await window.archivos?.elegirImagen()
  if (ruta) insertarImagen(editor, ruta)
}

export type Vinculo = { texto: string; direccion: string; existente: boolean }

/** Lo que muestra el diálogo al abrirse: el vínculo bajo el cursor, o el texto seleccionado. */
export function vinculoActual(editor: Editor): Vinculo {
  const existente = editor.isActive('link')
  if (existente) editor.commands.extendMarkRange('link')
  const { from, to } = editor.state.selection
  return {
    texto: editor.state.doc.textBetween(from, to, ' '),
    direccion: existente ? (editor.getAttributes('link').href ?? '') : '',
    existente
  }
}

/** Aceptar del diálogo. `original` es el texto que mostró el diálogo al abrirse. */
export function aplicarVinculo(editor: Editor, texto: string, direccion: string, original: string): void {
  const href = direccion.trim()
  if (!href) return
  if (original && texto === original) {
    // Mismo texto: solo se marca la selección, sin perder su formato.
    editor.chain().focus().setLink({ href }).run()
    return
  }
  editor
    .chain()
    .focus()
    .insertContent({ type: 'text', text: texto || href, marks: [{ type: 'link', attrs: { href } }] })
    .unsetMark('link') // lo que se escriba a continuación ya no es parte del vínculo
    .run()
}

export function quitarVinculo(editor: Editor): void {
  editor.chain().focus().extendMarkRange('link').unsetLink().run()
}

export const GRUPO_INSERTAR: Grupo = {
  nombre: 'Insertar',
  bloques: [
    {
      tipo: 'grande',
      control: { id: 'tabla', nombre: 'Tabla', icono: Table, texto: 'Tabla', flecha: true, abre: 'tabla', disponible: (e) => !e.isActive('table') }
    },
    { tipo: 'grande', control: { id: 'imagenes', nombre: 'Imágenes', icono: Image, texto: 'Imágenes', accion: elegirImagen } },
    {
      tipo: 'grande',
      control: { id: 'vinculo', nombre: 'Vínculo', atajo: 'Ctrl+K', icono: Link, texto: 'Vínculo', flecha: true, abre: 'vinculo', activo: (e) => e.isActive('link') }
    },
    {
      // REQ-017 D-01: en Word está en Referencias (SPEC.md L3009); aquí, en Insertar de Inicio.
      tipo: 'grande',
      control: { id: 'tabla-de-contenido', nombre: 'Tabla de contenido', icono: TableOfContents, texto: 'Tabla de contenido', accion: insertarIndice, disponible: puedeInsertarIndice }
    }
  ]
}
