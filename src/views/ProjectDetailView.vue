<template>
  <div v-if="project" class="detail-view">
    <header class="head-card card">
      <div class="row-between wrap gap8">
        <div>
          <div class="row gap8">
            <span class="type-badge" :class="project.type === '工作' ? 'work' : 'study'">{{ project.type }}</span>
            <span v-if="isOverdue" class="late">已逾期</span>
            <span v-if="project.completed" class="done-chip">已完成</span>
          </div>
          <h2 class="p-name">{{ project.name }}</h2>
          <p v-if="project.desc" class="p-desc">{{ project.desc }}</p>
        </div>
        <div class="row gap6 actions">
          <button type="button" class="btn btn-outline btn-sm" @click="openEdit">
            <Icon name="edit" :size="13" /> 编辑
          </button>
          <button v-if="stats.allDone && !project.completed" type="button" class="btn btn-primary btn-sm" @click="doArchive">
            <Icon name="check" :size="13" /> 归档项目
          </button>
          <button v-if="project.completed" type="button" class="btn btn-outline btn-sm" @click="reopenProject">
            <Icon name="refresh" :size="13" /> 重新打开
          </button>
          <button type="button" class="icon-btn danger" title="删除项目" @click="doDelete">
            <Icon name="trash" :size="16" />
          </button>
        </div>
      </div>

      <div class="meta-row row gap12 wrap">
        <span class="muted">{{ progressText }}</span>
        <span v-if="project.totalWorkload > 0 && project.progressMode !== 'hours'" class="muted">总工作量 {{ project.totalWorkload }}{{ project.workloadUnit }}</span>
        <span v-if="project.deadline" class="due-text" :class="{ late: isOverdue }">{{ deadlineText(project.deadline) }}</span>
        <TagChips :tag-ids="project.tagIds" />
      </div>

      <div class="row gap8 progress-row">
        <ProgressBar :value="stats.pct" />
        <span class="pct">{{ stats.pct }}%</span>
      </div>
    </header>

    <div class="toolbar card">
      <div class="row-between wrap gap8">
        <SegControl :model-value="viewMode" :options="viewOptions" @update:model-value="viewMode = $event" />
        <button type="button" class="btn btn-primary btn-sm" @click="openAddSub">
          <Icon name="plus" :size="15" /> 新建子任务
        </button>
      </div>
      <div class="row gap8 filter-row">
        <select v-model="statusFilter" class="select select-sm">
          <option value="all">全部状态</option>
          <option value="todo">未开始</option>
          <option value="doing">进行中</option>
          <option value="done">已完成</option>
        </select>
        <select v-model="tagFilter" class="select select-sm">
          <option value="">全部标签</option>
          <option v-for="tg in store.state.tags" :key="tg.id" :value="tg.id">{{ tg.name }}</option>
        </select>
        <span class="muted count">{{ filteredSubs.length }} 个子任务</span>
      </div>
    </div>

    <EmptyState v-if="!store.state.projectSubTasks.some((s) => s.projectId === project.id)" icon="layers" text="还没有子任务" hint="把项目拆成最小可执行单元，一格一个">
      <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="openAddSub">
        <Icon name="plus" :size="16" /> 添加第一个子任务
      </button>
    </EmptyState>
    <EmptyState v-else-if="!filteredSubs.length" icon="search" text="没有匹配的子任务" hint="调整筛选条件试试" />

    <div v-if="viewMode === 'grid'" class="grid">
      <button
        v-for="s in filteredSubs"
        :key="s.id"
        type="button"
        class="sub-cell card"
        :class="'st-' + s.status"
        @click="openSub(s.id)"
      >
        <span class="status-bar" />
        <div class="row-between">
          <span class="status-text">{{ statusText(s.status) }}</span>
          <button
            type="button"
            class="mini cycle-btn"
            :title="'点击切换：' + nextStatusText(s.status)"
            @click.stop="store.cycleSubTaskStatus(s.id)"
          >
            <Icon name="refresh" :size="12" />
          </button>
        </div>
        <div class="cell-name" :class="{ done: s.status === 'done' }">{{ s.name }}</div>
        <div class="row gap6 cell-meta">
          <span v-if="s.dueAt" class="due-mini" :class="{ late: isSubLate(s) }">{{ fmtDateTime(s.dueAt) }}</span>
        </div>
        <div class="row-between cell-foot">
          <div class="row gap4 wrap">
            <TagChips :tag-ids="s.tagIds" />
          </div>
          <div class="row gap4">
            <span
              class="pin-mini"
              :class="{ on: s.onHome }"
              :title="s.onHome ? '已展示在首页' : '展示在首页'"
              @click.stop="store.setSubTaskOnHome(s.id, !s.onHome)"
            >
              <Icon name="pin" :size="13" />
            </span>
            <span class="focus-mini" title="开始专注" @click.stop="focusSub(s)">
              <Icon name="clock" :size="13" />
            </span>
          </div>
        </div>
      </button>
    </div>

    <div v-else class="list card">
      <div v-for="s in filteredSubs" :key="s.id" class="list-row" :class="'st-' + s.status" @click="openSub(s.id)">
        <button type="button" class="check" :class="{ on: s.status === 'done' }" @click.stop="store.cycleSubTaskStatus(s.id)">
          <Icon v-if="s.status === 'done'" name="check" :size="12" />
        </button>
        <div class="row gap6 list-main">
          <span class="status-dot" />
          <span class="list-name" :class="{ done: s.status === 'done' }">{{ s.name }}</span>
          <span v-if="s.dueAt" class="due-mini" :class="{ late: isSubLate(s) }">{{ fmtDateTime(s.dueAt) }}</span>
          <TagChips :tag-ids="s.tagIds" />
        </div>
        <div class="row gap6">
          <span class="pin-mini" :class="{ on: s.onHome }" @click.stop="store.setSubTaskOnHome(s.id, !s.onHome)">
            <Icon name="pin" :size="14" />
          </span>
          <span class="focus-mini" @click.stop="focusSub(s)">
            <Icon name="clock" :size="14" />
          </span>
        </div>
      </div>
    </div>

    <BaseModal :open="editOpen" :title="formProject ? '编辑项目' : '新建项目'" @close="editOpen = false">
      <ProjectFormModal v-if="editOpen" :project="formProject" @close="editOpen = false" @saved="editOpen = false" />
    </BaseModal>

    <SubTaskDrawer :open="subId != null" :sub-id="subId" @close="subId = null" />
  </div>

  <EmptyState v-else icon="briefcase" text="项目不存在或已删除" hint="返回项目列表看看">
    <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="router.push('/projects')">返回项目</button>
  </EmptyState>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { store } from '../store.js'
