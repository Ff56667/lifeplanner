<template>
  <div class="er-wizard">
    <!-- 顶部：日期 + 进度 -->
    <div class="er-top">
      <label class="er-date">
        <span class="field-label">日期</span>
        <input type="date" class="input er-date-input" :value="data.dateStr" @change="onDate($event.target.value)" />
      </label>
      <span class="er-steps-dots">
        <i v-for="(c, i) in ENERGY_CARDS" :key="c.key" class="er-dot" :class="{ on: i === step, done: i < step, skip: skipped[c.key] }">{{ i + 1 }}</i>
      </span>
    </div>

    <div class="er-card card">
      <div class="er-card-head">
        <span class="er-card-no">卡片 {{ step + 1 }} / {{ ENERGY_CARDS.length }}</span>
        <h3 class="er-card-title">{{ card.title }}</h3>
        <p class="muted mini">{{ card.hint }}</p>
      </div>

      <!-- 卡片 1：疲惫／不舒服事件 -->
      <div v-if="card.key === 'tired'" class="er-body">
        <datalist id="er-tag-list">
          <option v-for="t in rules.tiredTags" :key="t" :value="t" />
        </datalist>
        <div v-for="(r, i) in data.tired" :key="r.id" class="er-row">
          <div class="row gap6 wrap">
            <input v-model="r.tag" class="input er-mini" list="er-tag-list" placeholder="标签（如 情绪/家庭/人际）" />
            <input v-model="r.text" class="input er-grow" placeholder="事件内容" />
            <input v-model.number="r.count" type="number" min="1" class="input er-num" aria-label="次数" />
            <span class="muted mini">次</span>
            <button type="button" class="icon-btn" title="删除这条" @click="removeRow('tired', i)">
              <Icon name="trash" :size="14" />
            </button>
          </div>
          <div class="row gap6 er-row-bottom">
            <button
              v-for="lv in ENERGY_LEVELS"
              :key="lv.key"
              type="button"
              class="er-lv"
              :class="{ on: r.level === lv.key }"
              :style="lvStyle(lv, r.level === lv.key)"
              @click="r.level = lv.key"
            >
              {{ lv.label }} · 扣 {{ levelDeduct(rules, 'tired', lv.key) }}
            </button>
            <span class="er-row-deduct">本条扣 {{ rowDeduct('tired', r) }} 分</span>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" @click="addRow('tired')">
          <Icon name="plus" :size="13" /> 添加一条记录
        </button>
      </div>

      <!-- 卡片 2：身体不适 -->
      <div v-else-if="card.key === 'body'" class="er-body">
        <div v-for="(r, i) in data.body" :key="r.id" class="er-row">
          <div class="row gap6 wrap">
            <input v-model="r.part" class="input er-mini" placeholder="具体部位" />
            <input v-model="r.symptom" class="input er-grow" placeholder="症状" />
            <input v-model.number="r.count" type="number" min="1" class="input er-num" aria-label="次数" />
            <span class="muted mini">次</span>
            <button type="button" class="icon-btn" title="删除这条" @click="removeRow('body', i)">
              <Icon name="trash" :size="14" />
            </button>
          </div>
          <div class="row gap6 er-row-bottom">
            <button
              v-for="lv in ENERGY_LEVELS"
              :key="lv.key"
              type="button"
              class="er-lv"
              :class="{ on: r.level === lv.key }"
              :style="lvStyle(lv, r.level === lv.key)"
              @click="r.level = lv.key"
            >
              {{ lv.label }} · 扣 {{ levelDeduct(rules, 'body', lv.key) }}
            </button>
            <span class="er-row-deduct">本条扣 {{ rowDeduct('body', r) }} 分</span>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" @click="addRow('body')">
          <Icon name="plus" :size="13" /> 添加一条记录
        </button>
      </div>

      <!-- 卡片 3：学习与其他消耗 -->
      <div v-else-if="card.key === 'consume'" class="er-body">
        <div v-for="(r, i) in data.consume" :key="r.id" class="er-row">
          <div class="row gap6 wrap">
            <select v-model="r.kind" class="select er-kind" aria-label="类型">
              <option v-for="k in CONSUME_KINDS" :key="k.key" :value="k.key">{{ k.label }}</option>
            </select>
            <input v-model="r.text" class="input er-grow" placeholder="具体内容" />
            <input v-model.number="r.minutes" type="number" min="0" step="5" class="input er-num" aria-label="累计分钟" />
            <span class="muted mini">分钟</span>
            <button type="button" class="icon-btn" title="删除这条" @click="removeRow('consume', i)">
              <Icon name="trash" :size="14" />
            </button>
          </div>
          <div class="row gap6 er-row-bottom wrap">
            <button v-for="m in [30, 60, 90]" :key="m" type="button" class="er-lv" :class="{ on: Number(r.minutes) === m }" @click="r.minutes = m">
              {{ m }} 分钟
            </button>
            <span class="er-row-deduct">本条扣 {{ rowDeduct('consume', r) }} 分</span>
          </div>
        </div>
        <p class="muted mini er-rule-tip">
          默认：学习每 30 分钟扣 {{ rules.consume.studyPer30 }} 分，其他费精力的事情每 30 分钟扣 {{ rules.consume.otherPer30 }} 分，不足 30 分钟按比例算。
        </p>
        <button type="button" class="btn btn-outline btn-sm" @click="addRow('consume')">
          <Icon name="plus" :size="13" /> 添加一条记录
        </button>
      </div>

      <!-- 卡片 4：下午积极事件 -->
      <div v-else-if="card.key === 'positive'" class="er-body">
        <p class="muted mini er-rule-tip">只记录今天下午发生的积极事件；晚上发生的事情不加分。</p>
        <div v-for="(r, i) in data.positive" :key="r.id" class="er-row">
          <div class="row gap6 wrap">
            <input v-model="r.text" class="input er-grow" placeholder="下午发生的积极事件" />
            <input v-model.number="r.points" type="number" min="0" step="1" class="input er-num" aria-label="加分" />
            <span class="muted mini">分</span>
            <button type="button" class="icon-btn" title="删除这条" @click="removeRow('positive', i)">
              <Icon name="trash" :size="14" />
            </button>
          </div>
          <div class="row gap6 er-row-bottom wrap">
            <button
              v-for="q in rules.positiveQuick"
              :key="'q' + q"
              type="button"
              class="er-lv"
              :class="{ on: Number(r.points) === q }"
              @click="r.points = q"
            >
              +{{ q }}
            </button>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" @click="addRow('positive')">
          <Icon name="plus" :size="13" /> 添加一条记录
        </button>
      </div>

      <!-- 卡片 5：结果汇总 -->
      <div v-else class="er-body er-summary">
        <div class="er-score-row">
          <div class="er-score-box">
            <span class="muted mini">初始分</span>
            <strong class="er-initial">{{ calc.initial }}</strong>
          </div>
          <span class="er-op">−</span>
          <div class="er-score-box">
            <span class="muted mini">扣分合计</span>
            <strong class="er-deduct">{{ calc.totalDeduct }}</strong>
          </div>
          <span class="er-op">＋</span>
          <div class="er-score-box">
            <span class="muted mini">下午加分</span>
            <strong class="er-plus">{{ calc.positiveAdd }}</strong>
          </div>
          <span class="er-op">＝</span>
          <div class="er-score-box er-final">
            <span class="muted mini">最终得分</span>
            <strong class="er-total">{{ calc.total }}</strong>
          </div>
        </div>

        <div class="er-detail">
          <div class="er-detail-row">
            <span class="er-detail-name">一、疲惫／不舒服事件</span>
            <span class="er-detail-deduct">{{ calc.tiredDeduct }} 分</span>
          </div>
          <p v-if="calc.tiredRows.length" class="er-detail-items">
            <span v-for="r in calc.tiredRows" :key="r.id" class="er-item">
              {{ r.tag || '未分类' }}｜{{ r.text }}｜{{ r.count || 1 }} 次｜{{ ENERGY_LEVEL_LABEL[r.level] }}｜扣 {{ r.deduct }}
            </span>
          </p>
          <p v-else class="muted mini er-none">{{ skipped.tired ? '已跳过' : '无' }}</p>

          <div class="er-detail-row">
            <span class="er-detail-name">二、身体不适</span>
            <span class="er-detail-deduct">{{ calc.bodyDeduct }} 分</span>
          </div>
          <p v-if="calc.bodyRows.length" class="er-detail-items">
            <span v-for="r in calc.bodyRows" :key="r.id" class="er-item">
              {{ r.part }}｜{{ r.symptom }}｜{{ r.count || 1 }} 次｜{{ ENERGY_LEVEL_LABEL[r.level] }}｜扣 {{ r.deduct }}
            </span>
          </p>
          <p v-else class="muted mini er-none">{{ skipped.body ? '已跳过' : '无' }}</p>

          <div class="er-detail-row">
            <span class="er-detail-name">三、学习与其他消耗</span>
            <span class="er-detail-deduct">{{ calc.consumeDeduct }} 分</span>
          </div>
          <p v-if="calc.consumeRows.length" class="er-detail-items">
            <span v-for="r in calc.consumeRows" :key="r.id" class="er-item">
              {{ r.kind === 'other' ? '其他' : '学习' }}｜{{ r.text }}｜{{ r.minutes }} 分钟｜扣 {{ r.deduct }}
            </span>
          </p>
          <p v-else class="muted mini er-none">{{ skipped.consume ? '已跳过' : '无' }}</p>

          <div class="er-detail-row">
            <span class="er-detail-name">四、下午积极事件</span>
            <span class="er-detail-add">+{{ calc.positiveAdd }} 分</span>
          </div>
          <p v-if="calc.positiveRows.length" class="er-detail-items">
            <span v-for="r in calc.positiveRows" :key="r.id" class="er-item">{{ r.text }}｜+{{ r.points }}</span>
          </p>
          <p v-else class="muted mini er-none">{{ skipped.positive ? '已跳过' : '无' }}</p>
        </div>

        <div class="er-tier" :class="'t-' + calc.tier.key">
          <span class="er-tier-label">当前档位：{{ calc.tier.label }}</span>
          <p class="er-tier-advice">{{ calc.tier.advice }}</p>
        </div>
        <p class="muted mini">本次使用{{ rules.custom ? '自定义' : '默认' }}规则。</p>
      </div>

      <div v-if="err" class="err-text">{{ err }}</div>
    </div>

    <div class="er-actions">
      <button type="button" class="btn btn-outline btn-sm" :disabled="step === 0" @click="step -= 1">上一步</button>
      <button v-if="step < ENERGY_CARDS.length - 1" type="button" class="btn btn-ghost btn-sm" @click="skipCard">
        跳过这张
      </button>
      <button v-if="step < ENERGY_CARDS.length - 1" type="button" class="btn btn-primary btn-sm" @click="nextCard">
        下一步
      </button>
      <template v-else>
        <button type="button" class="btn btn-ghost btn-sm" @click="$emit('close')">取消</button>
        <button type="button" class="btn btn-primary btn-sm" @click="save">保存复盘</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { store } from '../../store.js'
