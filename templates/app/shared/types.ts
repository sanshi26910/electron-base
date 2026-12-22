/** 主进程与渲染进程共享的类型 */

// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
// #if license
import type { LicenseInfo, LicenseStatus } from '@thirty-coder/electron-base-kit'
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
  // #if license
  license: {
    /** 当前授权状态 */
    status(): Promise<LicenseStatus>
    /** 激活授权码，失败时 reject，message 可直接展示 */
    activate(token: string): Promise<LicenseInfo>
    /** 本机机器码 */
    machineId(): Promise<string>
  }
  // #endif
  // #if notify
  notify: {
    /** 弹系统通知，返回是否成功 */
    show(options: { title: string; body?: string; id?: string }): Promise<boolean>
    /** 点击通知回调，返回取消函数 */
    onClick(callback: (event: { id?: string }) => void): () => void
  }
  // #endif
  // #if shortcut
  shortcut: {
    /** 当前全局快捷键的注册状态 */
    status(): Promise<{ accelerator: string; registered: boolean }>
  }
  // #endif
  // #if dialog
  dialog: {
    /** 选一个已有文件，取消返回 null */
    openFile(): Promise<string | null>
    /** 选一个目录，取消返回 null */
    selectDirectory(): Promise<string | null>
    /** 选保存路径，取消返回 null */
    save(): Promise<string | null>
  }
  // #endif
  // #if clipboard
  clipboard: {
    /** 写入文本，成功返回 true */
    writeText(text: string): Promise<boolean>
    /** 读取文本，空返回空字符串 */
    readText(): Promise<string>
    /** 写图片（PNG dataURL 或本地文件路径），成功返回 true */
    writeImage(source: string): Promise<boolean>
    /** 读图片，返回 PNG dataURL，没有图片返回空字符串 */
    readImage(): Promise<string>
  }
  // #endif
  // #if autolaunch
  autolaunch: {
    /** 当前是否已设为开机自启 */
    status(): Promise<boolean>
    /** 开启或关闭，成功返回 true */
    set(enabled: boolean): Promise<boolean>
  }
  // #endif
}

declare global {
  interface Window {
    api: WindowApi
  }
}
