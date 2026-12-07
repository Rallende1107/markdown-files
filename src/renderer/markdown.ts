// Conversión entre el texto de un archivo .md y el documento del editor (REQ-003, CAMBIO-01).
// Sin interfaz: se prueba directamente en markdown.test.ts.
import { Buscar } from './buscar'
import { CopiarFormato } from './copiarFormato'
import { Marcas } from './marcas'
import { mergeAttributes, type JSONContent } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Table, TableKit } from '@tiptap/extension-table'
import { MarkdownManager } from '@tiptap/markdown'
import StarterKit from '@tiptap/starter-kit'

// Las imágenes con ruta relativa se muestran resolviéndolas contra la carpeta del .md abierto;
// en el documento (y en el archivo) la ruta queda como estaba.
let carpetaDeImagenes = ''

export function fijarCarpetaDeImagenes(carpeta: string): void {
  carpetaDeImagenes = carpeta
}

/** Ruta del disco como dirección `file:`. Admite rutas que ya traen %20 sin codificarlas dos veces. */
function comoUrl(ruta: string): string {
  let limpia = ruta
  try {
    limpia = decodeURI(ruta)
  } catch {
    // un % suelto en el nombre: se deja como está
  }
  return encodeURI('file:///' + limpia.replace(/\\/g, '/'))
}

export function rutaDeImagen(src: string, carpeta: string): string {
  if (/^[a-z]:[\\/]/i.test(src)) return comoUrl(src) // ruta absoluta de Windows (C:/…)
  const esAbsoluta = /^([a-z][a-z0-9+.-]*:|[\\/])/i.test(src)
  if (!carpeta || esAbsoluta) return src
  return comoUrl(`${carpeta}/${src}`)
}

/**
 * Ruta que se guarda en el .md para una imagen del equipo (REQ-005 D-04): relativa a la carpeta
 * del documento, o absoluta si el documento aún no se guardó o está en otra unidad. Siempre con `/`
 * y con los espacios como %20, porque Markdown no admite espacios en la ruta.
 */
export function rutaParaGuardar(ruta: string, carpeta: string): string {
  const partes = (texto: string) => texto.replace(/\\/g, '/').split('/').filter(Boolean)
  const destino = partes(ruta)
  const base = partes(carpeta)
  let relativa = destino
  if (base.length > 0 && base[0].toLowerCase() === destino[0].toLowerCase()) {
    let comunes = 0
    while (comunes < base.length && base[comunes].toLowerCase() === destino[comunes]?.toLowerCase()) comunes++
    relativa = [...base.slice(comunes).map(() => '..'), ...destino.slice(comunes)]
  }
  return relativa.join('/').replace(/ /g, '%20')
}

/** Atributos de la imagen que se inserta desde una ruta del equipo; el texto alternativo es el nombre del archivo. */
export function imagenDesde(ruta: string): { src: string; alt: string } {
  const nombre = ruta.replace(/^.*[\\/]/, '').replace(/\.[^.]*$/, '')
  return { src: rutaParaGuardar(ruta, carpetaDeImagenes), alt: nombre }
}

const Imagen = Image.extend({
  renderHTML({ HTMLAttributes }) {
    const atributos = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)
    return ['img', { ...atributos, src: rutaDeImagen(atributos.src ?? '', carpetaDeImagenes) }]
  }
})

/** Extensiones del editor: CommonMark + GFM (REQ-003 D-01). */
/** Celdas de una fila de tabla Markdown. Un `|` precedido de `\` es texto de la celda, no un separador. */
function celdasDe(fila: string): string[] {
  const celdas: string[] = []
  let celda = ''
  for (let i = 0; i < fila.length; i++) {
    if (fila[i] === '\\') celda += fila[i] + (fila[++i] ?? '')
    else if (fila[i] === '|') {
      celdas.push(celda.trim())
      celda = ''
    } else celda += fila[i]
  }
  return celdas.slice(1) // lo que hay antes del primer `|` no es una celda
}

/**
 * La librería alinea las columnas con espacios y guiones, lo que alarga las filas y cambia la
 * tabla entera al tocar una celda. Aquí se deja compacta: `| a | b |` y `| --- | --- |` (REQ-007).
 */
export function compactarTabla(tabla: string): string {
  return tabla
    .trim()
    .split('\n')
    .map((fila, i) => {
      const celdas = celdasDe(fila)
      // La segunda fila es el separador: conserva los `:` de alineación.
      return `| ${(i === 1 ? celdas.map((celda) => celda.replace(/-+/, '---')) : celdas).join(' | ')} |`
    })
    .join('\n')
}

const Tabla = Table.extend({
  renderMarkdown(nodo, ayudas, contexto) {
    return compactarTabla(this.parent?.(nodo, ayudas, contexto) ?? '')
  }
})

// El clic en un vínculo solo coloca el cursor: la aplicación no abre páginas (REQ-005 PROB-02).
export const EXTENSIONES = [StarterKit.configure({ link: { openOnClick: false } }), TableKit.configure({ table: false }), Tabla, TaskList, TaskItem.configure({ nested: true }), Imagen, Buscar, Marcas, CopiarFormato]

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
