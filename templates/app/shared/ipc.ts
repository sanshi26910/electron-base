/** 通道名和类型，主进程、preload 共用。加通道两边一起改，漏改会编译报错 */

export const CH = {
  appVersion: 'app:version',
  logDir: 'log:dir',
} as const

/** 每个通道的请求和响应类型，`void` 表示不带参数 */
export interface IpcMap {
  'app:version': { req: void; res: string }
  'log:dir': { req: void; res: string }
}
