<template>
  <div class="bp-tl card">
    <div class="tl-toolbar row-between">
      <div class="row gap6">
        <button type="button" class="tl-btn" title="往更早拖动" @click="shift(-1)">
          <Icon name="chevronLeft" :size="14" />
        </button>
        <button type="button" class="tl-btn" title="回到当前半年" @click="goNow">
          <Icon name="pin" :size="13" /> 现在
        </button>
        <button type="button" class="tl-btn" title="往更远拖动" @click="shift(1)">
          <Icon name="chevronRight" :size="14" />
        </button>
      </div>
      <span class="muted mini">以半年为格 · 可左右拖动 / 滚轮平移</span>
    </div>

    <div ref="scrollRef" class="tl-scroll" @pointerdown="startDrag" @pointermove="onDrag" @pointerup="endDrag" @pointercancel="endDrag" @wheel.prevent="onWheel">
      <div class="tl-track">
        <div v-for="h in halves" :key="h.idx" class="hl-col">
          <div class="hl-head" :class="{ now: h.idx === nowHalfIdx }">
            <span class="yr">{{ h.year }}</span>
            <span class="half" :class="{ now: h.idx === nowHalfIdx }">{{ h.half === 0 ? '上半年' : '下半年' }}</span>
          </div>
          <div class="hl-cell">
            <button
              v-for="b in h.items"
              :key="b.id"
              type="button"
              class="bp-tile"
              :class="'st-' + b.status"
              :title="rangeText(b)"
              @click="openTile(b)"
            >
              <i class="dim-dot" :style="{ background: colorOf(b) }" />
              <span class="tile-title">{{ b.title }}</span>
              <span class="tile-date">{{ endDateLabel(b) }}</span>
            </button>
            <p v-if="!h.items.length" class="hl-empty" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { store } from '../../store.js'
import { goalStart, goalEnd, dimColor } from '../../blueprintMeta.js'
import { fmtDate } from '../../utils/date.js'
import Icon from '../ui/Icon.vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
})
const emit = defineEmits(['open'])

const HALF_W = 150 // 每半年的列宽
const scrollRef = ref(null)

function halfIdxOf(ts) {
  const d = new Date(ts)
  return d.getFullYear() * 2 + (d.getMonth() < 6 ? 0 : 1)
}
function halfStart(idx) {
  const y = Math.floor(idx / 2)
  return new Date(y, (idx % 2) * 6, 1).getTime()
}
const nowHalfIdx = halfIdxOf(Date.now())

const ends = computed(() => props.items.map((b) => goalEnd(b)).filter((t) => t != null))
const halves = computed(() => {
  let min = nowHalfIdx - 1
  let max = nowHalfIdx + 1
  for (const ts of ends.value) {
    const i = halfIdxOf(ts)
    if (i < min) min = i
    if (i > max) max = i
  }
  const out = []
  for (let i = min; i <= max; i++) {
    const y = Math.floor(i / 2)
    out.push({
      idx: i,
      year: y,
      half: i % 2,
      items: props.items
        .filter((b) => {
          const e = goalEnd(b)
          return e != null && halfIdxOf(e) === i
        })
        .sort((a, b) => goalEnd(a) - goalEnd(b)),
    })
  }
  return out
})

function endDateLabel(b) {
  const s = goalStart(b)
  const e = goalEnd(b)
  if (e == null) return ''
  if (s != null) return `${fmtDate(s).slice(5)} ~ ${fmtDate(e).slice(5)}`
  return `${fmtDate(e)} 前`
}
function rangeText(b) {
  const s = goalStart(b)
  const e = goalEnd(b)
  const parts = []
  if (e != null) parts.push(s != null ? `${fmtDate(s)} ~ ${fmtDate(e)}` : `${fmtDate(e)} 前`)
  if (b.goalText) parts.push(b.goalText)
  return parts.join(' · ')
}
function colorOf(b) {
  return b.dimension ? dimColor(b.dimension, store.state.settings.blueprintDims) : '#9ca3af'
}
function openTile(b) {
  if (dragState.moved > 8) return // 拖动浏览时不触发打开
  emit('open', b.id)
}

function scrollToIdx(idx) {
  const el = scrollRef.value
  if (!el) return
  const pos = halves.value.findIndex((h) => h.idx === idx)
  if (pos < 0) return
  el.scrollLeft = Math.max(0, pos * HALF_W - el.clientWidth / 2 + HALF_W / 2)
}

const dragState = { x: 0, sl: 0, moved: 0 }
function startDrag(e) {
  dragState.x = e.clientX
  dragState.sl = scrollRef.value ? scrollRef.value.scrollLeft : 0
  dragState.moved = 0
}
function onDrag(e) {
  const el = scrollRef.value
  if (!el || dragState.x == null) return
  const dx = e.clientX - dragState.x
  el.scrollLeft = dragState.sl - dx
  dragState.moved = Math.max(dragState.moved, Math.abs(dx))
  e.preventDefault()
}
function endDrag() {
  dragState.x = null
}
function shift(dir) {
  const el = scrollRef.value
  if (!el) return
  el.scrollLeft += dir * Math.round(el.clientWidth * 0.8)
}
function goNow() {
  scrollToIdx(nowHalfIdx)
}
function onWheel(e) {
  const el = scrollRef.value
  if (!el) return
  el.scrollLeft += e.deltaY || e.deltaX
}

watch(halves, () => goNow(), { deep: false })
onMounted(() => {
  goNow()
})
</script>

<style scoped>
.bp-tl {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tl-toolbar {
  align-items: center;
}

.tl-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--panel);
  color: var(--muted);
}

.tl-scroll {
  overflow-x: auto;
  cursor: grab;
  padding-bottom: 4px;
  touch-action: pan-y;
  -webkit-overflow-scrolling: touch;
}

.tl-scroll:active {
  cursor: grabbing;
}

.tl-track {
  display: inline-flex;
  gap: 2px;
  min-width: max-content;
}

.hl-col {
  width: 150px;
  flex: none;
  display: flex;
  flex-direction: column;
}

.hl-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 6px 0 8px;
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

.hl-head.now {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}

.yr {
  font-size: 12px;
  font-weight: 800;
}

.half {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--muted);
  padding: 1px 8px;
  border-radius: 999px;
}

.half.now {
  color: var(--accent-deep);
  background: color-mix(in srgb, var(--accent) 16%, transparent);
}

.hl-cell {
  flex: 1;
  min-height: 150px;
  border: 1px dashed var(--line);
  border-top: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 6px 10px;
  background: color-mix(in srgb, var(--bg) 40%, transparent);
}

.bp-tile {
  display: flex;
  flex-direction: column;
  gap: 3px;
  text-align: left;
  padding: 7px 8px;
  border-radius: 9px;
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  width: 100%;
}

.bp-tile .dim-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
}

.tile-title {
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.tile-date {
  font-size: 10.5px;
  color: var(--muted);
}

.bp-tile.st-paused {
  opacity: 0.55;
}

.bp-tile.st-done {
  opacity: 0.6;
}

.bp-tile.st-done .tile-title {
  text-decoration: line-through;
}

.hl-empty {
  margin: 0;
  flex: 1;
}
</style>
