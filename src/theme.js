export const DEFAULT_PALETTE = 'mint'
export const DEFAULT_MODE = 'light'
export const DEFAULT_STYLE = 'glass'

export const STYLE_LIST = [
  { id: 'glass', name: '玻璃拟态', desc: '通透模糊质感' },
  { id: 'dopamine', name: '多巴胺', desc: '明亮多彩活力' },
  { id: 'nature', name: '自然主义', desc: '柔和大地植物感' },
]

// 每套配色只定义“基调”变量，深色模式由 themeVars 统一推导（低成本、观感统一）
const PAL = [
  { id: 'mint', name: '薄荷', primary: '#9DE6D6', deep: '#0F766E', accent: '#B4204F', adeep: '#8C1D42', bg: '#F4FAF8', text: '#1F2937', dim: '#6B7280' },
  { id: 'aqua', name: '青橙', primary: '#5CE1C6', deep: '#0E9384', accent: '#FF944D', adeep: '#C2410C', bg: '#F1FAF7', text: '#1F2937', dim: '#6B7280' },
  { id: 'lavender', name: '淡紫', primary: '#B5E6D6', deep: '#2F9E84', accent: '#CAA6DF', adeep: '#7C3AED', bg: '#F5FBF7', text: '#1F2937', dim: '#6B7280' },
  { id: 'sage', name: '棕绿', primary: '#D6F2E6', deep: '#3D8E73', accent: '#5C473E', adeep: '#3E2E28', bg: '#FAFCF8', text: '#292524', dim: '#78716C' },
  { id: 'teal', name: '青蓝', primary: '#5CDBD3', deep: '#0D9488', accent: '#1E95B4', adeep: '#155E75', bg: '#F0FAF9', text: '#1F2937', dim: '#6B7280' },
  { id: 'peach', name: '蜜桃', primary: '#FFD9AE', deep: '#C2571B', accent: '#E8447C', adeep: '#A1184F', bg: '#FFF7F0', text: '#3B2A1D', dim: '#8A7766' },
  { id: 'sky', name: '晴蓝', primary: '#A9D9FF', deep: '#0B6BCB', accent: '#FF8A5C', adeep: '#C2410C', bg: '#F2F9FF', text: '#1E2B38', dim: '#64748B' },
  { id: 'berry', name: '莓紫', primary: '#F6C8DA', deep: '#9D174D', accent: '#7A5CF0', adeep: '#4C1D95', bg: '#FDF6FA', text: '#2A2030', dim: '#7A6A7E' },
]

export const PALETTE_LIST = PAL.map((p) => ({ id: p.id, name: p.name, primary: p.primary, accent: p.accent }))

const VAR_KEYS = ['primary', 'primaryDeep', 'accent', 'accentDeep', 'bg', 'card', 'text', 'textDim', 'line', 'success', 'danger', 'warn']
const COMMON = { card: '#FFFFFF', line: '#E5E7EB', success: '#16A34A', danger: '#DC2626', warn: '#EA580C' }

export function getPalette(id) {
  return PAL.find((p) => p.id === id) || PAL[0]
}

function mixWithWhite(hex, amount) {
  return `color-mix(in srgb, ${hex} ${amount}%, #ffffff)`
}

export function themeVars(paletteId, mode = 'light') {
  const p = getPalette(paletteId)
  const v = {
    primary: p.primary,
    primaryDeep: p.deep,
    accent: p.accent,
    accentDeep: p.adeep,
    bg: p.bg,
    card: COMMON.card,
    text: p.text,
    textDim: p.dim,
    line: COMMON.line,
    success: COMMON.success,
    danger: COMMON.danger,
    warn: COMMON.warn,
  }
  if (mode === 'dark') {
    v.bg = '#0B0E13'
    v.card = '#151A21'
    v.text = '#E8EDF4'
    v.textDim = '#8A95A3'
    v.line = 'rgba(255,255,255,0.13)'
    v.primaryDeep = mixWithWhite(p.primary, 55)
    v.accentDeep = mixWithWhite(p.accent, 55)
    v.success = mixWithWhite('#16A34A', 45)
    v.danger = mixWithWhite('#DC2626', 45)
    v.warn = mixWithWhite('#EA580C', 45)
  }
  return v
}

const PREF = { primary: '--primary', primaryDeep: '--primary-deep', accent: '--accent', accentDeep: '--accent-deep', bg: '--bg', card: '--card', text: '--text', textDim: '--text-dim', line: '--line', success: '--success', danger: '--danger', warn: '--warn' }

export function applyTheme(paletteId = DEFAULT_PALETTE, opts = {}) {
  const mode = opts.mode || DEFAULT_MODE
  const style = opts.style || DEFAULT_STYLE
  const v = themeVars(paletteId, mode)
  const root = document.documentElement
  for (const key of VAR_KEYS) root.style.setProperty(PREF[key], v[key])
  root.dataset.mode = mode
  root.classList.remove('style-glass', 'style-dopamine', 'style-nature')
  root.classList.add('style-' + style)
}

export function styleOfPalette(id) {
  return PALETTE_LIST.find((p) => p.id === id)
}

export const TAG_COLORS = ['#E11D48', '#F97316', '#F59E0B', '#10B981', '#0EA5E9', '#6366F1', '#8B5CF6', '#EC4899', '#64748B']
