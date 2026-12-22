/** 渲染进程调用主进程能力的唯一入口，业务代码不直接写 window.api */

// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
// #if license
import type { LicenseInfo, LicenseStatus } from '@thirty-coder/electron-base-kit'
// #endif

export const getVersion = (): Promise<string> => window.api.app.getVersion()

export const getLogDir = (): Promise<string> => window.api.log.dir()

// #if updater
export const checkUpdate = (): Promise<UpdaterStatus> => window.api.updater.check()

export const installUpdate = (): Promise<boolean> => window.api.updater.install()

export const onUpdateStatus = (callback: (status: UpdaterStatus) => void): (() => void) =>
  window.api.updater.onStatus(callback)
// #endif

// #if license
export const getLicenseStatus = (): Promise<LicenseStatus> => window.api.license.status()

export const activateLicense = (token: string): Promise<LicenseInfo> =>
  window.api.license.activate(token)

export const getMachineId = (): Promise<string> => window.api.license.machineId()
// #endif

// #if notify
export const showNotify = (options: {
  title: string
  body?: string
  id?: string
}): Promise<boolean> => window.api.notify.show(options)

export const onNotifyClick = (callback: (event: { id?: string }) => void): (() => void) =>
  window.api.notify.onClick(callback)
// #endif

// #if shortcut
export const getShortcutStatus = (): Promise<{ accelerator: string; registered: boolean }> =>
  window.api.shortcut.status()
// #endif

// #if dialog
export const openFileDialog = (): Promise<string | null> => window.api.dialog.openFile()

export const selectDirectoryDialog = (): Promise<string | null> =>
  window.api.dialog.selectDirectory()

export const saveFileDialog = (): Promise<string | null> => window.api.dialog.save()
// #endif

// #if clipboard
export const writeClipboardText = (text: string): Promise<boolean> =>
  window.api.clipboard.writeText(text)

export const readClipboardText = (): Promise<string> => window.api.clipboard.readText()

export const writeClipboardImage = (dataUrl: string): Promise<boolean> =>
  window.api.clipboard.writeImage(dataUrl)

export const readClipboardImage = (): Promise<string> => window.api.clipboard.readImage()
// #endif

// #if autolaunch
export const getAutolaunchStatus = (): Promise<boolean> => window.api.autolaunch.status()

export const setAutolaunch = (enabled: boolean): Promise<boolean> =>
  window.api.autolaunch.set(enabled)
// #endif
