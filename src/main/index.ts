import { app, BrowserWindow } from 'electron'
import electronUpdater from 'electron-updater'
import { join } from 'node:path'
import { initializeDatabase } from './database'
import { registerParcelIpcHandlers } from './parcel-ipc'
import { registerPlantIpcHandlers } from './plant-ipc'
import { registerPlantingsIpcHandlers } from './plantings-ipc'

const { autoUpdater } = electronUpdater

function createWindow() {
  const window = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 760,
    minHeight: 560,
    title: `Planificateur de jardin - v${app.getVersion()}`,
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

function configureAutoUpdates() {
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('update-available', (info) => {
    console.info(`Mise à jour ${info.version} disponible.`)
  })
  autoUpdater.on('update-downloaded', (info) => {
    console.info(`Mise à jour ${info.version} téléchargée.`)
  })
  autoUpdater.on('error', (error) => {
    console.error('Erreur lors de la mise à jour de l’application.', error)
  })

  void autoUpdater.checkForUpdatesAndNotify({
    title: 'Mise à jour disponible',
    body: 'La mise à jour sera installée lorsque vous fermerez l’application.',
  }).catch((error: unknown) => {
    console.error('Impossible de vérifier les mises à jour.', error)
  })
}

app.whenReady().then(() => {
  initializeDatabase()
  registerParcelIpcHandlers()
  registerPlantIpcHandlers()
  registerPlantingsIpcHandlers()
  createWindow()
  configureAutoUpdates()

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
