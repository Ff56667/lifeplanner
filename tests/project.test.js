import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick } from 'vue'
import { store, defaultState } from '../src/store.js'
import { parseDateStr, parseDateTimeStr } from '../src/utils/date.js'
import ProjectFormModal from '../src/components/project/ProjectFormModal.vue'
import SubTaskDrawer from '../src/components/project/SubTaskDrawer.vue'
import ProjectsView from '../src/views/ProjectsView.vue'
import ProjectDetailView from '../src/views/ProjectDetailView.vue'
import ConfirmDialog from '../src/components/ui/ConfirmDialog.vue'
import { settleConfirm, confirmState } from '../src/ui.js'

beforeEach(() => {
  store._replace(defaultState())
})

afterEach(() => {
  confirmState.visible = false
  confirmState.resolve = null
  document.body.innerHTML = ''
})

function mkProject(over = {}) {
  return { id: over.id || 'p' + Math.random().toString(36).slice(2, 7), name: over.name || '项目', type: over.type || '学习', desc: '', totalWorkload: 0, workloadUnit: '小时', deadline: null, completed: false, completedAt: null, tagIds: [], ...over }
}

function mkSub(over = {}) {
  return { id: over.id || 's' + Math.random().toString(36).slice(2, 7), projectId: over.projectId, name: over.name || '子任务', status: over.status || 'todo', dueAt: over.dueAt ?? null, onHome: over.onHome ?? false, tagIds: [], completedAt: null, ...over }
}

function stubRouter(routes) {
  const r = createRouter({ history: createMemoryHistory(), routes })
  return r
}

describe('ProjectFormModal', () => {
  it('新建项目默认学习类型并保存 deadline', async () => {
    const w = mount(ProjectFormModal)
    await w.find('input.input').setValue('毕业论文')
    const dateInput = w.find('input[type="date"]')
    dateInput.element.value = '2026-12-31'
    await dateInput.trigger('change')
    await w.find('.btn-primary').trigger('click')
    expect(store.state.projects).toHaveLength(1)
    const p = store.state.projects[0]
    expect(p.name).toBe('毕业论文')
    expect(p.type).toBe('学习')
    expect(p.deadline).toBe(parseDateStr('2026-12-31'))
  })

  it('切换工作类型并填写工作量', async () => {
    const w = mount(ProjectFormModal)
    await w.find('input.input').setValue('官网改版')
    const typeBtns = w.findAll('.seg-item')
    await typeBtns[1].trigger('click')
    const inputs = w.findAll('input.input')
    await inputs[1].setValue('40')
    await w.find('.btn-primary').trigger('click')
    const p = store.state.projects[0]
    expect(p.type).toBe('工作')
    expect(p.totalWorkload).toBe(40)
  })

  it('选择按累计时长模式后保存 progressMode=hours', async () => {
    const w = mount(ProjectFormModal)
    await w.find('input.input').setValue('外包项目')
    const segs = w.findAll('.seg-item')
    expect(segs).toHaveLength(4) // 类型 2 项 + 进度规则 2 项
    const ruleBtns = segs.slice(2)
    await ruleBtns[1].trigger('click') // 按累计时长
    await w.find('.btn-primary').trigger('click')
    const p = store.state.projects[0]
    expect(p.progressMode).toBe('hours')
  })

  it('空名称校验', async () => {
    const w = mount(ProjectFormModal)
    await w.find('.btn-primary').trigger('click')
    expect(w.text()).toContain('请填写项目名称')
    expect(store.state.projects).toHaveLength(0)
  })

  it('编辑模式回显', async () => {
    const p = store.addProject({ name: '旧项目', type: '工作', desc: '描述', totalWorkload: 20, workloadUnit: '天', deadline: parseDateStr('2026-10-01') })
    const w = mount(ProjectFormModal, { props: { project: { ...p } } })
    expect(w.find('input.input').element.value).toBe('旧项目')
    expect(w.find('textarea.textarea').element.value).toBe('描述')
    await w.find('input.input').setValue('新项目名')
    await w.find('.btn-primary').trigger('click')
    expect(store.state.projects[0].name).toBe('新项目名')
    expect(store.state.projects[0].workloadUnit).toBe('天')
  })
})

