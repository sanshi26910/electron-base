import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'
import { bootstrap, createWindow } from '@thirty-coder/electron-base-kit'
import type { AppConfig } from '@thirty-coder/electron-base-kit'
import config from '../app.config.json'

let mainWindow: BrowserWindow | null = null

function openMainWindow() {
  mainWindow = createWindow({
    preload: join(__dirname, '../preload/preload.js'),
    renderer: join(__dirname, '../renderer/index.html'),
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  bootstrap(config as AppConfig)

  ipcMain.handle('app:version', () => app.getVersion())

  openMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) openMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
