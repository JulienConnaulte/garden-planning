import { app, BrowserWindow, ipcMain } from 'electron'
import electronUpdater from 'electron-updater'
import { join } from 'node:path'
import { initializeDatabase } from './database'
import { registerParcelIpcHandlers } from './parcel-ipc'
import { registerPlantIpcHandlers } from './plant-ipc'
import { registerPlantingsIpcHandlers } from './plantings-ipc'
import type { UpdaterStatus } from '../shared/updater'

const { autoUpdater } = electronUpdater
let updaterStatus: UpdaterStatus | null = null

function publishUpdaterStatus(status: UpdaterStatus) {
  updaterStatus = status

  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send('updater:status', status)
  }
}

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
  window.maximize()

  const rendererUrl = process.env.ELECTRON_RENDERER_URL
  if (rendererUrl) {
    void window.loadURL(rendererUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function configureAutoUpdates() {
  ipcMain.handle('updater:get-status', () => updaterStatus)
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('checking-for-update', () => {
    publishUpdaterStatus({ state: 'checking' })
  })
  autoUpdater.on('update-available', (info) => {
    publishUpdaterStatus({ state: 'available', version: info.version })
    console.info(`Mise à jour ${info.version} disponible.`)
  })
  autoUpdater.on('update-not-available', (info) => {
    publishUpdaterStatus({ state: 'up-to-date', version: info.version })
  })
  autoUpdater.on('download-progress', (progress) => {
    const status = updaterStatus
    if (status?.state === 'available' || status?.state === 'downloading') {
      publishUpdaterStatus({
        state: 'downloading',
        version: status.version,
        percent: Math.round(progress.percent),
      })
    }
  })
  autoUpdater.on('update-downloaded', (info) => {
    publishUpdaterStatus({ state: 'downloaded', version: info.version })
    console.info(`Mise à jour ${info.version} téléchargée.`)
  })
  autoUpdater.on('error', (error) => {
    publishUpdaterStatus({ state: 'error' })
    console.error('Erreur lors de la mise à jour de l’application.', error)
  })

  publishUpdaterStatus({ state: 'checking' })
  void autoUpdater.checkForUpdatesAndNotify({
    title: 'Mise à jour disponible',
    body: 'La mise à jour sera installée lorsque vous fermerez l’application.',
  }).catch((error: unknown) => {
    publishUpdaterStatus({ state: 'error' })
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
