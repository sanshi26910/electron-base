<template>
  <header class="header">
    <span class="title">{{productName}}</span>
  </header>
</template>

<script setup lang="ts"></script>

<style scoped>
.header {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 24px;
  border-bottom: 1px solid #eee;
}

.title {
  font-weight: 600;
}
</style>
