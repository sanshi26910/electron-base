import { join } from 'node:path'
import { logger, tray } from '@thirty-coder/electron-base-kit'

/**
 * 创建托盘。图标在项目根目录 resources/tray.png，electron-builder.yml 的 files 里已包含。
 *
 * 不传 menu 和 onClick 时用本包默认：右键菜单是「显示主窗口 / 退出」，左键唤起主窗口。
 */
export function setupTray(): void {
  const ok = tray.create({ icon: join(__dirname, '../../resources/tray.png') })
  if (!ok) logger.warn('托盘未创建')
}
