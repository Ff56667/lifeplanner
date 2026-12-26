<template>
  <div class="er-screen">
    <div class="er-glow" aria-hidden="true" />

    <header class="er-head">
      <label class="er-date">
        <span class="er-date-label">日期</span>
        <input type="date" class="er-date-input" :value="data.dateStr" @change="onDate($event.target.value)" />
      </label>
      <span class="er-card-no">卡片 {{ step + 1 }} / {{ ENERGY_CARDS.length }}</span>
      <button type="button" class="er-close" title="关闭" @click="$emit('close')">
        <Icon name="x" :size="16" />
      </button>
    </header>

    <div class="er-stage" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
      <Transition :name="'er-slide-' + dir" mode="out-in">
        <section :key="step" class="er-flash">
          <div class="er-card-head">
            <span class="er-card-step">第 {{ step + 1 }} 张</span>
            <h3 class="er-card-title">{{ card.title }}</h3>
            <p class="er-card-hint">{{ card.hint }}</p>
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
                <select v-model="r.period" class="select er-period" aria-label="时间段">
                  <option v-for="pd in ENERGY_PERIODS" :key="pd.key" :value="pd.key">{{ pd.label }}</option>
                </select>
                <span class="er-row-deduct">本条扣 {{ rowDeduct('tired', r) }} 分</span>
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm er-add" @click="addRow('tired')">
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
                <select v-model="r.period" class="select er-period" aria-label="时间段">
                  <option v-for="pd in ENERGY_PERIODS" :key="pd.key" :value="pd.key">{{ pd.label }}</option>
                </select>
                <span class="er-row-deduct">本条扣 {{ rowDeduct('body', r) }} 分</span>
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm er-add" @click="addRow('body')">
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
                <select v-model="r.period" class="select er-period" aria-label="时间段">
                  <option v-for="pd in ENERGY_PERIODS" :key="pd.key" :value="pd.key">{{ pd.label }}</option>
                </select>
                <span class="er-row-deduct">本条扣 {{ rowDeduct('consume', r) }} 分</span>
              </div>
            </div>
            <p class="er-rule-tip">
              默认：学习每 30 分钟扣 {{ rules.consume.studyPer30 }} 分，其他费精力的事情每 30 分钟扣 {{ rules.consume.otherPer30 }} 分，不足 30 分钟按比例算。
            </p>
            <button type="button" class="btn btn-outline btn-sm er-add" @click="addRow('consume')">
              <Icon name="plus" :size="13" /> 添加一条记录
            </button>
          </div>

          <!-- 卡片 4：休息事件（有效放松加分 / 无效放松扣分） -->
          <div v-else-if="card.key === 'rest'" class="er-body">
            <p class="er-rule-tip">
              有效放松每 30 分钟加 {{ rules.rest.effectivePer30 }} 分；无效放松每 30 分钟扣 {{ rules.rest.ineffectivePer30 }} 分（不足 30 分钟按比例算）。
            </p>
            <div v-for="(r, i) in data.rest" :key="r.id" class="er-row">
              <div class="row gap6 wrap">
                <select v-model="r.kind" class="select er-kind" aria-label="放松类型">
                  <option v-for="k in REST_KINDS" :key="k.key" :value="k.key">{{ k.label }}</option>
                </select>
                <input v-model="r.text" class="input er-grow" placeholder="休息时做了什么" />
                <input v-model.number="r.minutes" type="number" min="0" step="5" class="input er-num" aria-label="时长（分钟）" />
                <span class="muted mini">分钟</span>
                <button type="button" class="icon-btn" title="删除这条" @click="removeRow('rest', i)">
                  <Icon name="trash" :size="14" />
                </button>
              </div>
              <div class="row gap6 er-row-bottom wrap">
                <select v-model="r.period" class="select er-period" aria-label="时间段">
                  <option v-for="pd in ENERGY_PERIODS" :key="pd.key" :value="pd.key">{{ pd.label }}</option>
                </select>
                <button v-for="m in [15, 30, 60]" :key="m" type="button" class="er-lv" :class="{ on: Number(r.minutes) === m }" @click="r.minutes = m">
                  {{ m }} 分钟
                </button>
                <span class="er-row-impact" :class="r.kind === 'effective' ? 'is-plus' : 'is-minus'">
                  {{ r.kind === 'effective' ? '加' : '扣' }} {{ rowRestPoints(r) }} 分
                </span>
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm er-add" @click="addRow('rest')">
              <Icon name="plus" :size="13" /> 添加一条记录
            </button>
          </div>

          <!-- 卡片 5：总结（卡片式设计） -->
          <div v-else class="er-summary">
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
              <span class="sum-tier-badge" :class="'t-' + calc.tier.key">{{ calc.tier.label }}</span>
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

            <!-- 近期得分条状图卡 -->
            <div class="sum-group">
              <EnergyBarChart />
            </div>

            <!-- 档位与今晚安排卡 -->
            <div class="sum-group sum-advice">
              <h4 class="sum-group-title">当前档位与今晚安排</h4>
              <p class="sum-tier-name">{{ calc.tier.label }}</p>
              <p class="sum-advice-text">{{ calc.tier.advice }}</p>
            </div>

            <p class="sum-rules-note">本次使用{{ rules.custom ? '自定义' : '默认' }}规则。</p>
          </div>

          <div v-if="err" class="err-text">{{ err }}</div>
        </section>
      </Transition>
    </div>

    <footer class="er-nav">
      <button type="button" class="er-nav-btn" :disabled="step === 0" @click="go(-1)">上一页</button>
      <span class="er-dots">
        <button
          v-for="(c, i) in ENERGY_CARDS"
          :key="c.key"
          type="button"
          class="er-dot"
          :class="{ on: i === step, done: i < step, skip: skipped[c.key] }"
          :aria-label="`第 ${i + 1} 张`"
          @click="jumpTo(i)"
        >
          {{ i + 1 }}
        </button>
      </span>
      <button v-if="step < ENERGY_CARDS.length - 1" type="button" class="er-skip" @click="skipCard">跳过这张</button>
      <button v-if="step < ENERGY_CARDS.length - 1" type="button" class="er-nav-btn primary" @click="nextCard">下一页</button>
      <button v-else type="button" class="er-nav-btn primary" @click="save">保存复盘</button>
    </footer>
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
  ENERGY_PERIODS,
  ENERGY_PERIOD_LABEL,
  CONSUME_KINDS,
  REST_KINDS,
  energyRules,
  levelDeduct,
  consumeDeduct,
  restPoints,
  computeEnergy,
  energySummaryText,
  defaultPeriod,
} from '../../energyMeta.js'
import EnergyBarChart from './EnergyBarChart.vue'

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
  rest: [],
  // 旧版「下午积极事件」记录（仅保留回写，不再新增）
  positive: [],
})
const skipped = reactive({ tired: false, body: false, consume: false, rest: false })
const step = ref(0)
const dir = ref(1) // 翻页方向：1 = 下一页，-1 = 上一页
const err = ref('')

