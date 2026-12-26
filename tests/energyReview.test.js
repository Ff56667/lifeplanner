import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { store, defaultState } from '../src/store.js'
import EnergyReviewWizard from '../src/components/review/EnergyReviewWizard.vue'
import ReviewCard from '../src/components/review/ReviewCard.vue'
import EnergyBarChart from '../src/components/review/EnergyBarChart.vue'
import { energyScoreSeries } from '../src/selectors.js'
import {
  DEFAULT_ENERGY_RULES,
  defaultPeriod,
  energyRules,
  levelDeduct,
  consumeDeduct,
  tierOf,
  computeEnergy,
  energySummaryText,
  energyTitle,
} from '../src/energyMeta.js'
import { fmtDate, startOfDayTs } from '../src/utils/date.js'

beforeEach(() => {
  store._replace(defaultState())
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('每日精力复盘：默认规则与计分', () => {
  it('默认规则：满分 100；疲惫/身体不适 轻度10 中度15 严重20；消耗每 30 分钟 7.5', () => {
    expect(DEFAULT_ENERGY_RULES.fullScore).toBe(100)
    expect(DEFAULT_ENERGY_RULES.tired).toEqual({ mild: 10, moderate: 15, severe: 20 })
    expect(DEFAULT_ENERGY_RULES.body).toEqual({ mild: 10, moderate: 15, severe: 20 })
    expect(DEFAULT_ENERGY_RULES.consume).toEqual({ studyPer30: 7.5, otherPer30: 7.5 })
    const rules = energyRules(store.state.settings)
    expect(rules.custom).toBe(false)
    expect(levelDeduct(rules, 'tired', 'mild')).toBe(10)
    expect(levelDeduct(rules, 'tired', 'moderate')).toBe(15)
    expect(levelDeduct(rules, 'body', 'severe')).toBe(20)
  })

  it('学习与其他消耗：每 30 分钟扣 7.5，不足 30 分钟按比例', () => {
    const rules = energyRules(store.state.settings)
    expect(consumeDeduct(rules, 'study', 30)).toBe(7.5)
    expect(consumeDeduct(rules, 'study', 60)).toBe(15)
    expect(consumeDeduct(rules, 'study', 15)).toBe(3.8) // 3.75 四舍五入到 1 位
    expect(consumeDeduct(rules, 'other', 90)).toBe(22.5)
    expect(consumeDeduct(rules, 'other', 0)).toBe(0)
  })

  it('档位判定：≥60 / 50~59 / <50 / ≤40 / 0', () => {
    expect(tierOf(100).advice).toBe('可以做复杂的事情')
    expect(tierOf(60).key).toBe('gte60')
    expect(tierOf(59.5).key).toBe('50to59')
    expect(tierOf(50).key).toBe('50to59')
    expect(tierOf(50).advice).toBe('只做简单、轻松的事情，不做高消耗任务')
    expect(tierOf(49.5).key).toBe('lt50')
    expect(tierOf(41).advice).toBe('停止学习和其他费精力的事情，晚上以休息为主')
    expect(tierOf(40).key).toBe('low40')
    expect(tierOf(40).advice).toBe('不能打游戏，并考虑延长休息时间')
    expect(tierOf(1).key).toBe('low40')
    expect(tierOf(0).key).toBe('zero')
    expect(tierOf(0).advice).toBe('完全停止消耗，只休息')
    expect(tierOf(-5).key).toBe('zero')
  })

  it('汇总计算：初始 100 − 各类扣分 ＋ 下午加分，封顶 100、最低 0', () => {
    const rules = energyRules(store.state.settings)
    const calc = computeEnergy(rules, {
      tired: [
        { tag: '情绪', text: '被批评', count: 2, level: 'moderate' }, // 2×15=30
        { tag: '人际', text: '吵架', count: 1, level: 'mild' }, // 10
      ],
      body: [{ part: '头', symptom: '头痛', count: 1, level: 'severe' }], // 20
      consume: [{ kind: 'study', text: '背单词', minutes: 60 }, { kind: 'other', text: '开会', minutes: 15 }], // 15 + 3.8
      positive: [{ text: '和朋友聊天', points: 5 }, { text: '晒太阳', points: 3 }],
    })
    expect(calc.tiredDeduct).toBe(40)
    expect(calc.bodyDeduct).toBe(20)
    expect(calc.consumeDeduct).toBe(18.8)
    expect(calc.positiveAdd).toBe(8)
    expect(calc.total).toBe(29.2)
    expect(calc.tier.key).toBe('low40')

    // 加分多也不会超过 100
    const high = computeEnergy(rules, { positive: [{ text: '超开心', points: 50 }] })
    expect(high.total).toBe(100)
    // 扣分多也不会低于 0
    const low = computeEnergy(rules, { body: [{ part: '全身', symptom: '难受', count: 10, level: 'severe' }] })
    expect(low.total).toBe(0)
    expect(low.tier.key).toBe('zero')
  })

  it('存档文本按约定格式输出', () => {
    const rules = energyRules(store.state.settings)
    const day = startOfDayTs(Date.parse('2026-12-25T08:00:00'))
    const text = energySummaryText(
      day,
      {
        tired: [{ tag: '情绪', text: '被批评', count: 2, level: 'moderate', period: 'afternoon' }],
        body: [],
        consume: [{ kind: 'study', text: '背单词', minutes: 60, period: 'morning' }],
        rest: [
          { kind: 'effective', text: '散步', minutes: 30, period: 'afternoon' },
          { kind: 'ineffective', text: '刷手机', minutes: 30 },
        ],
      },
      rules
    )
    const lines = text.split('\n')
    expect(lines[0]).toBe('日期：2026-12-25')
    expect(lines[1]).toBe('初始分：100')
    expect(lines[2]).toBe('一、疲惫／不舒服事件')
    expect(lines[3]).toBe('- 下午·情绪｜被批评｜2 次｜中度｜扣 30')
    expect(lines[4]).toBe('二、身体不适')
    expect(lines[5]).toBe('- 无')
    expect(lines[6]).toBe('三、学习与其他消耗')
    expect(lines[7]).toBe('- 早上·学习｜背单词｜60 分钟｜扣 15')
    expect(lines[8]).toBe('四、休息事件')
    expect(lines[9]).toBe('- 下午·有效放松｜散步｜30 分钟｜加 7.5')
    expect(lines[10]).toBe('- 无效放松｜刷手机｜30 分钟｜扣 7.5')
    // 100 − 30 − 15 − 7.5 + 7.5 = 55
    expect(lines[11]).toBe('五、最终得分：55')
    expect(lines[12]).toBe('六、当前档位与今晚安排：50～59 分 · 只做简单、轻松的事情，不做高消耗任务')
    expect(text).toContain('本次使用默认规则')
    expect(energyTitle(day)).toBe('2026-12-25 每日精力复盘')
  })

  it('自定义规则会覆盖默认值，并在复盘中注明', () => {
    store.setSetting('energyRules', { tired: { mild: 5 }, consume: { studyPer30: 10 } })
    const rules = energyRules(store.state.settings)
    expect(rules.custom).toBe(true)
    expect(rules.tired.mild).toBe(5)
    expect(rules.tired.moderate).toBe(15) // 未覆盖的保持默认
    expect(rules.consume.studyPer30).toBe(10)
    const text = energySummaryText(Date.now(), { tired: [{ tag: 'x', text: 'y', count: 1, level: 'mild' }] }, rules)
    expect(text).toContain('本次使用自定义规则')
    expect(text).toContain('扣 5')
  })
})

describe('EnergyReviewWizard 卡片式流程', () => {
  async function mountWizard(review = null) {
    const w = mount(EnergyReviewWizard, { props: { review } })
    await nextTick()
    return w
  }

  it('一次只显示一张卡片：卡片 1 → 2 → 3 → 4 → 5，可跳过与上一步', async () => {
    const w = await mountWizard()
    expect(w.text()).toContain('卡片 1 / 5')
    expect(w.text()).toContain('疲惫／不舒服事件')
    expect(w.text()).not.toContain('身体不适')

    await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 2 / 5')
    expect(w.text()).toContain('身体不适')

    // 跳过卡片 2
    await w.findAll('button').find((b) => b.text() === '跳过这张').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 3 / 5')
    expect(w.text()).toContain('学习与其他消耗')

    // 回退到卡片 2 再前进
    await w.findAll('button').find((b) => b.text() === '上一页').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 2 / 5')
    w.unmount()
  })

  it('补充多条记录并汇总：疲惫(中度×2=30 + 轻度10) + 消耗 60 分钟(15) + 有效放松 60 分钟(+15) → 60 分，保存为每日精力复盘', async () => {
    const w = await mountWizard()
    // 卡片 1：两条记录
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    let rows = w.findAll('.er-row')
    expect(rows).toHaveLength(1)
    await rows[0].find('input[list]').setValue('情绪')
    await rows[0].findAll('input')[1].setValue('被批评')
    await rows[0].find('input[type="number"]').setValue(2)
    // 选「中度」
    await rows[0].findAll('.er-lv').find((b) => b.text().includes('中度')).trigger('click')
    await nextTick()
    expect(rows[0].text()).toContain('本条扣 30 分')
    // 再加一条轻度
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    rows = w.findAll('.er-row')
    await rows[1].findAll('input')[1].setValue('下雨没带伞')
    await nextTick()
    expect(w.text()).toContain('本条扣 10 分')

    // 卡片 2：跳过
    await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 2 / 5')
    await w.findAll('button').find((b) => b.text() === '跳过这张').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 3 / 5')
    // 卡片 3：学习 60 分钟
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    rows = w.findAll('.er-row')
    await rows[0].findAll('input')[0].setValue('背单词')
    await rows[0].find('input[type="number"]').setValue(60)
    await nextTick()
    expect(rows[0].text()).toContain('本条扣 15 分')

    await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
    await nextTick()
    // 卡片 4：休息事件 —— 有效放松 60 分钟（加 15 分）
    expect(w.text()).toContain('卡片 4 / 5')
    expect(w.text()).toContain('休息事件')
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    rows = w.findAll('.er-row')
    expect(rows[0].find('select').element.value).toBe('effective')
    await rows[0].findAll('input')[0].setValue('和朋友散步')
    await rows[0].findAll('input')[1].setValue(60)
    await nextTick()
    expect(rows[0].text()).toContain('加 15 分')

    await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
    await nextTick()
    // 卡片 5：汇总
    expect(w.text()).toContain('卡片 5 / 5')
    expect(w.find('.er-initial').text()).toBe('100')
    expect(w.find('.er-deduct').text()).toBe('55')
    expect(w.find('.er-plus').text()).toBe('15')
    expect(w.find('.er-total').text()).toBe('60')
    expect(w.text()).toContain('≥ 60 分')
    expect(w.text()).toContain('可以做复杂的事情')
    expect(w.text()).toContain('已跳过')

    await w.findAll('button').find((b) => b.text() === '保存复盘').trigger('click')
    await nextTick()
    expect(store.state.reviews).toHaveLength(1)
    const r = store.state.reviews[0]
    expect(r.type).toBe('day')
    expect(r.energy.total).toBe(60)
    expect(r.energy.tier.label).toBe('≥ 60 分')
    expect(r.energy.tired).toHaveLength(2)
    expect(r.energy.rest).toHaveLength(1)
    expect(r.energy.skipped.body).toBe(true)
    expect(r.fields.summary).toContain('日期：')
    expect(r.fields.summary).toContain('四、休息事件')
    expect(r.fields.summary).toContain('五、最终得分：60')
    expect(r.fields.summary).toContain('六、当前档位与今晚安排：≥ 60 分 · 可以做复杂的事情')

    // 复盘卡片上展示标题与得分
    const card = mount(ReviewCard, { props: { review: r } })
    expect(card.text()).toContain('每日精力复盘')
    expect(card.text()).toContain('最终得分 60 分')
    card.unmount()
  })

  it('编辑已有精力复盘：回填数据并可再次保存（同一天不重复新建）', async () => {
    const day = startOfDayTs(Date.now())
    const r = store.addReview({
      type: 'day',
      periodDate: day,
      fields: { summary: '旧' },
      energy: {
        tired: [{ id: 'a1', tag: '家庭', text: '吵架', count: 1, level: 'severe' }],
        body: [],
        consume: [],
        positive: [],
        skipped: { body: true },
        total: 80,
        tier: { key: 'gte60', label: '≥ 60 分', advice: '可以做复杂的事情' },
      },
    })
    const w = await mountWizard(r)
    expect(w.findAll('.er-row')).toHaveLength(1)
    expect(w.findAll('.er-row')[0].findAll('input')[1].element.value).toBe('吵架')

    for (let i = 0; i < 4; i += 1) {
      await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
      await nextTick()
    }
    expect(w.text()).toContain('卡片 5 / 5')
    expect(w.find('.er-total').text()).toBe('80')
    await w.findAll('button').find((b) => b.text() === '保存复盘').trigger('click')
    await nextTick()
    expect(store.state.reviews).toHaveLength(1)
    expect(store.state.reviews[0].id).toBe(r.id)
    expect(store.state.reviews[0].energy.total).toBe(80)
    w.unmount()
  })
})

describe('EnergyReviewWizard 闪卡界面', () => {
  it('全屏单卡：内容在居中卡片里，底部有进度点、上一页、下一页；可左右滑动翻页', async () => {
    const w = mount(EnergyReviewWizard)
    await nextTick()
    expect(w.find('.er-screen').exists()).toBe(true)
    expect(w.find('.er-stage').exists()).toBe(true)
    expect(w.find('.er-flash').exists()).toBe(true)
    // 一次只显示一张卡
    expect(w.findAll('.er-flash')).toHaveLength(1)
    // 底部：进度点 + 上一页 / 下一页
    expect(w.findAll('.er-dot')).toHaveLength(5)
    const prev = w.findAll('button').find((b) => b.text() === '上一页')
    expect(prev.attributes('disabled')).toBeDefined()
    expect(w.findAll('button').find((b) => b.text() === '下一页')).toBeTruthy()

    // 左右滑动：左滑 → 下一张；右滑 → 上一张
    const stage = w.find('.er-stage').element
    const swipe = (fromX, toX) => {
      const start = new Event('touchstart')
      start.changedTouches = [{ clientX: fromX, clientY: 100 }]
      stage.dispatchEvent(start)
      const end = new Event('touchend')
      end.changedTouches = [{ clientX: toX, clientY: 102 }]
      stage.dispatchEvent(end)
    }
    swipe(220, 60) // 左滑
    await nextTick()
    expect(w.text()).toContain('卡片 2 / 5')
    expect(w.text()).toContain('身体不适')
    swipe(60, 220) // 右滑
    await nextTick()
    expect(w.text()).toContain('卡片 1 / 5')
    // 竖向滑动不翻页
    swipe(200, 205)
    await nextTick()
    expect(w.text()).toContain('卡片 1 / 5')
    // 点进度点直接跳页
    await w.findAll('.er-dot')[4].trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 5 / 5')
    w.unmount()
  })

  it('总结页为卡片式：总分卡 + 扣分明细卡 + 加分明细卡 + 档位安排卡，不使用 1~5 编号排版', async () => {
    const w = mount(EnergyReviewWizard)
    await nextTick()
    // 卡片 1 加一条中度（扣 15）
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    let row = w.find('.er-row')
    await row.findAll('input')[1].setValue('被批评')
    await row.findAll('.er-lv').find((b) => b.text().includes('中度')).trigger('click')
    await nextTick()
    // 卡片 4 有效放松 30 分钟（默认，加 7.5 分）
    await w.findAll('.er-dot')[3].trigger('click')
    await nextTick()
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    row = w.find('.er-row')
    await row.findAll('input')[0].setValue('散步')
    await nextTick()
    // 到总结页
    await w.findAll('.er-dot')[4].trigger('click')
    await nextTick()

    const sum = w.find('.er-summary')
    expect(sum.exists()).toBe(true)
    // 总分卡
    expect(sum.find('.sum-hero').exists()).toBe(true)
    expect(sum.find('.sum-total').text()).toBe('92.5')
    expect(sum.find('.sum-of').text()).toBe('/ 100')
    expect(sum.find('.er-initial').text()).toBe('100')
    expect(sum.find('.er-deduct').text()).toBe('15')
    expect(sum.find('.er-plus').text()).toBe('7.5')
    expect(sum.find('.sum-tier-badge').text()).toBe('≥ 60 分')
    // 分组卡片：扣分明细、加分明细、档位安排、近期得分条状图
    const groups = sum.findAll('.sum-group')
    expect(groups.length).toBe(4)
    expect(groups[0].text()).toContain('扣分明细')
    expect(groups[0].text()).toContain('被批评')
    expect(groups[0].findAll('.sum-sec').length).toBe(4) // 疲惫 / 身体 / 消耗 / 无效放松
    expect(groups[1].text()).toContain('加分明细')
    expect(groups[1].text()).toContain('有效放松')
    expect(groups[1].text()).toContain('散步')
    // 条状图
    expect(groups[2].find('.ebc').exists()).toBe(true)
    expect(groups[2].text()).toContain('每日得分')
    expect(groups[3].text()).toContain('当前档位与今晚安排')
    expect(groups[3].text()).toContain('可以做复杂的事情')
    expect(groups[3].find('.sum-tier-name').text()).toBe('≥ 60 分')
    // 不再使用「一、二、三、四、五」式编号排版
    expect(sum.text()).not.toContain('一、')
    expect(sum.text()).not.toContain('五、')
    w.unmount()
  })
})

describe('每日精力复盘：时间段 / 无效放松 / 7 天与一个月条状图', () => {
  it('每条记录可带时间段（早上/上午/下午），默认按时钟推断', async () => {
    expect(['morning', 'forenoon', 'afternoon']).toContain(defaultPeriod(Date.parse('2026-12-25T07:30:00')))
    expect(defaultPeriod(Date.parse('2026-12-25T07:30:00'))).toBe('morning')
    expect(defaultPeriod(Date.parse('2026-12-25T10:30:00'))).toBe('forenoon')
    expect(defaultPeriod(Date.parse('2026-12-25T15:30:00'))).toBe('afternoon')

    const w = mount(EnergyReviewWizard)
    await nextTick()
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    const row = w.find('.er-row')
    const periodSel = row.findAll('select').at(-1)
    expect(['morning', 'forenoon', 'afternoon']).toContain(periodSel.element.value)
    await periodSel.setValue('morning')
    await row.findAll('input')[1].setValue('头痛')
    await nextTick()
    // 直接跳到总结并保存
    await w.findAll('.er-dot')[4].trigger('click')
    await nextTick()
    await w.findAll('button').find((b) => b.text() === '保存复盘').trigger('click')
    await nextTick()
    const e = store.state.reviews[0].energy
    expect(e.tired[0].period).toBe('morning')
    expect(store.state.reviews[0].fields.summary).toContain('- 早上·')
    w.unmount()
  })

  it('无效放松：每 30 分钟扣 7.5 分（本行显示「扣 X 分」），并计入扣分合计', async () => {
    const w = mount(EnergyReviewWizard)
    await nextTick()
    // 卡片 1 跳过
    await w.findAll('button').find((b) => b.text() === '跳过这张').trigger('click')
    await nextTick()
    await w.findAll('button').find((b) => b.text() === '跳过这张').trigger('click')
    await nextTick()
    await w.findAll('button').find((b) => b.text() === '跳过这张').trigger('click')
    await nextTick()
    expect(w.text()).toContain('卡片 4 / 5')
    await w.findAll('button').find((b) => b.text().includes('添加一条记录')).trigger('click')
    await nextTick()
    const row = w.find('.er-row')
    await row.find('select').setValue('ineffective')
    await row.findAll('input')[0].setValue('刷短视频')
    await row.findAll('input')[1].setValue(60)
    await nextTick()
    expect(row.text()).toContain('扣 15 分')
    // 总结
    await w.findAll('button').find((b) => b.text() === '下一页').trigger('click')
    await nextTick()
    expect(w.find('.er-deduct').text()).toBe('15')
    expect(w.find('.er-total').text()).toBe('85')
    expect(w.text()).toContain('无效放松')
    expect(w.text()).toContain('刷短视频')
    await w.findAll('button').find((b) => b.text() === '保存复盘').trigger('click')
    await nextTick()
    expect(store.state.reviews[0].energy.rest[0]).toMatchObject({ kind: 'ineffective', minutes: 60 })
    expect(store.state.reviews[0].energy.total).toBe(85)
    w.unmount()
  })

  it('近期得分条状图：默认 7 天，可切到一个月（30 天），每天一根柱，按分数着色', async () => {
    const day = startOfDayTs(Date.now())
    store.addReview({
      type: 'day',
      periodDate: day,
      fields: { summary: 'x' },
      energy: { tired: [], body: [], consume: [], rest: [], total: 70, tier: { key: 'gte60', label: '≥ 60 分', advice: '可以做复杂的事情' } },
    })
    store.addReview({
      type: 'day',
      periodDate: day - 2 * 86400000,
      fields: { summary: 'y' },
      energy: { tired: [], body: [], consume: [], rest: [], total: 35, tier: { key: 'low40', label: '≤ 40 分', advice: '不能打游戏，并考虑延长休息时间' } },
    })

    // 选择器
    const s7 = energyScoreSeries(store.state, 7, Date.now())
    expect(s7).toHaveLength(7)
    expect(s7[6].total).toBe(70)
    expect(s7[4].total).toBe(35)
    expect(s7[5].total).toBeNull()
    expect(energyScoreSeries(store.state, 30, Date.now())).toHaveLength(30)

    // 组件
    const w = mount(EnergyBarChart)
    await nextTick()
    expect(w.findAll('.ebc-col')).toHaveLength(7)
    const bars = w.findAll('.ebc-bar')
    expect(bars).toHaveLength(2)
    const heights = bars.map((b) => b.attributes('style'))
    expect(heights.some((h) => h.includes('height: 70%'))).toBe(true)
    expect(heights.some((h) => h.includes('height: 35%'))).toBe(true)
    expect(w.findAll('.ebc-col.empty')).toHaveLength(5)

    // 切到一个月
    await w.findAll('.seg-item')[1].trigger('click')
    await nextTick()
    expect(w.findAll('.ebc-col')).toHaveLength(30)
    expect(w.find('.ebc').classes()).toContain('ebc')
    expect(w.find('.ebc-chart').classes()).toContain('dense')
    w.unmount()
  })
})
