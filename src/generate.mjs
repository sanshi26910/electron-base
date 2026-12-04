import { cp, readFile, writeFile, rm, readdir } from 'node:fs/promises'
import { join, dirname, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { capabilityOptions, frontendDeps, conditionalPaths } from './features.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const templatesDir = join(here, '..', 'templates', 'app')

const TEXT_EXT = new Set([
  '.ts', '.js', '.mjs', '.cjs', '.json', '.vue',
  '.html', '.css', '.yml', '.yaml', '.md', '.txt',
])

async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(path)))
    else out.push(path)
  }
  return out
}

async function getKitVersion() {
  try {
    const res = await fetch('https://registry.npmjs.org/@thirty-coder/electron-base-kit/latest')
    if (!res.ok) throw new Error('registry 返回异常')
    const data = await res.json()
    return `^${data.version}`
  } catch {
    console.warn('查不到 kit 最新版本，使用 ^0.1.0')
    return '^0.1.0'
  }
}

/** 按选择保留或删除 #if / #if ! 块 */
function stripBlocks(content, enabled) {
  return content.replace(
    /^[^\n]*#if (!?)([a-z]+)[^\n]*\n([\s\S]*?)^[^\n]*#endif[^\n]*\n/gm,
    (_, neg, name, body) => {
      const on = enabled.includes(name)
      return (neg ? !on : on) ? body : ''
    },
  )
}

export async function generate({ target, answers }) {
  const kitVersion = await getKitVersion()
  const enabled = [...answers.capabilities, ...answers.frontend]
  const protocol = answers.name.replace(/-/g, '')

  await cp(templatesDir, target, { recursive: true })

  for (const file of await walk(target)) {
    const ext = extname(file)
    const name = basename(file)
    const isText = TEXT_EXT.has(ext) || name.startsWith('_') || file.endsWith('.tpl')
    if (!isText) continue

    let content = await readFile(file, 'utf8')
    content = stripBlocks(content, enabled)
    content = content
      .replaceAll('{{projectName}}', answers.name)
      .replaceAll('{{appId}}', answers.appId)
      .replaceAll('{{productName}}', answers.productName)
      .replaceAll('{{protocol}}', protocol)
      .replaceAll('{{kitVersion}}', kitVersion)

    let outPath = file
    if (file.endsWith('.tpl')) outPath = file.slice(0, -4)
    if (name.startsWith('_')) outPath = join(dirname(file), `.${name.slice(1)}`)

    await writeFile(outPath, content)
    if (outPath !== file) await rm(file)
  }

  // 未选中的配套，删掉整块目录
  for (const [key, paths] of Object.entries(conditionalPaths)) {
    if (enabled.includes(key)) continue
    for (const rel of paths) {
      await rm(join(target, rel), { recursive: true, force: true })
    }
  }

  // app.config.json：能力开关按选择生成
  const features = {}
  for (const option of capabilityOptions) {
    features[option.value] = answers.capabilities.includes(option.value)
  }

  const config = {
    appId: answers.appId,
    productName: answers.productName,
    protocol,
    features,
    update: { provider: 'generic', url: '' },
    license: { publicKey: '' },
    log: { level: 'info', maxDays: 7, console: true },
    security: { permissions: [] },
    window: {
      width: 1200,
      height: 800,
      minWidth: 900,
      minHeight: 600,
      remember: true,
      ensureVisible: true,
    },
  }

  await writeFile(
    join(target, 'app.config.json'),
    JSON.stringify(config, null, 2) + '\n',
  )

  // package.json：补前端依赖
  const pkgPath = join(target, 'package.json')
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))

  for (const key of answers.frontend) {
    const dep = frontendDeps[key]
    if (dep) pkg.dependencies[dep.name] = dep.version
  }

  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

  // .template.json：记录生成来源，以后和模板比对时用
  const selfPkg = JSON.parse(
    await readFile(join(here, '..', 'package.json'), 'utf8'),
  )

  const meta = {
    template: selfPkg.name,
    version: selfPkg.version,
    generatedAt: new Date().toISOString().slice(0, 10),
    capabilities: answers.capabilities,
    frontend: answers.frontend,
  }

  await writeFile(
    join(target, '.template.json'),
    JSON.stringify(meta, null, 2) + '\n',
  )
}
