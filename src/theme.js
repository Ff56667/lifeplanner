export const DEFAULT_THEME = 'mint'

export const THEME_LIST = [
  {
    id: 'mint',
    name: '薄荷 × 玫红',
    primary: '#9DE6D6',
    primaryDeep: '#0F766E',
    accent: '#B4204F',
    accentDeep: '#8C1D42',
    bg: '#F4FAF8',
    card: '#FFFFFF',
    text: '#1F2937',
    textDim: '#6B7280',
    line: '#E5E7EB',
    success: '#16A34A',
    danger: '#DC2626',
    warn: '#EA580C',
  },
  {
    id: 'aqua',
    name: '青绿 × 橙',
    primary: '#5CE1C6',
    primaryDeep: '#0E9384',
    accent: '#FF944D',
    accentDeep: '#C2410C',
    bg: '#F1FAF7',
    card: '#FFFFFF',
    text: '#1F2937',
    textDim: '#6B7280',
    line: '#E5E7EB',
    success: '#16A34A',
    danger: '#DC2626',
    warn: '#B45309',
  },
  {
    id: 'lavender',
    name: '淡绿 × 紫',
    primary: '#B5E6D6',
    primaryDeep: '#2F9E84',
    accent: '#CAA6DF',
    accentDeep: '#7C3AED',
    bg: '#F5FBF7',
    card: '#FFFFFF',
    text: '#1F2937',
    textDim: '#6B7280',
    line: '#E5E7EB',
    success: '#16A34A',
    danger: '#DC2626',
    warn: '#D97706',
  },
  {
    id: 'sage',
    name: '浅绿 × 棕',
    primary: '#D6F2E6',
    primaryDeep: '#3D8E73',
    accent: '#5C473E',
    accentDeep: '#3E2E28',
    bg: '#FAFCF8',
    card: '#FFFFFF',
    text: '#292524',
    textDim: '#78716C',
    line: '#E7E5E4',
    success: '#15803D',
    danger: '#B91C1C',
    warn: '#B45309',
  },
  {
    id: 'teal',
    name: '青 × 蓝',
    primary: '#5CDBD3',
    primaryDeep: '#0D9488',
    accent: '#1E95B4',
    accentDeep: '#155E75',
    bg: '#F0FAF9',
    card: '#FFFFFF',
    text: '#1F2937',
    textDim: '#6B7280',
    line: '#E5E7EB',
    success: '#16A34A',
    danger: '#DC2626',
    warn: '#D97706',
  },
]

const VAR_KEYS = [
  'primary',
  'primaryDeep',
  'accent',
  'accentDeep',
  'bg',
  'card',
  'text',
  'textDim',
  'line',
  'success',
  'danger',
  'warn',
]

export function getTheme(id) {
  return THEME_LIST.find((t) => t.id === id) || THEME_LIST[0]
}

export function applyTheme(id) {
  const t = getTheme(id)
  const root = document.documentElement
  for (const key of VAR_KEYS) {
    root.style.setProperty(`--${key}`, t[key])
  }
}

export const TAG_COLORS = [
  '#E11D48',
  '#F97316',
  '#F59E0B',
  '#10B981',
  '#0EA5E9',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#64748B',
]
