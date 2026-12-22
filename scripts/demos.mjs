#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const demosDir = join(root, '.demos')
const sharedModules = join(root, '.demo', 'node_modules')

/** 本轮需要手动验收的能力，每个能力一个独立 demo */
const DEMOS = [
  'updater',
  'license',
  'tray',
  'notify',
  'shortcut',
  'dialog',
  'clipboard',
  'autolaunch',
]

function runningPids(dir) {
  if (process.platform === 'win32') return []

  try {
    const out = execFileSync('pgrep', ['-f', `${dir}/node_modules`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return out.split('\n').filter(Boolean)
  } catch {
    return []
  }
}

function cloneDir(src, dest) {
  if (process.platform === 'darwin') {
    execFileSync('cp', ['-Rc', src, dest])
  } else {
    cpSync(src, dest, { recursive: true })
  }
}

function patch(file, edits) {
  let content = readFileSync(file, 'utf8')
  for (const [from, to] of edits) {
    if (!content.includes(from)) {
      throw new Error(`补丁失败：${file} 找不到片段\n${from}`)
    }
    content = content.replace(from, to)
  }
  writeFileSync(file, content)
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function writeJson(file, data) {
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}

function patchUpdater(dir) {
  patch(join(dir, 'shared/ipc.ts'), [
    [
      "  updaterInstall: 'updater:install',\n} as const",
      "  updaterInstall: 'updater:install',\n  updaterSkip: 'updater:skip',\n} as const",
    ],
    [
      "  'updater:install': { req: void; res: boolean }\n}",
      "  'updater:install': { req: void; res: boolean }\n  'updater:skip': { req: void; res: boolean }\n}",
    ],
  ])

  patch(join(dir, 'shared/types.ts'), [
    [
      '    /** 退出并安装已下载的更新，返回是否执行 */\n    install(): Promise<boolean>\n',
      '    /** 退出并安装已下载的更新，返回是否执行 */\n    install(): Promise<boolean>\n    /** 跳过当前版本，重启后不再提示 */\n    skip(): Promise<boolean>\n',
    ],
  ])

  patch(join(dir, 'electron/preload.ts'), [
    [
      '    install: () => invoke(CH.updaterInstall),\n',
      '    install: () => invoke(CH.updaterInstall),\n    skip: () => invoke(CH.updaterSkip),\n',
    ],
  ])

  patch(join(dir, 'electron/main.ts'), [
    [
      '  ipc.handle(CH.updaterInstall, () => updater.install())\n',
      '  ipc.handle(CH.updaterInstall, () => updater.install())\n  ipc.handle(CH.updaterSkip, () => updater.skip())\n',
    ],
  ])

  patch(join(dir, 'renderer/bridge/index.ts'), [
    [
      'export const installUpdate = (): Promise<boolean> => window.api.updater.install()\n',
      'export const installUpdate = (): Promise<boolean> => window.api.updater.install()\n\nexport const skipUpdate = (): Promise<boolean> => window.api.updater.skip()\n',
    ],
  ])

  patch(join(dir, 'renderer/views/Home.vue'), [
    [
      'import { checkUpdate, installUpdate, onUpdateStatus } from \'../bridge\'',
      'import { checkUpdate, installUpdate, onUpdateStatus, skipUpdate } from \'../bridge\'',
    ],
    [
      '      <button v-if="canInstall" @click="install">重启安装</button>\n',
      '      <button v-if="canInstall" @click="install">重启安装</button>\n      <button v-if="canSkip" @click="skip">跳过此版本</button>\n',
    ],
    [
      "const canInstall = computed(() => status.value.state === 'downloaded')\n",
      "const canInstall = computed(() => status.value.state === 'downloaded')\nconst canSkip = computed(() =>\n  ['available', 'downloading', 'downloaded'].includes(status.value.state),\n)\n",
    ],
    [
      'const install = async () => {\n  await installUpdate()\n}\n',
      'const install = async () => {\n  await installUpdate()\n}\n\nconst skip = async () => {\n  await skipUpdate()\n}\n',
    ],
  ])

  // 本地更新源，macOS 打包后验证 manual-download / not-available / 网络失败
  const sha512 = createHash('sha512').update('demo-updater').digest('base64')
  const feedDir = join(dir, 'feed')
  mkdirSync(feedDir, { recursive: true })
  writeFileSync(
    join(feedDir, 'latest-mac.yml'),
    [
      'version: 0.1.1',
      'files:',
      '  - url: demo-updater-0.1.1-mac.zip',
      `    sha512: ${sha512}`,
      '    size: 1024',
      'path: demo-updater-0.1.1-mac.zip',
      `sha512: ${sha512}`,
      "releaseDate: '2026-12-22T00:00:00.000Z'",
      '',
    ].join('\n'),
  )
  writeFileSync(
    join(dir, 'scripts/serve-feed.mjs'),
    `// 本地更新源：验证 macOS 的 manual-download / not-available / 网络失败
// 用法：node scripts/serve-feed.mjs [port]，默认 8787
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const feedDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'feed')
const port = Number(process.argv[2] ?? 8787)

createServer(async (req, res) => {
  const name = (req.url ?? '/').split('?')[0].replace(/^\\/+/, '')
  if (!/^[a-z0-9.-]+$/i.test(name)) {
    res.writeHead(404).end('not found')
    return
  }
  try {
    const body = await readFile(join(feedDir, name))
    const type = name.endsWith('.yml') ? 'text/yaml; charset=utf-8' : 'application/octet-stream'
    res.writeHead(200, { 'content-type': type }).end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
}).listen(port, '127.0.0.1', () => {
  console.log(\`更新源已启动：http://127.0.0.1:\${port}（Ctrl+C 退出）\`)
})
`,
  )
}

function patchLicense(dir) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' })
  const publicBase64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64')

  const keysDir = join(dir, 'keys')
  mkdirSync(keysDir, { recursive: true })
  writeFileSync(join(keysDir, 'private.pem'), privatePem, { mode: 0o600 })
  writeFileSync(join(keysDir, 'public.txt'), publicBase64 + '\n')

  const configPath = join(dir, 'app.config.json')
  const config = readJson(configPath)
  config.license = { publicKey: publicBase64, product: 'demo-license' }
  writeJson(configPath, config)

  writeFileSync(
    join(dir, 'sign-license.mjs'),
    `// 签发测试授权码，只用于 demo-license 验证，私钥在 keys/private.pem
// 用法：
//   node sign-license.mjs                                  不绑机器，一年有效
//   node sign-license.mjs --machine <机器码>                绑定本机
//   node sign-license.mjs --days -1                        已过期
//   node sign-license.mjs --licensee 张三 --days 30
import { createPrivateKey, sign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)

function opt(name, fallback) {
  const index = args.indexOf(\`--\${name}\`)
  return index > -1 && args[index + 1] !== undefined ? args[index + 1] : fallback
}

const licensee = opt('licensee', '测试用户')
const machine = opt('machine', '')
const days = Number(opt('days', '365'))
const product = opt('product', 'demo-license')
const now = Math.floor(Date.now() / 1000)

const payload = {
  version: 1,
  licensee,
  product,
  ...(machine ? { machine } : {}),
  issuedAt: now,
  expiresAt: now + days * 86400,
}

const key = createPrivateKey(readFileSync(join(here, 'keys/private.pem'), 'utf8'))
const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
const sig = sign(null, Buffer.from(body, 'utf8'), key).toString('base64url')

console.error('payload:', JSON.stringify(payload))
console.log(\`\${body}.\${sig}\`)
`,
  )
}

function patchTray(dir) {
  patch(join(dir, 'shared/ipc.ts'), [
    [
      "  logDir: 'log:dir',\n} as const",
      "  logDir: 'log:dir',\n  traySetBadge: 'tray:setBadge',\n} as const",
    ],
    [
      "  'log:dir': { req: void; res: string }\n}",
      "  'log:dir': { req: void; res: string }\n  'tray:setBadge': { req: { count: number }; res: void }\n}",
    ],
  ])

  patch(join(dir, 'shared/types.ts'), [
    [
      `  log: {
    /** 日志目录绝对路径 */
    dir(): Promise<IpcMap['log:dir']['res']>
  }
}`,
      `  log: {
    /** 日志目录绝对路径 */
    dir(): Promise<IpcMap['log:dir']['res']>
  }
  tray: {
    /** 设置托盘未读角标，0 清除 */
    setBadge(count: number): Promise<void>
  }
}`,
    ],
  ])

  patch(join(dir, 'electron/preload.ts'), [
    [
      `  log: {
    dir: () => invoke(CH.logDir),
  },
`,
      `  log: {
    dir: () => invoke(CH.logDir),
  },
  tray: {
    setBadge: (count) => invoke(CH.traySetBadge, { count }),
  },
`,
    ],
  ])

  patch(join(dir, 'electron/main.ts'), [
    [
      'import { bootstrap, createWindow, deepLink, focusWindow, getWindow, ipc, logger } from \'@thirty-coder/electron-base-kit\'',
      'import { bootstrap, createWindow, deepLink, focusWindow, getWindow, ipc, logger, tray } from \'@thirty-coder/electron-base-kit\'',
    ],
    [
      '  ipc.handle(CH.logDir, () => logger.dir)\n',
      '  ipc.handle(CH.logDir, () => logger.dir)\n  ipc.handle(CH.traySetBadge, (payload: { count: number }) => {\n    tray.setBadge(payload.count)\n  })\n',
    ],
  ])

  patch(join(dir, 'renderer/bridge/index.ts'), [
    [
      'export const getLogDir = (): Promise<string> => window.api.log.dir()\n',
      'export const getLogDir = (): Promise<string> => window.api.log.dir()\n\nexport const setTrayBadge = (count: number): Promise<void> => window.api.tray.setBadge(count)\n',
    ],
  ])

  patch(join(dir, 'renderer/views/Home.vue'), [
    [
      '  </section>\n</template>',
      `    <div class="tray">
      <button @click="setTrayBadge(3)">设置未读角标 3</button>
      <button @click="setTrayBadge(0)">清除角标</button>
    </div>
  </section>
</template>`,
    ],
    [
      "import { getVersion } from '../bridge'",
      "import { getVersion } from '../bridge'\nimport { setTrayBadge } from '../bridge'",
    ],
  ])

  // Home.vue 样式末尾补一段
  const homePath = join(dir, 'renderer/views/Home.vue')
  const home = readFileSync(homePath, 'utf8')
  writeFileSync(
    homePath,
    home.replace(
      '</style>',
      `.tray {
  margin-top: 24px;
}

.tray button {
  margin-right: 8px;
}
</style>`,
    ),
  )
}

function patchNotify(dir) {
  patch(join(dir, 'shared/ipc.ts'), [
    [
      "  'notify:show': { req: { title: string; body?: string; id?: string }; res: boolean }",
      "  'notify:show': { req: { title: string; body?: string; id?: string; silent?: boolean }; res: boolean }",
    ],
  ])

  patch(join(dir, 'shared/types.ts'), [
    [
      '    show(options: { title: string; body?: string; id?: string }): Promise<boolean>',
      '    show(options: { title: string; body?: string; id?: string; silent?: boolean }): Promise<boolean>',
    ],
  ])

  patch(join(dir, 'electron/main.ts'), [
    [
      '  ipc.handle(CH.notifyShow, (payload: { title: string; body?: string; id?: string }) =>',
      '  ipc.handle(CH.notifyShow, (payload: { title: string; body?: string; id?: string; silent?: boolean }) =>',
    ],
  ])

  patch(join(dir, 'renderer/bridge/index.ts'), [
    [
      `export const showNotify = (options: {
  title: string
  body?: string
  id?: string
}): Promise<boolean> => window.api.notify.show(options)`,
      `export const showNotify = (options: {
  title: string
  body?: string
  id?: string
  silent?: boolean
}): Promise<boolean> => window.api.notify.show(options)`,
    ],
  ])

  patch(join(dir, 'renderer/views/Home.vue'), [
    [
      '      <button @click="sendNotify">发送测试通知</button>\n',
      '      <button @click="sendNotify">发送测试通知</button>\n      <button @click="sendSilentNotify">发送静默通知</button>\n',
    ],
    [
      "const sendNotify = async () => {\n  await showNotify({ id: 'test', title: '测试通知', body: '点击通知会唤起主窗口' })\n}\n",
      "const sendNotify = async () => {\n  await showNotify({ id: 'test', title: '测试通知', body: '点击通知会唤起主窗口' })\n}\n\nconst sendSilentNotify = async () => {\n  await showNotify({ id: 'silent', title: '静默通知', body: '没有提示音', silent: true })\n}\n",
    ],
  ])
}

function patchShortcut(dir) {
  writeFileSync(
    join(dir, 'scripts/occupy.mjs'),
    `// 占用 demo-shortcut 的全局快捷键，用来验证冲突场景
// 用法：./node_modules/.bin/electron scripts/occupy.mjs
import { app, globalShortcut } from 'electron'

const ACCELERATOR = 'CommandOrControl+Alt+Space'

app.whenReady().then(() => {
  if (!globalShortcut.register(ACCELERATOR, () => {})) {
    console.error(\`占用失败：\${ACCELERATOR} 已被其他应用注册\`)
    app.quit()
    return
  }
  console.log(\`已占用 \${ACCELERATOR}，保持运行中。Ctrl+C 退出\`)
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})
`,
  )
}

const PATCHES = {
  updater: patchUpdater,
  license: patchLicense,
  tray: patchTray,
  notify: patchNotify,
  shortcut: patchShortcut,
}

const README = `# 验证用 demo

8 项能力各一个独立 demo，每个只启用对应能力，用于 docs/verification.md 里的手动验收。由 \`pnpm demos\`（在 electron-base 下）生成。

| demo | 能力 | 验证什么 | 额外准备 |
| --- | --- | --- | --- |
| demo-updater | updater | 配置校验、开发模式、检查更新、跳过版本、macOS 引导下载 | 首页多了「跳过此版本」；\`feed/\` 和 \`scripts/serve-feed.mjs\` 用于本地更新源 |
| demo-license | license | 机器码、激活、重启保持、过期 / 绑错机器 / 篡改 | \`keys/\` 是测试密钥对，\`node sign-license.mjs\` 签测试码，公钥已写进 app.config.json |
| demo-tray | tray | 托盘图标、菜单、左键唤起、退出、未读角标 | 首页有「设置未读角标 3 / 清除角标」 |
| demo-notify | notify | 通知弹出、点击唤起、静默通知 | 首页多了「发送静默通知」 |
| demo-shortcut | shortcut | 快捷键唤起窗口、冲突 | \`scripts/occupy.mjs\` 占用快捷键验证冲突 |
| demo-dialog | dialog | 打开 / 选目录 / 保存 / 取消 / 记住目录 | 无 |
| demo-clipboard | clipboard | 文本和图片读写 | 无 |
| demo-autolaunch | autolaunch | 开发模式失败提示；打包后开启 / 关闭 | 打包后验证 |

## 运行

\`\`\`bash
cd electron-base/.demos/demo-<能力>
pnpm dev
\`\`\`

一次只跑一个，避免快捷键、托盘等互相干扰。

## 注意

- 每个 demo 的 \`node_modules\` 是从 \`.demo/node_modules\` 克隆的，里面的 \`@thirty-coder/electron-base-kit\` 是本地未发版的构建（npm 上的 0.9.1 早于本轮能力）。
- 不要在 demo 里跑 \`pnpm i\` / \`npm i\`，会把本地 kit 换成 npm 上的旧版本。
- \`.demos/\` 不进 git；改模板或补丁后重跑 \`pnpm demos\` 重建。

## 各 demo 的验收步骤

步骤见 \`electron-base-kit/docs/verification.md\`，按能力对应的小节逐条走。补充说明：

### demo-updater

1. 默认 \`update.url\` 为空，\`pnpm dev\` 验证配置校验（warn 日志）和开发模式（debug 日志）。
2. 其余步骤需要打包：\`pnpm build:mac\`，打开 \`release/mac*/demo-updater.app\`。
3. macOS 本地验证：先 \`node scripts/serve-feed.mjs\`，把 \`app.config.json\` 的 \`update.url\` 改成 \`http://127.0.0.1:8787\` 后重新 \`pnpm build:mac\`。
   - 启动后等 10 秒或点「检查更新」：状态 \`manual-download\`，版本 0.1.1，显示下载地址
   - 把 \`feed/latest-mac.yml\` 的 \`version\` 改成 \`0.1.0\` 重启：状态 \`not-available\`
   - 停掉更新源或换不存在的端口重启：状态 \`error\`，应用照常可用
4. 真实下载安装（状态 \`downloading\` → \`downloaded\`、立即安装、跳过版本持久化）需要 Windows 打包 + 产物托管（Cloudflare R2 或任意静态服务器），按 verification.md 的步骤 3–5 做。

### demo-license

1. \`pnpm dev\`，首页能看到机器码（32 位十六进制）。
2. 签一张绑定本机的码：\`node sign-license.mjs --machine <机器码>\`，粘贴激活。
3. 过期：\`node sign-license.mjs --days -1\`；绑错机器：\`--machine 00000000000000000000000000000000\`；篡改：激活码任意改一个字符。
4. 清掉授权：删除 \`<userData>/settings.json\` 或换一个 machine 重新签。

### demo-tray

- 首页「设置未读角标 3」：macOS 看 Dock 角标数字，Windows / Linux 看托盘悬停提示带 (3)；「清除角标」恢复。
- 图标路径写错：把 \`electron/modules/tray.ts\` 里的 \`tray.png\` 改成不存在的文件名，启动后日志有 error，应用照常可用。

### demo-notify

- 点「发送测试通知」和「发送静默通知」，后者没有提示音。
- 点通知本体，主窗口唤起，页面显示点击的 id（test / silent）。

### demo-shortcut

- 冲突验证：先开一个终端跑 \`./node_modules/.bin/electron scripts/occupy.mjs\`，再启动 demo，首页显示「未注册」，日志有 warn。
- 关掉占用进程后重启 demo 恢复已注册。

### demo-autolaunch

- \`pnpm dev\` 点开启：返回失败，日志有「开发模式下不写入开机自启」。
- \`pnpm build:mac\` 后打开 \`release/mac*/demo-autolaunch.app\`（建议拖进「应用程序」）再点开启，验证登录项和重启自启。
`

async function main() {
  if (!existsSync(sharedModules)) {
    console.error('\n缺少 .demo/node_modules。')
    console.error('先在 electron-base 下执行 pnpm demo，再进入 .demo 执行 npm i，然后重跑 pnpm demos。\n')
    process.exit(1)
  }

  const pids = runningPids(demosDir)
  if (pids.length > 0) {
    console.error(`\n.demos 还有进程在跑（PID ${pids.join(', ')}），先停掉再重建。\n`)
    console.error(`  pkill -f "${demosDir}/node_modules"\n`)
    process.exit(1)
  }

  rmSync(demosDir, { recursive: true, force: true })
  mkdirSync(demosDir, { recursive: true })

  for (const cap of DEMOS) {
    const name = `demo-${cap}`
    const dir = join(demosDir, name)
    console.log(`生成 ${name}`)

    execFileSync(
      process.execPath,
      [
        join(root, 'bin', 'index.mjs'),
        dir,
        '--yes',
        '--name',
        name,
        '--app-id',
        `com.example.demo.${cap}`,
        '--product-name',
        name,
        '--features',
        cap,
      ],
      { stdio: 'inherit' },
    )

    cloneDir(sharedModules, join(dir, 'node_modules'))
    PATCHES[cap]?.(dir)
  }

  writeFileSync(join(demosDir, 'README.md'), README)
  console.log(`\n8 个 demo 已生成：${demosDir}`)
  console.log('用法见 .demos/README.md\n')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
