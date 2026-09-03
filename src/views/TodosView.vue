<template>
  <div class="todos-view">
    <div class="toolbar card">
      <div class="row-between gap8 wrap">
        <SegControl :model-value="dueMode" :options="dueOptions" @update:model-value="dueMode = $event" />
        <button type="button" class="btn btn-primary" @click="openNew">
          <Icon name="plus" :size="16" /> 新建任务
        </button>
      </div>
      <div v-if="hasAnyTask" class="row gap8 filters">
        <select v-model="tagFilter" class="select select-sm">
          <option value="">全部标签</option>
          <option v-for="tg in store.state.tags" :key="tg.id" :value="tg.id">{{ tg.name }}</option>
        </select>
        <select v-model="statusFilter" class="select select-sm">
          <option value="all">全部状态</option>
          <option value="open">未完成</option>
          <option value="done">已完成</option>
        </select>
        <span class="muted count-text">{{ visibleCount }} 项</span>
      </div>
    </div>

    <div class="list-wrap card">
      <template v-if="roots.length">
        <TaskItem v-for="r in roots" :key="r.id" :todo="r" :depth="0" @open="openDrawer" @focus="startFocus" />
      </template>
      <EmptyState v-else-if="!hasAnyTask" icon="todo" text="还没有任务" hint="点右上角「新建任务」开始计划今天">
        <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="openNew">
          <Icon name="plus" :size="16" /> 新建第一个任务
        </button>
      </EmptyState>
      <EmptyState v-else icon="search" text="没有匹配的任务" hint="试试调整筛选条件" />
    </div>

    <BaseModal :open="form.open" :title="form.todo ? '编辑任务' : '新建任务'" @close="form.open = false">
      <TodoFormModal
        v-if="form.open"
        :todo="form.todo"
        :default-parent-id="form.parentId"
        :preset-time="form.preset"
        @close="form.open = false"
        @saved="onSaved"
      />
    </BaseModal>

    <TaskDrawer
      :open="drawerId != null"
      :todo-id="drawerId"
      @close="drawerId = null"
      @edit="openEdit"
      @focus="startFocus"
      @add-sub="openAddSub"
    />
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { store } from '../store.js'
import { selectDueTodos, todoRoots, visibleTreeSet } from '../selectors.js'
import { startOfDayTs } from '../utils/date.js'
import Icon from '../components/ui/Icon.vue'
import SegControl from '../components/ui/SegControl.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import BaseModal from '../components/ui/BaseModal.vue'
import TodoFormModal from '../components/todo/TodoFormModal.vue'
import TaskItem from '../components/todo/TaskItem.vue'
import TaskDrawer from '../components/todo/TaskDrawer.vue'

const dueMode = ref('all')
const tagFilter = ref('')
const statusFilter = ref('all')
const drawerId = ref(null)
const nowTs = ref(Date.now())

const timer = setInterval(() => {
  nowTs.value = Date.now()
}, 60000)
onBeforeUnmount(() => clearInterval(timer))

const dueOptions = [
  { label: '全部', value: 'all' },
  { label: '今天', value: 'today' },
  { label: '逾期', value: 'overdue' },
]

const hasAnyTask = computed(() => store.state.todos.length > 0)

const hits = computed(() => {
  const now = nowTs.value
  const dayStart = startOfDayTs(now)
  const modeList = selectDueTodos(store.state.todos, dueMode.value, now)
  const set = new Set()
  for (const t of modeList) {
    if (tagFilter.value && !(t.tagIds || []).includes(tagFilter.value)) continue
    if (statusFilter.value === 'open' && t.completed) continue
    if (statusFilter.value === 'done' && !t.completed) continue
    set.add(t.id)
  }
  return set
})

const visible = computed(() => visibleTreeSet(store.state.todos, hits.value))

const roots = computed(() => todoRoots(store.state.todos).filter((r) => visible.value.has(r.id)))

const visibleCount = computed(() => roots.value.length)

const form = ref({ open: false, todo: null, parentId: null, preset: null })

function openNew() {
  form.value = { open: true, todo: null, parentId: null, preset: null }
}

function openAddSub(parent) {
  form.value = { open: true, todo: null, parentId: parent.id, preset: null }
}

function openEdit(todo) {
  drawerId.value = null
  form.value = { open: true, todo, parentId: null, preset: null }
}

function onSaved() {
  drawerId.value = null
}

function openDrawer(todo) {
  drawerId.value = todo.id
}

function startFocus(todo) {
  store.openFocus({ mode: 'pomodoro', targetType: 'todo', targetId: todo.id })
}
</script>

<style scoped>
.todos-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wrap {
  flex-wrap: wrap;
}

.filters {
  flex-wrap: wrap;
}

.select-sm {
  width: auto;
  min-width: 110px;
  padding: 5px 10px;
  font-size: 13px;
}

.count-text {
  margin-left: auto;
}

.list-wrap {
  overflow: hidden;
}
</style>
