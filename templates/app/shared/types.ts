/** 主进程与渲染进程共享的类型 */

export interface WindowApi {
  app: {
    getVersion(): Promise<string>
  }
  log: {
    /** 日志目录绝对路径 */
    dir(): Promise<string>
  }
}

declare global {
  interface Window {
    api: WindowApi
  }
}
