import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { initializeDatabase } from './database'
import { registerParcelIpcHandlers } from './parcel-ipc'
import { registerPlantIpcHandlers } from './plant-ipc'
import { registerPlantingsIpcHandlers } from './plantings-ipc'

function createWindow() {
  const window = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 760,
    minHeight: 560,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  const rendererUrl = process.env.ELECTRON_RENDERER_URL
  if (rendererUrl) {
    void window.loadURL(rendererUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  initializeDatabase()
  registerParcelIpcHandlers()
  registerPlantIpcHandlers()
  registerPlantingsIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