// 编辑已有精力复盘：回填
if (props.review && props.review.energy) {
  const e = props.review.energy
  for (const k of ['tired', 'body', 'consume', 'rest', 'positive']) {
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
  rest: data.rest.filter((r) => String(r.text || '').trim() && Number(r.minutes) > 0),
  positive: data.positive.filter((r) => String(r.text || '').trim() && Number(r.points) > 0),
}))

const calc = computed(() => computeEnergy(rules.value, filled.value))
const effectiveRestRows = computed(() => calc.value.restRows.filter((r) => r.kind === 'effective'))
const ineffectiveRestRows = computed(() => calc.value.restRows.filter((r) => r.kind === 'ineffective'))
const legacyPositiveAdd = computed(() => Math.round(calc.value.positiveRows.reduce((a, r) => a + r.points, 0) * 10) / 10)

function onDate(v) {
  if (!v) return
  data.dateStr = v
}

function addRow(kind) {
  const period = defaultPeriod()
  if (kind === 'tired') data.tired.push({ id: uid(), tag: '', text: '', count: 1, level: 'mild', period })
  else if (kind === 'body') data.body.push({ id: uid(), part: '', symptom: '', count: 1, level: 'mild', period })
  else if (kind === 'consume') data.consume.push({ id: uid(), kind: 'study', text: '', minutes: 30, period })
  else data.rest.push({ id: uid(), kind: 'effective', text: '', minutes: 30, period })
}

function rowRestPoints(r) {
  return restPoints(rules.value, r.kind, r.minutes)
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

function go(delta) {
  const next = step.value + delta
  if (next < 0 || next > ENERGY_CARDS.length - 1) return
  dir.value = delta > 0 ? 1 : -1
  step.value = next
}

function jumpTo(i) {
  if (i === step.value) return
  dir.value = i > step.value ? 1 : -1
  step.value = i
}

function nextCard() {
  // 进入汇总前：没填任何记录的卡片自动标记为「跳过」
  const key = card.value.key
  if (!filled.value[key].length) skipped[key] = true
  dir.value = 1
  step.value += 1
}

function skipCard() {
  const key = card.value.key
  skipped[key] = true
  dir.value = 1
  step.value += 1
}

// 左右滑动翻页
let touchX = 0
let touchY = 0
function onTouchStart(e) {
  const t = e.changedTouches && e.changedTouches[0]
  if (!t) return
  touchX = t.clientX
  touchY = t.clientY
}
function onTouchEnd(e) {
  const t = e.changedTouches && e.changedTouches[0]
  if (!t) return
  const dx = t.clientX - touchX
  const dy = t.clientY - touchY
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return
  if (dx < 0 && step.value < ENERGY_CARDS.length - 1) nextCard()
  else if (dx > 0) go(-1)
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
    rest: filled.value.rest.map((r) => ({ ...r, minutes: Number(r.minutes) || 0 })),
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
/* 全屏单卡（闪卡）布局 */
.er-screen {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0px));
  overflow: hidden;
  background: linear-gradient(
    165deg,
    color-mix(in srgb, var(--primary) 26%, var(--card)) 0%,
    var(--card) 46%,
    color-mix(in srgb, var(--accent) 22%, var(--card)) 100%
  );
}

