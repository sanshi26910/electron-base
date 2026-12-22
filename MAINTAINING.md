# MAINTAINING.md

脚手架怎么改。写业务项目时不需要看这份。

## 仓库结构

```
create-electron-base/
├─ bin/index.mjs          入口，#!/usr/bin/env node
├─ src/
│  ├─ prompts.mjs         交互问题
│  ├─ generate.mjs        读模板、替换、写盘
│  └─ features.mjs        能力开关和文件的对应关系
├─ templates/app/         项目模板，一份能直接跑的项目
├─ scripts/release.mjs    本地发版脚本
├─ .github/workflows/     CI，推 tag 后自动发布
├─ README.md
└─ MAINTAINING.md
```

## 生成时做什么

1. 复制 `templates/app/` 到目标目录
2. 替换 `.tpl` 文件里的占位符：`{{appId}}`、`{{productName}}`、`{{kitVersion}}`
3. 按勾选裁剪：没勾的能力在 `app.config.json` 里写 `false`，对应示例文件一起删掉

`kitVersion` 是运行时查 npm 得到的最新版本，所以脚手架**不锁定 kit 版本**，新项目永远从最新能力起步。

## 改模板

直接改 `templates/app/`，发 patch。模板改动不影响已生成的项目。

## 本地看效果

```bash
pnpm demo                          # 用当前模板生成 .demo
pnpm demo --features tray,notify   # 指定能力
pnpm demo --frontend router,pinia  # 指定前端配套
```

`.demo/` 每次生成前整个删掉重建，已 gitignore。生成完 `cd .demo && pnpm i && pnpm dev` 就能看。

它装的是 npm 上的 kit，不是本地源码。改 kit 的代码用 kit 仓库的 `pnpm test` 验证逻辑，真实行为等 kit 发版后再 `pnpm demo`。

## 能力验收 demo

每项能力一个独立 demo，用于手动验收：

```bash
pnpm demos
```

生成在 `.demos/demo-<能力>/`，已 gitignore。每个 demo 只启用对应能力，`node_modules` 从 `.demo/node_modules` 克隆，所以要先有 `.demo` 的依赖。里面的 kit 是本地构建（未发版），不要在 demo 里重新 install。验收步骤见 kit 的 `docs/verification.md`。

## kit 加了新能力，模板要跟着改

kit 每加一项能力，模板必须同步三处，否则新项目开箱就是半残：

1. **默认用法**。配置类写进 `generate.mjs` 生成的 `app.config.json`，代码类放进 `electron/` 或 `renderer/`。目标是业务只改值、不写接入代码
2. **依赖**。新包写进 `templates/app/package.json.tpl`
3. **验收**。照 kit 的 `docs/<能力>.md` 跑一遍生成的项目

判断标准：拿脚手架生成一个空项目，`pnpm dev` 能跑起来，且这项能力已经在工作。跑不起来就是没同步完。

**kit 先发，脚手架后发。** 模板 import 的是 npm 上的 kit，kit 没发版就发脚手架，新项目装到的是旧版本，直接编译失败。

## 加一个可选项

1. 模板里用 `#if` 标记圈出这个选项影响的代码块
2. `features.mjs` 里加一行，声明依赖和文件
3. 测两种情况：全选、全不选

选项控制在 3 个以内。4 个布尔选项就是 16 种组合，测不过来。

## 打包加固

模板里有 `scripts/build-hardened.mjs`，负责 bytenode 编译主进程。另外三处在配置里：

| 手段 | 位置 |
|---|---|
| fuses | `electron-builder.yml` 的 `electronFuses` |
| renderer 混淆 | `vite.config.ts` 构建后置钩子 |
| 去 sourcemap | `vite.config.ts` 的 `build.sourcemap: false` |

两点注意：

1. **bytenode 和 Electron 大版本绑定。** 升级 Electron 后必须重新编译字节码，否则启动直接崩。
2. **kit 被 externalize 时 bytenode 保护不到它。** 要让 vite 把 `@thirty-coder/electron-base-kit` 打进主进程产物，字节码才覆盖得到。

改完必须真打一次包验证，fuses 和字节码的问题只在打包后暴露。

### fuses 改了二进制，必须重新签名

`electronFuses` 会改写 Electron Framework 的字节，原来 Electron 官方的签名随之失效。arm64 的 macOS 强制校验签名，不重签就是开机即崩：

```
EXC_BAD_ACCESS (SIGKILL (Code Signature Invalid))
Termination Reason: Namespace CODESIGNING, Code 2 Invalid Page
Thread 0 Crashed: electron::fuses::IsRunAsNodeEnabled() + 4
```

所以 `mac` 段必须指定签名方式，不能留空：

```yaml
mac:
  identity: "-"        # 没有开发者证书时用 ad-hoc
  hardenedRuntime: false
```

`identity: "-"` 是 electron-builder 支持的 ad-hoc 签名。搭配 `hardenedRuntime: true` 会因为库验证（library validation）起不来，本地测试先关掉；正式分发换成开发者证书时，把 `identity` 改成证书名、`hardenedRuntime` 打开，再走公证。

验证签名是否生效：

```bash
codesign -dv --verbose=4 /Applications/你的应用.app 2>&1 | grep -E "Identifier|flags"
```

`Identifier` 应该是你的 `appId`，`flags` 里应该是 `adhoc`。如果看到 `Identifier=Electron` 和 `linker-signed`，说明根本没重签。

## 发布

```bash
pnpm release <patch|minor|major>
pnpm release minor --dry-run   # 只看版本号，不执行
```

版本类型必须显式传，不传直接报错退出。脚本打印包名、本地版本、npm 上的版本、下一版本，然后依次做：检查工作区干净 → 校验模板文件 → 改版本号 → 推送 tag。

发布由 GitHub Actions 完成，不需要 token。版本号和 kit 互相独立。

## 模板改了，老项目怎么跟

脚手架生成的是文件副本，没有升级通道。模板的修复只影响新生成的项目。

老项目要跟进，用记录里的选项重新生成一份比对：

```bash
cd /tmp
npx create-electron-base@latest ref-app
diff -r /tmp/ref-app ~/你的项目 --exclude=node_modules --exclude=out --exclude=.git
```

`.template.json` 里记着生成时的版本和选项，照着它回答，diff 出来的才是真差异。

模板改动频率应该很低。如果发现自己反复改模板，说明那部分该进 kit。

## 一个坑

npm 打包会忽略或改名以点开头的文件，`templates/` 里的 `.gitignore` 会变成 `.npmignore`。

所以模板里一律用 `_` 开头：`_gitignore`、`_npmrc`、`_gitattributes`。`generate.mjs` 复制时按映射表还原成点开头的名字。写一次，之后不用管。
