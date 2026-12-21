/** 主进程与渲染进程共享的类型 */

// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
import type { IpcMap } from './ipc'

export interface WindowApi {
  app: {
    getVersion(): Promise<IpcMap['app:version']['res']>
  }
  log: {
    /** 日志目录绝对路径 */
    dir(): Promise<IpcMap['log:dir']['res']>
  }
  // #if updater
  updater: {
    /** 立即检查更新，返回检查后的状态 */
    check(): Promise<UpdaterStatus>
    /** 退出并安装已下载的更新，返回是否执行 */
    install(): Promise<boolean>
    /** 订阅更新状态，返回取消函数 */
    onStatus(callback: (status: UpdaterStatus) => void): () => void
  }
  // #endif
}

declare global {
  interface Window {
    api: WindowApi
  }
}
