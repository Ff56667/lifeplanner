import { describe, it, expect, beforeEach } from 'vitest'
import { PALETTE_LIST, STYLE_LIST, DEFAULT_PALETTE, applyTheme, themeVars, TAG_COLORS } from '../src/theme.js'

beforeEach(() => {
  const root = document.documentElement
  root.removeAttribute('style')
  root.removeAttribute('data-mode')
  root.classList.remove('style-glass', 'style-dopamine', 'style-nature')
})

describe('主题系统', () => {
  it('提供 8 套配色与 3 种风格，id 唯一', () => {
    expect(PALETTE_LIST.length).toBe(8)
    expect(new Set(PALETTE_LIST.map((p) => p.id)).size).toBe(8)
    expect(STYLE_LIST.map((s) => s.id)).toEqual(['glass', 'dopamine', 'nature'])
    for (const p of PALETTE_LIST) {
      expect(p.primary).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(p.accent).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it('浅色模式写入配色变量并标记 data-mode/风格 class', () => {
    applyTheme('aqua', { mode: 'light', style: 'glass' })
    const root = document.documentElement
    expect(root.style.getPropertyValue('--primary')).toBe('#5CE1C6')
    expect(root.style.getPropertyValue('--bg')).toBe('#F1FAF7')
    expect(root.dataset.mode).toBe('light')
    expect(root.classList.contains('style-glass')).toBe(true)
  })

  it('深色模式统一推导底色并提亮主/强调', () => {
    applyTheme('mint', { mode: 'dark', style: 'nature' })
    const root = document.documentElement
    expect(root.dataset.mode).toBe('dark')
    expect(root.style.getPropertyValue('--bg')).toBe('#0B0E13')
    expect(root.style.getPropertyValue('--text')).toBe('#E8EDF4')
    expect(root.style.getPropertyValue('--primary-deep')).toContain('color-mix')
    expect(root.classList.contains('style-nature')).toBe(true)
    expect(root.classList.contains('style-glass')).toBe(false)
  })

  it('切换风格互斥', () => {
    applyTheme('sky', { mode: 'light', style: 'dopamine' })
    const root = document.documentElement
    expect(root.classList.contains('style-dopamine')).toBe(true)
    applyTheme('sky', { style: 'glass' })
    expect(root.classList.contains('style-dopamine')).toBe(false)
    expect(root.classList.contains('style-glass')).toBe(true)
  })

  it('未知配色回退默认', () => {
    applyTheme('nope')
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe(PALETTE_LIST.find((p) => p.id === DEFAULT_PALETTE).primary)
  })

  it('themeVars 深色含全部变量键', () => {
    const v = themeVars('peach', 'dark')
    for (const k of ['primary', 'primaryDeep', 'accent', 'accentDeep', 'bg', 'card', 'text', 'textDim', 'line', 'success', 'danger', 'warn']) {
      expect(v[k]).toBeTruthy()
    }
  })

  it('标签色板非空', () => {
    expect(TAG_COLORS.length).toBeGreaterThanOrEqual(8)
  })
})
