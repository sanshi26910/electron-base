/** 主进程与渲染进程共享的类型 */

import type { IpcMap } from './ipc'

export interface WindowApi {
  app: {
    getVersion(): Promise<IpcMap['app:version']['res']>
  }
  log: {
    /** 日志目录绝对路径 */
    dir(): Promise<IpcMap['log:dir']['res']>
  }
}

declare global {
  interface Window {
    api: WindowApi
  }
}
