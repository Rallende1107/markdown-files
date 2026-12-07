import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { archivoDeArgumentos, conExtensionMd } from './rutas'

const FILTRO_MARKDOWN = { name: 'Markdown', extensions: ['md', 'markdown'] }

// Colores de los botones de ventana por tema: color.background.titlebar y color.text.onAccent.
// Única excepción a «tokens, no literales» (REQ-002 §4.1): el proceso principal no lee CSS.
const BOTONES_DE_VENTANA = {
  claro: { color: '#185ABD', symbolColor: '#FFFFFF' },
  oscuro: { color: '#010E1A', symbolColor: '#EEEFFF' }
}

let ventana: BrowserWindow
let rendererListo = false
let cierreConfirmado = false

function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function leer(ruta: string): Promise<{ ruta: string; texto: string } | null> {
  try {
    return { ruta, texto: await readFile(ruta, 'utf8') }
  } catch (error) {
    dialog.showErrorBox('No se pudo abrir el archivo', `${ruta}\n\n${mensajeDe(error)}`)
    return null
  }
}

async function escribir(ruta: string, texto: string): Promise<boolean> {
  try {
    await writeFile(ruta, texto, 'utf8')
    return true
  } catch (error) {
    dialog.showErrorBox('No se pudo guardar el archivo', `${ruta}\n\n${mensajeDe(error)}`)
    return false
  }
}

// Operaciones que el renderer puede pedir (ver src/preload/index.ts). REQ-003 §4.1.
ipcMain.handle('archivo:inicial', () => {
  rendererListo = true
  const ruta = archivoDeArgumentos(process.argv)
  return ruta ? leer(resolve(ruta)) : null
})

ipcMain.handle('archivo:abrir', async () => {
  const resultado = await dialog.showOpenDialog(ventana, {
    properties: ['openFile'],
    filters: [FILTRO_MARKDOWN, { name: 'Todos los archivos', extensions: ['*'] }]
  })
  return resultado.canceled ? null : leer(resultado.filePaths[0])
})

ipcMain.handle('archivo:guardar', (_evento, ruta: string, texto: string) => escribir(ruta, texto))

ipcMain.handle('archivo:guardar-como', async (_evento, sugerido: string, texto: string) => {
  const resultado = await dialog.showSaveDialog(ventana, { defaultPath: sugerido, filters: [FILTRO_MARKDOWN] })
  if (resultado.canceled || !resultado.filePath) return null
  const ruta = conExtensionMd(resultado.filePath)
  return (await escribir(ruta, texto)) ? ruta : null
})

ipcMain.handle('imagen:elegir', async () => {
  const resultado = await dialog.showOpenDialog(ventana, {
    properties: ['openFile'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'] }]
  })
  return resultado.canceled ? null : resultado.filePaths[0]
})

ipcMain.handle('preguntar', async (_evento, mensaje: string, detalle: string, botones: string[]) => {
  const resultado = await dialog.showMessageBox(ventana, {
    type: 'warning',
    title: 'MD Editor',
    message: mensaje,
    detail: detalle,
    buttons: botones,
    defaultId: 0,
    cancelId: botones.length - 1,
    noLink: true
  })
  return resultado.response
})

ipcMain.on('edicion', (_evento, operacion: 'cut' | 'copy' | 'paste') => {
  if (operacion === 'cut') ventana.webContents.cut()
  else if (operacion === 'copy') ventana.webContents.copy()
  else if (operacion === 'paste') ventana.webContents.paste()
})

// REQ-009: el renderer avisa el tema al abrir y al cambiarlo.
ipcMain.on('tema', (_evento, tema: 'claro' | 'oscuro') => {
  ventana.setTitleBarOverlay({ ...BOTONES_DE_VENTANA[tema === 'oscuro' ? 'oscuro' : 'claro'], height: 48 })
})

ipcMain.on('cerrar', () => {
  cierreConfirmado = true
  ventana.close()
})

function crearVentana(): void {
  ventana = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'MD Editor',
    // Sin marco: la barra de título la dibuja el renderer y Windows superpone sus tres botones.
    titleBarStyle: 'hidden',
    titleBarOverlay: { ...BOTONES_DE_VENTANA.claro, height: 48 }, // size.titlebarHeight
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Sin red: nada de lo que haya en un documento abre otra ventana (REQ-005 PROB-02).
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // El renderer decide si se puede cerrar (cambios sin guardar) y responde con 'cerrar'.
  ventana.on('close', (evento) => {
    if (rendererListo && !cierreConfirmado) {
      evento.preventDefault()
      ventana.webContents.send('quiere-cerrar')
    }
  })

  // En desarrollo electron-vite sirve el renderer; en el ejecutable se carga del disco.
  if (process.env.ELECTRON_RENDERER_URL) {
    ventana.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    ventana.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

Menu.setApplicationMenu(null)
app.whenReady().then(crearVentana)
app.on('window-all-closed', () => app.quit())
