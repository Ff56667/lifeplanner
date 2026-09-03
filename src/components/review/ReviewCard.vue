<template>
  <div class="review-card card">
    <div class="row-between head">
      <div>
        <h3 class="r-title">{{ periodLabelText }}</h3>
        <span class="muted">{{ typeLabel }} · {{ updatedText }}</span>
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
        <h4 class="f-name">{{ f.label }}</h4>
        <p v-if="review.fields[f.key]" class="f-body">{{ review.fields[f.key] }}</p>
        <p v-else class="muted f-empty">（未填写）</p>
      </div>
    </div>
    <p v-else class="muted summary-line">{{ summaryPreview }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { store } from '../../store.js'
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
  gap: 8px;
}

.head {
  gap: 8px;
}

.r-title {
  margin: 0;
  font-size: 15.5px;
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
  gap: 10px;
  border-top: 1px dashed var(--line);
  padding-top: 10px;
}

.f-name {
  margin: 0 0 3px;
  font-size: 12.5px;
  color: var(--primary-deep);
}

.f-body {
  margin: 0;
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.f-empty {
  margin: 0;
  font-size: 13px;
}

.summary-line {
  margin: 0;
  font-size: 13.5px;
}
</style>
