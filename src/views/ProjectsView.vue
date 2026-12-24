<template>
  <div class="projects-view">
    <div class="toolbar card">
      <div class="cat-bar">
        <SegControl :model-value="catTab" :options="catOptions" @update:model-value="catTab = $event" />
      </div>
      <div class="row-between gap8 wrap">
        <SegControl :model-value="filter" :options="filterOptions" @update:model-value="filter = $event" />
        <button type="button" class="btn btn-primary" @click="openCreate">
          <Icon name="plus" :size="16" /> 新建项目
        </button>
      </div>
    </div>

    <template v-if="activeList.length">
      <div class="list-area">
        <div class="idx-blocks">
          <section v-for="g in groups" :key="g.letter" :id="`proj-idx-${g.letter}`" class="idx-block">
            <h4 class="idx-letter">
              {{ g.letter }}
              <span class="muted mini idx-count">{{ g.items.length }} 个</span>
            </h4>
            <div class="grid">
        <button
          v-for="p in g.items"
          :key="p.id"
          type="button"
          class="p-card card"
          :class="{ 'bar-card': p.template === 'bar' }"
          @click="router.push(`/projects/${p.id}`)"
        >
          <div class="p-head">
            <button
              type="button"
              class="type-badge cat-badge"
              :style="{ background: catColor(p) }"
              :title="'点击调整分类（当前：' + catLabelOfKey(catOf(p)) + '）'"
              @click.stop="openCatPick(p)"
            >
              {{ catMeta(p).short }}
            </button>
            <span v-if="isOverdue(p)" class="late">已逾期</span>
          </div>
          <h3 class="p-name" :title="p.name">{{ p.name }}</h3>
          <p v-if="p.desc" class="p-desc desc-clamp" :title="p.desc">{{ p.desc }}</p>
          <div class="row gap8 meta-row">
            <span class="muted">{{ progressTextOf(p) }}</span>
            <span v-if="p.totalWorkload > 0 && p.template !== 'bar'" class="muted">{{ p.totalWorkload }}{{ p.workloadUnit }}</span>
            <span v-if="p.deadline" class="due" :class="{ soon: isSoon(p) }">{{ deadlineText(p.deadline) }}</span>
          </div>

          <!-- 项目进度条模板：加大、强对比的进度条 -->
          <template v-if="p.template === 'bar'">
            <div class="bar-prog">
              <div class="bar-track" role="progressbar" :aria-valuenow="statsOf(p).pct">
                <div class="bar-fill" :style="{ width: statsOf(p).pct + '%' }" />
              </div>
              <div class="bar-info">
                <span class="bar-pct">{{ statsOf(p).pct }}%</span>
                <span class="bar-done">{{ progressTextOf(p) }}</span>
                <span class="bar-steps" @click.stop>
                  <span
                    role="button"
                    tabindex="0"
                    class="bar-step"
                    aria-label="减少"
                    title="减少 1"
                    @click.stop="stepBar(p, -1)"
                  >−</span>
                  <span
                    role="button"
                    tabindex="0"
                    class="bar-step"
                    aria-label="增加"
                    title="增加 1"
                    @click.stop="stepBar(p, 1)"
                  >＋</span>
                  <span
                    role="button"
                    tabindex="0"
                    class="bar-step bar-step-text"
                    aria-label="自定义增加进度"
                    title="自定义增加进度"
                    @click.stop="openBarEdit(p)"
                  >自定义</span>
                </span>
              </div>
            </div>
            <div class="p-foot row-between">
              <TagChips v-if="p.tagIds && p.tagIds.length" :tag-ids="p.tagIds" />
            </div>
          </template>
          <template v-else>
            <div class="prog-slot">
              <ProgressBar :value="statsOf(p).pct" />
            </div>
            <div class="p-foot row-between">
              <span class="pct">{{ statsOf(p).pct }}%</span>
              <TagChips :tag-ids="p.tagIds" />
            </div>
          </template>
        </button>
            </div>
          </section>
        </div>

        <!-- 右侧字母索引：点击快速跳转到对应首字母的项目 -->
        <nav class="idx-bar" aria-label="项目字母索引">
          <button
            v-for="l in letters"
            :key="l"
            type="button"
            class="idx-item"
            :class="{ on: activeLetters.includes(l) }"
            :disabled="!activeLetters.includes(l)"
            :title="activeLetters.includes(l) ? `跳到 ${l} 开头的项目` : `没有 ${l} 开头的项目`"
            @click="jumpTo(l)"
          >
            {{ l }}
          </button>
        </nav>
      </div>
    </template>
    <EmptyState v-else-if="!store.state.projects.length" icon="briefcase" text="还没有项目" hint="创建一个学习或工作项目，拆分子任务来推进">
      <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="openCreate">
        <Icon name="plus" :size="16" /> 新建第一个项目
      </button>
    </EmptyState>
    <EmptyState v-else-if="!store.state.projects.filter(inCat).length" icon="briefcase" :text="catLabelOfKey(catTab) + '下还没有项目'" hint="点右上「新建项目」，或把已有项目的分类改到这里">
      <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="openCreate">
        <Icon name="plus" :size="16" /> 新建项目
      </button>
    </EmptyState>
    <EmptyState v-else-if="!archivedList.length" icon="checkCircle" text="该分类没有进行中的项目" hint="全部项目都已完成或归档" />

    <div v-if="archivedList.length" class="archived">
      <button type="button" class="arch-head" @click="archOpen = !archOpen">
        <span>已完成（{{ archivedList.length }}）</span>
        <Icon :name="archOpen ? 'chevronDown' : 'chevronRight'" :size="15" />
      </button>
      <template v-if="archOpen">
        <div class="grid">
          <button v-for="p in archivedList" :key="p.id" type="button" class="p-card card archived-card" @click="router.push(`/projects/${p.id}`)">
            <h3 class="p-name">{{ p.name }}</h3>
            <div class="row gap8 meta-row">
              <span class="muted">{{ progressTextOf(p) }}</span>
              <span class="done-text">已完成</span>
            </div>
          </button>
        </div>
      </template>
    </div>

    <BaseModal :open="barEdit.open" :title="'自定义增加进度 · ' + (barEdit.name || '')" @close="barEdit.open = false">
      <div class="bar-edit">
        <p class="muted mini">
          当前：已完成 {{ barEdit.done }} / {{ barEdit.total || '未设' }} {{ barEdit.unit }}
        </p>
        <div class="row gap6 wrap">
          <button
            v-for="q in barEdit.quicks"
            :key="'bd' + q"
            type="button"
            class="be-chip"
            :class="{ on: Number(barEdit.delta) === q }"
            @click="barEdit.delta = q"
          >
            +{{ q }} {{ barEdit.unit }}
          </button>
          <button
            type="button"
            class="be-chip"
            :class="{ on: Number(barEdit.delta) === -Math.min(...barEdit.quicks) }"
            @click="barEdit.delta = -Math.min(...barEdit.quicks)"
          >
            −{{ Math.min(...barEdit.quicks) }} {{ barEdit.unit }}
          </button>
        </div>
        <div class="row gap6 be-input-row">
          <span class="field-label">增加数量</span>
          <input v-model.number="barEdit.delta" type="number" step="0.5" class="input be-input" aria-label="增加数量" />
          <span class="muted mini">{{ barEdit.unit }}（正数增加，负数减少）</span>
        </div>
        <div class="row gap8 end be-actions">
          <button type="button" class="btn btn-outline btn-sm" @click="barEdit.open = false">取消</button>
          <button type="button" class="btn btn-primary btn-sm" @click="applyBarEdit">确定</button>
        </div>
      </div>
    </BaseModal>

    <BaseModal :open="catPick.open" title="调整项目分类" @close="catPick.open = false">
      <div class="cat-pick">
        <p class="muted cat-pick-tip">{{ catPick.project ? catPick.project.name : '' }}</p>
        <button
          v-for="c in PROJECT_CATS"
          :key="c.key"
          type="button"
          class="cat-opt"
          :class="{ on: catPick.project && catOf(catPick.project) === c.key }"
          @click="setCat(c.key)"
        >
          <i class="cat-dot" :style="{ background: c.color }" />
          <span class="cat-opt-name">{{ c.label }}</span>
          <span class="muted mini">{{ catCount(c.key) }} 个</span>
        </button>
      </div>
    </BaseModal>

    <BaseModal :open="form.open" :title="form.project ? '编辑项目' : '新建项目'" @close="form.open = false">
      <ProjectFormModal v-if="form.open" :open="form.open" :project="form.project" @close="form.open = false" @saved="form.open = false" />
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '../store.js'
import { activeProjects, archivedProjects, projectStats, projectOverdue, projectProgressText } from '../selectors.js'
import { deadlineText } from '../format.js'
import { showToast } from '../ui.js'
import { startOfDayTs, addDaysTs } from '../utils/date.js'
import Icon from '../components/ui/Icon.vue'
import SegControl from '../components/ui/SegControl.vue'
import ProgressBar from '../components/ui/ProgressBar.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import BaseModal from '../components/ui/BaseModal.vue'
import TagChips from '../components/ui/TagChips.vue'
import ProjectFormModal from '../components/project/ProjectFormModal.vue'
import { PROJECT_CATS, catOf, catMeta, catColor, catLabelOfKey } from '../projectMeta.js'
import { INDEX_LETTERS, groupByInitial } from '../projectIndex.js'

