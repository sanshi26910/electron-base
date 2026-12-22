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
</style>
