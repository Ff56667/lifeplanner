import { fmtDate } from './utils/date.js'

// 每日精力复盘的默认规则；后续自定义设置覆盖同名项即可
export const DEFAULT_ENERGY_RULES = {
  fullScore: 100,
  // 卡片 1 疲惫／不舒服事件：每件按程度扣分
  tired: { mild: 10, moderate: 15, severe: 20 },
  // 卡片 2 身体不适：每次按程度扣分
  body: { mild: 10, moderate: 15, severe: 20 },
  // 卡片 3 学习与其他消耗：每 30 分钟扣分（不足 30 分钟按比例）
  consume: { studyPer30: 7.5, otherPer30: 7.5 },
  // 卡片 4 积极事件：快捷加分值
  positiveQuick: [1, 2, 3, 5, 10],
  // 卡片 1 的自定义标签建议（可自由输入）
  tiredTags: ['情绪', '家庭', '人际', '工作', '学习'],
}

export const ENERGY_LEVELS = [
  { key: 'mild', label: '轻度', color: '#3b82f6' },
  { key: 'moderate', label: '中度', color: '#eab308' },
  { key: 'severe', label: '严重', color: '#ef4444' },
]

export const ENERGY_LEVEL_LABEL = { mild: '轻度', moderate: '中度', severe: '严重' }

export const CONSUME_KINDS = [
  { key: 'study', label: '学习' },
  { key: 'other', label: '其他费精力' },
]

export const ENERGY_CARDS = [
  { key: 'tired', title: '疲惫／不舒服事件', hint: '记录今天让你不舒服或感到疲惫的事件' },
  { key: 'body', title: '身体不适', hint: '记录每一次身体不适：具体部位、症状、次数、程度' },
  { key: 'consume', title: '学习与其他消耗', hint: '记录学习以及其他费精力的事情：内容、累计时长' },
  { key: 'positive', title: '下午积极事件', hint: '只记录今天下午发生的积极事件（晚上发生的不加分）' },
  { key: 'summary', title: '结果汇总', hint: '汇总扣分与加分，得出最终得分与今晚安排' },
]

// 合并设置里的自定义规则（只覆盖提供的字段）
export function energyRules(settings) {
  const custom = settings && settings.energyRules
  const rules = {
    ...DEFAULT_ENERGY_RULES,
    tired: { ...DEFAULT_ENERGY_RULES.tired },
    body: { ...DEFAULT_ENERGY_RULES.body },
    consume: { ...DEFAULT_ENERGY_RULES.consume },
    positiveQuick: [...DEFAULT_ENERGY_RULES.positiveQuick],
    tiredTags: [...DEFAULT_ENERGY_RULES.tiredTags],
    custom: false,
  }
  if (!custom || typeof custom !== 'object') return rules
  for (const k of ['fullScore']) {
    if (Number.isFinite(Number(custom[k]))) rules[k] = Number(custom[k])
  }
  for (const k of ['tired', 'body', 'consume']) {
    if (custom[k] && typeof custom[k] === 'object') {
      for (const [kk, vv] of Object.entries(custom[k])) {
        if (Number.isFinite(Number(vv))) rules[k][kk] = Number(vv)
      }
    }
  }
  if (Array.isArray(custom.positiveQuick)) rules.positiveQuick = custom.positiveQuick.map(Number).filter((n) => n > 0)
  if (Array.isArray(custom.tiredTags)) rules.tiredTags = custom.tiredTags.map(String)
  rules.custom = true
  return rules
}

const round1 = (n) => Math.round(n * 10) / 10

// 某条记录的扣分
export function levelDeduct(rules, kind, level) {
  const v = Number(rules && rules[kind] && rules[kind][level])
  return Number.isFinite(v) ? v : 0
}

export function consumeDeduct(rules, kind, minutes) {
  const per30 = Number(rules.consume[kind === 'other' ? 'otherPer30' : 'studyPer30']) || 0
  const m = Math.max(0, Number(minutes) || 0)
  return round1((m / 30) * per30)
}

// 档位：从最低分档往上判定
export function tierOf(total) {
  const t = Number(total) || 0
  if (t <= 0) return { key: 'zero', label: '0 分', advice: '完全停止消耗，只休息' }
  if (t <= 40) return { key: 'low40', label: '≤ 40 分', advice: '不能打游戏，并考虑延长休息时间' }
  if (t < 50) return { key: 'lt50', label: '＜ 50 分', advice: '停止学习和其他费精力的事情，晚上以休息为主' }
  if (t < 60) return { key: '50to59', label: '50～59 分', advice: '只做简单、轻松的事情，不做高消耗任务' }
  return { key: 'gte60', label: '≥ 60 分', advice: '可以做复杂的事情' }
}