.er-glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(60% 42% at 12% 6%, color-mix(in srgb, var(--primary) 26%, transparent), transparent 70%),
    radial-gradient(52% 40% at 92% 96%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 72%);
}

.er-head,
.er-stage,
.er-nav {
  position: relative;
  z-index: 1;
}

.er-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.er-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--card) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
}

.er-date-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-dim);
}

.er-date-input {
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 700;
  width: 118px;
  outline: none;
}

.er-card-no {
  margin-left: auto;
  font-size: 12px;
  font-weight: 800;
  color: var(--primary-deep);
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--primary) 20%, var(--card));
}

.er-close {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--card) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
}

/* 舞台：居中显示单张卡片 */
.er-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pan-y;
}

.er-flash {
  width: 100%;
  max-width: 560px;
  max-height: 100%;
  overflow-y: auto;
  padding: 18px 16px;
  border-radius: 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: color-mix(in srgb, var(--card) 90%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
  box-shadow:
    0 18px 38px color-mix(in srgb, var(--text) 16%, transparent),
    0 3px 8px color-mix(in srgb, var(--text) 8%, transparent);
}

.er-card-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.er-card-step {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.4px;
  color: var(--primary-deep);
}

.er-card-title {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
}

.er-card-hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-dim);
}

.er-body {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.er-row {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--line) 26%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 45%, transparent);
}

.er-row-bottom {
  align-items: center;
  flex-wrap: wrap;
}

.er-grow {
  flex: 1 1 110px;
  min-width: 0;
}

.er-mini {
  flex: 0 1 104px;
  min-width: 0;
}

.er-num {
  width: 56px;
  flex: none;
  text-align: center;
}

.er-kind {
  flex: none;
  width: 104px;
}

.er-lv {
  padding: 4px 9px;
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

.er-period {
  flex: none;
  width: 76px;
  padding: 3px 6px;
  font-size: 11.5px;
  border-radius: 8px;
}

.er-row-impact {
  margin-left: auto;
  font-size: 11.5px;
  font-weight: 800;
}

.er-row-impact.is-plus {
  color: var(--success);
}

.er-row-impact.is-minus {
  color: var(--danger);
}

.sum-li-period {
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

.er-row-deduct {
  margin-left: auto;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--danger);
}

.er-rule-tip {
  margin: 0;
  padding: 7px 9px;
  border-radius: 12px;
  font-size: 11.5px;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--primary) 12%, transparent);
}

.er-add {
  align-self: flex-start;
}

/* ---------- 总结页：卡片式设计 ---------- */
.er-summary {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sum-hero {
  position: relative;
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

/* ---------- 底部：进度点 + 上一页 / 下一页 ---------- */
.er-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 6px 2px 2px;
}

.er-nav-btn {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
  background: color-mix(in srgb, var(--card) 82%, transparent);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 800;
}

.er-nav-btn:disabled {
  opacity: 0.4;
}

.er-nav-btn.primary {
  background: var(--primary-deep);
  border-color: var(--primary-deep);
  color: var(--card);
  box-shadow: 0 6px 16px color-mix(in srgb, var(--primary-deep) 35%, transparent);
}

.er-skip {
  padding: 6px 10px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-dim);
  font-size: 12px;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.er-dots {
  display: inline-flex;
  gap: 5px;
  order: -1;
}

.er-dot {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: none;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 800;
  color: var(--text-dim);
  background: color-mix(in srgb, var(--card) 70%, transparent);
}

.er-dot.done {
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 40%, var(--card));
}

.er-dot.on {
  color: var(--card);
  background: var(--primary-deep);
  transform: scale(1.1);
}

.er-dot.skip {
  opacity: 0.5;
  text-decoration: line-through;
}

/* 翻页动效 */
.er-slide-next-enter-active,
.er-slide-next-leave-active,
.er-slide--1-enter-active,
.er-slide--1-leave-active {
  transition: opacity 0.2s ease, transform 0.22s ease;
}

.er-slide-next-enter-from {
  opacity: 0;
  transform: translateX(42px) scale(0.98);
}

.er-slide-next-leave-to {
  opacity: 0;
  transform: translateX(-42px) scale(0.98);
}

.er-slide--1-enter-from {
  opacity: 0;
  transform: translateX(-42px) scale(0.98);
}

.er-slide--1-leave-to {
  opacity: 0;
  transform: translateX(42px) scale(0.98);
}

.err-text {
  font-size: 12px;
  color: var(--danger);
}
</style>
