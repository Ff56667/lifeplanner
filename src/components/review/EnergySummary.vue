<template>
  <div class="es">
    <template v-if="review && review.energy">
      <div class="es-head row-between wrap gap8">
        <div class="row gap8">
          <span class="es-title">{{ titleText }}</span>
          <span class="muted mini">{{ fmtDateTime(review.updatedAt) }}</span>
        </div>
      </div>

      <!-- 总分卡 -->
      <div class="sum-hero">
        <div class="sum-hero-main">
          <span class="sum-hero-label">最终得分</span>
          <div class="sum-total-line">
            <strong class="er-total sum-total">{{ calc.total }}</strong>
            <span class="sum-of">/ {{ calc.initial }}</span>
          </div>
        </div>
        <div class="sum-flow">
          <span class="sum-flow-item">
            <i>初始</i>
            <b class="er-initial">{{ calc.initial }}</b>
          </span>
          <span class="sum-flow-op">−</span>
          <span class="sum-flow-item is-minus">
            <i>扣分</i>
            <b class="er-deduct">{{ calc.totalDeduct }}</b>
          </span>
          <span class="sum-flow-op">＋</span>
          <span class="sum-flow-item is-plus">
            <i>加分</i>
            <b class="er-plus">{{ calc.positiveAdd }}</b>
          </span>
        </div>
        <span class="sum-tier-badge">{{ calc.tier.label }}</span>
      </div>

      <!-- 扣分明细卡 -->
      <div class="sum-group">
        <h4 class="sum-group-title">扣分明细</h4>

        <div class="sum-sec">
          <div class="sum-sec-head">
            <span>疲惫／不舒服事件</span>
            <span class="sum-num is-minus">−{{ calc.tiredDeduct }}</span>
          </div>
          <ul v-if="calc.tiredRows.length" class="sum-list">
            <li v-for="r in calc.tiredRows" :key="r.id">
              <span v-if="ENERGY_PERIOD_LABEL[r.period]" class="sum-li-period">{{ ENERGY_PERIOD_LABEL[r.period] }}</span>
              <span class="sum-li-tag">{{ r.tag || '未分类' }}</span>
              <span class="sum-li-text">{{ r.text }}</span>
              <span class="sum-li-meta">{{ r.count || 1 }} 次 · {{ ENERGY_LEVEL_LABEL[r.level] }}</span>
              <span class="sum-li-num">−{{ r.deduct }}</span>
            </li>
          </ul>
          <p v-else class="sum-empty">{{ skipped.tired ? '已跳过' : '无' }}</p>
        </div>

        <div class="sum-sec">
          <div class="sum-sec-head">
            <span>身体不适</span>
            <span class="sum-num is-minus">−{{ calc.bodyDeduct }}</span>
          </div>
          <ul v-if="calc.bodyRows.length" class="sum-list">
            <li v-for="r in calc.bodyRows" :key="r.id">
              <span v-if="ENERGY_PERIOD_LABEL[r.period]" class="sum-li-period">{{ ENERGY_PERIOD_LABEL[r.period] }}</span>
              <span class="sum-li-tag">{{ r.part }}</span>
              <span class="sum-li-text">{{ r.symptom }}</span>
              <span class="sum-li-meta">{{ r.count || 1 }} 次 · {{ ENERGY_LEVEL_LABEL[r.level] }}</span>
              <span class="sum-li-num">−{{ r.deduct }}</span>
            </li>
          </ul>
          <p v-else class="sum-empty">{{ skipped.body ? '已跳过' : '无' }}</p>
        </div>

        <div class="sum-sec">
          <div class="sum-sec-head">
            <span>学习与其他消耗</span>
            <span class="sum-num is-minus">−{{ calc.consumeDeduct }}</span>
          </div>
          <ul v-if="calc.consumeRows.length" class="sum-list">
            <li v-for="r in calc.consumeRows" :key="r.id">
              <span v-if="ENERGY_PERIOD_LABEL[r.period]" class="sum-li-period">{{ ENERGY_PERIOD_LABEL[r.period] }}</span>
              <span class="sum-li-tag">{{ r.kind === 'other' ? '其他' : '学习' }}</span>
              <span class="sum-li-text">{{ r.text }}</span>
              <span class="sum-li-meta">{{ r.minutes }} 分钟</span>
              <span class="sum-li-num">−{{ r.deduct }}</span>
            </li>
          </ul>
          <p v-else class="sum-empty">{{ skipped.consume ? '已跳过' : '无' }}</p>
        </div>

        <div class="sum-sec">
          <div class="sum-sec-head">
            <span>无效放松</span>
            <span class="sum-num is-minus">−{{ calc.restIneffectiveDeduct }}</span>
          </div>
          <ul v-if="ineffectiveRestRows.length" class="sum-list">
            <li v-for="r in ineffectiveRestRows" :key="r.id">
              <span v-if="ENERGY_PERIOD_LABEL[r.period]" class="sum-li-period">{{ ENERGY_PERIOD_LABEL[r.period] }}</span>
              <span class="sum-li-text">{{ r.text }}</span>
              <span class="sum-li-meta">{{ r.minutes }} 分钟</span>
              <span class="sum-li-num">−{{ r.points }}</span>
            </li>
          </ul>
          <p v-else class="sum-empty">{{ skipped.rest ? '已跳过' : '无' }}</p>
        </div>
      </div>

      <!-- 加分明细卡 -->
      <div class="sum-group">
        <h4 class="sum-group-title">加分明细</h4>
        <div class="sum-sec">
          <div class="sum-sec-head">
            <span>有效放松</span>
            <span class="sum-num is-plus">+{{ calc.restEffectiveAdd }}</span>
          </div>
          <ul v-if="effectiveRestRows.length" class="sum-list">
            <li v-for="r in effectiveRestRows" :key="r.id">
              <span v-if="ENERGY_PERIOD_LABEL[r.period]" class="sum-li-period">{{ ENERGY_PERIOD_LABEL[r.period] }}</span>
              <span class="sum-li-text">{{ r.text }}</span>
              <span class="sum-li-meta">{{ r.minutes }} 分钟</span>
              <span class="sum-li-num is-plus">+{{ r.points }}</span>
            </li>
          </ul>
          <p v-else class="sum-empty">{{ skipped.rest ? '已跳过' : '无' }}</p>
        </div>
        <div v-if="calc.positiveRows.length" class="sum-sec">
          <div class="sum-sec-head">
            <span>下午积极事件（旧记录）</span>
            <span class="sum-num is-plus">+{{ legacyPositiveAdd }}</span>
          </div>
          <ul class="sum-list">
            <li v-for="r in calc.positiveRows" :key="r.id">
              <span class="sum-li-text">{{ r.text }}</span>
              <span class="sum-li-num is-plus">+{{ r.points }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- 近期得分条状图 -->
      <div class="sum-group">
        <EnergyBarChart />
      </div>

      <!-- 档位与今晚安排 -->
      <div class="sum-group sum-advice">
        <h4 class="sum-group-title">当前档位与今晚安排</h4>
        <p class="sum-tier-name">{{ calc.tier.label }}</p>
        <p class="sum-advice-text">{{ calc.tier.advice }}</p>
      </div>

      <p class="sum-rules-note">本次使用{{ review.energy.rules === 'custom' ? '自定义' : '默认' }}规则。</p>
    </template>

    <div v-else class="card es-empty">
      <p class="es-empty-title">这一天还没有每日精力复盘</p>
      <p class="muted mini">去「每日精力复盘」写一篇，这里会自动汇总得分、扣分/加分明细与今晚安排。</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { fmtDate, fmtDateTime } from '../../utils/date.js'
import { energyRules, computeEnergy, ENERGY_LEVEL_LABEL, ENERGY_PERIOD_LABEL } from '../../energyMeta.js'
import { store } from '../../store.js'
import EnergyBarChart from './EnergyBarChart.vue'

const props = defineProps({
  review: { type: Object, default: null },
})

const rules = computed(() => energyRules(store.state.settings))
const calc = computed(() => computeEnergy(rules.value, props.review && props.review.energy ? props.review.energy : {}))
const skipped = computed(() => (props.review && props.review.energy && props.review.energy.skipped) || {})
const effectiveRestRows = computed(() => calc.value.restRows.filter((r) => r.kind === 'effective'))
const ineffectiveRestRows = computed(() => calc.value.restRows.filter((r) => r.kind === 'ineffective'))
const legacyPositiveAdd = computed(() => Math.round(calc.value.positiveRows.reduce((a, r) => a + r.points, 0) * 10) / 10)
const titleText = computed(() => (props.review ? `${fmtDate(props.review.periodDate)} 每日精力复盘` : ''))
</script>

<style scoped>
.es {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.es-head {
  align-items: baseline;
}

.es-title {
  font-size: 15px;
  font-weight: 800;
}

.es-empty {
  padding: 26px 16px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.es-empty-title {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
}

.sum-hero {
  padding: 14px;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: linear-gradient(150deg, color-mix(in srgb, var(--primary) 34%, var(--card)), var(--card) 78%);
  border: 1px solid color-mix(in srgb, var(--primary-deep) 28%, var(--line));
}

.sum-hero-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sum-hero-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-dim);
}

.sum-total-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.sum-total {
  font-size: 46px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -1px;
  color: var(--primary-deep);
}

.sum-of {
  font-size: 14px;
  font-weight: 800;
  color: var(--text-dim);
}

.sum-flow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
}

