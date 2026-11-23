import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'app-theme'

async function loadThemeModule() {
  vi.resetModules()
  return import('./theme')
}

function stubSystemDarkMode() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: true,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  )
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

describe('theme', () => {
  it('setTheme 应用主题并写入 localStorage', async () => {
    const { setTheme } = await loadThemeModule()

    setTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark')

    setTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light')
  })

  it('toggleTheme 在浅色与深色之间切换', async () => {
    const { toggleTheme } = await loadThemeModule()

    toggleTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark')

    toggleTheme()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light')
  })

  it('initTheme 优先使用本地存储的主题', async () => {
    localStorage.setItem(STORAGE_KEY, 'dark')

    const { initTheme } = await loadThemeModule()
    initTheme()

    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('没有本地记录时跟随系统深色偏好', async () => {
    stubSystemDarkMode()

    const { initTheme } = await loadThemeModule()
    initTheme()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
