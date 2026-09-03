<template>
  <header class="topbar">
    <div class="topbar-inner">
      <h1 class="topbar-title">{{ title }}</h1>
      <div class="row gap4">
        <button class="top-btn" aria-label="标签" @click="$router.push('/tags')">
          <Icon name="tag" :size="18" />
        </button>
        <button class="top-btn" aria-label="复盘" @click="$router.push('/reviews')">
          <Icon name="refresh" :size="18" />
        </button>
        <button class="top-btn" aria-label="设置" @click="$router.push('/settings')">
          <Icon name="settings" :size="18" />
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from '../ui/Icon.vue'

const route = useRoute()
const title = computed(() => route.meta.title || 'Ultimate Life System')
</script>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
}

.topbar-inner {
  max-width: var(--maxw);
  margin: 0 auto;
  height: var(--topbar-h);
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.topbar-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.top-btn {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  color: var(--text-dim);
}

.top-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: var(--text);
}
</style>
