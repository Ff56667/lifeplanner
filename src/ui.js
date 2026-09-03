import { reactive } from 'vue'

export const confirmState = reactive({
  visible: false,
  title: '请确认',
  message: '',
  detail: '',
  okText: '确定',
  danger: false,
  resolve: null,
})

export function askConfirm({ title = '请确认', message = '', detail = '', okText = '确定', danger = false } = {}) {
  return new Promise((resolve) => {
    confirmState.title = title
    confirmState.message = message
    confirmState.detail = detail
    confirmState.okText = okText
    confirmState.danger = danger
    confirmState.resolve = resolve
    confirmState.visible = true
  })
}

export function settleConfirm(ok) {
  confirmState.visible = false
  if (confirmState.resolve) {
    confirmState.resolve(ok)
    confirmState.resolve = null
  }
}

export const toastState = reactive({
  visible: false,
  message: '',
  kind: 'ok',
  timer: null,
})

export function showToast(message, kind = 'ok', ms = 1800) {
  toastState.message = message
  toastState.kind = kind
  toastState.visible = true
  clearTimeout(toastState.timer)
  toastState.timer = setTimeout(() => {
    toastState.visible = false
  }, ms)
}
