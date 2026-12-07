import { app, BrowserWindow, Menu } from 'electron'
import { join } from 'node:path'

function crearVentana(): void {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'MD Editor',
    // Sin marco: la barra de título la dibuja el renderer y Windows superpone sus tres botones.
    // Única excepción a «tokens, no literales» (REQ-002 §4.1): el proceso principal no lee CSS.
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#185ABD', // color.background.titlebar
      symbolColor: '#FFFFFF', // color.text.onAccent
      height: 48 // size.titlebarHeight
    },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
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
