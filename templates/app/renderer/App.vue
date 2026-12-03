<template>
  <div class="app">
    <AppHeader />
    <main class="app-main">
      <!-- #if router -->
      <RouterView />
      <!-- #endif -->
      <!-- #if !router -->
      <Home />
      <!-- #endif -->
    </main>
  </div>
</template>

<script setup lang="ts">
import AppHeader from './components/AppHeader.vue'
// #if !router
import Home from './views/Home.vue'
// #endif
</script>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.app-main {
  flex: 1;
  overflow: auto;
  padding: 24px;
}
</style>
