<script setup lang="ts">
import MockupSettings from './MockupSettings.vue'
</script>

<template>
  <header class="navbar">
    <span class="title">Intake rules</span>
    <div class="actions">
      <MockupSettings />
    </div>
  </header>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 48px;
  height: 56px;
  padding: 0 20px;
  background: var(--c-surface);
}
.title {
  display: inline-flex;
  align-items: center;
  height: 28px;
  font-size: 15px;
  font-weight: 600;
  color: var(--c-primary-dark);
}
.actions {
  margin-inline-start: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
