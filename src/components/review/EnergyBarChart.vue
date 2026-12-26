<template>
  <div class="ebc">
    <div class="row-between ebc-head">
      <span class="ebc-title">每日得分</span>
      <SegControl v-model="range" :options="rangeOptions" />
    </div>

    <div class="ebc-chart" :class="{ dense: range === 30 }">
      <div
        v-for="(d, i) in series"
        :key="d.day"
        class="ebc-col"
        :class="{ empty: d.total == null, hl: isToday(d) }"
        :title="d.total == null ? `${d.dateStr} 未记录` : `${d.dateStr}：${d.total} 分`"
      >
        <span class="ebc-val">{{ d.total == null ? '' : Math.round(d.total) }}</span>
        <span class="ebc-track">
          <span
            v-if="d.total != null"
            class="ebc-bar"
            :style="{ height: Math.max(3, d.total) + '%', background: barColor(d.total) }"
          />
        </span>
        <span v-if="showLabel(i)" class="ebc-label">{{ d.label }}</span>
      </div>
    </div>

    <div class="ebc-legend">
      <span class="lg"><i style="background: #22c55e" />≥ 60</span>
      <span class="lg"><i style="background: #eab308" />50–59</span>
      <span class="lg"><i style="background: #f97316" />41–49</span>
      <span class="lg"><i style="background: #ef4444" />≤ 40</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { store } from '../../store.js'
import { energyScoreSeries } from '../../selectors.js'
import { tierOf } from '../../energyMeta.js'
import { startOfDayTs } from '../../utils/date.js'
import SegControl from '../ui/SegControl.vue'

const range = ref(7)
const rangeOptions = [
  { label: '7 天', value: 7 },
  { label: '一个月', value: 30 },
]

const series = computed(() => energyScoreSeries(store.state, range.value, Date.now()))
const todayTs = computed(() => startOfDayTs(Date.now()))

function isToday(d) {
  return d.day === todayTs.value
}

function showLabel(i) {
  if (range.value === 7) return true
  // 30 天：只显示 1/5/10/15/20/25/30 日，避免拥挤
  const day = Number(series.value[i].dateStr.slice(-2))
  return i === series.value.length - 1 || day % 5 === 0
}

function barColor(total) {
  const k = tierOf(total).key
  if (k === 'gte60') return '#22c55e'
  if (k === '50to59') return '#eab308'
  if (k === 'lt50') return '#f97316'
  return '#ef4444'
}
</script>

<style scoped>
.ebc {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ebc-head {
  align-items: center;
  gap: 8px;
}

.ebc-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--text);
}

.ebc-chart {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 132px;
  padding-top: 2px;
}

.ebc-col {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.ebc-val {
  font-size: 9.5px;
  font-weight: 800;
  color: var(--text-dim);
  line-height: 1;
  height: 10px;
}

.ebc-track {
  flex: 1;
  width: 100%;
  max-width: 22px;
  display: flex;
  align-items: flex-end;
  border-radius: 6px;
  background: color-mix(in srgb, var(--line) 35%, transparent);
  overflow: hidden;
}

.ebc-bar {
  width: 100%;
  border-radius: 6px 6px 0 0;
  transition: height 0.25s ease;
}

.ebc-col.empty .ebc-track {
  background: color-mix(in srgb, var(--line) 20%, transparent);
}

.ebc-col.hl .ebc-track {
  box-shadow: 0 0 0 1px var(--primary-deep) inset;
}

.ebc-label {
  font-size: 9px;
  color: var(--text-dim);
  white-space: nowrap;
  line-height: 1;
  height: 10px;
}

.ebc-chart.dense {
  gap: 2px;
}

.ebc-chart.dense .ebc-track {
  max-width: 8px;
}

.ebc-chart.dense .ebc-label,
.ebc-chart.dense .ebc-val {
  font-size: 8px;
}

.ebc-legend {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 10.5px;
  color: var(--text-dim);
}

.lg {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.lg i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  display: inline-block;
}
</style>
