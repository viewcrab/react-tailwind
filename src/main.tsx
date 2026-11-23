import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'app-theme'
const listeners = new Set<() => void>()

function resolveInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') {
      return stored
    }
  } catch {
    /* localStorage 不可用时回退到系统偏好 */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

let currentTheme: Theme = resolveInitialTheme()

function applyTheme(theme: Theme, persist: boolean) {
  currentTheme = theme
  document.documentElement.dataset.theme = theme

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      /* 忽略写入失败（隐私模式等） */
    }
  }

  listeners.forEach((listener) => listener())
}

/** 应用初始主题（index.html 中的内联脚本已做首屏防闪处理） */
export function initTheme() {
  applyTheme(currentTheme, false)
}

export function setTheme(theme: Theme) {
  applyTheme(theme, true)
}

export function toggleTheme() {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark')
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): Theme {
  return currentTheme
}

/** 在组件中读取 / 切换主题 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  return { theme, setTheme, toggleTheme }
}
