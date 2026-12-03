import prompts from 'prompts'
import { capabilityOptions, defaultCapabilities, frontendOptions } from './features.mjs'

export async function ask({ defaultName }) {
  const response = await prompts(
    [
      {
        type: 'text',
        name: 'name',
        message: '项目名称',
        initial: defaultName,
        validate: (v) => (/^[a-z0-9-]+$/.test(v) ? true : '只能用小写字母、数字和连字符'),
      },
      {
        type: 'text',
        name: 'appId',
        message: '应用 ID',
        initial: (prev) => `com.example.${prev}`,
      },
      {
        type: 'text',
        name: 'productName',
        message: '产品名称',
        initial: (_, values) => values.name,
      },
      {
        type: 'multiselect',
        name: 'capabilities',
        message: '需要哪些能力',
        choices: capabilityOptions,
        initial: defaultCapabilities,
        instructions: false,
        hint: '空格选择，回车确认',
      },
      {
        type: 'multiselect',
        name: 'frontend',
        message: '前端配套',
        choices: frontendOptions,
        instructions: false,
        hint: '空格选择，回车确认',
      },
    ],
    { onCancel: () => false },
  )

  if (!response.name) return null
  return response
}
