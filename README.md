# create-electron-base

生成一个 Electron 桌面项目。基础能力由 `@thirty-coder/electron-base-kit` 提供，脚手架只负责生成结构和配置。

## 用法

```bash
npx create-electron-base my-app
```

三轮提问：

1. **基本信息**：项目名称、应用 ID、产品名称
2. **框架能力**：自动更新、授权校验、系统托盘、系统通知、全局快捷键、文件对话框、剪贴板、开机自启、deep link
3. **前端配套**：vue-router、pinia、ant-design-vue

生成后：

```bash
cd my-app
pnpm i
pnpm dev
```

## 非交互生成

```bash
npx create-electron-base my-app --yes
```

全部用默认值，不提问：项目名取目录名，应用 ID 是 `com.example.<项目名>`，能力用默认组合，前端配套不装。

需要指定时加参数：

```bash
npx create-electron-base my-app --yes \
  --app-id com.foo.bar \
  --product-name "我的应用" \
  --features tray,notify \
  --frontend router,pinia
```

| 参数 | 说明 |
| --- | --- |
| `--yes` | 不提问。不加就是交互式 |
| `--name` | 项目名，默认取目标目录名 |
| `--app-id` | 应用 ID，默认 `com.example.<项目名>` |
| `--product-name` | 产品名称，默认同项目名 |
| `--features` | 能力，逗号分隔。默认 `updater,notify,dialog,clipboard` |
| `--frontend` | 前端配套，逗号分隔。默认不装 |

项目名只能用小写字母、数字和连字符。

## 生成后的结构

```
my-app/
├─ electron/               主进程
│  ├─ main.ts              入口
│  ├─ preload.ts           预加载脚本
│  └─ modules/             业务模块
├─ renderer/               渲染进程（Vue3 + TS）
│  ├─ main.ts
│  ├─ App.vue
│  ├─ bridge/              封装 window.api
│  ├─ views/
│  ├─ components/
│  └─ styles/
├─ shared/                 两侧共享的类型
├─ scripts/                打包加固
├─ app.config.json         项目配置
├─ electron.vite.config.ts 构建配置
├─ electron-builder.yml    打包配置
├─ tsconfig.json
├─ .template.json          生成记录：模板版本和选项
└─ package.json
```

选了 vue-router 会多一个 `renderer/router/`，选了 pinia 会多一个 `renderer/stores/`。

框架源码不在项目里，装在 `node_modules/@thirty-coder/electron-base-kit`。

`renderer/bridge/` 是渲染进程调用主进程能力的唯一入口，业务代码不直接写 `window.api`。

写业务只动 `electron/modules/` 和 `renderer/`。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动开发环境，改代码自动重载 |
| `pnpm build` | 类型检查 + 打包当前平台 |
| `pnpm build:win` | 打 Windows 安装包（NSIS） |
| `pnpm build:mac` | 打 macOS 安装包（dmg） |
| `pnpm typecheck` | 只做类型检查 |

## 自动更新

生成的 `app.config.json` 里 `update.url` 默认是空的，此时更新能力不启用，启动日志一条 warn，应用照常跑。要启用：

1. 把 `app.config.json` 的 `update.url` 改成产物托管地址（Cloudflare R2 自定义域名）
2. 取消 `electron-builder.yml` 里 `publish` 段的注释，url 和上面保持一致
3. 打包后把 `latest.yml`、安装包、`.blockmap` 传到该地址

细节见 `@thirty-coder/electron-base-kit` 的 `docs/updater.md`。

## 相关

能力清单、`app.config.json` 字段、升级方式，见 `@thirty-coder/electron-base-kit` 的 README。

脚手架本身怎么改见 [MAINTAINING.md](./MAINTAINING.md)。
