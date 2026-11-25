import { theme as antdTheme, type ThemeConfig } from 'antd'

import type { Theme } from './theme'

/**
 * Ant Design 主题与项目 CSS 变量合并。
 *
 * 颜色、圆角、字体全部从 shared/styles/tokens.css 的 CSS 变量读取，
 * 因此 tokens.css 仍然是唯一的设计令牌来源：
 *   - 浅色 / 深色主题分别读取 [data-theme] 下的变量；
 *   - 深色模式叠加 antd 的 darkAlgorithm；
 *   - 在 Tokens 中调整品牌色、背景、边框等，antd 会同步变化。
 */

const FALLBACKS: Record<Theme, Record<string, string>> = {
  light: {
    '--color-primary': '#2563eb',
    '--color-primary-hover': '#1d4ed8',
    '--color-success': '#16a34a',
    '--color-warning': '#d97706',
    '--color-danger': '#dc2626',
    '--color-bg': '#f3f5f9',
    '--color-surface': '#ffffff',
    '--color-surface-muted': '#f8fafc',
    '--color-text': '#0f172a',
    '--color-text-secondary': '#475569',
    '--color-text-tertiary': '#94a3b8',
    '--color-border': '#e2e8f0',
    '--font-sans':
      "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
  },
  dark: {
    '--color-primary': '#60a5fa',
    '--color-primary-hover': '#93c5fd',
    '--color-success': '#4ade80',
    '--color-warning': '#fbbf24',
    '--color-danger': '#f87171',
    '--color-bg': '#0b1120',
    '--color-surface': '#111a2e',
    '--color-surface-muted': '#0f172a',
    '--color-text': '#e2e8f0',
    '--color-text-secondary': '#94a3b8',
    '--color-text-tertiary': '#64748b',
    '--color-border': '#1e293b',
    '--font-sans':
      "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
  },
}

function readVar(mode: Theme, name: string): string {
  const fallback = FALLBACKS[mode][name] ?? ''
  if (typeof document === 'undefined') {
    return fallback
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

/**
 * 解析颜色变量。
 * 部分变量（如 --color-primary）定义成 var(--color-brand-600)，
 * 通过一个临时节点读取 computed color，确保拿到最终解析后的颜色。
 */
function readColor(mode: Theme, name: string): string {
  const fallback = FALLBACKS[mode][name] ?? '#2563eb'
  const raw = readVar(mode, name)

  // 直接是具体颜色值时无需解析
  if (raw && !raw.startsWith('var(')) {
    return raw
  }

  if (typeof document === 'undefined' || !document.body) {
    return fallback
  }

  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  probe.style.display = 'none'
  document.body.appendChild(probe)
  const resolved = getComputedStyle(probe).color.trim()
  probe.remove()

  if (!resolved || resolved.startsWith('var(')) {
    return fallback
  }
  return resolved
}

function readPx(mode: Theme, name: string, fallback: number): number {
  const value = readVar(mode, name)
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function createAntdTheme(mode: Theme): ThemeConfig {
  const primary = readColor(mode, '--color-primary')

  return {
    algorithm:
      mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: primary,
      colorInfo: primary,
      colorLink: primary,
      colorLinkHover: readColor(mode, '--color-primary-hover'),
      colorSuccess: readColor(mode, '--color-success'),
      colorWarning: readColor(mode, '--color-warning'),
      colorError: readColor(mode, '--color-danger'),

      colorBgLayout: readColor(mode, '--color-bg'),
      colorBgContainer: readColor(mode, '--color-surface'),
      colorBgElevated: readColor(mode, '--color-surface'),

      colorText: readColor(mode, '--color-text'),
      colorTextSecondary: readColor(mode, '--color-text-secondary'),
      colorTextTertiary: readColor(mode, '--color-text-tertiary'),

      colorBorder: readColor(mode, '--color-border'),
      colorBorderSecondary: readColor(mode, '--color-border'),
      colorSplit: readColor(mode, '--color-border'),

      borderRadius: readPx(mode, '--radius-md', 10),
      borderRadiusLG: readPx(mode, '--radius-lg', 16),
      borderRadiusSM: readPx(mode, '--radius-sm', 6),

      fontFamily: readVar(mode, '--font-sans'),
      fontSize: 16,
      controlHeight: 36,
    },
    components: {
      Layout: {
        bodyBg: readColor(mode, '--color-bg'),
        headerBg: readColor(mode, '--color-surface'),
        siderBg: readColor(mode, '--color-surface'),
      },
      Card: {
        colorBgContainer: readColor(mode, '--color-surface'),
      },
      Table: {
        colorBgContainer: readColor(mode, '--color-surface'),
        headerBg: readColor(mode, '--color-surface-muted'),
      },
      Button: {
        primaryShadow: 'none',
      },
    },
  }
}
