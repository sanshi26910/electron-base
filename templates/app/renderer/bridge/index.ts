/** 渲染进程调用主进程能力的唯一入口，业务代码不直接写 window.api */

// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif

export const getVersion = (): Promise<string> => window.api.app.getVersion()

export const getLogDir = (): Promise<string> => window.api.log.dir()

// #if updater
export const checkUpdate = (): Promise<UpdaterStatus> => window.api.updater.check()

export const installUpdate = (): Promise<boolean> => window.api.updater.install()

export const onUpdateStatus = (callback: (status: UpdaterStatus) => void): (() => void) =>
  window.api.updater.onStatus(callback)
// #endif
