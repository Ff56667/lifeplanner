<template>
  <div class="review-card card">
    <div class="row-between head">
      <div class="row gap10 head-left">
        <span class="mark-icon" :style="{ background: theme.bg, color: theme.fg }">
          <Icon :name="theme.icon" :size="17" />
        </span>
        <div>
          <div class="row gap6">
            <h3 class="r-title">{{ periodLabelText }}</h3>
            <span class="type-chip" :style="{ background: theme.bg, color: theme.fg }">{{ typeLabel }}</span>
          </div>
          <span class="muted small">{{ updatedText || '本地记录' }}</span>
        </div>
      </div>
      <div class="row gap4">
        <button type="button" class="mini-btn" title="编辑" @click="$emit('edit', review)">
          <Icon name="edit" :size="14" />
        </button>
        <button type="button" class="mini-btn danger" title="删除" @click="$emit('remove', review)">
          <Icon name="trash" :size="14" />
        </button>
        <button type="button" class="mini-btn" :title="open ? '收起' : '展开'" @click="open = !open">
          <Icon :name="open ? 'chevronDown' : 'chevronRight'" :size="15" />
        </button>
      </div>
    </div>

    <div v-if="open" class="fields">
      <div v-for="f in FIELDS" :key="f.key" class="field-block">
        <h4 class="f-name"><i class="f-dot" :style="{ background: theme.fg }" />{{ f.label }}</h4>
        <p v-if="review.fields[f.key]" class="f-body">{{ review.fields[f.key] }}</p>
        <p v-else class="muted f-empty">（未填写）</p>
      </div>
    </div>
    <p v-else class="muted summary-line">{{ summaryPreview }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { periodLabel, PERIOD_TYPE_LABEL, fmtDateTime } from '../../utils/date.js'
import Icon from '../ui/Icon.vue'

const props = defineProps({
  review: { type: Object, required: true },
})

defineEmits(['edit', 'remove'])

const open = ref(true)

const FIELDS = [
  { key: 'plan', label: '计划内容' },
  { key: 'events', label: '当日 / 周期事件' },
  { key: 'problems', label: '新旧问题反思' },
  { key: 'improvement', label: '优化改善方案' },
  { key: 'summary', label: '整体总结' },
]

const TYPE_THEME = {
  day: { bg: '#E3F5EE', fg: '#0F766E', icon: 'checkCircle' },
  week: { bg: '#F1E8FD', fg: '#7C3AED', icon: 'layers' },
  month: { bg: '#E0F1FE', fg: '#0369A1', icon: 'calendar' },
  year: { bg: '#FFF0E0', fg: '#C2410C', icon: 'refresh' },
  five: { bg: '#FCE7F2', fg: '#BE185D', icon: 'flag' },
}

const theme = computed(() => TYPE_THEME[props.review.type] || TYPE_THEME.day)
const periodLabelText = computed(() => periodLabel(props.review.type, props.review.periodDate))
const typeLabel = computed(() => PERIOD_TYPE_LABEL[props.review.type] || '')
const updatedText = computed(() => (props.review.updatedAt ? `更新于 ${fmtDateTime(props.review.updatedAt)}` : ''))

const summaryPreview = computed(() => {
  const s = props.review.fields && props.review.fields.summary
  return s ? `总结：${s}` : '点击展开查看完整内容'
})
</script>

<style scoped>
.review-card {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head {
  gap: 8px;
}

.head-left {
  min-width: 0;
}

.mark-icon {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.r-title {
  margin: 0;
  font-size: 15.5px;
  white-space: nowrap;
}

.type-chip {
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  flex: none;
  letter-spacing: 0.3px;
}

.small {
  font-size: 11.5px;
}

.mini-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
}

.mini-btn:hover {
  background: rgba(0, 0, 0, 0.05);
}

.mini-btn.danger {
  color: var(--danger);
}

.fields {
  display: flex;
  flex-direction: column;
  gap: 11px;
  border-top: 1px dashed var(--line);
  padding-top: 11px;
}

.f-name {
  margin: 0 0 3px;
  font-size: 12.5px;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}

.f-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  opacity: 0.8;
}

.f-body {
  margin: 0;
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
  padding-left: 13px;
}

.f-empty {
  margin: 0;
  font-size: 13px;
  padding-left: 13px;
}

.summary-line {
  margin: 0;
  font-size: 13.5px;
  padding-left: 0;
}
</style>
