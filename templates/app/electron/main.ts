import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'
import { bootstrap, createWindow, logger } from '@thirty-coder/electron-base-kit'
import type { AppConfig } from '@thirty-coder/electron-base-kit'
import config from '../app.config.json'
import { prefs } from './modules/preferences'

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

  // 日志写到 <userData>/logs/<日期>.log，按模块分来源用 logger.child('window')
  logger.info('应用启动', { version: app.getVersion() })

  // 用 settings 存偏好，字段定义在 modules/preferences.ts
  prefs.launchCount += 1

  ipcMain.handle('app:version', () => app.getVersion())

  openMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) openMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