import { projectSubTasks, projectStats, projectById, subTaskOverdue, projectOverdue, projectProgressText } from '../selectors.js'
import { fmtDateTime } from '../utils/date.js'
import { deadlineText } from '../format.js'
import { askConfirm, showToast } from '../ui.js'
import Icon from '../components/ui/Icon.vue'
import SegControl from '../components/ui/SegControl.vue'
import ProgressBar from '../components/ui/ProgressBar.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import BaseModal from '../components/ui/BaseModal.vue'
import TagChips from '../components/ui/TagChips.vue'
import ProjectFormModal from '../components/project/ProjectFormModal.vue'
import SubTaskDrawer from '../components/project/SubTaskDrawer.vue'

const route = useRoute()
const router = useRouter()

const project = computed(() => projectById(store.state, route.params.id))
const stats = computed(() => (project.value ? projectStats(store.state, project.value.id) : { done: 0, total: 0, pct: 0, allDone: false }))
const progressText = computed(() => (project.value ? projectProgressText(store.state, project.value.id) : ''))
const isOverdue = computed(() => (project.value ? projectOverdue(project.value, Date.now()) : false))

const viewMode = ref('grid')
const statusFilter = ref('all')
const tagFilter = ref('')
const editOpen = ref(false)
const formProject = ref(null)
const subId = ref(null)

const viewOptions = [
  { label: '网格', value: 'grid' },
  { label: '列表', value: 'list' },
]

const filteredSubs = computed(() => {
  if (!project.value) return []
  let list = projectSubTasks(store.state, project.value.id)
  if (statusFilter.value !== 'all') list = list.filter((s) => s.status === statusFilter.value)
  if (tagFilter.value) list = list.filter((s) => (s.tagIds || []).includes(tagFilter.value))
  return list
})

const STATUS_TEXT = { todo: '未开始', doing: '进行中', done: '已完成' }
const NEXT_TEXT = { todo: '进行中', doing: '已完成', done: '未开始' }

function statusText(s) {
  return STATUS_TEXT[s] || s
}

function nextStatusText(s) {
  return NEXT_TEXT[s] || ''
}

function isSubLate(s) {
  return subTaskOverdue(s, Date.now())
}

