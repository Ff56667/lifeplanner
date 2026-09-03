export const DEFAULT_PALETTE = 'ink'
export const DEFAULT_MODE = 'light'
export const DEFAULT_STYLE = 'neomin'

// Neo-minimalism · 三套 muted·monochromatic 主题（同色系不同阶，Postal 柔和质感）
const PAL = [
  {
    id: 'ink', name: '墨灰',
    primary: '#E9E7E0', deep: '#37352F', accent: '#6B6961', adeep: '#37352F',
    bg: '#FAF9F7', text: '#37352F', dim: '#9B9891', card: '#FFFFFF', line: '#ECE9E4',
    success: '#6E8B6C', danger: '#A6605A', warn: '#A98B47',
  },
  {
    id: 'fog', name: '雾蓝',
    primary: '#E4EBF0', deep: '#32475C', accent: '#61788E', adeep: '#2E4152',
    bg: '#F4F7FA', text: '#31414F', dim: '#8190A0', card: '#FFFFFF', line: '#E4E9EF',
    success: '#64877A', danger: '#A4685E', warn: '#A38A55',
  },
  {
    id: 'moss', name: '苔绿',
    primary: '#E6EADD', deep: '#4A5340', accent: '#6C7360', adeep: '#3A4132',
    bg: '#F7F8F3', text: '#41473C', dim: '#8B9184', card: '#FFFFFF', line: '#E9EBE1',
    success: '#748B63', danger: '#A07C5B', warn: '#9C8B46',
  },
]

export const PALETTE_LIST = PAL.map((p) => ({ id: p.id, name: p.name, primary: p.primary, accent: p.accent }))

const VAR_KEYS = ['primary', 'primaryDeep', 'accent', 'accentDeep', 'bg', 'card', 'text', 'textDim', 'line', 'success', 'danger', 'warn']

export function getPalette(id) {
  return PAL.find((p) => p.id === id) || PAL[0]
}

export function themeVars(paletteId, mode = 'light') {
  const p = getPalette(paletteId)
  const v = {
    primary: p.primary,
    primaryDeep: p.deep,
    accent: p.accent,
    accentDeep: p.adeep,
    bg: p.bg,
    card: p.card,
    text: p.text,
    textDim: p.dim,
    line: p.line,
    success: p.success,
    danger: p.danger,
    warn: p.warn,
  }
  if (mode === 'dark') {
    v.bg = '#0D0F13'
    v.card = '#171B20'
    v.text = '#E7E9E6'
    v.textDim = '#8C918C'
    v.line = 'rgba(255,255,255,0.11)'
    v.primary = mix(p.primary, 28)
    v.primaryDeep = mix(p.deep, 64)
    v.accent = mix(p.accent, 55)
    v.accentDeep = mix(p.adeep, 70)
    v.success = mix(p.success, 52)
    v.danger = mix(p.danger, 55)
    v.warn = mix(p.warn, 58)
  }
  return v
}

function mix(hex, amount) {
  return `color-mix(in srgb, ${hex} ${amount}%, #ffffff)`
}

const PREF = { primary: '--primary', primaryDeep: '--primary-deep', accent: '--accent', accentDeep: '--accent-deep', bg: '--bg', card: '--card', text: '--text', textDim: '--text-dim', line: '--line', success: '--success', danger: '--danger', warn: '--warn' }

export function applyTheme(paletteId = DEFAULT_PALETTE, opts = {}) {
  const mode = opts.mode || DEFAULT_MODE
  const style = opts.style || DEFAULT_STYLE
  const v = themeVars(paletteId, mode)
  const root = document.documentElement
  for (const key of VAR_KEYS) root.style.setProperty(PREF[key], v[key])
  root.dataset.mode = mode
  root.classList.remove('style-glass', 'style-dopamine', 'style-nature', 'style-neomin')
  root.classList.add('style-' + style)
}

export const TAG_COLORS = ['#E11D48', '#F97316', '#F59E0B', '#10B981', '#0EA5E9', '#6366F1', '#8B5CF6', '#EC4899', '#64748B']
