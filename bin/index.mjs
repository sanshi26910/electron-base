#!/usr/bin/env node
import { basename, resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { ask } from '../src/prompts.mjs'
import { generate } from '../src/generate.mjs'
import { capabilityOptions, defaultCapabilities, frontendOptions } from '../src/features.mjs'

const NAME_RE = /^[a-z0-9-]+$/

/** 把 --key value / --key=value / -y 解析成对象，位置参数放 _ */
function parseArgs(argv) {
  const out = { _: [] }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]

    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=')
      if (eq > -1) {
        out[arg.slice(2, eq)] = arg.slice(eq + 1)
        continue
      }

      const key = arg.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('-')) {
        out[key] = next
        i += 1
      } else {
        out[key] = true
      }
    } else if (arg.startsWith('-')) {
      out[arg.slice(1)] = true
    } else {
      out._.push(arg)
    }
  }

  return out
}

function text(value) {
  return typeof value === 'string' ? value : undefined
}

function pickList(raw, options, flag) {
  const values = String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const allowed = new Set(options.map((option) => option.value))

  for (const value of values) {
    if (!allowed.has(value)) {
      console.error(`${flag} 里有未知选项：${value}`)
      console.error(`可选：${[...allowed].join(', ')}`)
      process.exit(1)
    }
  }

  return values
}

const args = parseArgs(process.argv.slice(2))
const targetArg = args._[0]
const nonInteractive = args.yes === true || args.y === true

async function main() {
  let answers

  if (nonInteractive) {
    const name = text(args.name) ?? (targetArg ? basename(resolve(targetArg)) : 'my-app')
    if (!NAME_RE.test(name)) {
      console.error(`项目名只能用小写字母、数字和连字符，收到：${name}`)
      process.exit(1)
    }

    answers = {
      name,
      appId: text(args['app-id']) ?? `com.example.${name}`,
      productName: text(args['product-name']) ?? name,
      capabilities:
        text(args.features) !== undefined
          ? pickList(args.features, capabilityOptions, '--features')
          : capabilityOptions
              .filter((_, index) => defaultCapabilities.includes(index))
              .map((option) => option.value),
      frontend:
        text(args.frontend) !== undefined
          ? pickList(args.frontend, frontendOptions, '--frontend')
          : [],
    }
  } else {
    answers = await ask({ defaultName: targetArg ?? 'my-app' })
    if (!answers) {
      console.log('已取消')
      process.exit(0)
    }
  }

  // 传了命令行参数就用参数，否则用用户输入的项目名
  const dirName = targetArg ?? answers.name
  const target = resolve(dirName)

  if (existsSync(target)) {
    console.error(`目录已存在：${target}`)
    process.exit(1)
  }

  await generate({ target, answers })

  console.log(`\n项目已生成：${target}\n`)
  console.log('接下来：')
  console.log(`  cd ${dirName}`)
  console.log('  pnpm i')
  console.log('  pnpm dev')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
