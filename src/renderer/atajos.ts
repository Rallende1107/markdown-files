// Atajos de teclado (REQ-021): tabla única y un solo manejador de teclado.
// Los atajos de fábrica son los `atajo` del catálogo de la cinta más los de Archivo y zoom de aquí;
// los que cambia el usuario se guardan encima, en el equipo (D-04).
import type { Editor } from '@tiptap/core'
import { useEffect, useSyncExternalStore } from 'react'
import { CINTA_INICIO, controlesDe, type Control } from './cintaInicio'

export type Comando = { id: string; nombre: string; defecto: string; fijo?: boolean }

const CLAVE = 'atajos'

// Lo que abre un menú bajo su botón (Tabla, Cambiar mayúsculas) no tiene atajo: no hay botón donde abrirlo.
const SIN_ATAJO = ['tabla', 'mayusculas']
// D-02: los del sistema no se cambian.
const FIJOS = ['pegar', 'cortar', 'copiar']

const ARCHIVO: Comando[] = [
  { id: 'nuevo', nombre: 'Nuevo', defecto: 'Ctrl+N' },
  { id: 'abrir', nombre: 'Abrir', defecto: 'Ctrl+O' },
  { id: 'guardar', nombre: 'Guardar', defecto: 'Ctrl+S' },
  { id: 'guardar-como', nombre: 'Guardar como', defecto: 'Ctrl+Mayús+S' }
]

const ZOOM: Comando[] = [
  { id: 'acercar', nombre: 'Acercar', defecto: 'Ctrl++' },
  { id: 'alejar', nombre: 'Alejar', defecto: 'Ctrl+-' },
  { id: 'zoom-normal', nombre: 'Zoom al 100 %', defecto: 'Ctrl+0' }
]

const HISTORIAL: Comando[] = [
  { id: 'deshacer', nombre: 'Deshacer', defecto: 'Ctrl+Z', fijo: true },
  { id: 'repetir', nombre: 'Rehacer', defecto: 'Ctrl+Y', fijo: true }
]

const CONTROLES = controlesDe(CINTA_INICIO).filter((control) => !SIN_ATAJO.includes(control.id))

/** Todos los comandos con atajo, en el orden del diálogo: Archivo, cinta, zoom y los fijos al final. */
export const COMANDOS: Comando[] = [
  ...ARCHIVO,
  ...CONTROLES.filter((c) => !FIJOS.includes(c.id)).map((c) => ({ id: c.id, nombre: c.nombre, defecto: ('atajo' in c && c.atajo) || '' })),
  ...ZOOM,
  ...CONTROLES.filter((c) => FIJOS.includes(c.id)).map((c) => ({ id: c.id, nombre: c.nombre, defecto: (c as Control).atajo ?? '', fijo: true })),
  ...HISTORIAL
]

export type Tabla = Record<string, string> // id de comando → combinación ('' = sin atajo)

const DE_FABRICA: Tabla = Object.fromEntries(COMANDOS.map((c) => [c.id, c.defecto]))
const nombreDe = (id: string) => COMANDOS.find((c) => c.id === id)?.nombre ?? id

/** Tabla vigente a partir de lo guardado; lo que no se entiende se ignora. */
export function tablaDesde(guardado: string | null): Tabla {
  const tabla = { ...DE_FABRICA }
  try {
    const propios = JSON.parse(guardado ?? '{}') as Record<string, unknown>
    for (const [id, combinacion] of Object.entries(propios)) {
      const comando = COMANDOS.find((c) => c.id === id)
      if (comando && !comando.fijo && typeof combinacion === 'string') tabla[id] = combinacion
    }
  } catch {
    // guardado ilegible: atajos de fábrica
  }
  return tabla
}

/** Lo que se guarda: solo lo que difiere de fábrica. */
export const paraGuardar = (tabla: Tabla) =>
  JSON.stringify(Object.fromEntries(Object.entries(tabla).filter(([id, combinacion]) => combinacion !== DE_FABRICA[id])))

let vigente: Tabla = { ...DE_FABRICA }
const oyentes = new Set<() => void>()

export function iniciarAtajos(): void {
  vigente = tablaDesde(localStorage.getItem(CLAVE))
}

export const tablaVigente = (): Tabla => vigente
export const atajoDe = (id: string): string => vigente[id] ?? ''
export const deFabrica = (id: string): string => DE_FABRICA[id] ?? ''

/** Aceptar del diálogo: guarda y aplica al momento. */
export function fijarTabla(tabla: Tabla): void {
  vigente = { ...tabla }
  localStorage.setItem(CLAVE, paraGuardar(vigente))
  oyentes.forEach((avisar) => avisar())
}