.sum-flow-item {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--card) 65%, transparent);
}

.sum-flow-item i {
  font-style: normal;
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 700;
}

.sum-flow-item b {
  font-size: 15px;
  font-weight: 900;
}

.sum-flow-item.is-minus b {
  color: var(--danger);
}

.sum-flow-item.is-plus b {
  color: var(--success);
}

.sum-flow-op {
  font-size: 13px;
  font-weight: 800;
  color: var(--text-dim);
}

.sum-tier-badge {
  align-self: flex-start;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 26%, var(--card));
  border: 1px solid color-mix(in srgb, var(--primary-deep) 30%, transparent);
}

.sum-group {
  padding: 12px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: color-mix(in srgb, var(--card) 82%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
}

.sum-group-title {
  margin: 0;
  font-size: 13px;
  font-weight: 800;
  color: var(--text);
}

.sum-sec {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
}

.sum-group-title + .sum-sec {
  border-top: none;
  padding-top: 0;
}

.sum-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-dim);
}

.sum-num {
  font-size: 14px;
  font-weight: 900;
}

.sum-num.is-minus {
  color: var(--danger);
}

.sum-num.is-plus {
  color: var(--success);
}

.sum-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sum-list li {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
  line-height: 1.5;
  padding: 5px 8px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--line) 22%, transparent);
}

.sum-li-period {
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

.sum-li-tag {
  padding: 0 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 22%, var(--card));
}

.sum-li-text {
  flex: 1 1 100px;
  min-width: 0;
  font-weight: 700;
  color: var(--text);
  word-break: break-word;
}

.sum-li-meta {
  font-size: 11px;
  color: var(--text-dim);
}

.sum-li-num {
  font-size: 12.5px;
  font-weight: 900;
  color: var(--danger);
}

.sum-li-num.is-plus {
  color: var(--success);
}

.sum-empty {
  margin: 0;
  font-size: 11.5px;
  color: var(--text-dim);
}

.sum-advice {
  background: linear-gradient(150deg, color-mix(in srgb, var(--accent) 22%, var(--card)), var(--card) 80%);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--line));
}

.sum-tier-name {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: var(--primary-deep);
}

.sum-advice-text {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  line-height: 1.6;
}

.sum-rules-note {
  margin: 0;
  font-size: 11px;
  color: var(--text-dim);
  text-align: center;
}
</style>
