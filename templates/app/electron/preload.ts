import { contextBridge, ipcRenderer } from 'electron'
import type { IpcResult } from '@thirty-coder/electron-base-kit'
// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
// #if license
import type { LicenseInfo, LicenseStatus } from '@thirty-coder/electron-base-kit'
// #endif
import { CH } from '../shared/ipc'
import type { IpcMap } from '../shared/ipc'
import type { WindowApi } from '../shared/types'

/**
 * 解信封。主进程把 handler 的异常包成 { ok: false }，
 * 这里还原成 reject，渲染进程用普通的 try/catch 就行。
 *
 * 通道名和返回类型都从 IpcMap 推导，写错通道编译不过。
 */
async function invoke<K extends keyof IpcMap>(
  channel: K,
  payload?: IpcMap[K]['req'],
): Promise<IpcMap[K]['res']> {
  const result = (await ipcRenderer.invoke(channel, payload)) as IpcResult<IpcMap[K]['res']>

  if (!result.ok) {
    throw new Error(result.error?.message ?? `IPC 调用失败：${channel}`)
  }

  return result.data as IpcMap[K]['res']
}

/** 一个通道一个方法，不要暴露通用的 invoke(channel, payload) */
const api: WindowApi = {
  app: {
    getVersion: () => invoke(CH.appVersion),
  },
  log: {
    dir: () => invoke(CH.logDir),
  },
  // #if updater
  updater: {
    check: () => invoke(CH.updaterCheck),
    install: () => invoke(CH.updaterInstall),
    onStatus: (callback) => {
      const listener = (_event: unknown, status: UpdaterStatus) => callback(status)
      ipcRenderer.on(CH.updaterStatus, listener)
      return () => ipcRenderer.removeListener(CH.updaterStatus, listener)
    },
  },
  // #endif
  // #if license
  license: {
    status: () => invoke(CH.licenseStatus),
    activate: (token) => invoke(CH.licenseActivate, { token }),
    machineId: () => invoke(CH.licenseMachineId),
  },
  // #endif
  // #if notify
  notify: {
    show: (options) => invoke(CH.notifyShow, options),
    onClick: (callback) => {
      const listener = (_event: unknown, event: { id?: string }) => callback(event)
      ipcRenderer.on(CH.notifyClicked, listener)
      return () => ipcRenderer.removeListener(CH.notifyClicked, listener)
    },
  },
  // #endif
  // #if shortcut
  shortcut: {
    status: () => invoke(CH.shortcutStatus),
  },
  // #endif
  // #if dialog
  dialog: {
    openFile: () => invoke(CH.dialogOpenFile),
    selectDirectory: () => invoke(CH.dialogSelectDirectory),
    save: () => invoke(CH.dialogSave),
  },
  // #endif
  // #if clipboard
  clipboard: {
    writeText: (text) => invoke(CH.clipboardWriteText, { text }),
    readText: () => invoke(CH.clipboardReadText),
    writeImage: (dataUrl) => invoke(CH.clipboardWriteImage, { dataUrl }),
    readImage: () => invoke(CH.clipboardReadImage),
  },
  // #endif
  // #if autolaunch
  autolaunch: {
    status: () => invoke(CH.autolaunchStatus),
    set: (enabled) => invoke(CH.autolaunchSet, { enabled }),
  },
  // #endif
}

contextBridge.exposeInMainWorld('api', api)
