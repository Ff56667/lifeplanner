<template>
  <div class="reviews-view">
    <div class="toolbar card">
      <div class="row-between wrap gap8">
        <SegControl :model-value="type" :options="typeOptions" @update:model-value="type = $event" />
        <button type="button" class="btn btn-primary" @click="openCreate">
          <Icon name="plus" :size="16" /> {{ createLabel }}
        </button>
      </div>
    </div>

    <template v-if="list.length">
      <ReviewCard
        v-for="r in list"
        :key="r.id"
        :review="r"
        @edit="openEdit"
        @remove="removeReview"
      />
    </template>
    <EmptyState v-else icon="book" text="还没有{{ type === 'day' ? '每日精力复盘' : PERIOD_TYPE_LABEL[type] }}" :hint="type === 'day' ? '按 5 张卡片记录今天，自动算出精力得分与今晚安排' : '定期回顾，把经验沉淀下来'">
      <button type="button" class="btn btn-primary" style="margin-top: 14px" @click="openCreate">
        <Icon name="plus" :size="16" /> {{ createLabel }}
      </button>
    </EmptyState>

    <!-- 每日精力复盘：全屏闪卡式翻页（自带全屏布局，不套弹层） -->
    <EnergyReviewWizard
      v-if="form.open && form.wizard"
      :review="form.review"
      @close="form.open = false"
      @saved="form.open = false"
    />

    <BaseModal v-if="form.open && !form.wizard" :open="true" :title="modalTitle" @close="form.open = false">
      <ReviewFormModal
        :review="form.review"
        :default-type="type"
        @close="form.open = false"
        @saved="form.open = false"
      />
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { store } from '../store.js'
import { reviewsFor } from '../selectors.js'
import { PERIOD_TYPES, PERIOD_TYPE_LABEL } from '../utils/date.js'
import { askConfirm, showToast } from '../ui.js'
import Icon from '../components/ui/Icon.vue'
import SegControl from '../components/ui/SegControl.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import BaseModal from '../components/ui/BaseModal.vue'
import ReviewCard from '../components/review/ReviewCard.vue'
import ReviewFormModal from '../components/review/ReviewFormModal.vue'
import EnergyReviewWizard from '../components/review/EnergyReviewWizard.vue'

const type = ref('day')
const form = ref({ open: false, review: null, wizard: false })

const typeOptions = PERIOD_TYPES.map((t) => ({ label: t === 'day' ? '每日精力复盘' : PERIOD_TYPE_LABEL[t], value: t }))

// 日复盘已改版为「每日精力复盘」卡片式流程
const createLabel = computed(() => (type.value === 'day' ? '写每日精力复盘' : '写' + PERIOD_TYPE_LABEL[type.value]))
const modalTitle = computed(() => {
  if (form.value.wizard) return (form.value.review ? '编辑' : '写') + '每日精力复盘'
  return form.value.review ? '编辑' + PERIOD_TYPE_LABEL[form.value.review.type] : '写' + PERIOD_TYPE_LABEL[type.value]
})

const list = computed(() => reviewsFor(store.state, type.value))

function openCreate() {
  // 只有每日复盘走卡片式精力复盘向导（周/月/年/五年复盘保持原表单）
  form.value = { open: true, review: null, wizard: type.value === 'day' }
}

function openEdit(review) {
  form.value = { open: true, review, wizard: review.type === 'day' && !!review.energy }
}

async function removeReview(review) {
  const ok = await askConfirm({
    title: '删除复盘',
    message: `确定删除这条${PERIOD_TYPE_LABEL[review.type]}吗？内容将无法恢复。`,
    danger: true,
    okText: '删除',
  })
  if (!ok) return
  store.deleteReview(review.id)
  showToast('已删除')
}
</script>

<style scoped>
.reviews-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar {
  padding: 12px;
}


.wrap {
  flex-wrap: wrap;
}
</style>