import { fmtDate, parseDateStr, startOfDayTs } from '../../utils/date.js'
import { showToast } from '../../ui.js'
import Icon from '../ui/Icon.vue'
import {
  ENERGY_CARDS,
  ENERGY_LEVELS,
  ENERGY_LEVEL_LABEL,
  CONSUME_KINDS,
  energyRules,
  levelDeduct,
  consumeDeduct,
  computeEnergy,
  energySummaryText,
} from '../../energyMeta.js'

const props = defineProps({
  review: { type: Object, default: null },
})
const emit = defineEmits(['close', 'saved'])

const rules = computed(() => energyRules(store.state.settings))

const uid = () => `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const data = reactive({
  dateStr: props.review ? fmtDate(props.review.periodDate) : fmtDate(Date.now()),
  tired: [],
  body: [],
  consume: [],
  positive: [],
})
const skipped = reactive({ tired: false, body: false, consume: false, positive: false })
const step = ref(0)
const err = ref('')

// 编辑已有精力复盘：回填
if (props.review && props.review.energy) {
  const e = props.review.energy
  for (const k of ['tired', 'body', 'consume', 'positive']) {
    if (Array.isArray(e[k])) data[k] = e[k].map((r) => ({ ...r, id: r.id || uid() }))
  }
  if (e.skipped && typeof e.skipped === 'object') {
    for (const k of Object.keys(skipped)) skipped[k] = !!e.skipped[k]
  }
}

const card = computed(() => ENERGY_CARDS[step.value])

// 已填写的记录（空行忽略）
const filled = computed(() => ({
  tired: data.tired.filter((r) => String(r.text || '').trim()),
  body: data.body.filter((r) => String(r.part || '').trim() || String(r.symptom || '').trim()),
  consume: data.consume.filter((r) => String(r.text || '').trim() && Number(r.minutes) > 0),
  positive: data.positive.filter((r) => String(r.text || '').trim() && Number(r.points) > 0),
}))

const calc = computed(() => computeEnergy(rules.value, filled.value))

function onDate(v) {
  if (!v) return
  data.dateStr = v
}

function addRow(kind) {
  if (kind === 'tired') data.tired.push({ id: uid(), tag: '', text: '', count: 1, level: 'mild' })
  else if (kind === 'body') data.body.push({ id: uid(), part: '', symptom: '', count: 1, level: 'mild' })
  else if (kind === 'consume') data.consume.push({ id: uid(), kind: 'study', text: '', minutes: 30 })
  else data.positive.push({ id: uid(), text: '', points: rules.value.positiveQuick[0] || 5 })
}

function removeRow(kind, i) {
  data[kind].splice(i, 1)
}

function rowDeduct(kind, r) {
  if (kind === 'consume') return consumeDeduct(rules.value, r.kind, r.minutes)
  return Math.round(levelDeduct(rules.value, kind, r.level) * Math.max(1, Number(r.count) || 1) * 10) / 10
}

function lvStyle(lv, on) {
  return on ? { borderColor: lv.color, color: lv.color, background: lv.color + '1f' } : { '--lv': lv.color }
}

function nextCard() {
  // 进入汇总前：没填任何记录的卡片自动标记为「跳过」
  const key = card.value.key
  if (key !== 'positive' && !filled.value[key].length) skipped[key] = true
  if (key === 'positive' && !filled.value.positive.length) skipped.positive = true
  step.value += 1
}

function skipCard() {
  const key = card.value.key
  skipped[key] = true
  step.value += 1
}

function save() {
  const periodDate = parseDateStr(data.dateStr)
  if (!periodDate) {
    err.value = '请选择日期'
    return
  }
  // 填写过的卡片视为未跳过
  for (const k of Object.keys(skipped)) {
    if (filled.value[k].length) skipped[k] = false
  }
  const energy = {
    rules: rules.value.custom ? 'custom' : 'default',
    tired: filled.value.tired.map((r) => ({ ...r, count: Math.max(1, Number(r.count) || 1) })),
    body: filled.value.body.map((r) => ({ ...r, count: Math.max(1, Number(r.count) || 1) })),
    consume: filled.value.consume.map((r) => ({ ...r, minutes: Number(r.minutes) || 0 })),
    positive: filled.value.positive.map((r) => ({ ...r, points: Number(r.points) || 0 })),
    skipped: { ...skipped },
    initial: calc.value.initial,
    total: calc.value.total,
    tier: { ...calc.value.tier },
  }
  const fields = { summary: energySummaryText(periodDate, energy, rules.value) }
  // 同一天只保留一份精力复盘
  const sameDay = store.state.reviews.find(
    (r) => r.type === 'day' && startOfDayTs(r.periodDate || 0) === periodDate && (!props.review || r.id !== props.review.id)
  )
  if (props.review) {
    store.updateReview(props.review.id, { periodDate, fields, energy })
  } else if (sameDay && sameDay.energy) {
    store.updateReview(sameDay.id, { fields, energy })
  } else {
    store.addReview({ type: 'day', periodDate, fields, energy })
  }
  showToast(`每日精力复盘已保存 · 最终得分 ${calc.value.total}`)
  emit('saved')
  emit('close')
}
</script>

<style scoped>
.er-wizard {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.er-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.er-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.er-date-input {
  width: 145px;
}

.er-steps-dots {
  display: inline-flex;
  gap: 4px;
}

.er-dot {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

.er-dot.done {
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 35%, var(--card));
}

.er-dot.on {
  color: var(--card);
  background: var(--primary-deep);
}

.er-dot.skip {
  opacity: 0.45;
  text-decoration: line-through;
}

.er-card {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.er-card-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.er-card-no {
  font-size: 11px;
  font-weight: 800;
  color: var(--primary-deep);
  letter-spacing: 0.3px;
}

.er-card-title {
  margin: 0;
  font-size: 16px;
}

.er-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.er-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--line) 28%, transparent);
}

.er-row-bottom {
  align-items: center;
  flex-wrap: wrap;
}

.er-grow {
  flex: 1 1 120px;
  min-width: 0;
}

.er-mini {
  flex: 0 1 108px;
  min-width: 0;
}

.er-num {
  width: 58px;
  flex: none;
  text-align: center;
}

.er-kind {
  flex: none;
  width: 108px;
}

.er-lv {
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--card);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--text-dim);
}

.er-lv:not(.on)::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--lv, var(--text-dim));
  margin-right: 4px;
  vertical-align: middle;
}

.er-row-deduct {
  margin-left: auto;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--danger);
}

.er-rule-tip {
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--primary) 12%, transparent);
}

.er-score-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.er-score-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 9px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--line) 35%, transparent);
  min-width: 62px;
}

.er-score-box strong {
  font-size: 18px;
  font-weight: 900;
}

.er-initial {
  color: var(--text);
}

.er-deduct {
  color: var(--danger);
}

.er-plus {
  color: var(--success);
}

.er-final {
  background: color-mix(in srgb, var(--primary) 30%, var(--card));
}

.er-total {
  color: var(--primary-deep);
  font-size: 22px !important;
}

.er-op {
  font-size: 15px;
  font-weight: 800;
  color: var(--text-dim);
}

.er-detail {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.er-detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  font-weight: 700;
  padding-top: 6px;
  border-top: 1px dashed var(--line);
}

.er-detail-deduct {
  color: var(--danger);
}

.er-detail-add {
  color: var(--success);
}

.er-detail-items {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.er-item {
  font-size: 12px;
  color: var(--text-dim);
}

.er-none {
  margin: 0;
}

.er-tier {
  padding: 9px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--primary) 18%, transparent);
  border: 1px solid color-mix(in srgb, var(--primary-deep) 35%, transparent);
}

.er-tier-label {
  font-size: 13px;
  font-weight: 800;
  color: var(--primary-deep);
}

.er-tier-advice {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text);
}

.er-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.err-text {
  font-size: 12px;
  color: var(--danger);
}
</style>