describe('ProjectsView', () => {
  function mountView() {
    const router = stubRouter([
      { path: '/', component: { template: '<div/>' } },
      { path: '/projects/:id', component: { template: '<div/>' } },
    ])
    return { w: mount(ProjectsView, { global: { plugins: [router] } }), router }
  }

  it('卡片展示项目与进度，归档项目默认收起', () => {
    store.addProject({ name: '进行中项目' })
    store.addSubTask({ projectId: store.state.projects[0].id, name: 'a', status: 'done' })
    store.addSubTask({ projectId: store.state.projects[0].id, name: 'b' })
    const done = store.addProject({ name: '已完成项目' })
    store.archiveProject(done.id)
    const { w } = mountView()
    expect(w.text()).toContain('进行中项目')
    expect(w.text()).toContain('1/2')
    expect(w.text()).toContain('50%')
    expect(w.text()).toContain('已完成（1）') // 折叠标题
    const visible = w.findAll('.p-card').filter((c) => c.isVisible())
    expect(visible.length).toBe(1)
    w.unmount()
  })

  it('缩略卡片：超长标题/描述用省略号截断，进度条仍完整渲染', () => {
    const longName = '超'.repeat(80)
    const longDesc = '很长的项目描述内容。'.repeat(60)
    const p = store.addProject({ name: longName, desc: longDesc })
    store.addSubTask({ projectId: p.id, name: 'a', status: 'done' })
    store.addSubTask({ projectId: p.id, name: 'b' })
    const { w } = mountView()
    const nameEl = w.find('.p-name')
    const descEl = w.find('.p-desc')
    // 完整文本保留在 title 提示中（视觉上由 CSS 省略号截断）
    expect(nameEl.attributes('title')).toBe(longName)
    expect(descEl.attributes('title')).toBe(longDesc)
    // 描述位于两行省略容器，进度条与百分比独立完整渲染
    expect(descEl.classes()).toContain('desc-clamp')
    expect(w.find('.prog-slot .progress').exists()).toBe(true)
    expect(w.text()).toContain('50%')
    expect(w.find('.prog-slot').element).toBeTruthy()
    w.unmount()
  })

  it('点击卡片跳转详情路由', async () => {
    const p = store.addProject({ name: '点我' })
    const { w, router } = mountView()
    await w.find('.p-card').trigger('click')
    await new Promise((r) => setTimeout(r, 10))
    expect(router.currentRoute.value.path).toBe(`/projects/${p.id}`)
    w.unmount()
  })

  it('归档后进入已完成区', async () => {
    const p = store.addProject({ name: '将归档' })
    const sub = store.addSubTask({ projectId: p.id, name: 'x' })
    store.cycleSubTaskStatus(sub.id)
    store.cycleSubTaskStatus(sub.id)
    store.archiveProject(p.id)
    const { w } = mountView()
    // 默认过滤器=进行中，已完成项目不出现在卡片列表，出现在归档折叠标题
    expect(w.find('.arch-head').exists()).toBe(true)
    expect(w.text()).toContain('已完成（1）')
    w.unmount()
  })
})

