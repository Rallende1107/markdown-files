// Conversión entre el texto de un archivo .md y el documento del editor (REQ-003, CAMBIO-01).
// Sin interfaz: se prueba directamente en markdown.test.ts.
import { mergeAttributes, type JSONContent } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { MarkdownManager } from '@tiptap/markdown'
import StarterKit from '@tiptap/starter-kit'

// Las imágenes con ruta relativa se muestran resolviéndolas contra la carpeta del .md abierto;
// en el documento (y en el archivo) la ruta queda como estaba.
let carpetaDeImagenes = ''

export function fijarCarpetaDeImagenes(carpeta: string): void {
  carpetaDeImagenes = carpeta
}

export function rutaDeImagen(src: string, carpeta: string): string {
  const esAbsoluta = /^([a-z][a-z0-9+.-]*:|[\\/])/i.test(src)
  if (!carpeta || esAbsoluta) return src
  return encodeURI('file:///' + `${carpeta}/${src}`.replace(/\\/g, '/'))
}

const Imagen = Image.extend({
  renderHTML({ HTMLAttributes }) {
    const atributos = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)
    return ['img', { ...atributos, src: rutaDeImagen(atributos.src ?? '', carpetaDeImagenes) }]
  }
})

/** Extensiones del editor: CommonMark + GFM (REQ-003 D-01). */
export const EXTENSIONES = [StarterKit, TableKit, TaskList, TaskItem.configure({ nested: true }), Imagen]

const gestor = new MarkdownManager({ extensions: EXTENSIONES })

/** Lo que se aparta del archivo al abrir y se repone igual al guardar. */
export type Envoltura = { frontMatter: string; saltoDeLinea: '\r\n' | '\n' }

export const ENVOLTURA_NUEVA: Envoltura = { frontMatter: '', saltoDeLinea: '\r\n' }

const FRONT_MATTER = /^---\n[\s\S]*?\n---\n/

function separar(texto: string): { cuerpo: string; envoltura: Envoltura } {
  const saltoDeLinea = texto.includes('\r\n') ? '\r\n' : '\n'
  const normalizado = texto.replace(/^﻿/, '').replace(/\r\n/g, '\n')
  const frontMatter = FRONT_MATTER.exec(normalizado)?.[0] ?? ''
  return { cuerpo: normalizado.slice(frontMatter.length), envoltura: { frontMatter, saltoDeLinea } }
}

export function abrirMarkdown(texto: string): { documento: JSONContent; envoltura: Envoltura } {
  const { cuerpo, envoltura } = separar(texto)
  return { documento: gestor.parse(cuerpo), envoltura }
}

export function guardarMarkdown(documento: JSONContent, envoltura: Envoltura): string {
  const cuerpo = gestor.serialize(documento).replace(/\s+$/, '')
  const texto = envoltura.frontMatter + (cuerpo ? cuerpo + '\n' : '')
  return texto.replace(/\n/g, envoltura.saltoDeLinea)
}

function tieneHtml(nodo: unknown): boolean {
  if (Array.isArray(nodo)) return nodo.some(tieneHtml)
  if (nodo === null || typeof nodo !== 'object') return false
  return (nodo as { type?: unknown }).type === 'html' || Object.values(nodo).some(tieneHtml)
}

/**
 * Sintaxis que el editor no conserva tal cual al guardar (quedaría como texto literal).
 * Se usa para avisar al abrir. Lista vacía = el archivo se puede editar sin pérdida.
 */
export function contenidoNoSoportado(texto: string): string[] {
  const { cuerpo } = separar(texto)
  const avisos: string[] = []
  if (tieneHtml(gestor.instance.lexer(cuerpo))) avisos.push('HTML incrustado (etiquetas o comentarios)')
  if (/\[\^[^\]\s]+\]/.test(cuerpo)) avisos.push('Notas al pie')
  return avisos
}
