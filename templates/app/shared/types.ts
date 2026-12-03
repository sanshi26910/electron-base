/** 主进程与渲染进程共享的类型 */

export interface WindowApi {
  app: {
    getVersion(): Promise<string>
  }
}

declare global {
  interface Window {
    api: WindowApi
  }
}
