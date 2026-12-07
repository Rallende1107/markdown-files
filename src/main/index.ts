import { app, BrowserWindow, Menu } from 'electron'
import { join } from 'node:path'

function crearVentana(): void {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 800,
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
