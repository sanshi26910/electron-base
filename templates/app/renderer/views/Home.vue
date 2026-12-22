<template>
  <section class="home">
    <h1>{{productName}}</h1>
    <p class="version">v{{ version }}</p>
    <!-- #if updater -->
    <div class="update">
      <p class="update-status">{{ updateText }}</p>
      <button v-if="canCheck" @click="check">检查更新</button>
      <button v-if="canInstall" @click="install">重启安装</button>
    </div>
    <!-- #endif -->
    <!-- #if license -->
    <div class="license">
      <p class="license-status">{{ licenseText }}</p>
      <p class="license-machine">机器码：{{ machineId }}</p>
      <input v-model="licenseInput" placeholder="粘贴授权码" />
      <button @click="activate">激活</button>
    </div>
    <!-- #endif -->
    <!-- #if notify -->
    <div class="notify">
      <button @click="sendNotify">发送测试通知</button>
      <p v-if="clickedId" class="notify-clicked">点击了通知：{{ clickedId }}</p>
    </div>
    <!-- #endif -->
    <!-- #if shortcut -->
    <div class="shortcut">
      <p class="shortcut-status">
        全局快捷键 {{ shortcutStatus.accelerator }}：{{ shortcutStatus.registered ? '已注册' : '未注册' }}
      </p>
    </div>
    <!-- #endif -->
    <!-- #if dialog -->
    <div class="dialog">
      <button @click="pickFile">打开文件</button>
      <button @click="pickDirectory">选择目录</button>
      <button @click="pickSave">保存文件</button>
      <p v-if="dialogResult" class="dialog-result">{{ dialogResult }}</p>
    </div>
    <!-- #endif -->
    <!-- #if clipboard -->
    <div class="clipboard">
      <div class="clipboard-row">
        <input v-model="clipboardInput" placeholder="输入要复制的文本" />
        <button @click="copyText">复制文本</button>
        <button @click="pasteText">读取文本</button>
      </div>
      <p v-if="clipboardText" class="clipboard-text">剪贴板文本：{{ clipboardText }}</p>
      <div class="clipboard-row">
        <button @click="copyImage">复制图片</button>
        <button @click="pasteImage">读取图片</button>
      </div>
      <p v-if="clipboardImageMessage" class="clipboard-message">{{ clipboardImageMessage }}</p>
      <img v-if="clipboardImage" class="clipboard-image" :src="clipboardImage" alt="剪贴板图片" />
    </div>
    <!-- #endif -->
    <!-- #if autolaunch -->
    <div class="autolaunch">
      <p class="autolaunch-status">开机自启：{{ autolaunchEnabled ? '已开启' : '未开启' }}</p>
      <button @click="toggleAutolaunch">{{ autolaunchEnabled ? '关闭' : '开启' }}</button>
      <p v-if="autolaunchMessage" class="autolaunch-message">{{ autolaunchMessage }}</p>
    </div>
    <!-- #endif -->
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onBeforeUnmount } from 'vue'
// #if updater
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
import { checkUpdate, installUpdate, onUpdateStatus } from '../bridge'
// #endif
// #if license
import type { LicenseStatus } from '@thirty-coder/electron-base-kit'
import { activateLicense, getLicenseStatus, getMachineId } from '../bridge'
// #endif
// #if notify
import { onNotifyClick, showNotify } from '../bridge'
// #endif
// #if shortcut
import { getShortcutStatus } from '../bridge'
// #endif
// #if dialog
import { openFileDialog, saveFileDialog, selectDirectoryDialog } from '../bridge'
// #endif
// #if clipboard
import {
  readClipboardImage,
  readClipboardText,
  writeClipboardImage,
  writeClipboardText,
} from '../bridge'
// #endif
// #if autolaunch
import { getAutolaunchStatus, setAutolaunch } from '../bridge'
// #endif
import { getVersion } from '../bridge'

const version = ref('读取中')

onMounted(async () => {
  version.value = await getVersion()
})

// #if updater
const status = ref<UpdaterStatus>({ state: 'idle' })

const updateText = computed(() => {
  const current = status.value
  switch (current.state) {
    case 'checking':
      return '检查更新中…'
    case 'available':
      return `发现新版本 ${current.version}`
    case 'downloading':
      return `下载中 ${current.percent}%`
    case 'downloaded':
      return `新版本 ${current.version} 已下载`
    case 'not-available':
      return '已是最新版本'
    case 'skipped':
      return `已跳过 ${current.version}`
    case 'manual-download':
      return `新版本 ${current.version} 已发布，请前往下载：${current.url}`
    case 'error':
      return `更新失败：${current.message}`
    default:
      return '尚未检查更新'
  }
})

const canCheck = computed(() =>
  ['idle', 'not-available', 'error', 'skipped'].includes(status.value.state),
)
const canInstall = computed(() => status.value.state === 'downloaded')

const check = async () => {
  status.value = await checkUpdate()
}

const install = async () => {
  await installUpdate()
}

let offStatus: (() => void) | undefined

onMounted(() => {
  offStatus = onUpdateStatus((next) => {
    status.value = next
  })
})

onBeforeUnmount(() => {
  offStatus?.()
})
// #endif

// #if license
const licenseStatus = ref<LicenseStatus>({ valid: false, reason: 'missing' })
const machineId = ref('')
const licenseInput = ref('')

