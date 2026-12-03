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

## 发布

```bash
pnpm release            # 按提交信息推断版本类型
pnpm release --dry-run  # 只看推断结果，不执行
pnpm release minor      # 手动指定，覆盖推断
```

版本类型从上一个 tag 之后的提交推断：有 `BREAKING CHANGE` 或 `feat!:` / `fix!:` 就是 major，有 `feat:` 就是 minor，其余 patch。所以提交信息必须按 `feat: xxx` / `fix: xxx` 的格式写，推断才准。

推断完会列出参与判断的提交，回车确认才继续。然后依次做：检查工作区干净 → 校验模板文件 → 改版本号 → 推送 tag。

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
