// Estado del documento abierto y los comandos de archivo (REQ-003, CAMBIO-02 a 04).
import type { Editor } from '@tiptap/react'
import { EditorState } from '@tiptap/pm/state'
import { useEffect, useRef, useState } from 'react'
import {
  abrirMarkdown,
  contenidoNoSoportado,
  ENVOLTURA_NUEVA,
  fijarCarpetaDeImagenes,
  guardarMarkdown,
  type Envoltura
} from './markdown'

export const NOMBRE_APP = 'MD Editor'
const SIN_NOMBRE = 'Documento1'

/** Nombre que se muestra: el del archivo, o «Documento1» si aún no se ha guardado. */
export function nombreDe(ruta: string | null): string {
  return ruta ? ruta.replace(/^.*[\\/]/, '') : SIN_NOMBRE
}

export function tituloDeVentana(ruta: string | null): string {
  return `${nombreDe(ruta)} - ${NOMBRE_APP}`
}

/** Palabras de un texto: lo que queda separado por espacios o saltos de línea (barra de estado, REQ-010). */
export function contarPalabras(texto: string): number {
  return texto.match(/\S+/g)?.length ?? 0
}

function carpetaDe(ruta: string): string {
  return ruta.replace(/[\\/][^\\/]*$/, '')
}

export type ComandosDeArchivo = {
  nuevo: () => Promise<void>
  abrir: () => Promise<void>
  guardar: () => Promise<boolean>
  guardarComo: () => Promise<boolean>
}

export function useDocumento(editor: Editor): { ruta: string | null } & ComandosDeArchivo {
  const [ruta, setRuta] = useState<string | null>(null)
  // En refs para que los comandos lean siempre el valor actual.
  const rutaActual = useRef<string | null>(null)
  const envoltura = useRef<Envoltura>(ENVOLTURA_NUEVA)
  // Markdown tal como quedó al abrir o guardar por última vez. Hay cambios sin guardar si el actual difiere:
  // así no cuentan los ajustes internos del editor ni lo que se deshizo.
  const guardado = useRef('')

  function fijarRuta(nueva: string | null): void {
    rutaActual.current = nueva
    setRuta(nueva)
    fijarCarpetaDeImagenes(nueva ? carpetaDe(nueva) : '')
    document.title = tituloDeVentana(nueva)
  }

  /** Reemplaza el contenido de la hoja y vacía el historial de deshacer. */
  function cargar(texto: string, nuevaRuta: string | null): void {
    const abierto = abrirMarkdown(texto)
    envoltura.current = nuevaRuta ? abierto.envoltura : ENVOLTURA_NUEVA
    fijarRuta(nuevaRuta) // antes de pintar, para que las imágenes relativas se resuelvan
    editor.commands.setContent(abierto.documento, { emitUpdate: false })
    editor.view.updateState(
      EditorState.create({ doc: editor.state.doc, schema: editor.schema, plugins: editor.state.plugins })
    )
    guardado.current = textoActual()
    editor.commands.focus('start')
  }

  function textoActual(): string {
    return guardarMarkdown(editor.getJSON(), envoltura.current)
  }

  async function guardarComo(): Promise<boolean> {
    const sugerido = rutaActual.current ?? `${SIN_NOMBRE}.md`
    const texto = textoActual()
    const nuevaRuta = await window.archivos?.guardarComo(sugerido, texto)
    if (!nuevaRuta) return false
    fijarRuta(nuevaRuta)
    guardado.current = texto
    return true
  }

  async function guardar(): Promise<boolean> {
    if (!rutaActual.current) return guardarComo()
    const texto = textoActual()
    const escrito = (await window.archivos?.guardar(rutaActual.current, texto)) ?? false
    if (escrito) guardado.current = texto
    return escrito
  }

  /** Pregunta por los cambios sin guardar. `false` = el usuario canceló. */
  async function puedeDescartar(): Promise<boolean> {
    if (textoActual() === guardado.current || !window.archivos) return true
    const respuesta = await window.archivos.preguntar(
      `¿Quieres guardar los cambios en ${nombreDe(rutaActual.current)}?`,
      'Si no los guardas, se perderán.',
      ['Guardar', 'No guardar', 'Cancelar']
    )
    if (respuesta === 0) return guardar()
    return respuesta === 1
  }

  /** Avisa si el archivo trae sintaxis que no se conserva al guardar. `false` = no abrir. */
  async function aceptaAbrir(nombre: string, texto: string): Promise<boolean> {
    const avisos = contenidoNoSoportado(texto)
    if (avisos.length === 0 || !window.archivos) return true
    const respuesta = await window.archivos.preguntar(
      `${nombre} contiene elementos que MD Editor no conserva`,
      `${avisos.join(' y ')}.\n\nSi lo guardas desde aquí, esos elementos quedarán como texto literal. ` +
        'El resto del contenido se conserva. Usa «Guardar como» para no tocar el original.',
      ['Abrir de todos modos', 'Cancelar']
    )
    return respuesta === 0
  }

  async function nuevo(): Promise<void> {
    if (await puedeDescartar()) cargar('', null)
  }

  async function abrir(): Promise<void> {
    if (!(await puedeDescartar())) return
    const archivo = await window.archivos?.abrir()
    if (archivo && (await aceptaAbrir(nombreDe(archivo.ruta), archivo.texto))) cargar(archivo.texto, archivo.ruta)
  }

  // Los comandos solo leen refs y el editor, así que los del primer render sirven siempre:
  // por eso los manejadores de abajo se registran una sola vez.
  useEffect(() => {
    document.title = tituloDeVentana(null)

    // Atajos internacionales (REQ-003 D-03).
    const alTeclear = (evento: KeyboardEvent) => {
      if (!evento.ctrlKey || evento.altKey) return
      const tecla = evento.key.toLowerCase()
      const comando =
        tecla === 'n' && !evento.shiftKey ? nuevo
        : tecla === 'o' && !evento.shiftKey ? abrir
        : tecla === 's' && evento.shiftKey ? guardarComo
        : tecla === 's' ? guardar
        : null
      if (comando) {
        evento.preventDefault()
        void comando()
      }
    }
    window.addEventListener('keydown', alTeclear)

    window.archivos?.alQuererCerrar(async () => {
      if (await puedeDescartar()) window.archivos?.cerrar()
    })

    // Archivo recibido por el ejecutable (REQ-003 D-04).
    void window.archivos?.inicial().then(async (archivo) => {
      if (archivo && (await aceptaAbrir(nombreDe(archivo.ruta), archivo.texto))) cargar(archivo.texto, archivo.ruta)
    })

    return () => {
      window.removeEventListener('keydown', alTeclear)
    }
  }, [editor])

  return { ruta, nuevo, abrir, guardar, guardarComo }
}
