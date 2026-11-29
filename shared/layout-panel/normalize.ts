import type {
  FlexAlign,
  FlexDirection,
  FlexJustify,
  OverflowValue,
} from './types'

export function toNonNegativeNumber(value: unknown, fallback: number): number {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

export function toOptionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

/** 转换为整数（可为负数，如日期偏移 -1）；空 / 非法返回 undefined */
export function toOptionalInteger(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : undefined
}

export function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** 过滤出合法的接口名称列表 */
export function toApiNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter(
    (item): item is string => typeof item === 'string' && item.length > 0,
  )
}

export function isFlexDirection(value: unknown): value is FlexDirection {
  return value === 'row' || value === 'column' || value === 'none'
}

export function isFlexAlign(value: unknown): value is FlexAlign {
  return (
    value === 'flex-start' ||
    value === 'center' ||
    value === 'flex-end' ||
    value === 'stretch' ||
    value === 'baseline'
  )
}

export function isFlexJustify(value: unknown): value is FlexJustify {
  return (
    value === 'flex-start' ||
    value === 'center' ||
    value === 'flex-end' ||
    value === 'space-between' ||
    value === 'space-around' ||
    value === 'space-evenly'
  )
}

export function isOverflowValue(value: unknown): value is OverflowValue {
  return (
    value === 'visible' ||
    value === 'hidden' ||
    value === 'scroll' ||
    value === 'auto' ||
    value === 'clip'
  )
}
