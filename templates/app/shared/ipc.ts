/** 通道名和类型，主进程、preload 共用。加通道两边一起改，漏改会编译报错 */

// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
// #if license
import type { LicenseInfo, LicenseStatus } from '@thirty-coder/electron-base-kit'
// #endif

export const CH = {
  appVersion: 'app:version',
  logDir: 'log:dir',
  // #if updater
  updaterStatus: 'updater:status',
  updaterCheck: 'updater:check',
  updaterInstall: 'updater:install',
  // #endif
  // #if license
  licenseStatus: 'license:status',
  licenseActivate: 'license:activate',
  licenseMachineId: 'license:machineId',
  // #endif
  // #if notify
  notifyShow: 'notify:show',
  notifyClicked: 'notify:clicked',
  // #endif
  // #if shortcut
  shortcutStatus: 'shortcut:status',
  // #endif
  // #if dialog
  dialogOpenFile: 'dialog:openFile',
  dialogSelectDirectory: 'dialog:selectDirectory',
  dialogSave: 'dialog:save',
  // #endif
  // #if clipboard
  clipboardWriteText: 'clipboard:writeText',
  clipboardReadText: 'clipboard:readText',
  clipboardWriteImage: 'clipboard:writeImage',
  clipboardReadImage: 'clipboard:readImage',
  // #endif
  // #if autolaunch
  autolaunchStatus: 'autolaunch:status',
  autolaunchSet: 'autolaunch:set',
  // #endif
} as const

/** 每个通道的请求和响应类型，`void` 表示不带参数 */
export interface IpcMap {
  'app:version': { req: void; res: string }
  'log:dir': { req: void; res: string }
  // #if updater
  'updater:check': { req: void; res: UpdaterStatus }
  'updater:install': { req: void; res: boolean }
  // #endif
  // #if license
  'license:status': { req: void; res: LicenseStatus }
  'license:activate': { req: { token: string }; res: LicenseInfo }
  'license:machineId': { req: void; res: string }
  // #endif
  // #if notify
  'notify:show': { req: { title: string; body?: string; id?: string }; res: boolean }
  // #endif
  // #if shortcut
  'shortcut:status': { req: void; res: { accelerator: string; registered: boolean } }
  // #endif
  // #if dialog
  'dialog:openFile': { req: void; res: string | null }
  'dialog:selectDirectory': { req: void; res: string | null }
  'dialog:save': { req: void; res: string | null }
  // #endif
  // #if clipboard
  'clipboard:writeText': { req: { text: string }; res: boolean }
  'clipboard:readText': { req: void; res: string }
  'clipboard:writeImage': { req: { dataUrl: string }; res: boolean }
  'clipboard:readImage': { req: void; res: string }
  // #endif
  // #if autolaunch
  'autolaunch:status': { req: void; res: boolean }
  'autolaunch:set': { req: { enabled: boolean }; res: boolean }
  // #endif
}
