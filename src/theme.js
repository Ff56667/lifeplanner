export const DEFAULT_PALETTE = 'ink'
export const DEFAULT_MODE = 'light'
export const DEFAULT_STYLE = 'neomin'

// Neo-minimalism · 三套 muted·monochromatic 主题（同色系不同阶，Postal 柔和质感）
const PAL = [
  {
    id: 'ink', name: '墨灰 · 雾蓝点缀',
    primary: '#EDEBE4', deep: '#4A463F', accent: '#6E8FB0', adeep: '#4C6E93',
    bg: '#FBFAF7', text: '#3F3D38', dim: '#9C988E', card: '#FFFFFF', line: '#EAE7DF',
    success: '#7C8F64', danger: '#B07867', warn: '#B69249',
  },
  {
    id: 'fog', name: '雾蓝 · 天蓝点缀',
    primary: '#DDE7F0', deep: '#3A5878', accent: '#6C9BC2', adeep: '#3D6B96',
    bg: '#F4F7FA', text: '#35424F', dim: '#8A97A4', card: '#FFFFFF', line: '#E3E9F0',
    success: '#6F957C', danger: '#BC8577', warn: '#B69757',
  },
  {
    id: 'moss', name: '苔绿 · 陶土点缀',
    primary: '#E9EDDE', deep: '#4E5A3C', accent: '#BC8A63', adeep: '#96633C',
    bg: '#F8F9F3', text: '#3D4434', dim: '#8E9586', card: '#FFFFFF', line: '#E8ECDC',
    success: '#74906B', danger: '#B4765F', warn: '#A98F3F',
  },
]

export const PALETTE_LIST = PAL.map((p) => ({ id: p.id, name: p.name, primary: p.primary, deep: p.deep, accent: p.accent, adeep: p.adeep }))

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