const router = useRouter()

const filter = ref('active')
const catTab = ref('study')
const archOpen = ref(false)
const catPick = ref({ open: false, project: null })

const inCat = (p) => catOf(p) === catTab.value
function catCount(key) {
  return store.state.projects.filter((p) => catOf(p) === key).length
}
const catOptions = computed(() =>
  PROJECT_CATS.map((c) => ({ label: `${c.label} ${catCount(c.key)}`, value: c.key }))
)
function openCatPick(p) {
  catPick.value = { open: true, project: p }
}
function setCat(key) {
  if (catPick.value.project) store.updateProject(catPick.value.project.id, { category: key })
  catPick.value.open = false
  showToast('已调整分类')
}
const form = ref({ open: false, project: null })

const filterOptions = [
  { label: '进行中', value: 'active' },
  { label: '已完成', value: 'done' },
  { label: '全部', value: 'all' },
]

const activeList = computed(() => {
  const list = activeProjects(store.state).filter(inCat)
  if (filter.value === 'done') return []
  if (filter.value === 'all') return [...list, ...archivedProjects(store.state).filter(inCat)]
  return list
})

const archivedList = computed(() => archivedProjects(store.state).filter(inCat))

// 按名称首字母排序并分组（同组内也按拼音顺序）
const groups = computed(() => groupByInitial(activeList.value))
const letters = INDEX_LETTERS
const activeLetters = computed(() => groups.value.map((g) => g.letter))

