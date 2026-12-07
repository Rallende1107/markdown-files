import type { Archivos } from '../preload/index'

declare global {
  interface Window {
    /** Expuesto por el preload. No existe si la interfaz se abre en un navegador normal. */
    archivos?: Archivos
  }
}