describe('ProjectDetailView 网格', () => {
  async function mountDetail(projectId) {
    const router = stubRouter([{ path: '/projects/:id', component: { template: '<div/>' } }, { path: '/projects', component: { template: '<div/>' } }])
    await router.push(`/projects/${projectId}`)
    await router.isReady()
    return { w: mount(ProjectDetailView, { global: { plugins: [router] } }), router }
  }

  it('网格渲染：一格一子任务，状态色区分', async () => {
    const p = store.addProject({ name: '网格项目', type: '工作' })
    store.addSubTask({ projectId: p.id, name: '开题' })
    store.addSubTask({ projectId: p.id, name: '写作', status: 'doing' })
    const s3 = store.addSubTask({ projectId: p.id, name: '排版' })
    store.cycleSubTaskStatus(s3.id)
    store.cycleSubTaskStatus(s3.id) // done
    const { w } = await mountDetail(p.id)
    await nextTick()
    const cells = w.findAll('.sub-cell')
    expect(cells).toHaveLength(3)
    expect(w.findAll('.st-todo')).toHaveLength(1)
    expect(w.findAll('.st-doing')).toHaveLength(1)
    expect(w.findAll('.st-done')).toHaveLength(1)
    expect(w.text()).toContain('1/3')
    expect(w.text()).toContain('33%')
    w.unmount()
  })

  it('格子状态循环按钮：未开始→进行中→已完成', async () => {
    const p = store.addProject({ name: 'P' })
    const s = store.addSubTask({ projectId: p.id, name: '任务' })
    const { w } = await mountDetail(p.id)
    await nextTick()
    await w.find('.cycle-btn').trigger('click')
    expect(store.state.projectSubTasks.find((x) => x.id === s.id).status).toBe('doing')
    await w.find('.cycle-btn').trigger('click')
    expect(store.state.projectSubTasks.find((x) => x.id === s.id).status).toBe('done')
    w.unmount()
  })

  it('pin 开关切换子任务放入首页', async () => {
    const p = store.addProject({ name: 'P' })
    const s = store.addSubTask({ projectId: p.id, name: '任务' })
    const { w } = await mountDetail(p.id)
    await nextTick()
    const pin = w.find('.pin-mini')
    expect(pin.classes()).not.toContain('on')
    await pin.trigger('click')
    expect(store.state.projectSubTasks.find((x) => x.id === s.id).onHome).toBe(true)
    expect(w.find('.pin-mini').classes()).toContain('on')
    w.unmount()
  })

  it('全部子任务完成后出现归档按钮并归档', async () => {
    const p = store.addProject({ name: 'P' })
    const s1 = store.addSubTask({ projectId: p.id, name: 'a' })
    const s2 = store.addSubTask({ projectId: p.id, name: 'b' })
    store.cycleSubTaskStatus(s1.id)
    store.cycleSubTaskStatus(s1.id)
    store.cycleSubTaskStatus(s2.id)
    store.cycleSubTaskStatus(s2.id)
    mount(ConfirmDialog)
    const { w } = await mountDetail(p.id)
    await nextTick()
    const archiveBtn = w.findAll('button').find((b) => b.text().includes('归档项目'))
    expect(archiveBtn).toBeTruthy()
    await archiveBtn.trigger('click')
    await nextTick()
    settleConfirm(true)
    await new Promise((r) => setTimeout(r, 10))
    expect(store.state.projects.find((x) => x.id === p.id).completed).toBe(true)
    w.unmount()
  })

  it('网格/列表切换与状态筛选', async () => {
    const p = store.addProject({ name: 'P' })
    store.addSubTask({ projectId: p.id, name: '未开始任务' })
    const doneSub = store.addSubTask({ projectId: p.id, name: '完成任务' })
    store.cycleSubTaskStatus(doneSub.id)
    store.cycleSubTaskStatus(doneSub.id)
    const { w } = await mountDetail(p.id)
    await nextTick()
    const segs = w.findAll('.seg-item')
    await segs[1].trigger('click') // 列表
    expect(w.find('.list').exists()).toBe(true)
    // 筛选已完成
    const selects = w.findAll('select')
    await selects[0].setValue('done')
    expect(w.findAll('.list-row')).toHaveLength(1)
    expect(w.text()).toContain('完成任务')
    expect(w.text()).not.toContain('未开始任务')
    w.unmount()
  })

  it('新建子任务按钮直接创建空子任务并打开编辑抽屉', async () => {
    const p = store.addProject({ name: 'P' })
    const { w } = await mountDetail(p.id)
    await nextTick()
    const btns = w.findAll('button')
    const addBtn = btns.find((b) => b.text().includes('新建子任务'))
    await addBtn.trigger('click')
    await nextTick()
    expect(store.state.projectSubTasks).toHaveLength(1)
    const drawer = document.body.querySelector('.drawer-panel')
    expect(drawer).toBeTruthy()
    w.unmount()
  })
})

describe('SubTaskDrawer', () => {
  it('设置精确到秒的时限并写入 store', async () => {
    const p = store.addProject({ name: 'P' })
    const s = store.addSubTask({ projectId: p.id, name: '子' })
    const w = mount(SubTaskDrawer, { props: { open: true, subId: s.id } })
    await nextTick()
    const dateInput = document.body.querySelector('.drawer-panel input[type="date"]')
    const timeInput = document.body.querySelector('.drawer-panel input[type="time"]')
    dateInput.value = '2026-09-05'
    dateInput.dispatchEvent(new Event('change'))
    await nextTick()
    timeInput.value = '18:20:45'
    timeInput.dispatchEvent(new Event('change'))
    await nextTick()
    expect(store.state.projectSubTasks.find((x) => x.id === s.id).dueAt).toBe(parseDateTimeStr('2026-09-05 18:20:45'))
    w.unmount()
  })

  it('onHome 开关直接写入 store', async () => {
    const p = store.addProject({ name: 'P' })
    const s = store.addSubTask({ projectId: p.id, name: '子' })
    const w = mount(SubTaskDrawer, { props: { open: true, subId: s.id } })
    await nextTick()
    const sw = document.body.querySelector('.drawer-panel .switch')
    sw.click()
    await nextTick()
    expect(store.state.projectSubTasks.find((x) => x.id === s.id).onHome).toBe(true)
    w.unmount()
  })
})
