<template>
  <section class="home">
    <h1>{{productName}}</h1>
    <p class="version">electron-base-kit {{ version }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getVersion } from '../bridge'

const version = ref('读取中')

onMounted(async () => {
  version.value = await getVersion()
})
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
</style>
