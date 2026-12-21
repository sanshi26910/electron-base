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
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
// #if updater
import { computed, onBeforeUnmount } from 'vue'
import type { UpdaterStatus } from '@thirty-coder/electron-base-kit'
// #endif
import { getVersion } from '../bridge'
// #if updater
import { checkUpdate, installUpdate, onUpdateStatus } from '../bridge'
// #endif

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
</style>
