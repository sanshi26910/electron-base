import { app, ipcMain } from 'electron'
import { join } from 'node:path'
import { bootstrap, createWindow, deepLink, getWindow, logger } from '@thirty-coder/electron-base-kit'
import type { AppConfig } from '@thirty-coder/electron-base-kit'
import config from '../app.config.json'
import { prefs } from './modules/preferences'

// macOS 冷启动的 open-url 在 ready 之前触发，必须提前注册
deepLink.init(config.protocol)

function openMainWindow() {
  createWindow({
    preload: join(__dirname, '../preload/preload.js'),
    renderer: join(__dirname, '../renderer/index.html'),
  })
}

app.whenReady().then(() => {
  // 返回 false 表示已有实例在跑，本进程正在退出
  if (!bootstrap(config as AppConfig)) return

  // 日志写到 <userData>/logs/<日期>.log，按模块分来源用 logger.child('window')
  logger.info('应用启动', { version: app.getVersion() })

  // 用 settings 存偏好，字段定义在 modules/preferences.ts
  prefs.launchCount += 1

  ipcMain.handle('app:version', () => app.getVersion())

  openMainWindow()

  deepLink.onUrl((url) => {
    // 按 URL 路由，比如 getWindow('main')?.webContents.send('navigate', url)
    logger.info('收到 deep link', { url })
  })

  app.on('activate', () => {
    if (!getWindow('main')) openMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
