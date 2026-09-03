<template>
  <div class="checkin-form">
    <div class="field">
      <span class="field-label">打卡名称 *</span>
      <input v-model="form.name" class="input" placeholder="如：喝水 / 阅读 / 背单词" />
    </div>

    <div class="two-col">
      <div class="field">
        <span class="field-label">统计单位</span>
        <input v-model="form.unit" class="input" placeholder="杯 / 页 / 次 / 分钟" />
      </div>
      <div class="field">
        <span class="field-label">每日目标次数</span>
        <input v-model.number="form.dailyTargetCount" type="number" min="1" class="input" />
      </div>
    </div>

    <div class="row-between dur-row">
      <span class="field-label" style="margin: 0">每次固定时长（分钟）</span>
      <Switch :model-value="durationMode" @update:model-value="durationMode = $event" />
    </div>
    <input
      v-if="durationMode"
      v-model.number="form.fixedDurationMin"
      type="number"
      min="1"
      class="input"
      placeholder="如阅读每次 30 分钟"
    />

    <div class="two-col">
      <div class="field">
        <span class="field-label">开始日期（可空）</span>
        <input type="date" class="input" :value="dateStr(form.startDate)" @change="form.startDate = $event.target.value ? parseDateStr($event.target.value) : null" />
      </div>
      <div class="field">
        <span class="field-label">结束日期（空 = 永久）</span>
        <input type="date" class="input" :value="dateStr(form.endDate)" @change="form.endDate = $event.target.value ? parseDateStr($event.target.value) : null" />
      </div>
    </div>

    <div v-if="err" class="err-text">{{ err }}</div>

    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="$emit('close')">取消</button>
      <button type="button" class="btn btn-primary" @click="save">保存</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { store } from '../../store.js'
import { fmtDate, parseDateStr } from '../../utils/date.js'
import { showToast } from '../../ui.js'
import Switch from '../ui/Switch.vue'

const props = defineProps({
  checkin: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const editing = !!props.checkin

const form = ref({
  name: props.checkin ? props.checkin.name : '',
  unit: props.checkin ? props.checkin.unit : '次',
  dailyTargetCount: props.checkin ? props.checkin.dailyTargetCount : 1,
  fixedDurationMin: props.checkin ? props.checkin.fixedDurationMin : null,
  startDate: props.checkin ? props.checkin.startDate : null,
  endDate: props.checkin ? props.checkin.endDate : null,
})

const durationMode = ref(form.value.fixedDurationMin != null)
const err = ref('')

function dateStr(ts) {
  return ts == null ? '' : fmtDate(ts)
}

function save() {
  const name = form.value.name.trim()
  if (!name) {
    err.value = '请填写打卡名称'
    return
  }
  const target = Number(form.value.dailyTargetCount)
  if (!target || target < 1) {
    err.value = '每日目标次数至少为 1'
    return
  }
  const payload = {
    name,
    unit: form.value.unit.trim() || '次',
    dailyTargetCount: target,
    fixedDurationMin: durationMode.value ? Math.max(1, Number(form.value.fixedDurationMin) || 1) : null,
    startDate: form.value.startDate,
    endDate: form.value.endDate,
  }
  if (editing) {
    store.updateCheckin(props.checkin.id, payload)
    showToast('已保存')
  } else {
    store.addCheckin(payload)
    showToast('打卡项目已创建')
  }
  emit('saved')
  emit('close')
}
</script>

<style scoped>
.checkin-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.dur-row {
  padding: 2px 0;
}

.err-text {
  color: var(--danger);
  font-size: 13px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
