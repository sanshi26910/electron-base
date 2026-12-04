#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const demoDir = join(root, '.demo')

rmSync(demoDir, { recursive: true, force: true })

execFileSync(
  process.execPath,
  [join(root, 'bin', 'index.mjs'), demoDir, '--yes', '--name', 'demo', ...process.argv.slice(2)],
  { stdio: 'inherit' },
)