// 汇总计算：各类扣分、加分、最终得分与档位
export function computeEnergy(rules, energy = {}) {
  const tired = Array.isArray(energy.tired) ? energy.tired : []
  const body = Array.isArray(energy.body) ? energy.body : []
  const consume = Array.isArray(energy.consume) ? energy.consume : []
  const positive = Array.isArray(energy.positive) ? energy.positive : []

  const tiredRows = tired.map((r) => ({
    ...r,
    deduct: round1(levelDeduct(rules, 'tired', r.level) * Math.max(1, Number(r.count) || 1)),
  }))
  const bodyRows = body.map((r) => ({
    ...r,
    deduct: round1(levelDeduct(rules, 'body', r.level) * Math.max(1, Number(r.count) || 1)),
  }))
  const consumeRows = consume.map((r) => ({
    ...r,
    minutes: Math.max(0, Number(r.minutes) || 0),
    deduct: consumeDeduct(rules, r.kind, r.minutes),
  }))
  const positiveRows = positive.map((r) => ({
    ...r,
    points: Math.max(0, Number(r.points) || 0),
  }))

  const tiredDeduct = round1(tiredRows.reduce((a, r) => a + r.deduct, 0))
  const bodyDeduct = round1(bodyRows.reduce((a, r) => a + r.deduct, 0))
  const consumeDeductSum = round1(consumeRows.reduce((a, r) => a + r.deduct, 0))
  const positiveAdd = round1(positiveRows.reduce((a, r) => a + r.points, 0))
  const initial = Number(rules.fullScore) || 100
  const raw = round1(initial - tiredDeduct - bodyDeduct - consumeDeductSum + positiveAdd)
  const total = Math.max(0, Math.min(initial, raw))

  return {
    initial,
    tiredRows,
    bodyRows,
    consumeRows,
    positiveRows,
    tiredDeduct,
    bodyDeduct,
    consumeDeduct: consumeDeductSum,
    totalDeduct: round1(tiredDeduct + bodyDeduct + consumeDeductSum),
    positiveAdd,
    total,
    tier: tierOf(total),
  }
}

// 存档文本（按约定格式）
export function energySummaryText(periodDate, energy, rules) {
  const calc = computeEnergy(rules, energy)
  const lines = []
  lines.push(`日期：${fmtDate(periodDate)}`)
  lines.push(`初始分：${calc.initial}`)
  lines.push('一、疲惫／不舒服事件')
  if (calc.tiredRows.length) {
    for (const r of calc.tiredRows) {
      lines.push(`- ${r.tag || '未分类'}｜${r.text || ''}｜${Math.max(1, Number(r.count) || 1)} 次｜${ENERGY_LEVEL_LABEL[r.level] || ''}｜扣 ${r.deduct}`)
    }
  } else lines.push('- 无')
  lines.push('二、身体不适')
  if (calc.bodyRows.length) {
    for (const r of calc.bodyRows) {
      lines.push(`- ${r.part || ''}｜${r.symptom || ''}｜${Math.max(1, Number(r.count) || 1)} 次｜${ENERGY_LEVEL_LABEL[r.level] || ''}｜扣 ${r.deduct}`)
    }
  } else lines.push('- 无')
  lines.push('三、学习与其他消耗')
  if (calc.consumeRows.length) {
    for (const r of calc.consumeRows) {
      const kind = r.kind === 'other' ? '其他' : '学习'
      lines.push(`- ${kind}｜${r.text || ''}｜${r.minutes} 分钟｜扣 ${r.deduct}`)
    }
  } else lines.push('- 无')
  lines.push('四、下午积极事件')
  if (calc.positiveRows.length) {
    for (const r of calc.positiveRows) lines.push(`- ${r.text || ''}｜加 ${r.points}`)
  } else lines.push('- 无')
  lines.push(`五、最终得分：${calc.total}`)
  lines.push(`六、当前档位与今晚安排：${calc.tier.label} · ${calc.tier.advice}`)
  lines.push(`（本次使用${rules.custom ? '自定义' : '默认'}规则）`)
  return lines.join('\n')
}

export function energyTitle(periodDate) {
  return `${fmtDate(periodDate)} 每日精力复盘`
}
