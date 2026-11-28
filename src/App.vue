<script setup lang="ts">
import NavBar from './components/NavBar.vue'
import OverflowTip from './components/OverflowTip.vue'
import ConfirmHost from './components/ConfirmHost.vue'
</script>

<template>
  <NavBar />
  <!-- Keyed by the full address, so a page that only changes its params or query
       (e.g. new intakeRule → ?edit=1042) is rebuilt with fresh data. -->
  <RouterView :key="$route.fullPath" />
  <OverflowTip />
  <ConfirmHost />
</template>