const licenseText = computed(() => {
  const current = licenseStatus.value
  if (current.valid) {
    const expires = current.license.expiresAt
      ? new Date(current.license.expiresAt * 1000).toLocaleDateString()
      : '永久'
    return `已授权：${current.license.licensee}（有效期至 ${expires}）`
  }
  const reasons: Record<typeof current.reason, string> = {
    'not-configured': '未配置公钥',
    missing: '未激活',
    invalid: '授权码无效',
    'machine-mismatch': '授权码绑定的不是这台机器',
    expired: '授权已过期',
  }
  return `未授权：${reasons[current.reason]}`
})

const refreshLicense = async () => {
  licenseStatus.value = await getLicenseStatus()
}

const activate = async () => {
  try {
    await activateLicense(licenseInput.value.trim())
    licenseInput.value = ''
  } catch (err) {
    alert((err as Error).message)
  }
  await refreshLicense()
}

onMounted(async () => {
  machineId.value = await getMachineId()
  await refreshLicense()
})
// #endif

// #if notify
const clickedId = ref('')

const sendNotify = async () => {
  await showNotify({ id: 'test', title: '测试通知', body: '点击通知会唤起主窗口' })
}

let offNotify: (() => void) | undefined

onMounted(() => {
  offNotify = onNotifyClick(({ id }) => {
    clickedId.value = id ?? ''
  })
})

onBeforeUnmount(() => {
  offNotify?.()
})
// #endif

// #if shortcut
const shortcutStatus = ref<{ accelerator: string; registered: boolean }>({
  accelerator: '',
  registered: false,
})

onMounted(async () => {
  shortcutStatus.value = await getShortcutStatus()
})
// #endif

// #if dialog
const dialogResult = ref('')

const showDialogResult = (path: string | null) => {
  dialogResult.value = path ? `选中：${path}` : '已取消'
}

const pickFile = async () => showDialogResult(await openFileDialog())
const pickDirectory = async () => showDialogResult(await selectDirectoryDialog())
const pickSave = async () => showDialogResult(await saveFileDialog())
// #endif

// #if clipboard
const clipboardInput = ref('')
const clipboardText = ref('')
const clipboardImage = ref('')
const clipboardImageMessage = ref('')

const copyText = async () => {
  await writeClipboardText(clipboardInput.value)
}

const pasteText = async () => {
  clipboardText.value = await readClipboardText()
}

const copyImage = async () => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#4f8cff'
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText('Hi', 18, 40)
  const ok = await writeClipboardImage(canvas.toDataURL('image/png'))
  clipboardImageMessage.value = ok ? '图片已写入剪贴板' : '写入失败'
}

const pasteImage = async () => {
  const dataUrl = await readClipboardImage()
  clipboardImage.value = dataUrl
  clipboardImageMessage.value = dataUrl ? '' : '剪贴板里没有图片'
}
// #endif

// #if autolaunch
const autolaunchEnabled = ref(false)
const autolaunchMessage = ref('')

const refreshAutolaunch = async () => {
  autolaunchEnabled.value = await getAutolaunchStatus()
}

const toggleAutolaunch = async () => {
  const ok = await setAutolaunch(!autolaunchEnabled.value)
  autolaunchMessage.value = ok ? '' : '操作未生效，开发模式下需打包后验证'
  await refreshAutolaunch()
}

onMounted(refreshAutolaunch)
// #endif
</script>

<style scoped>
.home h1 {
  margin: 0 0 8px;
  font-size: 20px;
}

.version {
  color: #888;
  font-size: 13px;
}

/* #if updater */
.update {
  margin-top: 24px;
}

.update-status {
  margin: 0 0 8px;
  color: #666;
  font-size: 13px;
}

.update button {
  margin-right: 8px;
}
/* #endif */

/* #if license */
.license {
  margin-top: 24px;
}

.license-status,
.license-machine {
  margin: 0 0 8px;
  color: #666;
  font-size: 13px;
}

.license input {
  margin-right: 8px;
}
/* #endif */

/* #if notify */
.notify {
  margin-top: 24px;
}

.notify-clicked {
  margin: 8px 0 0;
  color: #666;
  font-size: 13px;
}
/* #endif */

/* #if shortcut */
.shortcut {
  margin-top: 24px;
}

.shortcut-status {
  margin: 0;
  color: #666;
  font-size: 13px;
}
/* #endif */

/* #if dialog */
.dialog {
  margin-top: 24px;
}

.dialog button {
  margin-right: 8px;
}

.dialog-result {
  margin: 8px 0 0;
  color: #666;
  font-size: 13px;
  word-break: break-all;
}
/* #endif */

/* #if clipboard */
.clipboard {
  margin-top: 24px;
}

.clipboard-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.clipboard-text,
.clipboard-message {
  margin: 0 0 8px;
  color: #666;
  font-size: 13px;
  word-break: break-all;
}

.clipboard-image {
  display: block;
  border: 1px solid #ddd;
}
/* #endif */

/* #if autolaunch */
.autolaunch {
  margin-top: 24px;
}

.autolaunch-status,
.autolaunch-message {
  margin: 0 0 8px;
  color: #666;
  font-size: 13px;
}
/* #endif */
</style>
