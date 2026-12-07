// Puente entre la interfaz y el disco (REQ-003 §4.1). Es lo único del sistema que ve el renderer.
import { contextBridge, ipcRenderer } from 'electron'

export type ArchivoLeido = { ruta: string; texto: string }

const archivos = {
  /** Archivo recibido por el ejecutable al iniciar, si lo hay. */
  inicial: (): Promise<ArchivoLeido | null> => ipcRenderer.invoke('archivo:inicial'),
  /** Diálogo Abrir. `null` si se cancela o no se puede leer. */
  abrir: (): Promise<ArchivoLeido | null> => ipcRenderer.invoke('archivo:abrir'),
  /** Sobrescribe la ruta. `false` si no se pudo. */
  guardar: (ruta: string, texto: string): Promise<boolean> => ipcRenderer.invoke('archivo:guardar', ruta, texto),
  /** Diálogo Guardar como. Devuelve la ruta final o `null`. */
  guardarComo: (sugerido: string, texto: string): Promise<string | null> =>
    ipcRenderer.invoke('archivo:guardar-como', sugerido, texto),
  /** Diálogo para elegir una imagen del equipo. Devuelve su ruta o `null` (REQ-005). */
  elegirImagen: (): Promise<string | null> => ipcRenderer.invoke('imagen:elegir'),
  /** Diálogo de pregunta. Devuelve el índice del botón; el último botón es el de cancelar. */
  preguntar: (mensaje: string, detalle: string, botones: string[]): Promise<number> =>
    ipcRenderer.invoke('preguntar', mensaje, detalle, botones),
  /** Registra qué hacer cuando el usuario intenta cerrar la ventana. */
  alQuererCerrar: (accion: () => void): void => {
    ipcRenderer.removeAllListeners('quiere-cerrar')
    ipcRenderer.on('quiere-cerrar', () => accion())
  },
  /** Cortar, copiar o pegar sobre la selección, como lo haría el teclado. */
  edicion: (operacion: 'cut' | 'copy' | 'paste'): void => ipcRenderer.send('edicion', operacion),
  /** Pinta los botones de ventana con el tema elegido (REQ-009). */
  tema: (tema: 'claro' | 'oscuro'): void => ipcRenderer.send('tema', tema),
  /** Cierra la ventana sin volver a preguntar. */
  cerrar: (): void => ipcRenderer.send('cerrar')
}

export type Archivos = typeof archivos

contextBridge.exposeInMainWorld('archivos', archivos)