function jumpTo(letter) {
  const el = document.getElementById(`proj-idx-${letter}`)
  if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function statsOf(p) {
  return projectStats(store.state, p.id)
}

// 自定义增加进度（进度条模板）：正数增加、负数减少
const barEdit = ref({ open: false, id: null, name: '', done: 0, total: 0, unit: '个', delta: 1, quicks: [1, 2, 5] })

function openBarEdit(p) {
  const st = statsOf(p)
  const mode = p.progressMode === 'hours' ? 'hours' : 'count'
  const unit = p.workloadUnit || (mode === 'hours' ? '小时' : '个')
  const quicks = mode === 'hours' ? [0.5, 1, 2] : [1, 2, 5]
  barEdit.value = {
    open: true,
    id: p.id,
    name: p.name,
    done: st.progressDone || 0,
    total: st.barTotal || 0,
    unit,
    delta: quicks[0],
    quicks,
  }
}

function applyBarEdit() {
  const e = barEdit.value
  const delta = Number(e.delta) || 0
  if (!e.id || !delta) {
    showToast('请填写要增加的数量', 'err')
    return
  }
  const next = Math.max(0, Math.round(((Number(e.done) || 0) + delta) * 100) / 100)
  store.updateProject(e.id, { progressDone: next })
  showToast(delta > 0 ? `已增加 ${delta} ${e.unit}` : `已减少 ${-delta} ${e.unit}`)
  barEdit.value.open = false
}

// 卡片上直接加减进度（进度条模板）
function stepBar(p, delta) {
  const done = Math.max(0, (Number(p.progressDone) || 0) + delta)
  store.updateProject(p.id, { progressDone: done })
}

function progressTextOf(p) {
  return projectProgressText(store.state, p.id)
}

function isOverdue(p) {
  return projectOverdue(p, Date.now())
}

function isSoon(p) {
  return !isOverdue(p) && p.deadline != null && p.deadline <= addDaysTs(startOfDayTs(Date.now()), 3)
}

function openCreate() {
  form.value = { open: true, project: null }
}
</script>

<style scoped>
.projects-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cat-bar {
  display: flex;
}

.cat-badge {
  border: none;
  color: #fff;
  cursor: pointer;
}

.cat-pick {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cat-pick-tip {
  margin: 0 0 4px;
  font-size: 13px;
}

.cat-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--panel);
  font-size: 14.5px;
  text-align: left;
}

