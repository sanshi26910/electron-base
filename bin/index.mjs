#!/usr/bin/env node
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { ask } from '../src/prompts.mjs'
import { generate } from '../src/generate.mjs'

const targetArg = process.argv[2]

async function main() {
  const target = resolve(targetArg ?? 'my-app')

  if (existsSync(target)) {
    console.error(`目录已存在：${target}`)
    process.exit(1)
  }

  const answers = await ask({ defaultName: targetArg ?? 'my-app' })
  if (!answers) {
    console.log('已取消')
    process.exit(0)
  }

  await generate({ target, answers })

  console.log(`\n项目已生成：${target}\n`)
  console.log('接下来：')
  console.log(`  cd ${targetArg ?? 'my-app'}`)
  console.log('  pnpm i')
  console.log('  pnpm dev')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
