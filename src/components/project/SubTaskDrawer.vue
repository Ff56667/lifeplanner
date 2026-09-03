<template>
  <Drawer :open="open" title="子任务" @close="$emit('close')">
    <template v-if="sub">
      <div class="sub-form">
        <div class="field">
          <span class="field-label">名称 *</span>
          <input v-model="form.name" class="input" />
        </div>

        <div class="field">
          <span class="field-label">状态</span>
          <SegControl
            :model-value="sub.status"
            :options="statusOptions"
            @update:model-value="store.updateSubTask(sub.id, { status: $event })"
          />
        </div>

        <div class="field">
          <span class="field-label">预计时长（小时，用于累计时长统计）</span>
          <input v-model.number="form.estimatedHours" type="number" min="0" step="0.5" class="input" @change="pushEst" />
        </div>

        <div class="field">
          <span class="field-label">时限（可选，到秒）</span>
          <div class="row gap8">
            <input type="date" class="input" :value="dateStr(form.dueAt)" @change="onDateChange($event.target.value)" />
            <input type="time" step="1" class="input" :value="timeStr(form.dueAt)" @change="onTimeChange($event.target.value)" />
            <button v-if="form.dueAt" type="button" class="btn btn-sm btn-ghost" @click="clearDue">清除</button>
          </div>
        </div>

        <div class="row-between" style="padding: 2px 0">
          <span class="switch-label">展示在首页 Todo</span>
          <Switch :model-value="!!sub.onHome" @update:model-value="store.setSubTaskOnHome(sub.id, $event)" />
        </div>

        <div class="field">
          <span class="field-label">标签</span>
          <TagPicker :model-value="sub.tagIds || []" @update:model-value="store.updateSubTask(sub.id, { tagIds: $event })" />
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-primary" @click="save">保存修改</button>
        </div>
      </div>

      <section class="block">
        <h4 class="block-title">专注记录（{{ sessions.length }}）</h4>
        <div v-if="sessions.length" class="session-list">
          <div v-for="s in sessions" :key="s.id" class="session-row">
            <span class="mode-tag">{{ s.mode === 'pomodoro' ? '番茄' : '自由' }}</span>
            <span>{{ fmtDateTime(s.startAt) }}</span>
            <span class="muted">{{ fmtDurationMin(s.durationMin) }}</span>
          </div>
        </div>
        <p v-else class="muted">暂无专注记录。</p>
      </section>

      <div class="danger-zone">
        <button type="button" class="btn btn-danger btn-sm" @click="removeSub">
          <Icon name="trash" :size="14" /> 删除子任务
        </button>
      </div>
    </template>
  </Drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { store } from '../../store.js'
import { sessionsOfTarget } from '../../selectors.js'
import { fmtDate, fmtTime, fmtDateTime, fmtDurationMin, parseDateStr, parseDateTimeStr } from '../../utils/date.js'
import { askConfirm, showToast } from '../../ui.js'
import Drawer from '../ui/Drawer.vue'
import Icon from '../ui/Icon.vue'
import SegControl from '../ui/SegControl.vue'
import Switch from '../ui/Switch.vue'
import TagPicker from '../form/TagPicker.vue'

const props = defineProps({
  subId: { type: String, default: null },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const sub = computed(() => store.state.projectSubTasks.find((s) => s.id === props.subId) || null)

const statusOptions = [
  { label: '未开始', value: 'todo' },
  { label: '进行中', value: 'doing' },
  { label: '已完成', value: 'done' },
]

const form = ref({ name: '', dueAt: null })

// 每次打开同步表单
watch(
  () => props.open,
  (o) => {
    if (o && sub.value) {
      form.value = { name: sub.value.name, dueAt: sub.value.dueAt, estimatedHours: sub.value.estimatedHours ?? 0 }
    }
  }
)

const sessions = computed(() => (sub.value ? sessionsOfTarget(store.state.sessions, 'projectSub', sub.value.id) : []))

function dateStr(ts) {
  return ts == null ? '' : fmtDate(ts)
}

function timeStr(ts) {
  return ts == null ? '' : fmtTime(ts, true)
}

function onDateChange(d) {
  if (!d) return
  const cur = form.value.dueAt
  const base = parseDateStr(d)
  form.value.dueAt = cur ? base + (cur - parseDateStr(fmtDate(cur))) : base + 9 * 3600000
  pushDue()
}

function onTimeChange(t) {
  if (!t || !form.value.dueAt) return
  const d = fmtDate(form.value.dueAt)
  form.value.dueAt = parseDateTimeStr(`${d} ${t}`)
  pushDue()
}

function clearDue() {
  form.value.dueAt = null
  pushDue()
}

function pushDue() {
  if (sub.value) store.updateSubTask(sub.value.id, { dueAt: form.value.dueAt })
}

function pushEst() {
  if (sub.value) store.updateSubTask(sub.value.id, { estimatedHours: Math.max(0, Number(form.value.estimatedHours) || 0) })
}

function save() {
  const name = form.value.name.trim()
  if (!name) return
  store.updateSubTask(sub.value.id, { name, estimatedHours: Math.max(0, Number(form.value.estimatedHours) || 0) })
  showToast('已保存')
  emit('close')
}

async function removeSub() {
  const ok = await askConfirm({ title: '删除子任务', message: `确定删除「${sub.value.name}」吗？`, danger: true, okText: '删除' })
  if (!ok) return
  store.deleteSubTask(sub.value.id)
  showToast('已删除')
  emit('close')
}
</script>

<style scoped>
.sub-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.row {
  flex-wrap: wrap;
}

.row .input {
  flex: 1;
  min-width: 130px;
}

.switch-label {
  font-size: 14px;
  font-weight: 600;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
}

.block {
  margin-top: 20px;
}

.block-title {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--text-dim);
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.session-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 4px 0;
}

.mode-tag {
  font-size: 11px;
  font-weight: 700;
  padding: 1px 8px;
  border-radius: 999px;
  color: var(--accent-deep);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  flex: none;
}

.danger-zone {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
</style>