.cat-opt.on {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  font-weight: 700;
}

.cat-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex: none;
}

.cat-opt-name {
  flex: 1;
}

.wrap {
  flex-wrap: wrap;
}

.list-area {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.idx-blocks {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.idx-block {
  scroll-margin-top: 12px;
}

.idx-letter {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 800;
  color: var(--accent-deep);
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.idx-count {
  font-weight: 600;
}

.idx-bar {
  position: sticky;
  top: 10px;
  max-height: 68vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 4px 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--line) 30%, transparent);
  flex: none;
}

.idx-item {
  width: 18px;
  height: 16px;
  line-height: 1;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-dim);
  border-radius: 6px;
  display: grid;
  place-items: center;
}

.idx-item.on {
  color: var(--accent-deep);
  background: color-mix(in srgb, var(--accent) 18%, transparent);
}

.idx-item:disabled {
  opacity: 0.3;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}

.p-card {
  text-align: left;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  cursor: pointer;
  min-width: 0;
  transition: transform 0.1s ease;
}

.p-card:active {
  transform: scale(0.98);
}

.p-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.type-badge {
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 999px;
}



.late {
  font-size: 12px;
  font-weight: 700;
  color: var(--danger);
}

.p-name {
  margin: 0;
  font-size: 16px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.p-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-dim);
  min-width: 0;
  word-break: break-word;
}

.desc-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 项目进度条模板的卡片：底色和描边更突出，进度条放大 */
.p-card.bar-card {
  background: linear-gradient(160deg, color-mix(in srgb, var(--primary) 26%, var(--card)), var(--card) 62%);
  border: 1px solid color-mix(in srgb, var(--primary-deep) 40%, var(--line));
  /* 外围（卡片自身）收紧一点，把空间让给进度条 */
  padding: 9px 10px;
  gap: 4px;
}

/* 进度条卡片里的倒计时 / 截止日期文字小一点 */
.p-card.bar-card .due,
.p-card.bar-card .late {
  font-size: 10.5px;
}

.p-card.bar-card .p-name {
  font-size: 14px;
}

.p-card.bar-card .p-desc {
  font-size: 12px;
}

.p-card.bar-card .meta-row {
  gap: 6px;
}

.bar-prog {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 1px;
}

.bar-track {
  height: 26px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text) 18%, transparent);
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--primary-deep), var(--accent));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-deep) 60%, transparent);
  transition: width 0.3s ease;
}

.bar-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-steps {
  margin-left: auto;
  display: inline-flex;
  gap: 5px;
}

/* 直接在项目卡片上加减（不进入详情） */
.bar-step {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  display: inline-grid;
  place-items: center;
  font-size: 15px;
  font-weight: 800;
  line-height: 1;
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 30%, var(--card));
  border: 1px solid color-mix(in srgb, var(--primary-deep) 45%, var(--line));
  cursor: pointer;
  user-select: none;
}

.bar-step-text {
  width: auto;
  padding: 0 7px;
  font-size: 11px;
  font-weight: 700;
}

.bar-edit {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.be-chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--text-dim);
  font-size: 12px;
  font-weight: 700;
}

.be-chip.on {
  border-color: var(--primary-deep);
  color: var(--primary-deep);
  background: color-mix(in srgb, var(--primary) 25%, var(--card));
}

.be-input-row {
  align-items: center;
}

.be-input {
  width: 96px;
  text-align: center;
}

.be-actions {
  justify-content: flex-end;
}

.bar-step:active {
  background: color-mix(in srgb, var(--primary) 55%, var(--card));
}

.bar-pct {
  font-size: 24px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.5px;
  color: var(--primary-deep);
}

.bar-done {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-dim);
}

.prog-slot {
  display: flex;
  align-items: center;
  min-width: 0;
}

.prog-slot :deep(.progress) {
  flex: 1 1 60px;
  min-width: 60px;
}

.meta-row {
  flex-wrap: wrap;
  min-width: 0;
}

.due {
  font-size: 12.5px;
  color: var(--warn);
  font-weight: 600;
}

.due.soon {
  color: var(--danger);
}

.p-foot {
  gap: 8px;
}

.pct {
  font-size: 13px;
  font-weight: 800;
  color: var(--primary-deep);
}

.done-text {
  font-size: 12px;
  font-weight: 700;
  color: var(--success);
}

.archived {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.arch-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-dim);
  padding: 6px 2px;
}

.archived-card {
  opacity: 0.75;
}
</style>
