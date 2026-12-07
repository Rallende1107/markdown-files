// Zoom de la hoja (REQ-010). Solo cambia cómo se ve; no se guarda en el .md ni entre sesiones.
import { useEffect, useState } from 'react'

export const ZOOM_MINIMO = 10
export const ZOOM_MAXIMO = 500
export const ZOOM_NORMAL = 100
const PASO = 10

const acotar = (zoom: number) => Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, zoom))

/** Siguiente múltiplo de 10 hacia arriba o hacia abajo (de 95 se pasa a 100, no a 105). */
export const acercar = (zoom: number) => acotar((Math.floor(zoom / PASO) + 1) * PASO)
export const alejar = (zoom: number) => acotar((Math.ceil(zoom / PASO) - 1) * PASO)

// El deslizador va de 0 a 100 con el 100 % en el centro: la mitad izquierda cubre de 10 a 100
// y la derecha de 100 a 500.
export function zoomDeDeslizador(posicion: number): number {
  const zoom =
    posicion <= 50
      ? ZOOM_MINIMO + (posicion / 50) * (ZOOM_NORMAL - ZOOM_MINIMO)
      : ZOOM_NORMAL + ((posicion - 50) / 50) * (ZOOM_MAXIMO - ZOOM_NORMAL)
  return acotar(Math.round(zoom))
}

export function deslizadorDeZoom(zoom: number): number {
  return zoom <= ZOOM_NORMAL
    ? ((zoom - ZOOM_MINIMO) / (ZOOM_NORMAL - ZOOM_MINIMO)) * 50
    : 50 + ((zoom - ZOOM_NORMAL) / (ZOOM_MAXIMO - ZOOM_NORMAL)) * 50
}

/** Estado del zoom con sus atajos: Ctrl + y Ctrl - (SPEC L4145), Ctrl+0 (SPEC L4327) y Ctrl + rueda. */
export function useZoom(): [number, (zoom: number) => void] {
  const [zoom, setZoom] = useState(ZOOM_NORMAL)

  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (!evento.ctrlKey || evento.altKey) return
      const cambio =
        evento.key === '+' || evento.key === '=' ? acercar
        : evento.key === '-' ? alejar
        : evento.key === '0' ? () => ZOOM_NORMAL
        : null
      if (!cambio) return
      evento.preventDefault()
      setZoom(cambio)
    }
    const alGirarLaRueda = (evento: WheelEvent) => {
      if (!evento.ctrlKey) return
      evento.preventDefault()
      setZoom(evento.deltaY < 0 ? acercar : alejar)
    }
    window.addEventListener('keydown', alTeclear)
    window.addEventListener('wheel', alGirarLaRueda, { passive: false })
    return () => {
      window.removeEventListener('keydown', alTeclear)
      window.removeEventListener('wheel', alGirarLaRueda)
    }
  }, [])

  return [zoom, (nuevo) => setZoom(acotar(Math.round(nuevo)))]
}
