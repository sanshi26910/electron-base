#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const demoDir = join(root, '.demo')

/**
 * 找还在跑 .demo 里东西的进程。
 *
 * 不检查就直接删目录的话，旧 dev 进程会活着但文件全没了：Vite 返回 404、
 * preload 报 ENOENT、新起的 pnpm dev 被单实例锁挡掉，看起来像是新版本坏了。
 */
function runningPids(dir) {
  if (process.platform === 'win32') return []

  try {
    const out = execFileSync('pgrep', ['-f', `${dir}/node_modules`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return out.split('\n').filter(Boolean)
  } catch {
    // pgrep 没匹配到返回 1，属于正常情况
    return []
  }
}

const pids = runningPids(demoDir)

if (pids.length > 0) {
  console.error(`\n.demo 还有进程在跑（PID ${pids.join(', ')}），先停掉再重建。\n`)
  console.error('一般是 pnpm dev 没关。停掉：\n')
  console.error(`  pkill -f "${demoDir}/node_modules"\n`)
  process.exit(1)
}

rmSync(demoDir, { recursive: true, force: true })

execFileSync(
  process.execPath,
  [join(root, 'bin', 'index.mjs'), demoDir, '--yes', '--name', 'demo', ...process.argv.slice(2)],
  { stdio: 'inherit' },
)