/** Para que la cinta y el menú Archivo muestren el atajo vigente. */
export function useAtajos(): Tabla {
  return useSyncExternalStore((avisar) => {
    oyentes.add(avisar)
    return () => oyentes.delete(avisar)
  }, tablaVigente)
}

type Tecla = Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'shiftKey' | 'key' | 'code'>

/** Combinación de una pulsación, con los nombres de la SPEC (`Ctrl+Mayús+S`); null si solo es un modificador. */
export function combinacionDe(evento: Tecla): string | null {
  if (['Control', 'Shift', 'Alt', 'AltGraph', 'Meta'].includes(evento.key)) return null
  // Con Mayús, la tecla 8 da «(»: los dígitos se leen de la posición, como en Ctrl+Mayús+8 (REQ-016 D-02).
  const tecla = /^Digit\d$/.test(evento.code) ? evento.code.slice(5) : evento.key.length === 1 ? evento.key.toUpperCase() : evento.key
  return [evento.ctrlKey && 'Ctrl', evento.altKey && 'Alt', evento.shiftKey && 'Mayús', tecla].filter(Boolean).join('+')
}

/** Por qué no se acepta una combinación para ese comando (D-03), o null si vale. */
export function motivoDeRechazo(id: string, combinacion: string, tabla: Tabla): string | null {
  if (combinacion === '') return null // restablecer un comando que de fábrica no tiene atajo
  const conModificador = combinacion.startsWith('Ctrl+') || combinacion.startsWith('Alt+') || /^(Mayús\+)?F\d{1,2}$/.test(combinacion)
  if (!conModificador) return 'Use Ctrl o Alt con otra tecla, o una tecla de función'
  const otro = Object.keys(tabla).find((otroId) => otroId !== id && tabla[otroId] === combinacion)
  return otro ? `Ya la usa «${nombreDe(otro)}»` : null
}

/**
 * Qué hacer con una pulsación: el comando que la tiene, `bloquear` si es el atajo de fábrica de un
 * comando al que el usuario se lo cambió (para que deje de funcionar, también el de la librería del
 * editor), o null si no es un atajo nuestro. Los fijos los atiende el sistema.
 */
export function comandoDeTecla(combinacion: string, tabla: Tabla): string | 'bloquear' | null {
  const fijo = (id: string) => COMANDOS.find((c) => c.id === id)?.fijo
  const id = Object.keys(tabla).find((otroId) => tabla[otroId] === combinacion)
  if (id) return fijo(id) ? null : id
  return COMANDOS.some((c) => !c.fijo && c.defecto === combinacion) ? 'bloquear' : null
}

// Lo que no es un control de la cinta con acción propia (Archivo, zoom, abrir el diálogo de vínculo
// o la barra de buscar) lo registra el componente que lo atiende.
const acciones = new Map<string, () => void>()

export function useAcciones(mapa: Record<string, () => void>): void {
  useEffect(() => {
    for (const [id, accion] of Object.entries(mapa)) acciones.set(id, accion)
    return () => Object.keys(mapa).forEach((id) => acciones.delete(id))
  })
}

let pausado = false
/** Mientras se edita un atajo en Opciones, las pulsaciones no ejecutan comandos. */
export const pausarAtajos = (pausa: boolean) => {
  pausado = pausa
}

const esCampo = (destino: EventTarget | null) => destino instanceof HTMLElement && destino.closest('input, textarea, select') !== null

/** Ejecuta el comando de una combinación. Devuelve si la pulsación era un atajo nuestro. */
export function ejecutarAtajo(editor: Editor, combinacion: string, enUnCampo = false): boolean {
  const id = comandoDeTecla(combinacion, vigente)
  if (!id) return false
  if (id === 'bloquear') return true
  const accion = acciones.get(id)
  if (accion) {
    accion()
    return true
  }
  // Los de la cinta actúan sobre la hoja: no mientras se escribe en un campo (buscar, vínculo).
  const control = CONTROLES.find((c) => c.id === id)
  if (!control || enUnCampo) return false
  const disponible = !control.deshabilitado && (!('disponible' in control) || control.disponible?.(editor) !== false)
  if (control.accion && disponible) control.accion(editor)
  return true
}

/**
 * Único manejador de teclado. Escucha en captura, antes que el editor, para que un atajo cambiado
 * reemplace al de la librería (Ctrl+B, Ctrl+I, Ctrl+U) y no se ejecuten dos comandos con una pulsación.
 */
export function useTeclado(editor: Editor): void {
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (pausado) return
      const combinacion = combinacionDe(evento)
      if (!combinacion || !ejecutarAtajo(editor, combinacion, esCampo(evento.target))) return
      evento.preventDefault()
      evento.stopPropagation()
    }
    window.addEventListener('keydown', alTeclear, true)
    return () => window.removeEventListener('keydown', alTeclear, true)
  }, [editor])
}
