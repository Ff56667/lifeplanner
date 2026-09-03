import { describe, it, expect, beforeEach } from 'vitest'
import { THEME_LIST, DEFAULT_THEME, getTheme, applyTheme, TAG_COLORS } from '../src/theme.js'

describe('主题', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('style')
  })

  it('共 5 套主题且字段齐全', () => {
    expect(THEME_LIST.length).toBe(5)
    const ids = new Set(THEME_LIST.map((t) => t.id))
    expect(ids.size).toBe(5)
    for (const t of THEME_LIST) {
      expect(t.primary).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(t.accent).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(t.name).toBeTruthy()
    }
  })

  it('默认主题存在且未知 id 回退到第一套', () => {
    expect(THEME_LIST.some((t) => t.id === DEFAULT_THEME)).toBe(true)
    expect(getTheme('not-exist').id).toBe(THEME_LIST[0].id)
  })

  it('applyTheme 写入 CSS 变量', () => {
    applyTheme('aqua')
    const root = document.documentElement
    expect(root.style.getPropertyValue('--primary')).toBe('#5CE1C6')
    expect(root.style.getPropertyValue('--accent')).toBe('#FF944D')
  })

  it('applyTheme 回退未知主题到默认', () => {
    applyTheme('xxx')
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe(THEME_LIST[0].primary)
  })

  it('标签色板非空且均为合法色值', () => {
    expect(TAG_COLORS.length).toBeGreaterThanOrEqual(8)
    for (const c of TAG_COLORS) expect(c).toMatch(/^#[0-9A-Fa-f]{6}$/)
  })
})
