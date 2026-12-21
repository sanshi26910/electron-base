/** 框架能力，写进 app.config.json 的 features */
export const capabilityOptions = [
  { value: 'updater', title: '自动更新', description: 'Windows 静默更新，macOS 引导下载' },
  { value: 'license', title: '授权校验', description: '非对称签名、离线验签' },
  { value: 'tray', title: '系统托盘', description: '托盘图标、右键菜单、未读角标' },
  { value: 'notify', title: '系统通知', description: '原生通知 + 点击回调' },
  { value: 'shortcut', title: '全局快捷键', description: '注册/注销、冲突检测' },
  { value: 'dialog', title: '文件对话框', description: '打开、保存、选目录' },
  { value: 'clipboard', title: '剪贴板', description: '文本、图片读写' },
  { value: 'autolaunch', title: '开机自启', description: '登录项注册' },
  { value: 'deeplink', title: 'deep link', description: '协议注册与参数解析' },
]

/** 默认勾选的能力（索引对应 capabilityOptions） */
export const defaultCapabilities = [0, 3, 5, 6]

/** 前端配套 */
export const frontendOptions = [
  { value: 'router', title: 'vue-router', description: '多页面路由' },
  { value: 'pinia', title: 'pinia', description: '状态管理' },
  { value: 'antd', title: 'ant-design-vue', description: 'UI 组件库' },
]

/** 前端配套对应的依赖 */
export const frontendDeps = {
  router: { name: 'vue-router', version: '^4.4.0' },
  pinia: { name: 'pinia', version: '^2.2.0' },
  antd: { name: 'ant-design-vue', version: '^4.2.0' },
}

/** 未选中时整块删除的目录或文件 */
export const conditionalPaths = {
  router: ['renderer/router'],
  pinia: ['renderer/stores'],
  antd: [],
  tray: ['resources', 'electron/modules/tray.ts'],
}
