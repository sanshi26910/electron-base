import { app } from 'electron'
import { join } from 'node:path'
import { bootstrap, createWindow, deepLink, focusWindow, getWindow, ipc, logger } from '@thirty-coder/electron-base-kit'
// #if updater
import { updater } from '@thirty-coder/electron-base-kit'
// #endif
// #if license
import { license } from '@thirty-coder/electron-base-kit'
// #endif
// #if notify
import { notify } from '@thirty-coder/electron-base-kit'
// #endif
// #if shortcut
import { shortcut } from '@thirty-coder/electron-base-kit'
// #endif
// #if dialog
import { dialog } from '@thirty-coder/electron-base-kit'
// #endif
// #if clipboard
import { clipboard } from '@thirty-coder/electron-base-kit'
// #endif
// #if autolaunch
import { autolaunch } from '@thirty-coder/electron-base-kit'
// #endif
// #if tray
import { setupTray } from './modules/tray'
// #endif
import type { AppConfig } from '@thirty-coder/electron-base-kit'
import config from '../app.config.json'
import { CH } from '../shared/ipc'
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
  console.log(`[log] 日志目录：${logger.dir}`)

  // 用 settings 存偏好，字段定义在 modules/preferences.ts
  prefs.launchCount += 1

  // 通道名和类型在 shared/ipc.ts 里定义，preload 用同一份
  ipc.handle(CH.appVersion, () => app.getVersion())
  ipc.handle(CH.logDir, () => logger.dir)

  // #if updater
  // 更新状态推给渲染进程，界面在 renderer/views/Home.vue
  ipc.handle(CH.updaterCheck, () => updater.check())
  ipc.handle(CH.updaterInstall, () => updater.install())
  updater.onStatus((status) => {
    logger.info('更新状态', { state: status.state })
    ipc.send(CH.updaterStatus, status)
  })
  // #endif

  // #if license
  // 授权校验：状态和机器码给界面，激活失败时 Error.message 直接可展示
  ipc.handle(CH.licenseStatus, () => license.status)
  ipc.handle(CH.licenseActivate, (payload: { token: string }) => license.activate(payload.token))
  ipc.handle(CH.licenseMachineId, () => license.machineId)
  // #endif

  // #if notify
  // 通知点击后唤起主窗口，并把 id 推给渲染进程
  ipc.handle(CH.notifyShow, (payload: { title: string; body?: string; id?: string }) =>
    notify.show(payload),
  )
  notify.onClick(({ id }) => {
    focusWindow('main')
    ipc.send(CH.notifyClicked, { id })
  })
  // #endif

  // #if shortcut
  // 全局快捷键唤起主窗口；被占用时 register 返回 false 并记 warn，不影响启动
  const shortcutAccelerator = 'CommandOrControl+Alt+Space'
  shortcut.register(shortcutAccelerator, () => {
    focusWindow('main')
  })
  ipc.handle(CH.shortcutStatus, () => ({
    accelerator: shortcutAccelerator,
    registered: shortcut.isRegistered(shortcutAccelerator),
  }))
  // #endif

  // #if dialog
  // 文件对话框：返回选中的绝对路径，取消返回 null，读写文件由业务处理
  ipc.handle(CH.dialogOpenFile, () => dialog.openFile())
  ipc.handle(CH.dialogSelectDirectory, () => dialog.selectDirectory())
  ipc.handle(CH.dialogSave, () => dialog.save())
  // #endif

  // #if clipboard
  // 剪贴板：文本和图片统一走字符串，图片是 PNG dataURL
  ipc.handle(CH.clipboardWriteText, (payload: { text: string }) => clipboard.writeText(payload.text))
  ipc.handle(CH.clipboardReadText, () => clipboard.readText())
  ipc.handle(CH.clipboardWriteImage, (payload: { dataUrl: string }) =>
    clipboard.writeImage(payload.dataUrl),
  )
  ipc.handle(CH.clipboardReadImage, () => clipboard.readImage())
  // #endif

  // #if autolaunch
  // 开机自启：开发模式下不写入，打包后生效
  ipc.handle(CH.autolaunchStatus, () => autolaunch.isEnabled())
  ipc.handle(CH.autolaunchSet, (payload: { enabled: boolean }) => autolaunch.set(payload.enabled))
  // #endif

  openMainWindow()

  // #if tray
  setupTray()
  // #endif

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
