import type { SizeUnit } from './types'

export function isSizeUnit(value: unknown): value is SizeUnit {
  return (
    value === 'px' ||
    value === '%' ||
    value === 'vw' ||
    value === 'vh' ||
    value === 'rem' ||
    value === 'em'
  )
}

/**
 * 生成 CSS 尺寸值：
 * - 单位缺省 / px 时返回数字（React 会按 px 处理，保持原有布局数值）
 * - 其它单位返回 `数值+单位` 字符串
 */
export function formatSize(
  value: number | undefined,
  unit: SizeUnit | undefined,
): number | string | undefined {
  if (value === undefined) {
    return undefined
  }
  const resolved = unit ?? 'px'
  return resolved === 'px' ? value : `${value}${resolved}`
}

/** 始终返回 CSS 字符串，用于需要拼接的场景（如 flex 简写） */
export function formatSizeCss(
  value: number | undefined,
  unit: SizeUnit | undefined,
): string | undefined {
  const size = formatSize(value, unit)
  if (size === undefined) {
    return undefined
  }
  return typeof size === 'number' ? `${size}px` : size
}
