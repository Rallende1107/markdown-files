// Tema claro u oscuro (REQ-009). Es solo de vista: no toca el documento.
// Los colores de cada tema están en tokens.css; aquí solo se elige cuál se aplica.
import { useSyncExternalStore } from 'react'

export type Tema = 'claro' | 'oscuro'

const CLAVE = 'tema'
const oyentes = new Set<() => void>()
let actual: Tema = 'claro'

/** Tema al abrir (D-02): el elegido la última vez; si nunca se eligió, el modo de Windows. */
export function temaInicial(guardado: string | null, windowsEnOscuro: boolean): Tema {
  if (guardado === 'claro' || guardado === 'oscuro') return guardado
  return windowsEnOscuro ? 'oscuro' : 'claro'
}

export const temaActual = (): Tema => actual

function aplicar(tema: Tema): void {
  actual = tema
  document.documentElement.dataset.tema = tema
  window.archivos?.tema(tema) // los botones de ventana los dibuja Windows
  oyentes.forEach((avisar) => avisar())
}

/** Se llama una vez, antes de dibujar la interfaz. */
export function iniciarTema(): void {
  aplicar(temaInicial(localStorage.getItem(CLAVE), matchMedia('(prefers-color-scheme: dark)').matches))
}

/** Cambia de tema y lo recuerda para la próxima sesión. */
export function alternarTema(): void {
  const tema: Tema = actual === 'oscuro' ? 'claro' : 'oscuro'
  localStorage.setItem(CLAVE, tema)
  aplicar(tema)
}

/** Para que la cinta se redibuje al cambiar el tema. */
export function useTema(): Tema {
  return useSyncExternalStore((avisar) => {
    oyentes.add(avisar)
    return () => oyentes.delete(avisar)
  }, temaActual)
}