function openSub(id) {
  subId.value = id
}

function focusSub(s) {
  store.openFocus({ mode: 'pomodoro', targetType: 'projectSub', targetId: s.id })
}

function openAddSub() {
  const p = store.addSubTask({ projectId: project.value.id, name: '' })
  subId.value = p.id
}

function openEdit() {
  formProject.value = project.value
  editOpen.value = true
}

async function doArchive() {
  const ok = await askConfirm({ title: '归档项目', message: `「${project.value.name}」的全部子任务已完成，归档该项目？` })
  if (!ok) return
  store.archiveProject(project.value.id)
  showToast('项目已归档')
}

function reopenProject() {
  store.updateProject(project.value.id, { completed: false, completedAt: null })
  showToast('项目已重新打开')
}

async function doDelete() {
  const n = stats.value.total
  const ok = await askConfirm({
    title: '删除项目',
    message: `确定删除「${project.value.name}」吗？`,
    detail: n ? `将同时删除 ${n} 个子任务及它们的专注记录关联。` : '此操作不可恢复。',
    danger: true,
    okText: '删除',
  })
  if (!ok) return
  store.deleteProject(project.value.id)
  showToast('项目已删除')
  router.push('/projects')
}
</script>

<style scoped>
.detail-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wrap {
  flex-wrap: wrap;
}

.type-badge {
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 999px;
}

.type-badge.study {
  background: color-mix(in srgb, var(--primary) 45%, transparent);
  color: var(--primary-deep);
}

.type-badge.work {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent-deep);
}

.late {
  color: var(--danger);
  font-weight: 700;
  font-size: 12.5px;
}

.done-chip {
  color: var(--success);
  font-size: 12.5px;
  font-weight: 700;
}

.p-name {
  margin: 6px 0 0;
  font-size: 20px;
}

.p-desc {
  margin: 4px 0 0;
  color: var(--text-dim);
  font-size: 13.5px;
  white-space: pre-wrap;
}

.actions {
  flex-wrap: wrap;
}

.icon-btn.danger {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 10%, transparent);
}

.meta-row {
  flex-wrap: wrap;
}

.due-text {
  font-size: 13px;
  color: var(--warn);
  font-weight: 600;
}

.due-text.late {
  color: var(--danger);
}

.progress-row {
  gap: 10px;
}

.pct {
  font-size: 14px;
  font-weight: 800;
  color: var(--primary-deep);
}

.toolbar {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.filter-row {
  flex-wrap: wrap;
}

.select-sm {
  width: auto;
  min-width: 100px;
  padding: 5px 10px;
  font-size: 13px;
}

.count {
  margin-left: auto;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 11px;
}

.sub-cell {
  position: relative;
  padding: 12px 12px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.1s ease;
}

.sub-cell:active {
  transform: scale(0.97);
}

.status-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
}

.st-todo .status-bar {
  background: var(--text-dim);
}

.st-doing .status-bar {
  background: var(--primary-deep);
}

.st-done .status-bar {
  background: var(--success);
}

.status-text {
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 700;
}

.st-doing .status-text {
  color: var(--primary-deep);
}

.st-done .status-text {
  color: var(--success);
}

.mini {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  color: var(--text-dim);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cell-name {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-word;
}

.cell-name.done {
  color: var(--text-dim);
  text-decoration: line-through;
}

.cell-meta {
  flex-wrap: wrap;
}

.due-mini {
  font-size: 11px;
  color: var(--text-dim);
}

.due-mini.late {
  color: var(--danger);
  font-weight: 700;
}

.cell-foot {
  border-top: 1px dashed var(--line);
  padding-top: 7px;
}

.pin-mini,
.focus-mini {
  color: var(--text-dim);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
}

.pin-mini.on {
  color: var(--accent-deep);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}

.focus-mini {
  color: var(--accent-deep);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.list {
  overflow: hidden;
}

.list-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}

.list-row:last-child {
  border-bottom: none;
}

.check {
  width: 21px;
  height: 21px;
  border-radius: 50%;
  border: 2px solid var(--line);
  background: var(--card);
  color: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.check.on {
  background: var(--success);
  border-color: var(--success);
  color: #fff;
}

.list-main {
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.status-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--text-dim);
  flex: none;
}

.st-doing .status-dot {
  background: var(--primary-deep);
}

.st-done .status-dot {
  background: var(--success);
}

.list-name {
  font-size: 14.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-name.done {
  color: var(--text-dim);
  text-decoration: line-through;
}
</style>
