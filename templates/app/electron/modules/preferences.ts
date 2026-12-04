import { settings } from '@thirty-coder/electron-base-kit'

/**
 * 应用偏好，落在 userData/settings.json。
 *
 * 键名带 `prefs.` 前缀，默认值写在 get 的第二个参数上。
 * 业务按需增删字段，主进程里直接 `prefs.xxx = 值`。
 */
export const prefs = {
  /** 启动次数，示例用，不需要可以删 */
  get launchCount(): number {
    return settings.get('prefs.launchCount', 0)
  },
  set launchCount(value: number) {
    settings.set('prefs.launchCount', value)
  },

  /** 上次打开的目录，接文件对话框时用 */
  get lastDir(): string {
    return settings.get('prefs.lastDir', '')
  },
  set lastDir(value: string) {
    settings.set('prefs.lastDir', value)
  },

  /** 侧边栏是否收起 */
  get sidebarCollapsed(): boolean {
    return settings.get('prefs.sidebarCollapsed', false)
  },
  set sidebarCollapsed(value: boolean) {
    settings.set('prefs.sidebarCollapsed', value)
  },
}
