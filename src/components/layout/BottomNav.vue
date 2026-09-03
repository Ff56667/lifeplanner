<template>
  <nav class="navbar">
    <RouterLink v-for="tab in tabs" :key="tab.to" :to="tab.to" class="nav-tab" :class="{ active: isActive(tab.to) }">
      <Icon :name="tab.icon" :size="21" />
      <span class="nav-label">{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'
import Icon from '../ui/Icon.vue'

const route = useRoute()

const tabs = [
  { to: '/', label: '今日', icon: 'home', exact: true },
  { to: '/todos', label: '待办', icon: 'todo' },
  { to: '/projects', label: '项目', icon: 'briefcase' },
  { to: '/calendar', label: '日历', icon: 'calendar' },
  { to: '/checkins', label: '打卡', icon: 'checkCircle' },
]

function isActive(to) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}
</script>

<style scoped>
.navbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  height: var(--navbar-h);
  background: var(--card);
  border-top: 1px solid var(--line);
  display: flex;
  padding-bottom: env(safe-area-inset-bottom);
}

.nav-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: var(--text-dim);
  transition: color 0.15s ease;
}

.nav-tab.active {
  color: var(--primary-deep);
}

.nav-label {
  font-size: 11px;
  font-weight: 600;
}
</style>
